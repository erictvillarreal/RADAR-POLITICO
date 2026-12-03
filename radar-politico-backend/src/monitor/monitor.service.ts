import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import Redis from 'ioredis';
import { ScraperService } from '../scraper/scraper.service';
import { AlertsService } from '../alerts/alerts.service';
import { buscarNotasRegionales, gruposDelCiclo } from './busqueda';

/** Una nota procesada (enviada o descartada) no se vuelve a revisar en 48 h. */
const TTL_PROCESADA_S = 48 * 60 * 60;
/** Reintentos ante errores transitorios (Claude, Telegram, resolución de URL). */
const MAX_INTENTOS = 3;

@Injectable()
export class MonitorService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MonitorService.name);
  private corriendo = false;
  private ciclo = 0;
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

  @Cron('0 */30 * * * *')
  async monitorearProgramado() {
    await this.monitorear('cron');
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

      const grupos = gruposDelCiclo(this.ciclo++);
      this.logger.log('Grupos de este ciclo: ' + grupos.map(g => g[0]).join(', '));
      const { candidatas } = await buscarNotasRegionales(this.scraperService, this.logger, grupos);

      for (const { clave, noticia } of candidatas) {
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
            }
          } else {
            conteo[resultado === 'enviada' ? 'enviadas' : 'descartadas']++;
            await this.redis.set(llave, resultado, 'EX', TTL_PROCESADA_S);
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
