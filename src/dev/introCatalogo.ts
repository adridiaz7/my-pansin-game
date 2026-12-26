/**
 * Lo que se puede elegir en la mesa de la intro (`mesa-intro.html`): cada cosa que suena, o debería,
 * desde el primer toque hasta que empieza el día 1, en orden. Puro: ni DOM ni audio.
 *
 * Los reales son de Freesound, encontrados con un buscador: la licencia CC0 está sin confirmar y
 * nadie los ha escuchado. La música es de Kevin MacLeod (incompetech.com), CC BY 4.0 según su catálogo.
 */
import type { VoiceId } from '../audio/voices';
import type { Mood } from '../audio/voices';
import { CAPAS, type SonidoCapas } from './introSonidos';

export interface Real {
  readonly id: number;
  readonly autor: string;
  readonly titulo: string;
  readonly nota: string;
}
/** Una frase dicha con la voz de un personaje. */
export interface Voz {
  readonly id: string;
  readonly descripcion: string;
  readonly voz: VoiceId;
  readonly texto: string;
  readonly estado: Mood;
}
export interface Elemento {
  readonly id: string;
  readonly nombre: string;
  readonly cuando: string;
  /** El efecto que suena hoy ahí; sin él, hoy calla. */
  readonly ahora?: string;
  readonly capas?: readonly SonidoCapas[];
  readonly voces?: readonly Voz[];
  readonly reales?: readonly Real[];
  /** Para «Buscar más». */
  readonly consulta: string;
}
export interface Escena {
  readonly nombre: string;
  readonly elementos: readonly Elemento[];
}

const real = (id: number, autor: string, titulo: string, nota: string): Real => ({
  id,
  autor,
  titulo,
  nota,
});
const voz = (
  id: string,
  descripcion: string,
  quien: VoiceId,
  texto: string,
  estado: Mood,
): Voz => ({
  id,
  descripcion,
  voz: quien,
  texto,
  estado,
});

const YA = 'Ya lo elegiste en la otra mesa.';
const PEDOS = [
  real(518699, 'SamuelGremaud', 'FART - 2', `${YA} 1,3 s.`),
  real(195146, 'DiArchangeli', 'Farts.wav', '1 s.'),
  real(446000, 'Breviceps', 'Fart 3', 'Menos de 1 s.'),
];
const MADERA = [
  real(343164, 'benjaminpotter', 'Wood Crash.mp3', 'Un tablón que cae de metro y medio. 3,7 s.'),
  real(391961, 'ssierra1202', 'wood destruction', 'Portazo y tablones contra el asfalto. 2,6 s.'),
  real(
    577453,
    'Manim8',
    'Wood Falling - 4 Drops 2',
    'Un listón que cae desde varias alturas. 11,7 s.',
  ),
];

