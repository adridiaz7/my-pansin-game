/**
 * Mesa de sonidos reales (desarrollo): candidatos de Freesound para los efectos que hoy son
 * sintéticos. Solo datos y lógica pura: no toca el DOM ni el audio y no descarga nada.
 *
 * Las licencias vienen del buscador web, no de la ficha: por eso `comprobada` es false en todos
 * y la página pide confirmarlas. Los candidatos se eligen por título y descripción; nadie los ha oído.
 */
import { findEffect } from '../audio/sfx';
import {
  leerSeleccion,
  marcarFavorita,
  anotar,
  NINGUNA,
  seleccionVacia,
  type Eleccion,
  type Seleccion,
} from './seleccionSonidos';

export const CLAVE_SONIDOS_REALES = 'pansin.dev.sonidosReales';
/** Valor de favorita para «mi enlace» (un sonido que la persona ha encontrado por su cuenta). */
export const ENLACE_PROPIO = 'propio';

export interface CandidatoFreesound {
  readonly id: number;
  readonly autor: string;
  readonly titulo: string;
  /** Duración tal como consta en el dato; `null` si no consta. Nunca se inventa. */
  readonly duracion: string | null;
  /** Licencia tal como la dio el buscador web. */
  readonly licencia: 'CC0';
  /** true solo cuando alguien ha abierto la ficha y lo ha visto. */
  readonly comprobada: boolean;
  /** Por qué se propone, según título y descripción. */
  readonly motivo: string;
}

export interface SonidoReal {
  /** Id de `SFX_EFECTOS` en src/audio/sfx.ts. */
  readonly idSfx: string;
  /** Búsqueda en inglés para «Buscar más en Freesound». */
  readonly consulta: string;
  readonly candidatos: readonly CandidatoFreesound[];
}

function candidato(
  id: number,
  autor: string,
  titulo: string,
  duracion: string | null,
  motivo: string,
): CandidatoFreesound {
  return { id, autor, titulo, duracion, licencia: 'CC0', comprobada: false, motivo };
}

