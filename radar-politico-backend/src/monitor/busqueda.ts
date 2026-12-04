import { Logger } from '@nestjs/common';
import axios from 'axios';
import { createHash } from 'crypto';
import * as xml2js from 'xml2js';
import { MAX_RESULTADOS_GOOGLE, Noticia, ScraperService } from '../scraper/scraper.service';
import { GRUPOS_BUSQUEDA, consultaDeGrupo, pasaFiltroPalabrasClave } from '../keywords';
import { MEDIOS_REGIONALES, Medio, hostEnCobertura, sitioDeBusqueda } from '../medios';

/*
 * Cada ciclo (30 min) revisa los 94 medios de cobertura por dos vías:
 *
 * 1. Feed propio del medio (RSS o sitemap de noticias): trae TODO lo que
 *    publicó, sin depender de Google. Se filtra por palabra clave con el
 *    título y, si el feed lo trae, el texto completo.
 *
 * 2. Google News con `site:` + palabras clave, solo para los medios sin
 *    feed, con feed caído o viejo, o cuyo feed no trae el texto completo
 *    (la palabra clave puede estar solo en el cuerpo de la nota).
 */

const SITIOS_POR_LOTE = 10;
/** Solo se parte un lote una vez (10 → 5 + 5) para acotar el número de consultas. */
const MAX_DIVISIONES = 1;
/** Tras estos errores seguidos de Google (p. ej. 429) se corta la búsqueda del ciclo. */
const MAX_ERRORES_SEGUIDOS = 3;
const PAUSA_ENTRE_CONSULTAS_MS = Number(process.env.PAUSA_GOOGLE_MS) || 3000;
const VENTANA_MS = 24 * 60 * 60 * 1000;
/** Un feed cuya nota más reciente tiene más de 3 días se considera abandonado. */
const FEED_VIEJO_MS = 3 * 24 * 60 * 60 * 1000;
const FEEDS_EN_PARALELO = 6;

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

export interface Candidata {
  clave: string;
  noticia: Noticia;
}