export const ESCENAS: readonly Escena[] = [
  {
    nombre: '1. «Anoche»',
    elementos: [
      {
        id: 'noche',
        nombre: 'La noche: grillos',
        cuando: 'Al empezar, con el cartel «Anoche». Hoy solo está escrito «cri, cri».',
        capas: CAPAS.grillos,
        reales: [
          real(210540, 'Sclolex', 'crickets.wav', 'Hecho para repetirse en bucle. 38 s.'),
          real(
            467097,
            'felix.blume',
            'Cricket singing during the night',
            'Un solo grillo, muy cerca.',
          ),
          real(
            459675,
            'brunoboselli',
            'Night Ambience',
            'Grillos, cigarras y tráfico lejano. 45 s.',
          ),
        ],
        consulta: 'crickets night',
      },
      {
        id: 'tripas',
        nombre: 'Rugido de tripas',
        cuando: 'El primer retortijón y el de «¡YA VOY!… …No voy.». También en el menú.',
        ahora: 'tripas',
        reales: [
          real(
            696405,
            'SamanthaCastleberry',
            'Long intense stomach growl 10',
            'Rugido largo. 13 s.',
          ),
          real(
            695997,
            'SamanthaCastleberry',
            'Nonstop stomach growls',
            'Un minuto de tripas: para sacar trozos.',
          ),
        ],
        consulta: 'stomach growl',
      },
      {
        id: 'pedo',
        nombre: 'Pedo',
        cuando: 'Tras el retortijón, al sentarse otra vez, en el menú y en la historia.',
        ahora: 'pedoSismico',
        capas: CAPAS.pedoTrompeta,
        reales: PEDOS,
        consulta: 'fart',
      },
      {
        id: 'asoman',
        nombre: 'Se asoman los tres enanos',
        cuando: 'Tres veces, una por cabezón, en la ventana de arriba.',
        ahora: 'pasos',
        capas: CAPAS.asoman,
        reales: [
          real(245645, 'unfa', 'Cartoon Pop (Clean)', 'Pop hecho con la boca. 0,2 s.'),
          real(540790, 'magnuswaker', 'Boing 2', 'Arpa de boca. 1,1 s.'),
          real(161122, 'reelworldstudio', 'Cartoon Boing.wav', 'Arpa de boca, más larga. 2,3 s.'),
        ],
        consulta: 'cartoon pop',
      },
      {
        id: 'luz',
        nombre: 'Se apaga la luz del dormitorio',
        cuando: 'Justo antes del jaleo.',
        ahora: 'apagon',
        capas: CAPAS.interruptor,
        reales: [
          real(257958, 'FillSoko', 'Light Switch ON / OFF', 'El más descargado.'),
          real(620317, 'HarrisonG024', 'light switch sound effect.wav', '2,9 s.'),
          real(215772, 'OtisJames', 'click', 'Un clic mínimo. 0,08 s.'),
        ],
        consulta: 'light switch',
      },
      {
        id: 'chichon',
        nombre: 'El porrazo a oscuras',
        cuando: 'Con las estrellitas: no pueden con ella.',
        ahora: 'derrumbe',
        capas: CAPAS.chichon,
        reales: [
          real(
            573047,
            'thecoolcookie17',
            'Bonk Sound effect',
            'Como un golpe con un bate de béisbol.',
          ),
          real(458572, 'facklere', 'Bonk.wav', 'Hecho con un tambor. Ojo: la licencia no salía.'),
        ],
        consulta: 'bonk',
      },
      {
        id: 'grito',
        nombre: 'Ella grita «¡PANSIIIN!»',
        cuando: 'A oscuras, desde el dormitorio. Hoy es solo texto.',
        voces: [
          voz(
            'grito-opera',
            'Con la voz de la cantante de ópera',
            'opera',
            '¡PANSIIIN!',
            'alterado',
          ),
          voz(
            'grito-monja',
            'Con la voz de la monja culturista',
            'monja',
            '¡PANSIIIN!',
            'enfadado',
          ),
          voz(
            'grito-funcionaria',
            'Con la voz de la funcionaria',
            'funcionaria',
            '¡PANSIIIN!',
            'enfadado',
          ),
          voz('grito-abuela', 'Con la voz de la abuela', 'abuela', '¡PANSIIIN!', 'alterado'),
        ],
        consulta: 'woman shout help muffled',
      },
      {
        id: 'yavoy',
        nombre: 'Pansin dice «¡YA VOY!» y «…No voy.»',
        cuando: 'Al levantarse y al volver a sentarse.',
        ahora: 'saltar',
        voces: [
          voz(
            'yavoy-si',
            '«¡YA VOY!», con la voz que elegiste para él',
            'pansin',
            '¡YA VOY!',
            'alterado',
          ),
          voz('yavoy-no', '«…No voy.», con la misma', 'pansin', 'No voy.', 'tranquilo'),
        ],
        consulta: 'man grunt stand up',
      },
      {
        id: 'suspiro',
        nombre: 'Suspiro al sentarse',
        cuando: 'Con el «…No voy.», justo antes del pedo.',
        ahora: 'suspiro',
        reales: [
          real(171943, 'esperar', 'Phews.wav', 'Un «¡fiu!» de alivio.'),
          real(724232, 'AgusIvan', 'Relief sigh', 'Suspiro de alivio, corto.'),
          real(799579, 'randbsoundbites', 'A male sigh', 'Suspiro de hombre.'),
        ],
        consulta: 'relief sigh',
      },
      {
        id: 'pasitos',
        nombre: 'Los enanos huyen con ella a cuestas',
        cuando: 'Carrerita por la calle: «tip, tip, tip».',
        ahora: 'pasos',
        capas: CAPAS.pasitos,
        reales: [
          real(
            316924,
            'Rudmer_Rotteveel',
            'Footsteps Running Away Fading',
            'Alguien que se aleja corriendo por la calle. 2,5 s.',
          ),
          real(
            682771,
            'thomasanthony321',
            'Running footsteps on pavement',
            'Carrera por la acera. 10 s.',
          ),
          real(
            505832,
            'jedg',
            'Footsteps indoors wood floor.wav',
            `${YA} Es de interior, sobre madera.`,
          ),
        ],
        consulta: 'running footsteps street',
      },
      {
        id: 'zapato',
        nombre: 'Cae el zapato',
        cuando: 'El silencio, y el zapato que rebota.',
        ahora: 'plop',
        capas: CAPAS.zapato,
        reales: [
          real(154366, 'semccab', 'shoe on ground.wav', 'Un zapato que cae al suelo. 7 s.'),
          real(
            411198,
            'KCJones321',
            'Shoe Dropping.wav',
            'Un zapato sobre baldosas, varias veces. 28 s.',
          ),
        ],
        consulta: 'shoe drop',
      },
    ],
  },
  {
    nombre: '2. El título y el menú',
    elementos: [
      {
        id: 'tablones',
        nombre: 'Caen PANSIN’S y BAKERY',
        cuando: 'Dos golpes seguidos, con polvo y sacudida.',
        ahora: 'portazo',
        capas: CAPAS.tablon,
        reales: MADERA,
        consulta: 'wood plank drop',
      },
      {
        id: 'cisterna',
        nombre: 'La cisterna',
        cuando: 'En el hueco, antes de que caiga SHITTY.',
        ahora: 'banoPansin',
        reales: [
          real(274448, 'lorenzgillner', 'Toilet Flushing', YA),
          real(168014, 'gmarchisio', 'Toilet Flush', 'Unos 9 s.'),
          real(235554, 'simosco', 'toilet flushing.wav', 'Unos 11 s.'),
        ],
        consulta: 'toilet flush',
      },
      {
        id: 'shitty',
        nombre: 'Cae SHITTY',
        cuando: 'Se incrusta torcido. Hoy suena solo un pedo.',
        ahora: 'pedoSismico',
        capas: CAPAS.shitty,
        reales: [...PEDOS, ...MADERA],
        consulta: 'fart',
      },
      {
        id: 'balanceo',
        nombre: 'SHITTY se balancea del clavo',
        cuando: 'Mientras se va quedando quieto. Hoy no suena nada.',
        capas: CAPAS.balanceo,
        reales: [
          real(590147, 'Greg_Surr', 'Creaking Wood 12.wav', 'Crujido corto, de mecedora.'),
          real(377552, 'Mafon2', 'Wooden Creak', 'Una puerta vieja que chirría.'),
          real(397620, 'laft2k', 'Wood Creaking.wav', 'Crujido de barco.'),
        ],
        consulta: 'wood creak',
      },
      {
        id: 'carteles',
        nombre: 'Bajan los carteles del menú',
        cuando: 'Uno a uno, colgados de sus cadenas.',
        ahora: 'encajar',
        capas: CAPAS.cadenas,
        reales: [
          real(593458, 'georgesavic', 'Chain rattling', 'Una cadena agitada en la mano. 2,5 s.'),
          real(370877, 'cribbler', 'Chains.wav', 'La cadena de un saco de boxeo. 6 s.'),
        ],
        consulta: 'chain rattle',
      },
      {
        id: 'obras',
        nombre: 'Tocar «Infinito», cerrado por obras',
        cuando: 'El cartel se menea y no te deja.',
        ahora: 'derrumbe',
        capas: [...CAPAS.balanceo, ...CAPAS.cadenas],
        reales: [
          real(593458, 'georgesavic', 'Chain rattling', 'Una cadena agitada en la mano. 2,5 s.'),
        ],
        consulta: 'metal rattle',
      },
      {
        id: 'amanece',
        nombre: 'Amanece',
        cuando: 'Al tocar «Historia», antes de fundir a negro. Hoy no suena nada.',
        capas: CAPAS.gallo,
        reales: [
          real(347040, 'caculo', 'rooster singing in the morning', 'Un gallo. 2,7 s.'),
          real(435506, 'BenjaminNelan', 'Rooster Crow 3', 'Otro gallo. Unos 2 s.'),
          real(
            649270,
            'BillSchaferJr',
            'Roosters crowing.wav',
            'Varios gallos en una ciudad. 17 s.',
          ),
        ],
        consulta: 'rooster crow',
      },
    ],
  },
  {
    nombre: '3. La historia, hasta el día 1',
    elementos: [
      {
        id: 'tap',
        nombre: 'Tus pasos: «TAP, TAP, TAP»',
        cuando: 'En negro, cuando llegas a la panadería.',
        ahora: 'pasos',
        capas: CAPAS.pasitos,
        reales: [
          real(505832, 'jedg', 'Footsteps indoors wood floor.wav', YA),
          real(119914, 'ftpalad', 'Footsteps on Wooden Floor.aif', 'Pasos sobre madera.'),
          real(426620, 'mrh4hn', 'Footsteps on Wood Floor.wav', 'Pasos sobre madera.'),
        ],
        consulta: 'footsteps wood',
      },
      {
        id: 'tilin',
        nombre: 'La campanilla: «¡TILÍN!»',
        cuando: 'Al entrar, y al final, con el primer cliente.',
        ahora: 'campanilla',
        reales: [
          real(494565, '775noise', 'Shop door bell.wav', `${YA} 7,8 s.`),
          real(696039, 'dbache', 'Door Bell Old Store.wav', 'Tienda antigua. Unos 2 s.'),
        ],
        consulta: 'shop door bell',
      },
      {
        id: 'plof',
        nombre: '«CHOF CHOF» y «¡PLOF!»',
        cuando: 'Detrás de la puerta del baño. Hoy suena la cisterna.',
        ahora: 'banoPansin',
        reales: [
          real(771698, 'frenkfurth', 'Poop fall into toilet 1', 'Exactamente lo que dice. 2,2 s.'),
          real(194456, 'Eneasz', 'wet slop plop.wav', 'Plof mojado.'),
          real(364700, 'alegemaate', 'Water Splash', 'Una piedra en un lago. 0,8 s.'),
        ],
        consulta: 'water plop',
      },
      {
        id: 'carta',
        nombre: 'La carta del rescate',
        cuando: 'Cuando la baja y te ve, y cuando la arruga. Hoy no suena nada.',
        capas: CAPAS.carta,
        reales: [
          real(426816, 'StarTowerStudio', 'paper_rustle_1.wav', 'Ya lo elegiste para «coger».'),
          real(405320, 'tbsounddesigns', 'Paper Crumble.wav', 'Papel arrugado.'),
        ],
        consulta: 'paper crumple',
      },
      {
        id: 'plam',
        nombre: 'El portazo: «¡PLAM!»',
        cuando: 'Tras «…Ocupado.» y tras «¡ME CAGO!».',
        ahora: 'portazo',
        capas: CAPAS.tablon,
        reales: [
          real(217787, 'calvinlee6806', 'door slam angrily.mp3', YA),
          real(440261, 'adriann', 'Door Slam - No Reverb.wav', 'Seco, sin eco.'),
          real(234847, 'jaydawgy', 'door slam.wav', 'Unos 2 s.'),
        ],
        consulta: 'door slam',
      },
      {
        id: 'vinetas',
        nombre: 'Pasan las viñetas y la última página',
        cuando: 'En cada viñeta del secuestro y al acabar el libro. Hoy no suena nada.',
        capas: CAPAS.pagina,
        reales: [
          real(257702, 'vmgraw', 'Comic Book Page Turn.wav', 'La página de un cómic de verdad.'),
          real(346835, 'yatoimtop', 'PageTurn.wav', 'Medio segundo.'),
          real(136778, 'davidbain', 'Page Turn', '2 s.'),
        ],
        consulta: 'page turn',
      },
      {
        id: 'libro',
        nombre: 'Baja el libro y te mira',
        cuando: 'Con «¡Eh, tú!». Hoy no suena nada.',
        capas: CAPAS.libro,
        reales: [
          real(
            164806,
            'exterminat',
            'Page turns and book close/open',
            'Ojo: la licencia no salía.',
          ),
        ],
        consulta: 'book close',
      },
    ],
  },
];

