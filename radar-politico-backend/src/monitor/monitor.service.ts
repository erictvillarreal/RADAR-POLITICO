import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import Redis from 'ioredis';
import { ScraperService } from '../scraper/scraper.service';
import { AlertsService } from '../alerts/alerts.service';
import { Candidata, buscarNotasRegionales } from './busqueda';

/** Una nota procesada (enviada o descartada) no se vuelve a revisar en 48 h. */
const TTL_PROCESADA_S = 48 * 60 * 60;
/** Reintentos ante errores transitorios (Claude, Telegram, resolución de URL). */
const MAX_INTENTOS = 3;
/** Notas que fallaron y deben reintentarse en el siguiente ciclo, aunque ya no aparezcan en el feed. */
const PREFIJO_PENDIENTE = 'pendiente:';

@Injectable()
export class MonitorService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MonitorService.name);
  private corriendo = false;
  private redis: Redis;

  constructor(
    private readonly scraperService: ScraperService,
    private readonly alertsService: AlertsService,
  ) {}

  onModuleInit() {
    this.redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');
    this.logger.log('Redis conectado');
  }

  async onModuleDestroy() {
    await this.redis?.quit();
  }

  /**
   * Cada 40 minutos (antes 30): menos consultas a Google por hora para
   * reducir bloqueos de la IP de Railway como el del 3-dic (14:00-15:41).
   * Cuenta desde el arranque del servicio.
   */
  @Interval(40 * 60 * 1000)
  async monitorearProgramado() {
    await this.monitorear('cron');
  }

  private async leerPendientes(): Promise<Candidata[]> {
    const pendientes: Candidata[] = [];
    let cursor = '0';
    do {
      const [siguiente, llaves] = await this.redis.scan(cursor, 'MATCH', PREFIJO_PENDIENTE + '*', 'COUNT', 100);
      cursor = siguiente;
      for (const llave of llaves) {
        const json = await this.redis.get(llave);
        if (json) pendientes.push({ clave: llave.slice(PREFIJO_PENDIENTE.length), noticia: JSON.parse(json) });
      }
    } while (cursor !== '0');
    return pendientes;
  }

  /** Devuelve false si ya había un ciclo en curso. */
  async monitorear(origen: string): Promise<boolean> {
    if (this.corriendo) {
      this.logger.warn(`Ciclo anterior aún en proceso, se omite (${origen})`);
      return false;
    }
    this.corriendo = true;

    const conteo = { enviadas: 0, descartadas: 0, errores: 0, yaProcesadas: 0 };

    try {
      this.logger.log(`Iniciando monitoreo (${origen}) ${new Date().toLocaleString('es-MX')}`);

      // Primero lo que quedó pendiente de ciclos anteriores (falló Claude,
      // Telegram, Google...), luego lo nuevo de este ciclo.
      const pendientes = await this.leerPendientes();
      const { candidatas } = await buscarNotasRegionales(this.scraperService, this.logger);
      const claves = new Set(pendientes.map(p => p.clave));
      const cola = [...pendientes, ...candidatas.filter(c => !claves.has(c.clave))];
      if (pendientes.length) this.logger.log(`${pendientes.length} notas pendientes de ciclos anteriores`);

      for (const { clave, noticia } of cola) {
        try {
          const llave = 'nota:' + clave;
          if (await this.redis.get(llave)) {
            conteo.yaProcesadas++;
            continue;
          }

          const resultado = await this.alertsService.enviarAlerta(noticia);

          if (resultado === 'error') {
            conteo.errores++;
            const llaveIntentos = 'intentos:' + clave;
            const intentos = await this.redis.incr(llaveIntentos);
            await this.redis.expire(llaveIntentos, TTL_PROCESADA_S);
            if (intentos >= MAX_INTENTOS) {
              this.logger.warn(`Nota abandonada tras ${intentos} intentos: ${noticia.titulo}`);
              await this.redis.set(llave, 'error', 'EX', TTL_PROCESADA_S);
              await this.redis.del(PREFIJO_PENDIENTE + clave);
            } else {
              await this.redis.set(PREFIJO_PENDIENTE + clave, JSON.stringify(noticia), 'EX', TTL_PROCESADA_S);
            }
          } else {
            conteo[resultado === 'enviada' ? 'enviadas' : 'descartadas']++;
            await this.redis.set(llave, resultado, 'EX', TTL_PROCESADA_S);
            await this.redis.del(PREFIJO_PENDIENTE + clave);
          }

          await new Promise(r => setTimeout(r, 2000));
        } catch (error) {
          conteo.errores++;
          this.logger.error(
            `Error procesando "${noticia.titulo}": ` +
              (error instanceof Error ? error.message : String(error)),
          );
        }
      }
    } catch (error) {
      this.logger.error('Error en monitoreo: ' + (error instanceof Error ? error.message : String(error)));
    } finally {
      this.corriendo = false;
      this.logger.log(
        `Monitoreo completado (${origen}): ${conteo.enviadas} enviadas, ${conteo.descartadas} descartadas, ` +
          `${conteo.errores} errores, ${conteo.yaProcesadas} ya procesadas`,
      );
    }
    return true;
  }
}
