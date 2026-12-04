/**
 * Cobertura del "Protocolo de monitoreo regional y nacional de Pemex":
 * solo medios ubicados en Nuevo León, Coahuila, Chihuahua, Durango,
 * San Luis Potosí, Zacatecas y Aguascalientes.
 *
 * Cada dominio fue verificado contra Google News (dic-2026). Los medios del
 * protocolo sin presencia identificable en Google News quedan fuera de esta
 * lista (ver MEDIOS_SIN_DOMINIO); agregarlos aquí cuando se conozca su sitio.
 *
 * `ruta` se usa cuando varios medios comparten dominio (Organización
 * Editorial Mexicana publica todos sus "El Sol de ..." bajo oem.com.mx).
 */
export interface Medio {
  nombre: string;
  estado: string;
  dominio: string;
  ruta?: string;
  /** RSS o sitemap de noticias del propio medio (verificado dic-2026). */
  feed?: string;
  tipoFeed?: 'rss' | 'sitemap';
  /**
   * El feed trae el texto completo de cada nota. Si no (o no hay feed),
   * el medio también se busca en Google News por palabra clave, porque la
   * palabra puede estar solo en el cuerpo de la nota.
   */
  textoCompleto?: boolean;
}

export const MEDIOS_REGIONALES: Medio[] = [
  // Aguascalientes
  { nombre: 'El Clarinete', estado: 'Aguascalientes', dominio: 'elclarinete.com.mx' },
  { nombre: 'El Heraldo de Aguascalientes', estado: 'Aguascalientes', dominio: 'heraldo.mx' },
  { nombre: 'El Sol del Centro', estado: 'Aguascalientes', dominio: 'oem.com.mx', ruta: '/elsoldelcentro', feed: 'https://oem.com.mx/elsoldelcentro/rss' },
  { nombre: 'Hidrocálido', estado: 'Aguascalientes', dominio: 'hidrocalidodigital.com', feed: 'https://www.hidrocalidodigital.com/feed/', textoCompleto: true },
  { nombre: 'La Jornada Aguascalientes', estado: 'Aguascalientes', dominio: 'lja.mx' },
  { nombre: 'Página 24', estado: 'Aguascalientes', dominio: 'pagina24.com.mx', feed: 'https://pagina24.com.mx/feed/', textoCompleto: true },
  { nombre: 'Palestra Aguascalientes', estado: 'Aguascalientes', dominio: 'palestraaguascalientes.com', feed: 'https://palestraaguascalientes.com/feed/', textoCompleto: true },

  // Chihuahua
  { nombre: 'Al Contacto', estado: 'Chihuahua', dominio: 'alcontacto.com.mx', feed: 'https://www.alcontacto.com.mx/feed/', textoCompleto: true },
  { nombre: 'El Ágora', estado: 'Chihuahua', dominio: 'elagora.com.mx', feed: 'https://www.elagora.com.mx/spip.php?page=newsmap.xml', tipoFeed: 'sitemap' },
  { nombre: 'El Diario de Chihuahua', estado: 'Chihuahua', dominio: 'eldiariodechihuahua.mx', feed: 'https://www.eldiariodechihuahua.mx/rss/feed.xml', textoCompleto: true },
  { nombre: 'El Heraldo de Chihuahua', estado: 'Chihuahua', dominio: 'oem.com.mx', ruta: '/elheraldodechihuahua', feed: 'https://oem.com.mx/elheraldodechihuahua/rss' },
  { nombre: 'El Pueblo', estado: 'Chihuahua', dominio: 'elpueblo.com', feed: 'https://elpueblo.com/rss/feed.xml', textoCompleto: true },
  { nombre: 'El Vocero Digital', estado: 'Chihuahua', dominio: 'elvocerodigital.com', feed: 'https://elvocerodigital.com/index.xml' },
  { nombre: 'Entre Líneas', estado: 'Chihuahua', dominio: 'entrelineas.com.mx', feed: 'https://entrelineas.com.mx/feed/', textoCompleto: true },
  { nombre: 'La Crónica de Chihuahua', estado: 'Chihuahua', dominio: 'cronicadechihuahua.com', feed: 'https://cronicadechihuahua.com/spip.php?page=backend' },
  { nombre: 'La Opción', estado: 'Chihuahua', dominio: 'laopcion.com.mx', feed: 'https://laopcion.com.mx/rss/feed.xml', textoCompleto: true },
  { nombre: 'La Parada Digital', estado: 'Chihuahua', dominio: 'laparadadigital.com', feed: 'https://laparadadigital.com/feed/', textoCompleto: true },
  { nombre: 'Pausa', estado: 'Chihuahua', dominio: 'pausa.mx', feed: 'https://pausa.mx/feed/', textoCompleto: true },
  { nombre: 'Segundo a Segundo', estado: 'Chihuahua', dominio: 'segundoasegundo.com', feed: 'https://segundoasegundo.com/feed/', textoCompleto: true },
  { nombre: 'Tiempo', estado: 'Chihuahua', dominio: 'tiempo.com.mx' },
  { nombre: 'El Diario de Delicias', estado: 'Chihuahua', dominio: 'eldiariodedelicias.mx', feed: 'https://eldiariodedelicias.mx/rss/feed.xml', textoCompleto: true },
  { nombre: 'Canal 44', estado: 'Chihuahua', dominio: 'canal44.com', feed: 'https://canal44.com/feed/', textoCompleto: true },
  { nombre: 'El Diario', estado: 'Chihuahua', dominio: 'diario.mx', feed: 'https://diario.mx/rss/feed.xml', textoCompleto: true },
  { nombre: 'El Fronterizo', estado: 'Chihuahua', dominio: 'elfronterizo.com.mx' },
  { nombre: 'Frontenet', estado: 'Chihuahua', dominio: 'frontenet.com', feed: 'https://frontenet.com/rss/feed.xml', textoCompleto: true },
  { nombre: 'Juárez Noticias', estado: 'Chihuahua', dominio: 'juareznoticias.com', feed: 'https://juareznoticias.com/feed/', textoCompleto: true },
  { nombre: 'La Polaka', estado: 'Chihuahua', dominio: 'lapolaka.com' },
  { nombre: 'Net Noticias', estado: 'Chihuahua', dominio: 'netnoticias.mx', feed: 'https://netnoticias.mx/sitemap-news.xml', tipoFeed: 'sitemap' },
  { nombre: 'Norte de Ciudad Juárez', estado: 'Chihuahua', dominio: 'nortedigital.mx', feed: 'https://nortedigital.mx/feed/', textoCompleto: true },
  { nombre: 'Puente Libre', estado: 'Chihuahua', dominio: 'puentelibre.mx' },
  { nombre: 'Vivir en Juárez', estado: 'Chihuahua', dominio: 'vivirenjuarez.com', feed: 'https://vivirenjuarez.com/feed/', textoCompleto: true },
  { nombre: 'El Monitor', estado: 'Chihuahua', dominio: 'elmonitorparral.com' },
  { nombre: 'El Sol de Parral', estado: 'Chihuahua', dominio: 'oem.com.mx', ruta: '/elsoldeparral', feed: 'https://oem.com.mx/elsoldeparral/rss' },
  { nombre: 'Akro Noticias', estado: 'Chihuahua', dominio: 'akronoticias.com', feed: 'https://www.akronoticias.com/feed', textoCompleto: true },

  // Coahuila
  { nombre: 'Zócalo', estado: 'Coahuila', dominio: 'zocalo.com.mx', feed: 'https://zocalo.com.mx/sitemap-news.xml', tipoFeed: 'sitemap' },
  { nombre: 'El Tiempo', estado: 'Coahuila', dominio: 'periodicoeltiempo.mx' },
  { nombre: 'La Carbonífera', estado: 'Coahuila', dominio: 'lacarbonifera.com', feed: 'https://lacarbonifera.com/feed/', textoCompleto: true },
  { nombre: 'El Diario de Coahuila', estado: 'Coahuila', dominio: 'eldiariodecoahuila.com.mx' },
  { nombre: 'El Heraldo de Saltillo', estado: 'Coahuila', dominio: 'elheraldodesaltillo.mx', feed: 'https://elheraldodesaltillo.mx/feed/', textoCompleto: true },
  { nombre: 'Espacio 4', estado: 'Coahuila', dominio: 'espacio4.mx', feed: 'https://espacio4.mx/feed/', textoCompleto: true },
  { nombre: 'Vanguardia', estado: 'Coahuila', dominio: 'vanguardia.com.mx' },
  { nombre: 'El Siglo de Torreón', estado: 'Coahuila', dominio: 'elsiglodetorreon.com.mx' },
  { nombre: 'Extra de la Laguna', estado: 'Coahuila', dominio: 'extradelalaguna.com', feed: 'https://extradelalaguna.com/feed/', textoCompleto: true },
  { nombre: 'El Sol de la Laguna', estado: 'Coahuila', dominio: 'oem.com.mx', ruta: '/elsoldelalaguna', feed: 'https://oem.com.mx/elsoldelalaguna/rss' },

  // Durango
  { nombre: 'Contacto Hoy', estado: 'Durango', dominio: 'contactohoy.com.mx', feed: 'https://contactohoy.com.mx/feed/' },
  { nombre: 'Contexto de Durango', estado: 'Durango', dominio: 'contextodedurango.com.mx', feed: 'https://contextodedurango.com.mx/feed/', textoCompleto: true },
  { nombre: 'Durango al Día', estado: 'Durango', dominio: 'durangoaldia.com' },
  { nombre: 'El Siglo de Durango', estado: 'Durango', dominio: 'elsiglodedurango.com.mx', feed: 'https://www.elsiglodedurango.com.mx/sitemapNews.xml', tipoFeed: 'sitemap' },
  { nombre: 'El Sol de Durango', estado: 'Durango', dominio: 'oem.com.mx', ruta: '/elsoldedurango', feed: 'https://oem.com.mx/elsoldedurango/rss' },
  { nombre: 'La Voz de Durango', estado: 'Durango', dominio: 'lavozdedurango.com' },

  // Zacatecas
  { nombre: 'NTR Zacatecas', estado: 'Zacatecas', dominio: 'ntrzacatecas.com' },
  { nombre: 'El Sol de Zacatecas', estado: 'Zacatecas', dominio: 'oem.com.mx', ruta: '/elsoldezacatecas', feed: 'https://oem.com.mx/elsoldezacatecas/rss' },
  { nombre: 'Express Zacatecas', estado: 'Zacatecas', dominio: 'expresszacatecas.com' },
  { nombre: 'Imagen', estado: 'Zacatecas', dominio: 'imagenzac.com.mx', feed: 'https://imagenzac.com.mx/sitemap/news-sitemap/sitemap.xml', tipoFeed: 'sitemap' },
  { nombre: 'La Jornada Zacatecas', estado: 'Zacatecas', dominio: 'ljz.mx' },
  { nombre: 'Página 24 Zacatecas', estado: 'Zacatecas', dominio: 'pagina24zacatecas.com.mx', feed: 'https://www.p24.com.mx/index.xml' },

  // San Luis Potosí
  { nombre: 'Pulso', estado: 'San Luis Potosí', dominio: 'pulsoslp.com.mx' },
  { nombre: 'ANSL', estado: 'San Luis Potosí', dominio: 'agenciasanluis.com', feed: 'https://agenciasanluis.com/feed/', textoCompleto: true },
  { nombre: 'Plano Informativo', estado: 'San Luis Potosí', dominio: 'planoinformativo.com' },
  { nombre: 'El Sol de San Luis', estado: 'San Luis Potosí', dominio: 'oem.com.mx', ruta: '/elsoldesanluis', feed: 'https://oem.com.mx/elsoldesanluis/rss' },
  { nombre: 'Código San Luis', estado: 'San Luis Potosí', dominio: 'codigosanluis.com', feed: 'https://codigosanluis.com/feed/', textoCompleto: true },
  { nombre: 'La Jornada San Luis', estado: 'San Luis Potosí', dominio: 'lajornadasanluis.com.mx', feed: 'https://lajornadasanluis.com.mx/feed/' },
  { nombre: 'San Luis Hoy', estado: 'San Luis Potosí', dominio: 'sanluishoy.com.mx', feed: 'https://sanluishoy.com.mx/feed/', textoCompleto: true },
  { nombre: 'El Heraldo', estado: 'San Luis Potosí', dominio: 'elheraldoslp.com.mx', feed: 'https://elheraldoslp.com.mx/new/feed/', textoCompleto: true },
  { nombre: 'La Roja', estado: 'San Luis Potosí', dominio: 'laroja.com.mx', feed: 'https://laroja.com.mx/feed/', textoCompleto: true },
  { nombre: 'Exprés', estado: 'San Luis Potosí', dominio: 'elexpres.com' },
  { nombre: 'Agencia de Noticias SLP', estado: 'San Luis Potosí', dominio: 'agenciadenoticiasslp.com', feed: 'https://agenciadenoticiasslp.com/feed/', textoCompleto: true },
  { nombre: 'Momento', estado: 'San Luis Potosí', dominio: 'periodicoelmomento.com', feed: 'https://periodicoelmomento.com/feed/', textoCompleto: true },
  { nombre: 'Noticias San Luis', estado: 'San Luis Potosí', dominio: 'noticias-sanluis.com', feed: 'https://www.noticias-sanluis.com/feed/', textoCompleto: true },
  { nombre: 'La Voz de San Luis', estado: 'San Luis Potosí', dominio: 'lavozdesanluis.com.mx', feed: 'https://lavozdesanluis.com.mx/feed/', textoCompleto: true },
  { nombre: 'Kriptón', estado: 'San Luis Potosí', dominio: 'kripton.mx', feed: 'https://kripton.mx/feed/', textoCompleto: true },
  { nombre: 'Zunoticia', estado: 'San Luis Potosí', dominio: 'zunoticia.com' },
  { nombre: 'Huasteca Hoy', estado: 'San Luis Potosí', dominio: 'huastecahoy.com.mx', feed: 'https://huastecahoy.com.mx/feed/', textoCompleto: true },
  { nombre: 'El Mañana', estado: 'San Luis Potosí', dominio: 'elmananadevalles.com.mx' },
  { nombre: 'Región Valles', estado: 'San Luis Potosí', dominio: 'regionvalles.com', feed: 'https://regionvalles.com/feed/', textoCompleto: true },
  { nombre: 'Amanecer Huasteco', estado: 'San Luis Potosí', dominio: 'amanecerhuasteco.com', feed: 'https://amanecerhuasteco.com/portal/feed/', textoCompleto: true },
  { nombre: 'Emsavalles', estado: 'San Luis Potosí', dominio: 'emsavalles.com' },
  { nombre: 'Libre', estado: 'San Luis Potosí', dominio: 'libreportaldenoticias.com', feed: 'https://libreportaldenoticias.com/feed/', textoCompleto: true },
  { nombre: 'Ogarrio.com', estado: 'San Luis Potosí', dominio: 'ogarrio.com', feed: 'https://ogarrio.com/feed/', textoCompleto: true },
  { nombre: 'El Imparcial', estado: 'San Luis Potosí', dominio: 'imparcialenlinea.com.mx', feed: 'https://imparcialenlinea.com.mx/feed/', textoCompleto: true },
  { nombre: 'La Razón del Altiplano', estado: 'San Luis Potosí', dominio: 'larazondelaltiplano.com.mx', feed: 'https://www.larazondelaltiplano.com.mx/feed/', textoCompleto: true },
  { nombre: 'Arco Informativo', estado: 'San Luis Potosí', dominio: 'arcoinformativo.com', feed: 'https://arcoinformativo.com/feed/', textoCompleto: true },
  { nombre: 'Mi Ríoverde', estado: 'San Luis Potosí', dominio: 'mirioverde.com' },

  // Nuevo León
  { nombre: 'El Norte', estado: 'Nuevo León', dominio: 'elnorte.com', feed: 'https://elnorte.com/rss/portada.xml' },
  { nombre: 'ABC Noticias', estado: 'Nuevo León', dominio: 'abcnoticias.mx', feed: 'https://abcnoticias.mx/feeds/rss', textoCompleto: true },
  { nombre: 'INFO7', estado: 'Nuevo León', dominio: 'info7.mx' },
  { nombre: 'El Horizonte', estado: 'Nuevo León', dominio: 'elhorizonte.mx' },
  { nombre: 'El Porvenir', estado: 'Nuevo León', dominio: 'elporvenir.mx', feed: 'https://elporvenir.mx/feedgooglenews/local', textoCompleto: true },
  { nombre: 'Red Crucero', estado: 'Nuevo León', dominio: 'omareli.com', feed: 'https://omareli.com/feed/', textoCompleto: true },
  { nombre: 'La Última Palabra', estado: 'Nuevo León', dominio: 'laultimapalabra.com.mx' },
  { nombre: 'Hora Cero', estado: 'Nuevo León', dominio: 'horacero.com.mx', feed: 'https://horacero.com.mx/feed', textoCompleto: true },
  // Medios nacionales con sede o edición en Monterrey, incluidos porque el
  // protocolo los lista en Nuevo León. Traen también notas nacionales.
  { nombre: 'Milenio', estado: 'Nuevo León', dominio: 'milenio.com', feed: 'https://www.milenio.com/sitemap/sitemap-google-news-index.xml', tipoFeed: 'sitemap' },
  { nombre: 'Multimedios', estado: 'Nuevo León', dominio: 'multimedios.com' },
  { nombre: 'Publimetro', estado: 'Nuevo León', dominio: 'publimetro.com.mx', feed: 'https://www.publimetro.com.mx/arc/outboundfeeds/rss/' },
];