export interface Tema {
  readonly titulo: string;
  /** El nombre del archivo en la web del autor, si no es el título. */
  readonly archivo?: string;
  readonly dura: string;
  readonly porque: string;
}
export interface Momento {
  readonly id: string;
  readonly nombre: string;
  readonly nota: string;
  readonly temas: readonly Tema[];
}

/** El primero de cada momento es el recomendado. */
export const MUSICA: readonly Momento[] = [
  {
    id: 'menu',
    nombre: 'Título y menú',
    nota: 'Entra cuando cae SHITTY y se queda en bucle. Es la sintonía del juego: elige esta primero.',
    temas: [
      {
        titulo: 'Farting Around',
        dura: '0:55',
        porque:
          'Una melodía tocada a pedos. Se llama así y el autor la describe como «puros pedos».',
      },
      {
        titulo: 'Meatball Parade',
        dura: '3:25',
        porque: 'Ukelele, trompeta y trombón a toda pastilla, estilo persecución cómica.',
      },
      {
        titulo: 'DarxieLand',
        dura: '2:26',
        porque: 'Dixieland macarra, con banjo, tuba y un trompetista muy dudoso.',
      },
      {
        titulo: 'The Show Must Be Go',
        dura: '3:36',
        porque: 'Años 30 y rareza. El clarinete intenta seguir a la trompeta y no puede.',
      },
      {
        titulo: 'Lively Lumpsucker',
        dura: '3:42',
        porque: 'Un piano desafinado de cine mudo, para golpes y caídas.',
      },
      {
        titulo: 'Hyperfun',
        dura: '3:53',
        porque: 'Piano de salón del oeste, tuba y ukelele, rapidísimo.',
      },
      {
        titulo: 'Meanwhile in Bavaria',
        dura: '3:35',
        porque: 'Acordeón y tuba de fiesta de la cerveza.',
      },
      {
        titulo: 'Le Grand Chase',
        dura: '1:41',
        porque: 'Persecución con tuba, xilófono y bocinas de coche.',
      },
    ],
  },
  {
    id: 'anoche',
    nombre: '«Anoche»: el secuestro',
    nota: 'Solo 21 segundos, bajito, para que se oigan los ruidos. También puede ir sin música.',
    temas: [
      {
        titulo: 'Sneaky Snitch',
        dura: '2:17',
        porque: 'De puntillas: oboe, tambor y cuerdas pellizcadas. Muy oída en internet.',
      },
      {
        titulo: 'Dance of the Tuba Plum Fairy',
        dura: '0:48',
        porque: 'El hada de azúcar de Chaikovski tocada por una banda de colegio.',
      },
      {
        titulo: 'Scheming Weasel (slower version)',
        archivo: 'Scheming Weasel slower',
        dura: '1:51',
        porque: 'De dibujos animados, y un poco oscura.',
      },
      {
        titulo: 'Sneaky Adventure',
        dura: '1:13',
        porque: 'Cuerdas pellizcadas y un fagot solitario.',
      },
      {
        titulo: 'Graveyard Shift',
        dura: '3:17',
        porque: 'Theremín, coro y órgano: miedo de broma.',
      },
    ],
  },
  {
    id: 'historia',
    nombre: 'La historia, con Pansin en el baño',
    nota: 'Debajo de los diálogos. Se callaría en la calma del final, cuando se queda solo.',
    temas: [
      {
        titulo: "Joey's Formal Waltz - Scented",
        archivo: 'Joey%27s Formal Waltz',
        dura: '5:01',
        porque: 'Vals romántico de instituto… con pedos entre los instrumentos.',
      },
      { titulo: 'Onion Capers', dura: '2:15', porque: 'Piano y tuba, tranquila y tontorrona.' },
      {
        titulo: 'March of the Spoons',
        dura: '3:06',
        porque: 'Cuerdas pellizcadas y clarinete bajo: la música cómica de manual.',
      },
      {
        titulo: 'Goblin Tinker Soldier Spy',
        archivo: 'Goblin_Tinker_Soldier_Spy',
        dura: '2:16',
        porque: 'Tuba, melódica y cacharros: un taller de duendes.',
      },
      {
        titulo: 'Fluffing a Duck',
        dura: '1:07',
        porque: 'Un trombón torpón. Muy oída en internet.',
      },
    ],
  },
];

