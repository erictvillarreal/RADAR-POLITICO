/**
 * Palabras clave del "Protocolo de monitoreo regional y nacional de Pemex".
 *
 * Se dividen en dos niveles:
 *
 * - GRUPOS_BUSQUEDA: términos "ancla", lo bastante específicos para buscarse
 *   solos en Google News (acotados a los medios de cobertura). Se agrupan
 *   de 5 en 5 con OR para no multiplicar las consultas.
 *
 * - PALABRAS_CONTEXTO: términos genéricos del protocolo (fuga, deuda, riesgo,
 *   protesta, pagos...). Buscados solos traerían cualquier nota local
 *   (accidentes viales, deudas municipales), así que no se buscan: se le
 *   pasan a Claude como temas que hacen relevante una nota cuando aparecen
 *   junto con Pemex, sus instalaciones o el sector de hidrocarburos.
 */
export const GRUPOS_BUSQUEDA: string[][] = [
  ['Pemex', 'Petróleos Mexicanos', 'Juan Carlos Carpio', 'Sener', 'Refinería Cadereyta'],
  ['huachicol', 'huachicoleo', 'toma clandestina', 'robo de combustible', 'hidrocarburo ilícito'],
  ['ducto', 'poliducto', 'gasoducto', 'oleoducto', 'estación de bombeo'],
  ['gasolina', 'diésel', 'turbosina', 'combustóleo', 'gas LP'],
  ['autotanque', 'carrotanque', 'pipa de combustible', 'pipa de gas', 'hidrocarburos'],
  ['sindicato petrolero', 'soberanía energética', 'reforma energética', 'fracking', 'política petrolera'],
  ['calidad del aire', 'emisiones industriales', 'inventario de emisiones', 'partículas contaminantes', 'H2S'],
];

export const PALABRAS_CONTEXTO = [
  'Pemex', 'Petróleos Mexicanos', 'Juan Carlos Carpio Fragoso', 'SENER', 'director general',
  'Refinería Cadereyta', 'TAD', 'centro de distribución',
  'gasolina', 'diésel', 'turbosina', 'combustóleo', 'hidrocarburos', 'gas LP',
  'ducto', 'poliducto', 'gasoducto', 'oleoducto', 'estación de bombeo',
  'pipa', 'autotanque', 'carrotanque', 'transporte por ducto',
  'fuga', 'derrame', 'incendio', 'explosión', 'conato', 'accidente', 'siniestro',
  'huachicol', 'toma clandestina', 'robo de combustible', 'hidrocarburo ilícito',
  'contaminación', 'emisiones', 'azufre', 'H2S', 'PM2.5', 'PM10', 'evacuación',
  'protección civil', 'seguridad física de Pemex', 'riesgo', 'lesionados', 'fallecidos',
  'sindicato petrolero', 'jubilados', 'prestaciones', 'protesta', 'contrato colectivo',
  'deuda', 'inversión', 'producción', 'refinación', 'pérdidas', 'proveedores', 'pagos',
  'soberanía energética', 'reforma energética', 'fracking', 'política petrolera',
  'Samuel García', 'Raúl Lozano, secretario de Medio Ambiente de Nuevo León',
  'calidad del aire', 'emisiones industriales', 'inventario de emisiones',
  'olores Refinería Cadereyta', 'partículas contaminantes',
];

function termino(t: string): string {
  return t.includes(' ') ? `"${t}"` : t;
}

export function consultaDeGrupo(grupo: string[]): string {
  return '(' + grupo.map(termino).join(' OR ') + ')';
}

function sinAcentos(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function escapeRegex(texto: string): string {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Filtro previo a Claude: Google News a veces devuelve notas que solo
 * mencionan el término en menús o "notas relacionadas". Si el título, el
 * resumen o el texto extraído no contienen ningún término ancla (palabra
 * que empiece igual: "gasolina" cubre "gasolineras", "ducto" cubre "ductos"
 * pero no "productos"), la nota se descarta sin gastar en Claude.
 */
const REGEX_ANCLA = new RegExp(
  '\\b(' +
    [...GRUPOS_BUSQUEDA.flat(), 'gasoliner', 'petrol', 'refineri', 'combustib', 'crudo']
      .map(t => escapeRegex(sinAcentos(t)).replace(/ /g, '\\s+'))
      .join('|') +
    ')',
);

export function contieneTerminoAncla(texto: string): boolean {
  return REGEX_ANCLA.test(sinAcentos(texto));
}

function contarTerminosAncla(texto: string): number {
  return (sinAcentos(texto).match(new RegExp(REGEX_ANCLA.source, 'g')) || []).length;
}

/**
 * Regla para decidir si una nota vale la llamada a Claude: un término ancla
 * en el titular o resumen, o al menos 2 menciones en el cuerpo (una sola
 * mención suele ser de paso: "el camión llevaba diésel").
 */
export function pasaFiltroPalabrasClave(titular: string, cuerpo: string): boolean {
  return contieneTerminoAncla(titular) || contarTerminosAncla(cuerpo) >= 2;
}