/** Catálogo de candidatos. Un candidato puede aparecer en dos sonidos, nunca dos veces en el mismo. */
export const SONIDOS_REALES: readonly SonidoReal[] = [
  {
    idSfx: 'pedoSismico',
    consulta: 'fart',
    candidatos: [
      candidato(
        195146,
        'DiArchangeli',
        'Farts.wav',
        '1 s',
        'Pedo corto, dentro del límite de 1,2 s.',
      ),
      candidato(
        446000,
        'Breviceps',
        'Fart 3',
        'menos de 1 s',
        'Pedo muy corto: quizá le falte cuerpo.',
      ),
      candidato(518699, 'SamuelGremaud', 'FART - 2', '1,3 s', 'Pedo algo por encima de 1,2 s.'),
    ],
  },
  {
    idSfx: 'banoPansin',
    consulta: 'toilet flush',
    candidatos: [
      candidato(
        168014,
        'gmarchisio',
        'Toilet Flush',
        'unos 9 s',
        'Cisterna: ruido del baño, algo largo.',
      ),
      candidato(
        235554,
        'simosco',
        'toilet flushing.wav',
        'unos 11 s',
        'Cisterna, más larga todavía.',
      ),
      candidato(
        274448,
        'lorenzgillner',
        'Toilet Flushing',
        null,
        'Cisterna; el dato no dice la duración.',
      ),
    ],
  },
  {
    idSfx: 'puertaBano',
    consulta: 'squeaky door opening',
    candidatos: [
      candidato(
        216878,
        'CastIronCarousel',
        'Squeaky door opened quickly.wav',
        null,
        'Puerta que chirría al abrirse.',
      ),
      candidato(
        752063,
        'qubodup',
        'Creepy Creaky Squaky Door Opening',
        '1 s',
        'Apertura de puerta que chirría, corta.',
      ),
      candidato(
        333929,
        'loudernoises',
        'Creaking door',
        '5,7 s',
        'Puerta que cruje, larga para un baño.',
      ),
    ],
  },
  {
    idSfx: 'portazo',
    consulta: 'door slam',
    candidatos: [
      candidato(
        440261,
        'adriann',
        'Door Slam - No Reverb.wav',
        null,
        'Portazo seco, sin cola de eco.',
      ),
      candidato(234847, 'jaydawgy', 'door slam.wav', 'unos 2 s', 'Portazo simple.'),
      candidato(
        217787,
        'calvinlee6806',
        'door slam angrily.mp3',
        null,
        'Portazo con carácter enfadado.',
      ),
    ],
  },
  {
    idSfx: 'campanilla',
    consulta: 'shop door bell',
    candidatos: [
      candidato(
        696039,
        'dbache',
        'Door Bell Old Store.wav',
        'unos 2 s',
        'Campanilla de tienda antigua, corta.',
      ),
      candidato(
        494565,
        '775noise',
        'Shop door bell.wav',
        '7,8 s',
        'Campanilla de tienda, algo larga.',
      ),
    ],
  },
  {
    idSfx: 'pasos',
    consulta: 'footsteps wood floor',
    candidatos: [
      candidato(
        119914,
        'ftpalad',
        'Footsteps on Wooden Floor.aif',
        null,
        'Pasos sobre suelo de madera.',
      ),
      candidato(
        505832,
        'jedg',
        'Footsteps indoors wood floor.wav',
        null,
        'Pasos en interior, suelo de madera.',
      ),
      candidato(426620, 'mrh4hn', 'Footsteps on Wood Floor.wav', null, 'Pasos sobre madera.'),
    ],
  },
  {
    idSfx: 'moneda',
    consulta: 'coins',
    candidatos: [
      candidato(
        584168,
        'clubmydia',
        'old cash register open and close with a bing',
        null,
        'Tiene monedas y un tintineo.',
      ),
    ],
  },
  {
    idSfx: 'moneda_coger',
    consulta: 'coin drop',
    candidatos: [
      candidato(
        584168,
        'clubmydia',
        'old cash register open and close with a bing',
        null,
        'Tiene monedas; sirve de cobro, no de una moneda sola.',
      ),
    ],
  },
  {
    idSfx: 'caja',
    consulta: 'cash register',
    candidatos: [
      candidato(
        452572,
        'kyles',
        'cash register old antique open close drawer with bell ring',
        null,
        'Caja antigua con cajón y campanilla.',
      ),
      candidato(
        217173,
        'lolamadeus',
        'Metal Till Cash Drawer Slide In And Out.wav',
        null,
        'Cajón metálico que se abre y se cierra.',
      ),
      candidato(
        534066,
        'C-V',
        'Cash Register.wav',
        null,
        'Caja registradora, pero la descripción la dice electrónica.',
      ),
    ],
  },
  {
    idSfx: 'coger',
    consulta: 'paper bag rustle',
    candidatos: [
      candidato(
        405320,
        'tbsounddesigns',
        'Paper Crumble.wav',
        null,
        'Papel arrugado al agarrarlo.',
      ),
      candidato(
        426816,
        'StarTowerStudio',
        'paper_rustle_1.wav',
        null,
        'Papel que cruje al tocarlo.',
      ),
      candidato(533332, 'EchoCinematics', 'Plastic Bag', null, 'Bolsa de plástico al cogerla.'),
    ],
  },
  { idSfx: 'cerrar', consulta: 'packing tape', candidatos: [] },
  { idSfx: 'encajar', consulta: 'cardboard box', candidatos: [] },
  {
    idSfx: 'agitar',
    consulta: 'salt shaker',
    candidatos: [
      candidato(235561, 'simosco', 'salt shaking.wav', null, 'Sal o harina sacudida en un bote.'),
      candidato(137259, 'xenognosis', 'Salt pour.wav', null, 'Sal que cae al verter.'),
    ],
  },
  {
    idSfx: 'enterrada',
    consulta: 'salt pour',
    candidatos: [
      candidato(137259, 'xenognosis', 'Salt pour.wav', null, 'Sal que cae sobre una superficie.'),
    ],
  },
  {
    idSfx: 'chorro',
    consulta: 'coffee pour',
    candidatos: [
      candidato(
        658711,
        'tlabrant1',
        'Pouring a cup of coffee.wav',
        'unos 7 s',
        'Café que cae en una taza.',
      ),
      candidato(553148, 'loganrando', 'Coffee Pour.wav', 'unos 6 s', 'Café que se vierte.'),
      candidato(
        32906,
        'ToddBradley',
        'coffee pouring 1.wav',
        'unos 13 s',
        'Café que se vierte, largo.',
      ),
    ],
  },
  { idSfx: 'rebosar', consulta: 'liquid overflow', candidatos: [] },
  { idSfx: 'listo', consulta: 'cup full pour', candidatos: [] },
  {
    idSfx: 'zureo',
    consulta: 'pigeon coo',
    candidatos: [candidato(319512, 'squashy555', 'pigeon.wav', null, 'Paloma torcaz.')],
  },
  {
    idSfx: 'aire',
    consulta: 'pigeon flapping wings',
    candidatos: [
      candidato(
        709408,
        'nps32',
        'Pigeons flapping in Piazza della Signoria',
        '30 s',
        'Aleteo de palomas; no es una ráfaga, es lo más cercano.',
      ),
    ],
  },
  {
    idSfx: 'plaf',
    consulta: 'slap',
    candidatos: [
      candidato(
        704179,
        'magicjoshua',
        'Face slap sound effect',
        '0,5 s',
        'Bofetada corta; sirve como golpe o palmada, con reservas.',
      ),
    ],
  },
  { idSfx: 'picotazo', consulta: 'bird peck', candidatos: [] },
  {
    idSfx: 'estornudo',
    consulta: 'sneeze',
    candidatos: [
      candidato(
        413715,
        'SeriousFeather',
        'Huge Male Sneeze.wav',
        '2,3 s',
        'Estornudo masculino, potente.',
      ),
      candidato(
        505250,
        'JPBILLINGSLEYJR',
        'A man sneezing',
        '2,6 s',
        'Estornudo de hombre, algo largo.',
      ),
      candidato(656811, 'tonijsstrods', 'Sneeze (Male)', '1 s', 'Estornudo corto.'),
    ],
  },
  {
    idSfx: 'empujon',
    consulta: 'door push knock',
    candidatos: [
      candidato(
        250539,
        'jhumbucker',
        'Door pounding - increasing intensity',
        null,
        'Golpes contra una puerta que suben de intensidad.',
      ),
    ],
  },
  {
    idSfx: 'embestida',
    consulta: 'door pounding',
    candidatos: [
      candidato(
        262538,
        'Talitha5',
        'Locked door being forced open.wav',
        null,
        'Puerta cerrada que se fuerza.',
      ),
      candidato(
        250539,
        'jhumbucker',
        'Door pounding - increasing intensity',
        null,
        'Golpes fuertes contra la puerta.',
      ),
    ],
  },
  {
    idSfx: 'pestillo',
    consulta: 'door lock',
    candidatos: [candidato(405534, 'nebulasnails', 'Door Lock.wav', null, 'Pestillo de puerta.')],
  },
  {
    idSfx: 'abierta',
    consulta: 'door opening squeak',
    candidatos: [
      candidato(
        752063,
        'qubodup',
        'Creepy Creaky Squaky Door Opening',
        '1 s',
        'Puerta que se abre con chirrido.',
      ),
      candidato(
        216878,
        'CastIronCarousel',
        'Squeaky door opened quickly.wav',
        null,
        'Puerta que se abre rápido con chirrido.',
      ),
    ],
  },
];