export const urlTema = ({ titulo, archivo }: Tema): string =>
  `https://incompetech.com/music/royalty-free/mp3-royaltyfree/${encodeURIComponent(archivo ?? titulo)}.mp3`;

// --- Lo que marca el autor ------------------------------------------------------------------------

export const CLAVE_INTRO = 'pansin.mesaIntro';
export const NADA = 'nada';
export const NINGUNO = 'ninguno';
export const AHORA = 'ahora';

export interface Marca {
  readonly elegido?: string;
  readonly nota?: string;
}
export type Marcas = Readonly<Record<string, Marca>>;

export function leerMarcas(almacen: Pick<Storage, 'getItem'>): Marcas {
  try {
    const datos: unknown = JSON.parse(almacen.getItem(CLAVE_INTRO) ?? '{}');
    return typeof datos === 'object' && datos !== null && !Array.isArray(datos)
      ? (datos as Marcas)
      : {};
  } catch {
    return {};
  }
}

function descripcion(elemento: Elemento, elegido: string): string {
  if (elegido === NADA) return 'sin sonido';
  if (elegido === NINGUNO) return 'ninguno me gusta';
  if (elegido === AHORA) return `el de ahora (${elemento.ahora})`;
  const sintetico = [...(elemento.capas ?? []), ...(elemento.voces ?? [])].find(
    ({ id }) => id === elegido,
  );
  if (sintetico) return `sintético ${sintetico.id} (${sintetico.descripcion})`;
  const grabado = elemento.reales?.find(({ id }) => `real-${id}` === elegido);
  if (grabado) return `real ${grabado.id} («${grabado.titulo}», ${grabado.autor})`;
  return elegido;
}

/** Para pegar en el chat: solo lo que tiene algo marcado o escrito. */
export function textoMarcas(marcas: Marcas): string {
  const linea = (id: string, nombre: string, que: (elegido: string) => string): string[] => {
    const { elegido, nota } = marcas[id] ?? {};
    if (!elegido && !nota?.trim()) return [];
    const extra = nota?.trim() ? `. Nota: ${nota.trim()}` : '';
    return [`- ${nombre} (${id}): ${elegido ? que(elegido) : 'sin elegir'}${extra}`];
  };
  const musica = MUSICA.flatMap(({ id, nombre }) =>
    linea(`musica-${id}`, `Música, ${nombre}`, (e) =>
      e === NADA ? 'sin música' : e === NINGUNO ? 'ninguna me gusta' : e,
    ),
  );
  const sonidos = ESCENAS.flatMap(({ elementos }) => elementos).flatMap((elemento) =>
    linea(elemento.id, elemento.nombre, (e) => descripcion(elemento, e)),
  );
  const todo = [...musica, ...sonidos];
  return todo.length > 0
    ? ['Mi selección de la intro:', ...todo].join('\n')
    : 'Todavía no has marcado nada.';
}