/** Medios del protocolo sin dominio identificable en Google News. */
export const MEDIOS_SIN_DOMINIO = [
  'Aguas Desde la Red', 'El Circo', 'La Grilla', 'Radio BI',
  'Aldama Noticias', 'Impacto (Camargo)', 'Acento Noticias', 'Cambio 16',
  'El Digital (Chihuahua)', 'El Observador', 'Péndulo', 'CDJ', 'El Estatal',
  'El Mexicano', 'El Sendero', 'Hoy', 'Juárez a Diario', 'La Red',
  'Somos Frontera', 'Televisa Juárez', 'XEJ', 'El Observador Noroeste',
  'Red Noroeste', 'El Digital de Parral', 'Vía 57', 'La Prensa de Monclova',
  'La Voz (Monclova)', 'El Factor', 'El Día', 'El Latino', 'El Pionero',
  'El Periódico de Saltillo', 'Canal 10 (Durango)', 'Contra Cara',
  'Vertebración', 'Victoria de Durango', 'Testimonio 13', 'Grupo Plata',
  'Momento (Zacatecas)', 'Zacatecas Hoy', 'El Sur de la Huasteca', 'Metro',
  'Nuevo León en Línea',
];

function normalizarHost(host: string): string {
  return host.toLowerCase().replace(/^www\./, '');
}

function hostCoincide(host: string, dominio: string): boolean {
  const h = normalizarHost(host);
  return h === dominio || h.endsWith('.' + dominio);
}

/** Filtro rápido (antes de resolver la URL real): ¿el host puede pertenecer a la cobertura? */
export function hostEnCobertura(host: string): boolean {
  return MEDIOS_REGIONALES.some(m => hostCoincide(host, m.dominio));
}

/** Filtro definitivo sobre la URL real de la nota. */
export function medioPorUrl(url: string): Medio | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  return (
    MEDIOS_REGIONALES.find(
      m =>
        hostCoincide(parsed.hostname, m.dominio) &&
        (!m.ruta ||
          parsed.pathname === m.ruta ||
          parsed.pathname.startsWith(m.ruta + '/')),
    ) ?? null
  );
}

export function sitioDeBusqueda(m: Medio): string {
  return `site:${m.dominio}${m.ruta ?? ''}`;
}
