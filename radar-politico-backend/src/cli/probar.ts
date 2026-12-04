/**
 * Pruebas manuales del pipeline sin pasar por el cron ni por Redis.
 *
 *   npx ts-node --transpile-only src/cli/probar.ts busqueda [grupo]
 *     Solo búsqueda (feeds de los medios + Google News): lista las notas de
 *     cobertura de las últimas 24 h. No llama a Claude ni a Telegram.
 *     `grupo` = índice de GRUPOS_BUSQUEDA para Google (0 = Pemex...); sin él, todos.
 *
 *   npx ts-node --transpile-only src/cli/probar.ts previo [grupo] [limite]
 *     Búsqueda + filtros deterministas (cobertura, extracción, palabras clave)
 *     de las últimas `limite` notas (default 20). No llama a Claude ni a Telegram.
 *
 *   npx ts-node --transpile-only src/cli/probar.ts extraer <url>
 *     Solo extracción: muestra los bloques que se le pasarían a Claude.
 *
 *   npx ts-node --transpile-only src/cli/probar.ts nota <url> [--enviar]
 *     Extrae + clasifica con Claude e imprime el mensaje final.
 *     Con --enviar lo manda además a Telegram.
 *
 *   npx ts-node --transpile-only src/cli/probar.ts ciclo [grupo] [limite] [--enviar]
 *     Búsqueda de un grupo + Claude sobre las `limite` notas más recientes que
 *     pasen los filtros previos (default 3).
 */
import 'dotenv/config';
import { Logger } from '@nestjs/common';
import { ScraperService } from '../scraper/scraper.service';
import { AlertsService, extraerNota, leerNota } from '../alerts/alerts.service';
import { buscarNotasRegionales } from '../monitor/busqueda';
import { GRUPOS_BUSQUEDA } from '../keywords';
import { medioPorUrl } from '../medios';

const logger = new Logger('Prueba');
const args = process.argv.slice(2).filter(a => a !== '--enviar');
const enviar = process.argv.includes('--enviar');
const [modo, arg1, arg2] = args;

function grupos(indice?: string): string[][] {
  return indice === undefined ? GRUPOS_BUSQUEDA : [GRUPOS_BUSQUEDA[Number(indice)]];
}

async function main() {
  if (modo === 'busqueda' || modo === 'previo' || modo === 'ciclo') {
    const { candidatas } = await buscarNotasRegionales(new ScraperService(), logger, grupos(arg1));
    console.log(`\n${candidatas.length} notas candidatas:\n`);
    for (const { noticia } of candidatas) {
      console.log(`- [${new Date(noticia.fecha).toLocaleString('es-MX')}] ${noticia.fuente} | ${noticia.titulo}`);
    }
    if (modo === 'busqueda') return;

    if (modo === 'previo') {
      const conteo: Record<string, number> = {};
      for (const { noticia } of candidatas.slice(-Number(arg2 ?? 20))) {
        const lectura = await leerNota(noticia, logger);
        const etiqueta =
          lectura.estado === 'leida'
            ? `PASA A CLAUDE (${lectura.nota.bloques.length} bloques${lectura.nota.parcial ? ', muro de pago' : ''}) ${lectura.medio.nombre} | ${lectura.titulo}`
            : `${lectura.estado.toUpperCase()}: ${lectura.motivo}`;
        conteo[lectura.estado] = (conteo[lectura.estado] ?? 0) + 1;
        console.log('· ' + etiqueta);
      }
      console.log('\nResumen:', conteo);
      return;
    }

    // De la más reciente a la más vieja, hasta tener `limite` notas que lleguen a Claude.
    const alerts = new AlertsService();
    let restantes = Number(arg2 ?? 3);
    for (const { noticia } of [...candidatas].reverse()) {
      if (restantes <= 0) break;
      const lectura = await leerNota(noticia, logger);
      if (lectura.estado !== 'leida') {
        console.log(`· ${lectura.estado.toUpperCase()}: ${lectura.motivo}`);
        continue;
      }
      restantes--;
      const alerta = await alerts.prepararAlerta(noticia, lectura);
      if (alerta.estado !== 'lista') {
        console.log(`\n[${alerta.estado.toUpperCase()}] ${alerta.motivo}\n`);
        continue;
      }
      console.log('\n' + alerta.mensaje + '\n');
      if (enviar) console.log((await alerts.enviarTelegram(alerta.mensaje)) ? '→ enviado a Telegram' : '→ ERROR Telegram');
    }
    return;
  }

  if (modo === 'extraer' && arg1) {
    console.log('Medio:', medioPorUrl(arg1)?.nombre ?? 'FUERA DE COBERTURA');
    const nota = await extraerNota(arg1, logger);
    console.log(`Título: ${nota.tituloPagina}\nMuro de pago: ${nota.parcial}\n`);
    nota.bloques.forEach((b, i) => console.log(`[${i}] ${b}`));
    return;
  }

  if (modo === 'nota' && arg1) {
    const alerts = new AlertsService();
    const alerta = await alerts.prepararAlerta({
      titulo: '', url: arg1, fuente: '', fuenteUrl: '', fecha: new Date().toISOString(), resumen: '',
    });
    if (alerta.estado !== 'lista') {
      console.log(`[${alerta.estado.toUpperCase()}] ${alerta.motivo}`);
      return;
    }
    console.log('\n' + alerta.mensaje + '\n');
    if (enviar) console.log((await alerts.enviarTelegram(alerta.mensaje)) ? '→ enviado a Telegram' : '→ ERROR Telegram');
    return;
  }

  console.log('Uso: probar.ts busqueda [grupo] | previo [grupo] [limite] | extraer <url> | nota <url> [--enviar] | ciclo [grupo] [limite] [--enviar]');
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