export interface ResultadoBusqueda {
  candidatas: Candidata[];
  feedsOk: number;
  feedsFallidos: string[];
  sinPalabraClave: number;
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

function textoPlano(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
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

async function descargarXml(url: string): Promise<any> {
  const { data } = await axios.get(url, {
    timeout: 15000,
    responseType: 'text',
    headers: { 'User-Agent': UA, Accept: 'application/rss+xml, application/xml, text/xml, */*' },
  });
  return xml2js.parseStringPromise(data);
}

const MESES: Record<string, string> = {
  ene: 'Jan', feb: 'Feb', mar: 'Mar', abr: 'Apr', may: 'May', jun: 'Jun',
  jul: 'Jul', ago: 'Aug', sep: 'Sep', oct: 'Oct', nov: 'Nov', dic: 'Dec',
};

/** Normaliza fechas de feeds; algunos medios las publican en español ("JUE, 03 DIC 2026 17:07:00 -06:00"). */
export function normalizarFecha(fecha: string): string {
  if (!Number.isNaN(new Date(fecha).getTime())) return fecha;
  const m = fecha.match(/(\d{1,2})\s+([a-zA-Z]{3})[a-zA-Z]*\.?\s+(\d{4})\s+(\d{1,2}:\d{2}(?::\d{2})?)\s*([+-]\d{2}:?\d{2}|GMT|UTC|Z)?/);
  if (!m) return fecha;
  const mes = MESES[m[2].toLowerCase()];
  if (!mes) return fecha;
  const zona = (m[5] || '+0000').replace(':', '');
  const iso = `${m[1]} ${mes} ${m[3]} ${m[4]} ${zona === 'Z' ? 'GMT' : zona}`;
  return Number.isNaN(new Date(iso).getTime()) ? fecha : new Date(iso).toISOString();
}

function primero(valor: any): string {
  const v = Array.isArray(valor) ? valor[0] : valor;
  if (v === undefined || v === null) return '';
  return typeof v === 'object' ? String(v._ ?? '') : String(v);
}

/** Lee el feed de un medio. Devuelve las notas, o lanza si el feed falló. */
export async function leerFeed(medio: Medio): Promise<Noticia[]> {
  let xml = await descargarXml(medio.feed!);

  // Índice de sitemaps (p. ej. Milenio): se leen los sitemaps que contiene.
  if (xml?.sitemapindex) {
    const hijos: string[] = (xml.sitemapindex.sitemap || []).map((s: any) => primero(s.loc)).slice(0, 3);
    const urls: any[] = [];
    for (const hijo of hijos) urls.push(...((await descargarXml(hijo))?.urlset?.url || []));
    xml = { urlset: { url: urls } };
  }

  const base = `https://${medio.dominio}${medio.ruta ?? ''}`;
  const comun = { fuente: medio.nombre, fuenteUrl: base };

  if (xml?.urlset) {
    return (xml.urlset.url || []).map((u: any): Noticia => {
      const news = u['news:news']?.[0] || {};
      return {
        ...comun,
        titulo: textoPlano(primero(news['news:title'])),
        url: primero(u.loc).trim(),
        fecha: normalizarFecha(primero(news['news:publication_date']) || primero(u.lastmod)),
        resumen: '',
      };
    });
  }

  const items = xml?.rss?.channel?.[0]?.item || [];
  return items.map((it: any): Noticia => {
    const contenido = primero(it['content:encoded']);
    return {
      ...comun,
      titulo: textoPlano(primero(it.title)),
      url: primero(it.link).trim(),
      fecha: normalizarFecha(primero(it.pubDate) || primero(it['dc:date'])),
      resumen: textoPlano(primero(it.description)),
      contenidoHtml: contenido || undefined,
    };
  });
}

/**
 * Lee los feeds de los medios y luego busca en Google News los medios que
 * lo necesitan. Devuelve las notas de las últimas 24 horas.
 */
export async function buscarNotasRegionales(
  scraper: ScraperService,
  logger: Logger,
  grupos: string[][] = GRUPOS_BUSQUEDA,
  medios: Medio[] = MEDIOS_REGIONALES,
): Promise<ResultadoBusqueda> {
  const resultado: ResultadoBusqueda = {
    candidatas: [],
    feedsOk: 0,
    feedsFallidos: [],
    sinPalabraClave: 0,
    consultas: 0,
    erroresGoogle: 0,
    fueraDeCobertura: 0,
    viejas: 0,
  };
  const vistas = new Set<string>();
  const limite = Date.now() - VENTANA_MS;

  const agregar = (noticia: Noticia) => {
    if (!noticia.url || !noticia.titulo) return;
    const fecha = new Date(noticia.fecha).getTime();
    // Sin fecha legible no se puede saber si es de hoy: se descarta para no reenviar notas viejas.
    if (Number.isNaN(fecha) || fecha < limite) {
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

  /* ---------- 1. Feeds propios ---------- */

  const buscarEnGoogle: Medio[] = medios.filter(m => !m.feed);
  const conFeed = medios.filter(m => m.feed);

  for (let i = 0; i < conFeed.length; i += FEEDS_EN_PARALELO) {
    await Promise.all(
      conFeed.slice(i, i + FEEDS_EN_PARALELO).map(async medio => {
        let notas: Noticia[];
        try {
          notas = await leerFeed(medio);
        } catch (error) {
          resultado.feedsFallidos.push(medio.nombre);
          logger.warn(
            `Feed de ${medio.nombre} falló (${error instanceof Error ? error.message : String(error)}); se busca en Google`,
          );
          buscarEnGoogle.push(medio);
          return;
        }

        const masReciente = Math.max(...notas.map(n => new Date(n.fecha).getTime()).filter(t => !Number.isNaN(t)));
        if (!notas.length || !(masReciente > Date.now() - FEED_VIEJO_MS)) {
          resultado.feedsFallidos.push(medio.nombre);
          logger.warn(`Feed de ${medio.nombre} sin notas recientes; se busca en Google`);
          buscarEnGoogle.push(medio);
          return;
        }

        resultado.feedsOk++;
        if (!medio.textoCompleto) buscarEnGoogle.push(medio);

        for (const nota of notas) {
          const cuerpo = nota.contenidoHtml ? textoPlano(nota.contenidoHtml) : '';
          if (!pasaFiltroPalabrasClave(nota.titulo + '\n' + nota.resumen, cuerpo)) {
            resultado.sinPalabraClave++;
            continue;
          }
          agregar(nota);
        }
      }),
    );
  }

  /* ---------- 2. Google News para los medios que lo necesitan ---------- */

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

  const sitios = [...new Set(buscarEnGoogle.map(sitioDeBusqueda))];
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
    `BÚSQUEDA: ${resultado.feedsOk} feeds leídos` +
      (resultado.feedsFallidos.length ? ` (fallaron: ${resultado.feedsFallidos.join(', ')})` : '') +
      `, ${sitios.length} medios en Google (${resultado.consultas} consultas, ${resultado.erroresGoogle} errores). ` +
      `${resultado.candidatas.length} notas candidatas; descartadas: ${resultado.sinPalabraClave} sin palabra clave en el feed, ` +
      `${resultado.viejas} de más de 24 h, ${resultado.fueraDeCobertura} fuera de cobertura`,
  );

  return resultado;
}
