import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import * as cheerio from 'cheerio';
import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { GoogleDecoder } from 'google-news-url-decoder';
import { Noticia } from '../scraper/scraper.service';
import { Medio, medioPorUrl } from '../medios';
import { PALABRAS_CONTEXTO, pasaFiltroPalabrasClave } from '../keywords';

const ClasificacionSchema = z.object({
  relevante: z.boolean(),
  motivo: z.string(),
  semaforo: z.enum(['🟢', '🟡', '🔴']),
  parrafos: z.array(z.number().int()),
});

export type ResultadoAlerta = 'enviada' | 'descartada' | 'error';

export type AlertaPreparada =
  | { estado: 'lista'; mensaje: string; titulo: string; medio: Medio }
  | { estado: 'descartada' | 'error'; motivo: string };

export interface NotaExtraida {
  /** Bloques de texto (bajada, párrafos, subtítulos) en el orden de la página. */
  bloques: string[];
  /** El medio declara que la nota completa no es de acceso libre (muro de pago). */
  parcial: boolean;
  /** og:title o <h1> de la página, por si no hay título de Google News. */
  tituloPagina: string;
}

/**
 * Límite fijo de la API de Telegram: 4096 caracteres por mensaje (no se
 * puede ampliar). Las etiquetas <pre> no cuentan; solo el texto visible.
 * Solo si la nota excede este límite se envía en varios mensajes.
 */
const MAX_CARACTERES_TELEGRAM = 4096;

const AVISO_SIN_TEXTO =
  '• [No fue posible recuperar el texto de la nota desde el sitio del medio.]';
const AVISO_MURO_DE_PAGO =
  '• [El medio restringe el acceso a la nota (muro de pago); no fue posible recuperar su texto.]';
const AVISO_PARCIAL =
  '• [El medio restringe el acceso al resto de la nota; solo se recuperó el texto público.]';

const decoder = new GoogleDecoder();