/** Ficha pública de un candidato (la forma que da Freesound). */
export function urlFicha(candidato: Pick<CandidatoFreesound, 'id' | 'autor'>): string {
  return `https://freesound.org/people/${encodeURIComponent(candidato.autor)}/sounds/${candidato.id}/`;
}

/** Reproductor oficial incrustado. Solo se usa en un iframe que el autor carga a mano. */
export function urlReproductor(id: number): string {
  return `https://freesound.org/embed/sound/iframe/${id}/simple/medium/`;
}

/** Búsqueda en Freesound con el filtro CC0 puesto. Forma ya comprobada. */
export function urlBuscarMas(consulta: string): string {
  const params = new URLSearchParams({ q: consulta, f: 'license:"Creative Commons 0"' });
  return `https://freesound.org/search/?${params.toString()}`;
}

export type EnlacePegado =
  | { readonly tipo: 'freesound'; readonly url: string }
  | { readonly tipo: 'externo'; readonly url: string }
  | { readonly tipo: 'no-valido' };

/**
 * Clasifica un enlace pegado a mano. Solo se aceptan https; si el host no es freesound.org se
 * admite, pero marcado como «externo» para que la página avise de revisar la licencia.
 */
export function analizarEnlace(texto: string): EnlacePegado {
  const limpio = texto.trim();
  if (!limpio) return { tipo: 'no-valido' };
  let url: URL;
  try {
    url = new URL(limpio);
  } catch {
    return { tipo: 'no-valido' };
  }
  if (url.protocol !== 'https:') return { tipo: 'no-valido' };
  const freesound = url.hostname === 'freesound.org' || url.hostname.endsWith('.freesound.org');
  return { tipo: freesound ? 'freesound' : 'externo', url: url.href };
}

/** Selección de la mesa real: favorita y nota por sonido (en `seleccion.efectos`), enlaces propios y candidatos confirmados. */
export interface SeleccionReal {
  readonly seleccion: Seleccion;
  readonly enlaces: Readonly<Record<string, string>>;
  readonly confirmadas: readonly number[];
}

export function seleccionRealVacia(): SeleccionReal {
  return { seleccion: seleccionVacia(), enlaces: {}, confirmadas: [] };
}

function leerEnlaces(valor: unknown): Record<string, string> {
  if (typeof valor !== 'object' || valor === null) return {};
  const limpio: Record<string, string> = {};
  for (const [idSfx, enlace] of Object.entries(valor)) {
    if (typeof enlace === 'string') limpio[idSfx] = enlace;
  }
  return limpio;
}

function leerConfirmadas(valor: unknown): number[] {
  if (!Array.isArray(valor)) return [];
  return valor.filter((id): id is number => typeof id === 'number' && Number.isInteger(id));
}

