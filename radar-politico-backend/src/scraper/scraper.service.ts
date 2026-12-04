import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import * as xml2js from 'xml2js';

export interface Noticia {
  titulo: string;
  url: string;
  fuente: string;
  /** URL de portada del medio según Google News (<source url="...">). */
  fuenteUrl: string;
  fecha: string;
  resumen: string;
  /** Texto completo en HTML, cuando viene del feed RSS del medio (content:encoded). */
  contenidoHtml?: string;
}

/** Google News devuelve como máximo 100 resultados por consulta. */
export const MAX_RESULTADOS_GOOGLE = 100;

function escapeRegex(texto: string): string {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Google News RSS agrega " - <Fuente>" al final del <title>; no forma
 * parte del titular real de la nota, así que lo removemos.
 */
function quitarSufijoFuente(titulo: string, fuente: string): string {
  if (!fuente) return titulo;
  const sufijo = new RegExp(`\\s*-\\s*${escapeRegex(fuente)}\\s*$`, 'i');
  return titulo.replace(sufijo, '').trim();
}

@Injectable()
export class ScraperService {
  private readonly logger = new Logger(ScraperService.name);

  /**
   * Devuelve todos los resultados de la consulta, o `null` si Google News
   * falló (para distinguir "sin resultados" de "error").
   */
  async scrapearGoogleNews(query: string): Promise<Noticia[] | null> {
    const url =
      'https://news.google.com/rss/search?q=' +
      encodeURIComponent(query) +
      '&hl=es-419&gl=MX&ceid=MX:es-419';

    try {
      const { data } = await axios.get(url, {
        timeout: 15000,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36 Edg/126.0.0.0',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'es-MX,es;q=0.9',
          'Cache-Control': 'no-cache',
        },
      });

      const parsed = await xml2js.parseStringPromise(data);
      const items = parsed?.rss?.channel?.[0]?.item || [];

      return items.map((item: any): Noticia => {
        const tituloCrudo = item.title?.[0] || '';
        const fuente = item.source?.[0]?._ || item.source?.[0] || 'Desconocida';
        return {
          titulo: quitarSufijoFuente(tituloCrudo, fuente),
          url: item.link?.[0] || '',
          fuente,
          fuenteUrl: item.source?.[0]?.$?.url || '',
          fecha: item.pubDate?.[0] || new Date().toISOString(),
          resumen: item.description?.[0]?.replace(/<[^>]*>/g, '') || '',
        };
      });
    } catch (error) {
      this.logger.error(
        'Error scrapeando Google News: ' +
          (error instanceof Error ? error.message : String(error)),
      );
      return null;
    }
  }
}