function limpiar(texto: string): string {
  return texto
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizarEspacios(texto: string): string {
  return texto.replace(/\s+/g, ' ').trim();
}

/** Minúsculas y sin acentos, para comparar sin distinguir mayúsculas ni acentos. */
function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

/** Regla de negritas del protocolo: el texto contiene "Pemex" o "Petróleos Mexicanos". */
export function mencionaPemex(texto: string): boolean {
  const t = normalizar(texto);
  return t.includes('pemex') || t.includes('petroleos mexicanos');
}

async function resolverURL(googleUrl: string, logger: Logger): Promise<string | null> {
  if (!googleUrl.includes('news.google.com')) return googleUrl;
  try {
    const result = await decoder.decode(googleUrl);
    if (result.status && result.decoded_url) return result.decoded_url;
    logger.warn('Decoder no resolvió la URL: ' + googleUrl);
  } catch (e) {
    logger.warn('Decoder falló: ' + (e instanceof Error ? e.message : String(e)));
  }
  return null;
}

const SELECTORES_CUERPO = [
  '[itemprop="articleBody"]',
  '.entry-content',
  '[class*="article-body"]',
  '[class*="articleBody"]',
  '[class*="ArticleBody"]',
  '[class*="article-content"]',
  '[class*="article__content"]',
  '[class*="nota-contenido"]',
  '[class*="news-body"]',
  '[class*="post-content"]',
  '[class*="td-post-content"]',
  '.nota',
  '.content',
  'article',
  'main',
];

const SELECTORES_BAJADA = [
  '[class*="bajada"]',
  '[class*="sumario"]',
  '[class*="subtitulo"]',
  '[class*="subtitle"]',
  '[class*="entradilla"]',
  '[class*="dek"]',
  '[class*="excerpt"]',
  '[class*="lead"]',
];

export async function extraerNota(url: string, logger?: Logger): Promise<NotaExtraida> {
  const vacia: NotaExtraida = { bloques: [], parcial: false, tituloPagina: '' };

  try {
    const { data } = await axios.get(url, {
      timeout: 15000,
      maxRedirects: 5,
      responseType: 'text',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'es-MX,es;q=0.9,en;q=0.8',
      },
      validateStatus: status => status >= 200 && status < 400,
    });

    const $ = cheerio.load(data);

    const tituloPagina = normalizarEspacios(
      $('meta[property="og:title"]').attr('content') || $('h1').first().text() || '',
    );

    /*
     * JSON-LD: cuerpo completo (respaldo) y bandera de muro de pago.
     */
    const cuerposJsonLd: string[] = [];
    let parcial = false;

    $('script[type="application/ld+json"]').each((_, el) => {
      try {
        const parsed = JSON.parse($(el).contents().text().trim());
        const raiz = Array.isArray(parsed) ? parsed : [parsed];
        const items = raiz.flatMap(i =>
          i && Array.isArray(i['@graph']) ? [i, ...i['@graph']] : [i],
        );
        for (const item of items) {
          if (!item || typeof item !== 'object') continue;
          if (typeof item.articleBody === 'string' && item.articleBody.length > 300) {
            cuerposJsonLd.push(item.articleBody);
          }
          const libre = item.isAccessibleForFree;
          if (libre === false || String(libre).toLowerCase() === 'false') {
            parcial = true;
          }
        }
      } catch {
        // JSON-LD inválido: seguimos con el HTML.
      }
    });

    /*
     * Bajada: se busca antes de limpiar el DOM porque suele vivir en el
     * <header> de la nota.
     */
    let bajada = '';
    for (const selector of SELECTORES_BAJADA) {
      const texto = normalizarEspacios($(selector).first().text());
      if (texto.length >= 40 && texto.length <= 600) {
        bajada = texto;
        break;
      }
    }

    $(
      'script, style, nav, header, footer, aside, noscript, iframe, form, figcaption, ' +
        '.advertisement, .ads, .social, .share, .related, .recommended, ' +
        '[class*="related"], [class*="newsletter"], [class*="comments"]',
    ).remove();

    /*
     * Elegimos el contenedor con más texto en párrafos.
     */
    let mejor: ReturnType<typeof $> | null = null;
    let mejorPuntaje = 0;

    for (const selector of SELECTORES_CUERPO) {
      $(selector).each((_, el) => {
        const puntaje = $(el)
          .find('p')
          .map((__, p) => normalizarEspacios($(p).text()))
          .get()
          .filter((t: string) => t.length >= 40)
          .reduce((suma: number, t: string) => suma + t.length, 0);
        if (puntaje > mejorPuntaje) {
          mejorPuntaje = puntaje;
          mejor = $(el);
        }
      });
    }

    /*
     * Respaldo genérico: si ningún selector conocido encontró el cuerpo,
     * usamos el elemento que contiene directamente más texto en párrafos.
     */
    if (mejorPuntaje < 300) {
      const puntajes = new Map<any, number>();
      $('p').each((_, p) => {
        const largo = normalizarEspacios($(p).text()).length;
        if (largo < 40 || !p.parent) return;
        puntajes.set(p.parent, (puntajes.get(p.parent) ?? 0) + largo);
      });
      for (const [padre, puntaje] of puntajes) {
        if (puntaje > mejorPuntaje) {
          mejorPuntaje = puntaje;
          mejor = $(padre);
        }
      }
    }

    let bloques: string[] = [];

    if (mejor) {
      bloques = (mejor as ReturnType<typeof $>)
        .find('p, h2, h3')
        .map((_, el) => {
          const texto = normalizarEspacios($(el).text());
          const esSubtitulo = !$(el).is('p');
          if (!texto) return null;
          if (esSubtitulo && texto.length > 200) return null;
          return texto;
        })
        .get()
        .filter((t: string | null): t is string => !!t);
    }

    const parrafosLargos = bloques.filter(t => t.length >= 40).length;

    if (parrafosLargos < 2 && cuerposJsonLd.length > 0) {
      bloques = cuerposJsonLd[0]
        .split(/\n+/)
        .map(normalizarEspacios)
        .filter(t => t.length > 0);
    }

    if (bajada && !bloques.some(b => b.includes(bajada) || bajada.includes(b))) {
      bloques.unshift(bajada);
    }

    bloques = [...new Set(bloques)].slice(0, 150);

    logger?.log(`EXTRACTOR: ${bloques.length} bloques${parcial ? ' (muro de pago)' : ''}`);

    return { bloques, parcial, tituloPagina };
  } catch (error) {
    logger?.warn('Extractor falló: ' + (error instanceof Error ? error.message : String(error)));
    return vacia;
  }
}

