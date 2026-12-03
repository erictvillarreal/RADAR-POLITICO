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
}

export const MEDIOS_REGIONALES: Medio[] = [
  // Aguascalientes
  { nombre: 'El Clarinete', estado: 'Aguascalientes', dominio: 'elclarinete.com.mx' },
  { nombre: 'El Heraldo de Aguascalientes', estado: 'Aguascalientes', dominio: 'heraldo.mx' },
  { nombre: 'El Sol del Centro', estado: 'Aguascalientes', dominio: 'oem.com.mx', ruta: '/elsoldelcentro' },
  { nombre: 'Hidrocálido', estado: 'Aguascalientes', dominio: 'hidrocalidodigital.com' },
  { nombre: 'La Jornada Aguascalientes', estado: 'Aguascalientes', dominio: 'lja.mx' },
  { nombre: 'Página 24', estado: 'Aguascalientes', dominio: 'pagina24.com.mx' },
  { nombre: 'Palestra Aguascalientes', estado: 'Aguascalientes', dominio: 'palestraaguascalientes.com' },

  // Chihuahua
  { nombre: 'Al Contacto', estado: 'Chihuahua', dominio: 'alcontacto.com.mx' },
  { nombre: 'El Ágora', estado: 'Chihuahua', dominio: 'elagora.com.mx' },
  { nombre: 'El Diario de Chihuahua', estado: 'Chihuahua', dominio: 'eldiariodechihuahua.mx' },
  { nombre: 'El Heraldo de Chihuahua', estado: 'Chihuahua', dominio: 'oem.com.mx', ruta: '/elheraldodechihuahua' },
  { nombre: 'El Pueblo', estado: 'Chihuahua', dominio: 'elpueblo.com' },
  { nombre: 'El Vocero Digital', estado: 'Chihuahua', dominio: 'elvocerodigital.com' },
  { nombre: 'Entre Líneas', estado: 'Chihuahua', dominio: 'entrelineas.com.mx' },
  { nombre: 'La Crónica de Chihuahua', estado: 'Chihuahua', dominio: 'cronicadechihuahua.com' },
  { nombre: 'La Opción', estado: 'Chihuahua', dominio: 'laopcion.com.mx' },
  { nombre: 'La Parada Digital', estado: 'Chihuahua', dominio: 'laparadadigital.com' },
  { nombre: 'Pausa', estado: 'Chihuahua', dominio: 'pausa.mx' },
  { nombre: 'Segundo a Segundo', estado: 'Chihuahua', dominio: 'segundoasegundo.com' },
  { nombre: 'Tiempo', estado: 'Chihuahua', dominio: 'tiempo.com.mx' },
  { nombre: 'El Diario de Delicias', estado: 'Chihuahua', dominio: 'eldiariodedelicias.mx' },
  { nombre: 'Canal 44', estado: 'Chihuahua', dominio: 'canal44.com' },
  { nombre: 'El Diario', estado: 'Chihuahua', dominio: 'diario.mx' },
  { nombre: 'El Fronterizo', estado: 'Chihuahua', dominio: 'elfronterizo.com.mx' },
  { nombre: 'Frontenet', estado: 'Chihuahua', dominio: 'frontenet.com' },
  { nombre: 'Juárez Noticias', estado: 'Chihuahua', dominio: 'juareznoticias.com' },
  { nombre: 'La Polaka', estado: 'Chihuahua', dominio: 'lapolaka.com' },
  { nombre: 'Net Noticias', estado: 'Chihuahua', dominio: 'netnoticias.mx' },
  { nombre: 'Norte de Ciudad Juárez', estado: 'Chihuahua', dominio: 'nortedigital.mx' },
  { nombre: 'Puente Libre', estado: 'Chihuahua', dominio: 'puentelibre.mx' },
  { nombre: 'Vivir en Juárez', estado: 'Chihuahua', dominio: 'vivirenjuarez.com' },
  { nombre: 'El Monitor', estado: 'Chihuahua', dominio: 'elmonitorparral.com' },
  { nombre: 'El Sol de Parral', estado: 'Chihuahua', dominio: 'oem.com.mx', ruta: '/elsoldeparral' },
  { nombre: 'Akro Noticias', estado: 'Chihuahua', dominio: 'akronoticias.com' },

  // Coahuila
  { nombre: 'Zócalo', estado: 'Coahuila', dominio: 'zocalo.com.mx' },
  { nombre: 'El Tiempo', estado: 'Coahuila', dominio: 'periodicoeltiempo.mx' },
  { nombre: 'La Carbonífera', estado: 'Coahuila', dominio: 'lacarbonifera.com' },
  { nombre: 'El Diario de Coahuila', estado: 'Coahuila', dominio: 'eldiariodecoahuila.com.mx' },
  { nombre: 'El Heraldo de Saltillo', estado: 'Coahuila', dominio: 'elheraldodesaltillo.mx' },
  { nombre: 'Espacio 4', estado: 'Coahuila', dominio: 'espacio4.mx' },
  { nombre: 'Vanguardia', estado: 'Coahuila', dominio: 'vanguardia.com.mx' },
  { nombre: 'El Siglo de Torreón', estado: 'Coahuila', dominio: 'elsiglodetorreon.com.mx' },
  { nombre: 'Extra de la Laguna', estado: 'Coahuila', dominio: 'extradelalaguna.com' },
  { nombre: 'El Sol de la Laguna', estado: 'Coahuila', dominio: 'oem.com.mx', ruta: '/elsoldelalaguna' },

  // Durango
  { nombre: 'Contacto Hoy', estado: 'Durango', dominio: 'contactohoy.com.mx' },
  { nombre: 'Contexto de Durango', estado: 'Durango', dominio: 'contextodedurango.com.mx' },
  { nombre: 'Durango al Día', estado: 'Durango', dominio: 'durangoaldia.com' },
  { nombre: 'El Siglo de Durango', estado: 'Durango', dominio: 'elsiglodedurango.com.mx' },
  { nombre: 'El Sol de Durango', estado: 'Durango', dominio: 'oem.com.mx', ruta: '/elsoldedurango' },
  { nombre: 'La Voz de Durango', estado: 'Durango', dominio: 'lavozdedurango.com' },

  // Zacatecas
  { nombre: 'NTR Zacatecas', estado: 'Zacatecas', dominio: 'ntrzacatecas.com' },
  { nombre: 'El Sol de Zacatecas', estado: 'Zacatecas', dominio: 'oem.com.mx', ruta: '/elsoldezacatecas' },
  { nombre: 'Express Zacatecas', estado: 'Zacatecas', dominio: 'expresszacatecas.com' },
  { nombre: 'Imagen', estado: 'Zacatecas', dominio: 'imagenzac.com.mx' },
  { nombre: 'La Jornada Zacatecas', estado: 'Zacatecas', dominio: 'ljz.mx' },
  { nombre: 'Página 24 Zacatecas', estado: 'Zacatecas', dominio: 'pagina24zacatecas.com.mx' },

  // San Luis Potosí
  { nombre: 'Pulso', estado: 'San Luis Potosí', dominio: 'pulsoslp.com.mx' },
  { nombre: 'ANSL', estado: 'San Luis Potosí', dominio: 'agenciasanluis.com' },
  { nombre: 'Plano Informativo', estado: 'San Luis Potosí', dominio: 'planoinformativo.com' },
  { nombre: 'El Sol de San Luis', estado: 'San Luis Potosí', dominio: 'oem.com.mx', ruta: '/elsoldesanluis' },
  { nombre: 'Código San Luis', estado: 'San Luis Potosí', dominio: 'codigosanluis.com' },
  { nombre: 'La Jornada San Luis', estado: 'San Luis Potosí', dominio: 'lajornadasanluis.com.mx' },
  { nombre: 'San Luis Hoy', estado: 'San Luis Potosí', dominio: 'sanluishoy.com.mx' },
  { nombre: 'El Heraldo', estado: 'San Luis Potosí', dominio: 'elheraldoslp.com.mx' },
  { nombre: 'La Roja', estado: 'San Luis Potosí', dominio: 'laroja.com.mx' },
  { nombre: 'Exprés', estado: 'San Luis Potosí', dominio: 'elexpres.com' },
  { nombre: 'Agencia de Noticias SLP', estado: 'San Luis Potosí', dominio: 'agenciadenoticiasslp.com' },
  { nombre: 'Momento', estado: 'San Luis Potosí', dominio: 'periodicoelmomento.com' },
  { nombre: 'Noticias San Luis', estado: 'San Luis Potosí', dominio: 'noticias-sanluis.com' },
  { nombre: 'La Voz de San Luis', estado: 'San Luis Potosí', dominio: 'lavozdesanluis.com.mx' },
  { nombre: 'Kriptón', estado: 'San Luis Potosí', dominio: 'kripton.mx' },
  { nombre: 'Zunoticia', estado: 'San Luis Potosí', dominio: 'zunoticia.com' },
  { nombre: 'Huasteca Hoy', estado: 'San Luis Potosí', dominio: 'huastecahoy.com.mx' },
  { nombre: 'El Mañana', estado: 'San Luis Potosí', dominio: 'elmananadevalles.com.mx' },
  { nombre: 'Región Valles', estado: 'San Luis Potosí', dominio: 'regionvalles.com' },
  { nombre: 'Amanecer Huasteco', estado: 'San Luis Potosí', dominio: 'amanecerhuasteco.com' },
  { nombre: 'Emsavalles', estado: 'San Luis Potosí', dominio: 'emsavalles.com' },
  { nombre: 'Libre', estado: 'San Luis Potosí', dominio: 'libreportaldenoticias.com' },
  { nombre: 'Ogarrio.com', estado: 'San Luis Potosí', dominio: 'ogarrio.com' },
  { nombre: 'El Imparcial', estado: 'San Luis Potosí', dominio: 'imparcialenlinea.com.mx' },
  { nombre: 'La Razón del Altiplano', estado: 'San Luis Potosí', dominio: 'larazondelaltiplano.com.mx' },
  { nombre: 'Arco Informativo', estado: 'San Luis Potosí', dominio: 'arcoinformativo.com' },
  { nombre: 'Mi Ríoverde', estado: 'San Luis Potosí', dominio: 'mirioverde.com' },

  // Nuevo León
  { nombre: 'El Norte', estado: 'Nuevo León', dominio: 'elnorte.com' },
  { nombre: 'ABC Noticias', estado: 'Nuevo León', dominio: 'abcnoticias.mx' },
  { nombre: 'INFO7', estado: 'Nuevo León', dominio: 'info7.mx' },
  { nombre: 'El Horizonte', estado: 'Nuevo León', dominio: 'elhorizonte.mx' },
  { nombre: 'El Porvenir', estado: 'Nuevo León', dominio: 'elporvenir.mx' },
  { nombre: 'Red Crucero', estado: 'Nuevo León', dominio: 'omareli.com' },
  { nombre: 'La Última Palabra', estado: 'Nuevo León', dominio: 'laultimapalabra.com.mx' },
  { nombre: 'Hora Cero', estado: 'Nuevo León', dominio: 'horacero.com.mx' },
  // Medios nacionales con sede o edición en Monterrey, incluidos porque el
  // protocolo los lista en Nuevo León. Traen también notas nacionales.
  { nombre: 'Milenio', estado: 'Nuevo León', dominio: 'milenio.com' },
  { nombre: 'Multimedios', estado: 'Nuevo León', dominio: 'multimedios.com' },
  { nombre: 'Publimetro', estado: 'Nuevo León', dominio: 'publimetro.com.mx' },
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

/** Operadores `site:` para Google News, uno por medio. */
export function sitiosDeBusqueda(): string[] {
  return [
    ...new Set(
      MEDIOS_REGIONALES.map(m => `site:${m.dominio}${m.ruta ?? ''}`),
    ),
  ];
}