/** Lee la selección real. Si no hay nada o está rota, devuelve una vacía (nunca lanza). */
export function leerSeleccionReal(almacen: Pick<Storage, 'getItem'>): SeleccionReal {
  const seleccion = leerSeleccion(almacen, CLAVE_SONIDOS_REALES);
  let datos: Record<string, unknown> = {};
  try {
    const bruto = almacen.getItem(CLAVE_SONIDOS_REALES);
    if (bruto) datos = JSON.parse(bruto) as Record<string, unknown>;
  } catch {
    datos = {};
  }
  return {
    seleccion,
    enlaces: leerEnlaces(datos['enlaces']),
    confirmadas: leerConfirmadas(datos['confirmadas']),
  };
}

export function guardarSeleccionReal(
  almacen: Pick<Storage, 'setItem'>,
  seleccion: SeleccionReal,
): void {
  almacen.setItem(
    CLAVE_SONIDOS_REALES,
    JSON.stringify({
      efectos: seleccion.seleccion.efectos,
      voces: {},
      enlaces: seleccion.enlaces,
      confirmadas: seleccion.confirmadas,
    }),
  );
}

export function marcarFavoritaReal(
  seleccion: SeleccionReal,
  idSfx: string,
  favorita: string | null,
): SeleccionReal {
  return {
    ...seleccion,
    seleccion: marcarFavorita(seleccion.seleccion, 'efectos', idSfx, favorita),
  };
}

export function anotarReal(seleccion: SeleccionReal, idSfx: string, nota: string): SeleccionReal {
  return { ...seleccion, seleccion: anotar(seleccion.seleccion, 'efectos', idSfx, nota) };
}

export function ponerEnlacePropio(
  seleccion: SeleccionReal,
  idSfx: string,
  enlace: string,
): SeleccionReal {
  const enlaces = { ...seleccion.enlaces };
  if (enlace.trim()) enlaces[idSfx] = enlace.trim();
  else delete enlaces[idSfx];
  return { ...seleccion, enlaces };
}

export function marcarConfirmada(
  seleccion: SeleccionReal,
  id: number,
  confirmada: boolean,
): SeleccionReal {
  const sin = seleccion.confirmadas.filter((c) => c !== id);
  return { ...seleccion, confirmadas: confirmada ? [...sin, id] : sin };
}

/** Cuántos sonidos tienen algo elegido (una favorita, «ninguna» o «mi enlace»). */
export function contarElegidosReales(seleccion: SeleccionReal): {
  elegidos: number;
  total: number;
} {
  const elegidos = SONIDOS_REALES.filter((sonido) => {
    const favorita = seleccion.seleccion.efectos[sonido.idSfx]?.favorita;
    return favorita !== null && favorita !== undefined;
  }).length;
  return { elegidos, total: SONIDOS_REALES.length };
}

function descripcionEleccion(
  sonido: SonidoReal,
  eleccion: Eleccion | undefined,
  seleccion: SeleccionReal,
): string {
  const favorita = eleccion?.favorita ?? null;
  if (favorita === null) return 'sin elegir';
  if (favorita === NINGUNA) return 'ninguna me gusta';
  if (favorita === ENLACE_PROPIO) {
    const enlace = seleccion.enlaces[sonido.idSfx];
    if (!enlace) return 'mi enlace (sin enlace pegado)';
    const analisis = analizarEnlace(enlace);
    const aviso =
      analisis.tipo === 'freesound' ? '' : ' (no es de freesound.org: revisar la licencia)';
    return `mi enlace: ${enlace}${aviso}`;
  }
  const id = Number(favorita);
  const cand = sonido.candidatos.find((c) => c.id === id);
  if (!cand) return `${favorita} (no existe en el catálogo)`;
  const confirmada = seleccion.confirmadas.includes(cand.id);
  const estado = confirmada ? 'CC0 confirmada en la ficha' : 'CC0 según el buscador, sin confirmar';
  return `"${cand.titulo}" (${cand.id}), ${urlFicha(cand)} — ${estado}`;
}

/** Texto para pegar en el chat: un renglón por sonido, con la elección, su enlace y la nota. */
export function textoSeleccionReal(seleccion: SeleccionReal): string {
  const lineas: string[] = ['Mi selección de sonidos reales de Pansín', ''];
  for (const sonido of SONIDOS_REALES) {
    const nombre = findEffect(sonido.idSfx)?.nombre ?? sonido.idSfx;
    const eleccion = seleccion.seleccion.efectos[sonido.idSfx];
    const nota = eleccion?.nota.trim() ? ` Nota: ${eleccion.nota.trim()}` : '';
    lineas.push(
      `- ${nombre} (${sonido.idSfx}): ${descripcionEleccion(sonido, eleccion, seleccion)}.${nota}`,
    );
  }
  return lineas.join('\n') + '\n';
}