/** Párrafos y subtítulos de un fragmento HTML (texto completo de un feed RSS). */
export function bloquesDeHtml(html: string): string[] {
  const $ = cheerio.load(html);
  $('script, style, iframe, figure, figcaption').remove();
  const bloques = $('p, h2, h3, h4')
    .map((_, el) => normalizarEspacios($(el).text()))
    .get()
    .filter((t: string) => t.length > 0);
  return [...new Set(bloques)].slice(0, 150);
}

/** Arma el texto final en formato WhatsApp, según el protocolo. */
export function formatearWhatsApp(
  semaforo: string,
  titulo: string,
  medio: string,
  parrafos: string[],
  parcial: boolean,
  url: string,
): string {
  const cuerpo = parrafos.map(p => (mencionaPemex(p) ? `• *${p}*` : `• ${p}`));
  if (cuerpo.length === 0) cuerpo.push(parcial ? AVISO_MURO_DE_PAGO : AVISO_SIN_TEXTO);
  else if (parcial) cuerpo.push(AVISO_PARCIAL);

  return [`${semaforo} *${titulo} | ${medio} | Digital*`, ...cuerpo, url].join('\n');
}

function escaparTelegramHtml(texto: string): string {
  return texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * Divide el texto en partes que quepan en un mensaje de Telegram,
 * cortando solo entre párrafos (o dentro de uno si él solo excede el límite).
 */
export function partirMensaje(texto: string, max = MAX_CARACTERES_TELEGRAM): string[] {
  const partes: string[] = [];
  let actual = '';

  for (const linea of texto.split('\n')) {
    const trozos: string[] = [];
    for (let i = 0; i < linea.length; i += max) trozos.push(linea.slice(i, i + max));
    if (trozos.length === 0) trozos.push('');

    for (const trozo of trozos) {
      const candidato = actual ? actual + '\n' + trozo : trozo;
      if (candidato.length > max && actual) {
        partes.push(actual);
        actual = trozo;
      } else {
        actual = candidato;
      }
    }
  }
  if (actual) partes.push(actual);
  return partes;
}

export type NotaLeida =
  | { estado: 'leida'; urlReal: string; medio: Medio; nota: NotaExtraida; titulo: string }
  | { estado: 'descartada' | 'error'; motivo: string };

/**
 * Pasos deterministas previos a Claude: resolver la URL, confirmar que el
 * medio está en cobertura, extraer el texto y exigir al menos un término ancla.
 */
export async function leerNota(noticia: Noticia, logger: Logger): Promise<NotaLeida> {
  const urlReal = await resolverURL(noticia.url, logger);
  if (!urlReal) return { estado: 'error', motivo: 'No se pudo resolver la URL de Google News' };

  const medio = medioPorUrl(urlReal);
  if (!medio) return { estado: 'descartada', motivo: `Fuera de cobertura: ${urlReal}` };

  const nota = await extraerNota(urlReal, logger);

  // Si el sitio no dejó leer la nota pero su feed trae el texto completo, usamos el feed.
  if (nota.bloques.filter(b => b.length >= 40).length < 2 && noticia.contenidoHtml) {
    const delFeed = bloquesDeHtml(noticia.contenidoHtml);
    if (delFeed.length > 0) {
      logger.log(`EXTRACTOR: ${delFeed.length} bloques tomados del feed del medio`);
      nota.bloques = delFeed;
    }
  }
  // Algunos medios publican en Google News una ruta ("/noticia/...") en vez del titular.
  const tituloRss = limpiar(noticia.titulo);
  const titulo = tituloRss && !/^(\/|https?:)/.test(tituloRss) ? tituloRss : nota.tituloPagina;
  if (!titulo) return { estado: 'descartada', motivo: `Sin título: ${urlReal}` };

  if (!pasaFiltroPalabrasClave(titulo + '\n' + noticia.resumen, nota.bloques.join('\n'))) {
    return { estado: 'descartada', motivo: `Sin palabras clave en el texto: ${titulo}` };
  }

  return { estado: 'leida', urlReal, medio, nota, titulo };
}

const SYSTEM_PROMPT = `PROTOCOLO DE MONITOREO REGIONAL Y NACIONAL DE PEMEX

Recibirás una nota publicada por un medio de Nuevo León, Coahuila, Chihuahua, Durango, San Luis Potosí, Zacatecas o Aguascalientes, dividida en bloques numerados extraídos literalmente de la página. Debes devolver tres cosas: si la nota es relevante, su semáforo y los IDs de los bloques que forman la nota.

1. RELEVANCIA

La nota es relevante SOLO si su tema central (de lo que trata la nota, no un efecto secundario o una mención dentro de otro tema) es alguno de estos:
- Pemex o Petróleos Mexicanos: instalaciones, operaciones, directivos (Juan Carlos Carpio Fragoso, director general), trabajadores, sindicato petrolero, jubilados, prestaciones, contrato colectivo, proveedores, pagos, deuda, inversión, pérdidas, producción o refinación.
- La Refinería Cadereyta, TADs, centros de distribución, ductos, poliductos, gasoductos, oleoductos o estaciones de bombeo, y sus incidentes o impactos: fugas, derrames, incendios, explosiones, conatos, accidentes, siniestros, contaminación, emisiones, azufre, H2S, olores, evacuaciones, protección civil, riesgos, lesionados o fallecidos.
- Combustibles e hidrocarburos: gasolina, diésel, turbosina, combustóleo, gas LP; huachicol, tomas clandestinas, robo de combustible, hidrocarburo ilícito; pipas, autotanques, carrotanques o transporte por ducto.
- Política energética: SENER, soberanía energética, reforma energética, fracking, política petrolera.
- Calidad del aire, emisiones industriales, inventario de emisiones y partículas contaminantes (PM2.5, PM10) en las entidades de cobertura, incluidos los posicionamientos del gobernador Samuel García o de Raúl Lozano, secretario de Medio Ambiente de Nuevo León.

No es relevante si esos términos aparecen solo de paso o como consecuencia de otro tema. Ejemplos NO relevantes:
- Paros de transportistas, bloqueos carreteros o inseguridad que "podrían afectar el abasto de combustibles" (el tema central es el transporte o la seguridad).
- Una gasolinera como referencia de ubicación en una nota policiaca.
- Precios internacionales del petróleo o noticias petroleras de otros países sin relación directa con Pemex o México.
- Notas de otro tema que mencionan a Pemex o los combustibles en una sola frase.
En caso de duda, la nota NO es relevante.

Palabras clave del protocolo, como referencia: ${PALABRAS_CONTEXTO.join(', ')}.

2. SEMÁFORO (impacto de la nota para Pemex, su reputación o sus operaciones; no el tono general de la noticia)

🟢 Positiva: avances, inversiones, logros, mejoras, beneficios, acuerdos favorables o resultados positivos.
🟡 Neutral: principalmente informativa, sin valoración claramente favorable o desfavorable.
🔴 Negativa: accidentes, fugas, derrames, incendios, fallas, deudas, pérdidas, sanciones, denuncias, irregularidades, problemas financieros, deterioro operativo, contaminación, críticas o riesgos.
Si la nota es relevante pero no atribuye nada a Pemex (p. ej. un robo de combustible a un particular o una política del gobierno sin efecto directo en Pemex), usa 🟡.

3. BLOQUES DE LA NOTA

Devuelve en "parrafos" los IDs de TODOS los bloques que forman parte de la nota, de principio a fin y en su orden original: la bajada (resumen bajo el título de ESTA nota), todos los párrafos informativos y los subtítulos internos que organicen el contenido. No es un resumen ni una selección: si un párrafo es parte de la nota, va incluido.

Excluye únicamente lo que no pertenece al artículo: menús, publicidad, botones, enlaces o notas relacionadas ("Lee también", "Te puede interesar"), invitaciones a redes sociales o boletines, créditos de autor, fechas, pies de foto, avisos legales y textos de otras notas.

No escribas ni modifiques texto: el sistema copiará literalmente los bloques cuyos IDs devuelvas.

4. MOTIVO

En "motivo" explica en una frase breve por qué la nota es o no relevante.`;

@Injectable()
export class AlertsService {
  private readonly logger = new Logger(AlertsService.name);
  private readonly botToken = process.env.TELEGRAM_BOT_TOKEN;
  private readonly chatId = process.env.TELEGRAM_CHAT_ID;
  private readonly anthropic = new Anthropic();
  private ultimoAviso = 0;

  /**
   * Aviso al chat cuando el sistema no puede operar (p. ej. sin créditos de
   * Claude). Como máximo uno cada 6 horas para no saturar el chat.
   */
  async avisarFalla(motivo: string): Promise<void> {
    if (Date.now() - this.ultimoAviso < 6 * 60 * 60 * 1000) return;
    this.ultimoAviso = Date.now();
    try {
      await axios.post(`https://api.telegram.org/bot${this.botToken}/sendMessage`, {
        chat_id: this.chatId,
        text: `⚠️ RADAR detenido: las notas no se están procesando.\n${motivo.substring(0, 300)}`,
        disable_web_page_preview: true,
      });
    } catch (error) {
      this.logger.error('No se pudo enviar el aviso de falla: ' + (error instanceof Error ? error.message : String(error)));
    }
  }

  private async clasificar(titulo: string, medio: Medio, url: string, bloques: string[], resumen: string) {
    const contenido =
      bloques.length > 0
        ? 'BLOQUES EXTRAÍDOS DE LA PÁGINA:\n\n' + bloques.map((t, i) => `[${i}] ${t}`).join('\n')
        : 'No se pudo extraer el texto de la página. Resumen de Google News (no devuelvas IDs):\n' +
          (resumen || '(sin resumen)');

    const response = await this.anthropic.messages.parse({
      model: 'claude-haiku-4-5',
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: `TÍTULO:\n${titulo}\n\nMEDIO:\n${medio.nombre} (${medio.estado})\n\nURL:\n${url}\n\n${contenido}`,
        },
      ],
      output_config: { format: zodOutputFormat(ClasificacionSchema) },
    });

    return response.parsed_output;
  }

  /** Lee, clasifica y formatea una nota, sin enviarla. */
  async prepararAlerta(noticia: Noticia, leida?: NotaLeida): Promise<AlertaPreparada> {
    const lectura = leida ?? (await leerNota(noticia, this.logger));
    if (lectura.estado !== 'leida') return lectura;
    const { urlReal, medio, nota, titulo } = lectura;

    let clasificacion: z.infer<typeof ClasificacionSchema> | null;
    try {
      clasificacion = await this.clasificar(titulo, medio, urlReal, nota.bloques, limpiar(noticia.resumen || ''));
    } catch (error) {
      let motivo: string;
      if (error instanceof Anthropic.RateLimitError) motivo = 'Claude rate limit alcanzado: ' + error.message;
      else if (error instanceof Anthropic.AuthenticationError) motivo = 'Claude API key inválida: ' + error.message;
      else if (error instanceof Anthropic.APIError) motivo = `Error Claude (${error.status}): ` + error.message;
      else motivo = 'Error Claude: ' + (error instanceof Error ? error.message : String(error));

      // Sin créditos o sin key válida, ninguna nota va a salir: avisar al chat.
      const critico =
        error instanceof Anthropic.AuthenticationError ||
        error instanceof Anthropic.PermissionDeniedError ||
        (error instanceof Anthropic.APIError && /credit|billing|balance/i.test(error.message));
      if (critico) await this.avisarFalla(motivo);

      return { estado: 'error', motivo };
    }

    if (!clasificacion) return { estado: 'error', motivo: 'Claude devolvió una estructura inválida' };

    this.logger.log(
      `CLAUDE: relevante=${clasificacion.relevante} ${clasificacion.semaforo} ` +
        `bloques=${clasificacion.parrafos.length}/${nota.bloques.length} | ${clasificacion.motivo}`,
    );

    if (!clasificacion.relevante) {
      return { estado: 'descartada', motivo: `No relevante (${clasificacion.motivo}): ${titulo}` };
    }

    const ids = [...new Set(clasificacion.parrafos)].sort((a, b) => a - b);
    if (nota.bloques.length > 0 && ids.length === 0) {
      return { estado: 'error', motivo: 'Claude no seleccionó ningún bloque de una nota relevante' };
    }
    if (ids.some(i => i < 0 || i >= nota.bloques.length)) {
      return { estado: 'error', motivo: `Claude devolvió IDs fuera de rango: ${JSON.stringify(ids)}` };
    }

    /*
     * Claude solo eligió IDs: el texto sale literal del extractor.
     */
    const parrafos = ids.map(i => nota.bloques[i]);

    const mensaje = formatearWhatsApp(
      clasificacion.semaforo,
      titulo,
      medio.nombre,
      parrafos,
      nota.parcial,
      urlReal,
    );

    return { estado: 'lista', mensaje, titulo, medio };
  }

  /** Envía el texto como bloque de código (para copiar los asteriscos a WhatsApp). */
  async enviarTelegram(mensaje: string): Promise<boolean> {
    try {
      for (const parte of partirMensaje(mensaje)) {
        await axios.post(`https://api.telegram.org/bot${this.botToken}/sendMessage`, {
          chat_id: this.chatId,
          text: `<pre>${escaparTelegramHtml(parte)}</pre>`,
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        });
        await new Promise(r => setTimeout(r, 1000));
      }
      return true;
    } catch (error) {
      this.logger.error('Error Telegram: ' + (error instanceof Error ? error.message : String(error)));
      return false;
    }
  }

  async enviarAlerta(noticia: Noticia): Promise<ResultadoAlerta> {
    const alerta = await this.prepararAlerta(noticia);

    if (alerta.estado !== 'lista') {
      const log = alerta.estado === 'error' ? this.logger.error : this.logger.log;
      log.call(this.logger, `Alerta ${alerta.estado}: ${alerta.motivo}`);
      return alerta.estado;
    }

    this.logger.log('===== MENSAJE FINAL =====\n' + alerta.mensaje + '\n===== FIN MENSAJE FINAL =====');

    if (!(await this.enviarTelegram(alerta.mensaje))) return 'error';

    this.logger.log(`Alerta enviada: ${alerta.medio.nombre} | ${alerta.titulo.substring(0, 60)}`);
    return 'enviada';
  }

  async enviarResumen(noticias: Noticia[], query: string): Promise<void> {
    const texto =
      `MONITOREO: "${query}"\n${noticias.length} noticias encontradas\n\n` +
      noticias
        .slice(0, 5)
        .map((n, i) => `${i + 1}. ${limpiar(n.titulo.substring(0, 80))}\n   ${limpiar(n.fuente)}\n   ${n.url}`)
        .join('\n\n');
    try {
      await axios.post(`https://api.telegram.org/bot${this.botToken}/sendMessage`, {
        chat_id: this.chatId,
        text: texto,
        disable_web_page_preview: true,
      });
    } catch (error) {
      this.logger.error('Error resumen Telegram: ' + (error instanceof Error ? error.message : String(error)));
    }
  }
}
