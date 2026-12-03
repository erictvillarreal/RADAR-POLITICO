import { Logger } from '@nestjs/common';
import { createHash } from 'crypto';
import { MAX_RESULTADOS_GOOGLE, Noticia, ScraperService } from '../scraper/scraper.service';
import { GRUPOS_BUSQUEDA, consultaDeGrupo } from '../keywords';
import { hostEnCobertura, sitiosDeBusqueda } from '../medios';

/** Medios por consulta inicial; si Google topa en 100 resultados, el lote se parte en dos. */
const SITIOS_POR_LOTE = 10;
/** Solo se parte un lote una vez (10 → 5 + 5) para acotar el número de consultas. */
const MAX_DIVISIONES = 1;
/** Tras estos errores seguidos de Google (p. ej. 429) se corta la búsqueda del ciclo. */
const MAX_ERRORES_SEGUIDOS = 3;
const PAUSA_ENTRE_CONSULTAS_MS = Number(process.env.PAUSA_GOOGLE_MS) || 3000;
const VENTANA_MS = 24 * 60 * 60 * 1000;

/**
 * Grupos a buscar en un ciclo: el grupo principal (Pemex) siempre, más
 * `porCiclo` grupos secundarios en rotación. Con 6 secundarios y 2 por
 * ciclo, cada término se busca cada 90 minutos; como la ventana es de
 * 24 horas, ninguna nota se pierde por la rotación, solo llega más tarde.
 */
export function gruposDelCiclo(ciclo: number, porCiclo = 2): string[][] {
  const [principal, ...secundarios] = GRUPOS_BUSQUEDA;
  const elegidos = Array.from(
    { length: Math.min(porCiclo, secundarios.length) },
    (_, i) => secundarios[(ciclo * porCiclo + i) % secundarios.length],
  );
  return [principal, ...elegidos];
}

export interface Candidata {
  clave: string;
  noticia: Noticia;
}

export interface ResultadoBusqueda {
  candidatas: Candidata[];
  consultas: number;
  erroresGoogle: number;
  fueraDeCobertura: number;
  viejas: number;
}

function hostDe(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return '';
  }
}

/** Identificador estable de una nota: el mismo titular en el mismo medio. */
export function claveNota(noticia: Noticia): string {
  const titulo = noticia.titulo
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  const medio = hostDe(noticia.fuenteUrl) || noticia.fuente.toLowerCase();
  return createHash('md5').update(medio + '|' + titulo).digest('hex');
}

/**
 * Busca en Google News las palabras clave del protocolo, acotadas con `site:`
 * a los medios de cobertura, y devuelve las notas de las últimas 24 horas.
 */
export async function buscarNotasRegionales(
  scraper: ScraperService,
  logger: Logger,
  grupos: string[][] = GRUPOS_BUSQUEDA,
): Promise<ResultadoBusqueda> {
  const resultado: ResultadoBusqueda = {
    candidatas: [],
    consultas: 0,
    erroresGoogle: 0,
    fueraDeCobertura: 0,
    viejas: 0,
  };
  const vistas = new Set<string>();
  const limite = Date.now() - VENTANA_MS;

  const agregar = (noticia: Noticia) => {
    if (!noticia.url) return;
    const fecha = new Date(noticia.fecha).getTime();
    if (!Number.isNaN(fecha) && fecha < limite) {
      resultado.viejas++;
      return;
    }
    const host = hostDe(noticia.fuenteUrl);
    if (host && !hostEnCobertura(host)) {
      resultado.fueraDeCobertura++;
      return;
    }
    const clave = claveNota(noticia);
    if (vistas.has(clave)) return;
    vistas.add(clave);
    resultado.candidatas.push({ clave, noticia });
  };

  let erroresSeguidos = 0;

  const consultar = async (grupo: string, sitios: string[], divisiones = 0): Promise<void> => {
    if (erroresSeguidos >= MAX_ERRORES_SEGUIDOS) return;
    await new Promise(r => setTimeout(r, PAUSA_ENTRE_CONSULTAS_MS));
    resultado.consultas++;
    const noticias = await scraper.scrapearGoogleNews(`${grupo} (${sitios.join(' OR ')}) when:1d`);
    if (noticias === null) {
      resultado.erroresGoogle++;
      if (++erroresSeguidos >= MAX_ERRORES_SEGUIDOS) {
        logger.warn('Google News rechaza consultas; se corta la búsqueda de este ciclo');
      }
      return;
    }
    erroresSeguidos = 0;
    noticias.forEach(agregar);

    // Google corta en 100 resultados (y no respeta del todo `when:1d`):
    // si topamos, partimos el lote para no perder notas de medios chicos.
    if (noticias.length >= MAX_RESULTADOS_GOOGLE && sitios.length > 1 && divisiones < MAX_DIVISIONES) {
      const mitad = Math.ceil(sitios.length / 2);
      await consultar(grupo, sitios.slice(0, mitad), divisiones + 1);
      await consultar(grupo, sitios.slice(mitad), divisiones + 1);
    }
  };

  const sitios = sitiosDeBusqueda();
  for (const grupo of grupos) {
    const consulta = consultaDeGrupo(grupo);
    for (let i = 0; i < sitios.length; i += SITIOS_POR_LOTE) {
      await consultar(consulta, sitios.slice(i, i + SITIOS_POR_LOTE));
    }
  }

  resultado.candidatas.sort(
    (a, b) => new Date(a.noticia.fecha).getTime() - new Date(b.noticia.fecha).getTime(),
  );

  logger.log(
    `BÚSQUEDA: ${resultado.consultas} consultas, ${resultado.erroresGoogle} errores Google, ` +
      `${resultado.candidatas.length} notas candidatas (descartadas: ${resultado.viejas} de más de 24 h, ` +
      `${resultado.fueraDeCobertura} fuera de cobertura)`,
  );

  return resultado;
}
