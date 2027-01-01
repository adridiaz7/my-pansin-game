/** Resolución interna del juego en píxeles (ESPECIFICACIONES §3). */
export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 540;
/** Píxeles del lienzo por cada píxel de juego: se dibuja al doble, a 1920×1080. */
export const RENDER_SCALE = 2;

/** Ancho máximo del escenario en pantallas alargadas; más allá, franjas laterales. */
export const MAX_GAME_WIDTH = 1200;

/** Distribución de la pantalla (ESPECIFICACIONES §3.2), en píxeles de la zona segura. */
export const COUNTER_TOP = { normal: 120, rush: 160 };
export const MICROGAME_AREA = {
  normal: {
    full: { x: 16, y: 136, width: 928, height: 388 },
    withButton: { x: 16, y: 136, width: 816, height: 388 },
  },
  rush: {
    full: { x: 16, y: 176, width: 928, height: 348 },
    withButton: { x: 16, y: 176, width: 816, height: 348 },
  },
  /** Con el jefe: a su derecha, porque él ocupa toda la izquierda (GDD §6.3). */
  boss: {
    full: { x: 312, y: 136, width: 632, height: 388 },
    withButton: { x: 312, y: 136, width: 520, height: 388 },
  },
  /** Modo infinito: la columna de la derecha queda siempre libre para el pedo y los fragmentos. */
  infinite: {
    full: { x: 16, y: 136, width: 816, height: 388 },
    withButton: { x: 16, y: 136, width: 816, height: 388 },
  },
  /** El jefe del infinito juega a pantalla completa: la columna la pone la escena, por encima. */
  infiniteDuel: {
    full: { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT },
    withButton: { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT },
  },
  /** Con el miniboss asomado: más baja, y con sitio a los lados para sus puños. */
  infiniteBoss: {
    full: { x: 116, y: 176, width: 616, height: 348 },
    withButton: { x: 116, y: 176, width: 616, height: 348 },
  },
};
export type MicrogameZone = keyof typeof MICROGAME_AREA;
export const ACTION_BUTTON = { x: 848, y: 428, width: 96, height: 96 };

/** Colores de la tienda provisional y de la interfaz (paleta cálida, GUIA-ARTE §2). */
export const COLORS = {
  outline: 0x140c0a,
  bar: 0x24150f,
  counterEdge: 0xddb66c,
  button: 0xb04a34,
  buttonPressed: 0x7a2a20,
  text: '#f7dcc0',
  /** Harina esparcida bajo el microjuego, bocadillo del pedido y barra de tiempo. */
  flour: 0xf7dcc0,
  bubble: 0xf7dcc0,
  timer: 0xe0c060,
  timerLow: 0xb04a34,
  /** Tinta de los contornos del cómic y colores de los efectos de enfado. */
  ink: 0x1e130f,
  smoke: 0xf7dcc0,
  sweat: 0x7c9cb0,
  sweatShine: 0xf7dcc0,
  /** La reputación al subir y la moneda del marcador. */
  good: 0x8fae5a,
  coin: 0xe0c060,
};

/** Fondo del lienzo vacío: un marrón de la paleta cálida. */
export const BACKGROUND_COLOR = '#3a2219';

/** Máximo tiempo real que avanza el reloj de golpe; evita saltos al volver de una pestaña oculta. */
export const CLOCK_MAX_STEP_MS = 100;

/** Umbrales de paciencia por defecto, como fracción de la barra (GDD §5.1). */
export const PATIENCE_THRESHOLDS = { calmAbove: 0.6, angryBelow: 0.3 };

/** Microjuegos: tiempos comunes a todos (ajustables). */
export const MICROGAME = {
  /**
   * Fracción de la duración base en cada dificultad. Casi no baja, porque cada nivel ya pide más: con
   * menos tiempo además, apretaba dos veces.
   */
  durationByDifficulty: { 1: 1, 2: 1, 3: 0.9 },
  /** Cuánto se ve la instrucción antes de empezar. */
  introMs: 700,
  /** Cuánto se ve el resultado antes de volver a la tienda. */
  outcomeMs: 900,
  /** Margen tras agotar el tiempo; si el microjuego sigue sin resolverse, se da por fallado. */
  overtimeMs: 500,
  /** Entre pasos de un mismo pedido se acorta todo, para no cortar el ritmo (§6). */
  chain: { nextIntroMs: 500, retryIntroMs: 400, nextOutcomeMs: 300, retryOutcomeMs: 600 },
};

/** La tienda en pantalla. */
export const SHOP_UI = {
  /** Tras acabar un pedido, cuánto se ignora el toque que empezaría el siguiente. */
  startGuardMs: 300,
};

/** El día en pantalla. */
export const DAY_UI = {
  /** Lo que dura el cartel grande que anuncia un evento. */
  bannerMs: 2_200,
  /** Cuando queda menos de esto para cerrar, el reloj avisa. */
  hurryMs: 30_000,
  /** Desde qué día se puede hacer pasar antes a un cliente de la cola (GDD §8.3). */
  chooseFromDay: 3,
  /** En la evaluación, cuánto se ignoran los toques: se suele llegar machacando. */
  pressGuardMs: 600,
  noticeMs: 3000,
  floatMs: 900,
};

export const SAVE_UI = {
  /** Lo que se ve un aviso sobre el guardado: más que los de la tienda, que hay que leerlo. */
  noticeMs: 6_000,
};

/** El sonido del juego (los canales de volumen están en `DEFAULT_SETTINGS`). */
export const AUDIO = {
  /** Volumen general. Con el de efectos por defecto queda en 0,3: el de la mesa de sonidos. */
  masterVolume: 0.375,
  /** Lo que tarda la música en entrar o en apagarse. */
  musicFadeMs: 700,
  /** Cuando el reloj avisa: cuánto se acelera la música, sin volverse aguda, y lo que tarda en coger ese ritmo. */
  musicHurry: { rate: 1.15, ms: 2500 },
  /** A cuánto baja la música mientras alguien habla. */
  musicDuck: 0.4,
  /** Quién se oye por encima de quién (`audio/mix.ts`). */
  mix: {
    /** Lo fuerte que deben oírse todas las acciones de los microjuegos, y cuánto se les puede tocar. */
    actionLoudness: 0.36,
    actionGain: { min: 0.85, max: 2.2 },
    /** Clientes, monedas, botones. */
    eventGain: 0.8,
    /** A cuánto bajan las voces y la música con un microjuego en marcha. */
    voiceWhilePlaying: 0.5,
    musicWhilePlaying: 0.7,
  },
  /** Se repiten mucho: cada vez suenan con un tono ligeramente distinto, para no cansar. */
  repetitive: [
    'intro.pedito',
    'moneda_coger',
    'moneda_soltar',
    'moneda',
    'tropa.tiro',
    'pasos',
    'chorro',
    'agitar',
    'plop',
    'coger',
    'encajar',
    'empujon',
    'tocarBoton',
    'corte',
    'masa',
    'crema',
    'sacar',
    'paso',
  ],
  /** Lo que ocurre a la vez se escalona para que no se pise. */
  delayMs: { customer: 250, coins: 500, streak: 700, goal: 900, story: 180 },
};

/** Días del modo historia. */
export const STORY_DAYS = 7;

/** Ajustes de una instalación nueva; volúmenes de 0 a 1. */
export const DEFAULT_SETTINGS = {
  musicVolume: 0.7,
  sfxVolume: 0.8,
  voiceVolume: 0.8,
  language: 'es',
} as const;

/** Paciencia de cada cliente normal (GDD §5.4). */
export const CLIENT_PATIENCE_MS = {
  abuela: 60_000,
  rana: 55_000,
  bailarina: 50_000,
  vater: 50_000,
  monja: 45_000,
  gallina: 45_000,
  luchador: 40_000,
  hamster: 40_000,
  enanos: 45_000,
  /** El esbirro del miniboss, en el modo infinito. */
  esbirro: 60_000,
  // Segunda ronda: valores de partida, a ajustar jugando.
  caballero: 60_000,
  funcionaria: 55_000,
  abueloRadio: 55_000,
  buzo: 55_000,
  mago: 50_000,
  alien: 50_000,
  centauro: 50_000,
  momia: 45_000,
  medioSenor: 45_000,
  opera: 40_000,
  dibujo: 40_000,
};

/** Mostrador y cola (GDD §4 y §5.3). */
export const SHOP = {
  /** Clientes a la vez, contando al atendido. */
  queueSize: 4,
  /** Reintentos por pedido, compartidos entre todos sus pasos. */
  retriesPerOrder: 2,
  /** Fracción de la barra de paciencia que quita un fallo. */
  failurePenalty: 0.15,
  /** Lo mismo por fallar un imprevisto: menos, porque no es culpa del aprendiz. */
  incidentPenalty: 0.1,
  /** Espera hasta el primer cliente del día. */
  firstArrivalMs: 1_000,
  /** Espera entre una llegada y la siguiente. */
  arrivalIntervalMs: { min: 6_000, max: 10_000 },
  /** Con el ritmo alto (`TEMPO`), lo que tarda el siguiente mientras haya menos de `hotQueue` clientes. */
  hotArrivalIntervalMs: { min: 3_000, max: 5_000 },
  hotQueue: 3,
};

/** Imprevistos (GDD §6.7). */
export const INCIDENTS = {
  /**
   * Probabilidad en cada pedido en el que puede salir uno. Como después de cada imprevisto hay un pedido
   * de descanso, con 1/2 sale en uno de cada tres.
   */
  chance: 0.5,
};

/** Desde qué día de la semana puede salir cada cosa (GDD §6.7 y §8.3): de lo normal a lo delirante. */
export const UNLOCK_DAY = {
  incidents: {
    espantar: 1,
    buscar: 1,
    cobrar: 1,
    aguantar: 1,
    clasificar: 1,
    alimentar: 3,
    abanicar: 3,
    proteger: 5,
    esconder: 5,
    esquivar: 5,
    pilotar: 7,
    trile: 7,
    saltar: 7,
    desenrollar: 2,
    afeitar: 2,
    desatascar: 4,
    conectar: 4,
    ordenar: 4,
    repetir: 6,
    foto: 6,
  },
  products: {
    pan_rebanadas: 1,
    barra: 1,
    magdalena: 1,
    tarta: 1,
    torre_profiteroles: 1,
    cafe: 1,
    caja_rosquillas: 1,
    brocheta: 2,
  },
  /** Los enanos no están: son invitados y vienen cuando los llama la agenda del día. */
  clients: {
    abuela: 1,
    monja: 1,
    luchador: 1,
    bailarina: 1,
    gallina: 1,
    hamster: 1,
    rana: 1,
    vater: 1,
    funcionaria: 2,
    abueloRadio: 2,
    opera: 3,
    caballero: 3,
    momia: 4,
    mago: 4,
    buzo: 5,
    medioSenor: 5,
    alien: 6,
    dibujo: 6,
    centauro: 7,
  },
};

/** La jornada (GDD §4). El objetivo es dinero ganado en el día. */
export const DAY = {
  /** Hora de cierre: a partir de aquí no entra nadie. */
  durationMs: 180_000,
  /** Monedas que hay que ganar para superar el día. */
  goal: 200,
  /** Las tres estrellas piden el objetivo por esto: sin jefe, menos, porque falta lo que él paga. */
  threeStarFactor: { boss: 2.25, noBoss: 1.4 },
  /** Fracción inicial del día en la que se castiga menos (GDD §7.3). */
  warmupFraction: 0.2,
};

/**
 * La semana (GDD §8.3): lo que cambia de un día a otro. El objetivo sube poco porque con más microjuegos
 * difíciles se gana menos. Los tres primeros días son para aprender; desde el 4, `tempo` aprieta de verdad.
 * Cada suceso sale varias veces el día que se estrena y ya no desaparece; el último día salen todos.
 * El ritmo de llegadas solo cambia para quien va lanzado: acelerarlo para todos hacía perder clientes.
 */
export const WEEK: readonly DayPlan[] = [
  { goal: DAY.goal, hardShare: 0, tempo: { from: 1, to: 1.1 } },
  { goal: 205, hardShare: 0.1, tempo: { from: 1, to: 1.15 }, quakes: 3 },
  { goal: 210, hardShare: 0.2, tempo: { from: 1, to: 1.2 }, quakes: 2, papers: 2 },
  { goal: 220, hardShare: 0.4, tempo: { from: 1, to: 1.35 }, quakes: 2, papers: 1, blackouts: 3 },
  { goal: 230, hardShare: 0.5, tempo: { from: 1.05, to: 1.4 }, quakes: 3, papers: 2, blackouts: 2 },
  {
    goal: 240,
    hardShare: 0.6,
    tempo: { from: 1.05, to: 1.45 },
    quakes: 2,
    papers: 2,
    blackouts: 2,
    dwarfs: 2,
  },
  {
    goal: 260,
    hardShare: 0.7,
    tempo: { from: 1.05, to: 1.5 },
    quakes: 3,
    papers: 2,
    blackouts: 3,
    dwarfs: 1,
    rush: true,
  },
];

export interface DayPlan {
  /** Monedas para superar el día. */
  goal: number;
  /** Parte de los microjuegos que sale en el nivel 2, de 0 a 1; el resto, en el 1. El 3 no se usa aún. */
  hardShare: number;
  /** Velocidad de los microjuegos al abrir, y hasta dónde sube encadenando pedidos perfectos. */
  tempo: { from: number; to: number };
  /** Si el día acaba en hora punta. */
  rush?: boolean;
  /** Cuántas veces se va la luz. */
  blackouts?: number;
  /** Cuántos pedos sísmicos. */
  quakes?: number;
  /** Cuántas veces se queda Pansin sin papel. */
  papers?: number;
  /** Cuántas veces vienen los tres enanos cabezones. */
  dwarfs?: number;
}

/** El ritmo que sigue al jugador (`core/tempo.ts`). Cuánto aprieta cada día está en `WEEK`. */
export const TEMPO = {
  /** Pedidos perfectos desde los que acelera, y con cuántos llega al tope. */
  hotFrom: 3,
  fullAt: 8,
  /** Tope con la hora punta incluida: por encima hay microjuegos que no dan tiempo. */
  maxSpeed: 1.6,
};

/** La hora punta: el último tramo del día, hasta que se va el último cliente (GDD §9.1). */
export const RUSH = {
  /** Fracción final de la jornada: 60 s de los 180. */
  lastFraction: 1 / 3,
  arrivalIntervalMs: { min: 4_000, max: 7_000 },
  tipFactor: 2,
  /**
   * Tempo de los demás microjuegos. A los de nivel 3 no se les suma: ya se acaban con décimas de sobra.
   * Traer más gente no bastaba: solo alargaba la cola, y la prisa no llegaba a las manos.
   */
  speed: 1.2,
  /**
   * Los únicos microjuegos que suben al nivel 3: agobian por prisa. Los de precisión (Hornear, Cortar,
   * Servir…) se fallaban casi siempre en ese nivel.
   */
  level3: ['amasar', 'espolvorear', 'espantar', 'aguantar', 'buscar'] as readonly string[],
};

/** Entre qué fracciones de la jornada caen las sorpresas; si hay hora punta, siempre antes de ella. */
export const SURPRISES = { min: 0.2, max: 0.95 };

/** Pansin se queda sin papel: hay que lanzarle rollos entre pedidos, o gasta el de la reputación. */
export const PAPER = {
  rolls: 3,
  /** Un pedido dura unos 10 s: da tiempo a acabar el que se tenga a medias. */
  totalMs: 25_000,
  /** Reputación que se pierde si no llegan. */
  penalty: 8,
};

/** Los tres enanos cabezones, disfrazados de señor alto. */
export const DWARFS = {
  /** En qué fracción de la jornada entra cada visita. */
  at: [0.4, 0.75],
  /** Lo que se llevan del bote, en cada visita, si el pedido no sale perfecto. */
  steals: 40,
};

/** El rescate (GDD §2.1). Ajustable: cuenta con lo que paga el jefe cada día. */
export const RANSOM = {
  total: 2_600,
  /** Desde qué parte del total se recupera a la amada a medias. */
  partialFrom: 0.6,
  /** Lo que rebaja la pista de los enanos. */
  clueDiscount: 0.1,
};

/** El pedo sísmico: un retortijón que avisa y un temblor que descoloca el microjuego. */
export const QUAKE = {
  /** El aviso: suenan las tripas y todavía no tiembla. */
  warnMs: 1_200,
  totalMs: 4_200,
  /** Cuánto se mueve la imagen, en píxeles. Lo que se toca no se mueve con ella. */
  amplitude: 13,
  /** Vaivenes por segundo. */
  frequency: 5,
};

/** El apagón (GDD §9): solo se ve un círculo de luz. Los tiempos son fracciones de la jornada. */
export const BLACKOUT = {
  /** Se reparten por igual entre estas dos fracciones: con tres, a los 45, 95 y 144 s de los 180. */
  start: { first: 0.25, last: 0.8 },
  /** 15 s. */
  lengthFraction: 1 / 12,
  /** Lo que tarda en volver la luz. */
  returnMs: 400,
  /** Radio de la luz, y el de los microjuegos que necesitan ver más. */
  radius: 150,
  wideRadius: 230,
  /** Hay que vigilar dos sitios a la vez o ver venir algo; con la luz pequeña serían injustos. */
  wide: [
    'equilibrar',
    'hornear',
    'cobrar',
    'espantar',
    'clasificar',
    'ensartar',
    'abanicar',
    'desenrollar',
    'afeitar',
  ] as readonly string[],
  /**
   * Aquí el dedo se aleja de lo que hay que mirar: la luz se queda en el centro, con el radio que hace falta
   * para llegar a todo lo imprescindible.
   */
  fixed: {
    alimentar: 300,
    trile: 380,
    proteger: 560,
    esconder: 540,
    esquivar: 540,
    desatascar: 360,
    conectar: 540,
    ordenar: 560,
    repetir: 560,
    foto: 540,
  } as Readonly<Record<string, number>>,
  /** Cuánto tapa. En táctil menos, porque para mirar hay que tocar, y tocar es jugar. */
  alpha: { mouse: 0.9, touch: 0.8 },
  /** Penumbra sobre la cola: se la sigue viendo. */
  queueAlpha: 0.45,
};

/** El jefe del día (GDD §6.3). */
export const BOSS = {
  /** Trozos del objeto. */
  pieces: 7,
  durationMs: 45_000,
  /** Cada cuánto se come uno. */
  biteEveryMs: 12_000,
  /** Lo que respeta un trozo recién puesto. */
  graceMs: 2_000,
  /** Monedas por el objeto entero; a medias, en proporción. */
  reward: 80,
};

/** El juego del alcalde: esculpir su estatua (`core/sculpture.ts`). Todo ajustable. */
export const SCULPTURE = {
  durationMs: 45_000,
  hitsPerPart: 4,
  /** Desde cuántas partes hechas cambia de opinión y sale una marca que no hay que tocar. */
  trapsFrom: 3,
  /** Desde cuántas partes hechas alarga la mano. */
  handFrom: 2,
  /** Lo que tarda en volver a intentarlo y en llegar a la estatua. */
  handEveryMs: 3_200,
  handReachMs: 2_300,
  /** Lo que se queda uno parado tras golpear donde no era. */
  stunMs: 600,
  /** Cuánto hay que tirar de la sábana, en píxeles de juego, y cuándo se cae sola. */
  pullPx: 220,
  sheetMs: 6_000,
  /** Monedas por la estatua entera; a medias, en proporción. */
  reward: 80,
};

/** El jefe en pantalla. */
export const BOSS_UI = {
  /**
   * Su entrada (GDD §6.3): todos quietos, huida, cae la persiana, silencio, tres golpes (`knockMs` cada
   * uno) y la abre (`openMs`); detrás, sale en grande, habla, se aparta hasta su sitio y se explican las
   * reglas. Se puede saltar tocando.
   */
  intro: {
    /** Solo el primer día, y antes que nada: portazo, silencio y Pansin cae en que falta alguien. */
    closedMs: 1_400,
    missingMs: 2_600,
    freezeMs: 350,
    fleeMs: 650,
    dropMs: 350,
    silenceMs: 900,
    knockMs: 350,
    enterMs: 300,
    /** Lo mínimo que se queda su frase; si es larga, lo que se tarda en leerla. */
    talkMs: 2_300,
    readMsPerLetter: 50,
    /** Lo que aguanta el bocadillo cuando acaba de hablar. */
    afterVoiceMs: 300,
    shrinkMs: 400,
    rulesMs: 3_500,
  },
  /** Lo que tarda en abrirse la persiana según cómo la abra (`ui/boss/openings.ts`). */
  openMs: { common: 1_100, key: 2_200 },
  /** Al acabar: se ve cómo ha quedado el objeto, vuelve a salir en grande, habla y cae la persiana. */
  outro: { lookMs: 1_200, enterMs: 300, talkMs: 3_200, closeMs: 900 },
  /** El peso de la persiana: rebote, sacudida, onomatopeya de cada golpe y polvo. */
  curtain: { bounceMs: 260, bouncePx: 24, shakePx: 9, shakeMs: 280, burstMs: 280, dustMs: 550 },
  /** Cuando queda menos de esto, el reloj avisa. */
  hurryMs: 10_000,
  biteMs: 900,
  /** Los pasos de una pantalla a otra. Van con el tiempo de juego, así que la pausa los para. */
  transition: {
    /** El microjuego que corta el jefe: cae y se desvanece. */
    leaveMs: 250,
    leavePx: 70,
    /** Su mundo se acerca mientras sube la persiana y se asienta al terminar. */
    worldZoom: 1.06,
    settleMs: 350,
    /** La mesa y su juego suben desde abajo, con un rebote. */
    riseMs: 420,
    risePx: 240,
    /** Bocadillo, cartel y reglas: lo que tardan en salir y en quitarse. */
    popMs: 200,
    /** La evaluación: aparece acercándose un poco. */
    revealMs: 280,
    revealZoom: 1.07,
    /** Al pasar de día, la persiana sube y deja ver la tienda. */
    raiseMs: 450,
  },
};

/** Reputación (GDD §7.1). Todo en puntos enteros. */
export const REPUTATION = {
  max: 100,
  /** La del primer día, y el centro del arrastre entre días. */
  start: 60,
  served: 3,
  /** Cada tantos pedidos perfectos seguidos hay un extra. */
  streakLength: 3,
  streakBonus: 3,
  stepFailed: 2,
  /** Con 8, perder un par de clientes hundía el día sin remedio: servir a uno solo da 3. */
  lost: 5,
  /** Cuánto pesan los castigos en el calentamiento y a oscuras. */
  lenientFactor: 0.5,
  /** Parte de la diferencia con `start` que pasa al día siguiente. */
  carryOver: 0.5,
};

/** Dinero (GDD §7.2). Todo en monedas enteras. */
export const MONEY = {
  /** Precio base de cada producto: más pasos, más valor. */
  prices: {
    pan_rebanadas: 6,
    barra: 10,
    magdalena: 10,
    tarta: 16,
    torre_profiteroles: 10,
    cafe: 6,
    caja_rosquillas: 10,
    brocheta: 6,
    bocata: 6,
    flotantes: 12,
    disparos: 12,
    bombardeo: 0,
    duelo: 0,
    abrazo: 0,
  },
  /** Multiplicador con la reputación a 0 y al máximo; entre medias, proporcional. */
  multiplier: { min: 0.5, max: 1.5 },
  /** Propina por rapidez: si al servir queda más de esta fracción de paciencia. */
  speedTipAbove: 0.6,
  speedTipRatio: 0.25,
  /** Propina por un pedido sin ningún fallo. */
  perfectTipRatio: 0.25,
  /** Monedas por cada imprevisto resuelto; se cobran al servir. */
  incidentTip: 4,
  /** Racha: cumplido el objetivo, lo que suma cada pedido perfecto seguido, y el tope por pedido. */
  streak: { perOrder: 2, max: 10 },
};

/** El modo infinito (prototipo, `docs/INFINITO.md`). Todo ajustable. */
export const INFINITE = {
  /** Cartas que caben en la mano, y entre cuántas se elige. */
  slots: 4,
  offer: 3,
  /** Lo que cuestan las potentes. */
  cardPrice: 100,
  /** Bocatas para cargar el pedo; uno de cada `bocataEvery` clientes pide uno. */
  bocatas: 3,
  bocataEvery: 6,
  fragments: 3,
  /** Clientes normales que hay que servir entre un esbirro y otro. */
  customersPerMinion: 7,
  /** Con los tres desatascadores, clientes que aún pasan antes de que llegue el jefe: al azar, para no saber cuándo. */
  bossWait: { min: 2, max: 4 },
  bossReward: 50,
  /** El sello del jefe espacial: cada cuántos pedidos servidos hace uno solo. */
  force: { every: 5 },
  /**
   * El váter: cada cliente harto cae dentro y, al llegar a `max`, se desborda y se acaba la partida. Los demás
   * son cuántos mete el miniboss si gana, cuántos se lleva la cadena y cuántos quedan tras huir con el pedo.
   */
  clog: { max: 5, boss: 1, flush: 5, afterFart: 1 },
  /** En la prórroga se cobra más: es el motivo para quedarse. */
  overtimePay: 1.5,
  /**
   * Las cartas. Los tiempos son los de su animación (`ui/infinite/cards`): hasta que llega la palmada, lo que el
   * tragado pasa fuera, lo que tardan en caer las monedas...
   */
  cards: {
    mano: { calm: 0.3, hitMs: 300 },
    buche: { ms: 5_600 },
    /** Cuenta desde que el harto se transforma: tarda 1,3 s en caer y la cola se queda parada 5. */
    salpicadura: { ms: 6_300 },
    estornudo: { pay: 2 },
    ojo: { tip: 3, afterMs: 1_500 },
    /** Unos diez pedidos. `everyMs`: lo que tarda cada vez, y lo que espera a que acabe de caer el último. */
    fontanero: { price: 120, everyMs: 1_700 },
    arte: { pay: 3, afterMs: 750 },
    llevar: { pay: 0.5, afterMs: 1_200 },
  },
  /** La dimensión aprieta un nivel cada tanto. */
  pressure: { everyMs: 30_000 },
  /** Lo que queda de la paciencia y de la espera entre clientes, por nivel de presión y por dimensión. */
  patience: { perLevel: 0.95, perLap: 0.92, min: 0.4 },
  arrivals: { perLevel: 0.94, perLap: 0.92, min: 0.4 },
  speed: { perLevel: 0.04, perLap: 0.08 },
  hardShare: { start: 0.1, perLap: 0.25 },
  /** Lo que hay que mantener pulsado el pedo, para no soltarlo sin querer. */
  holdMs: 500,
};

/** La historia del principio (ajustable: es el ritmo de los chistes). */
export const STORY = {
  /** Tras cada paso, cuánto se ignoran los toques: se llega tocando deprisa. */
  tapGuardMs: 350,
  /** Entre una onomatopeya y la siguiente. */
  soundStaggerMs: 500,
  /** Con la abuela servida, cuánto se la ve marcharse antes de seguir. */
  servedPauseMs: 900,
  /** En «fin del libro», cuándo pasa la página y cuánto tarda. */
  pageTurn: { delayMs: 250, ms: 600 },
  /** La calma tras el portazo: el silencio, la guarda de toques, la campanilla y los fundidos. */
  calm: { silenceMs: 2000, guardMs: 700, bellMs: 1600, fadeMs: 500 },
  /** Tras las viñetas, lo que tarda el plano en alejarse hasta el libro. */
  zoomOutMs: 900,
  /** Lo que tarda Pansin en bajar la carta. */
  slideMs: 700,
  /** En la oferta, lo que sigue con los ojos en el libro antes de mirarte. */
  lookUpMs: 450,
  /** Al cambiar de paso: el decorado sale de la oscuridad y el bocadillo sube a su sitio. */
  enter: { sceneMs: 260, bubbleMs: 180, bubblePx: 14, pageMs: 320, pagePx: 90 },
  /** Al explicar la reputación, lo que tarda el rollo de verdad en gastarse antes de volver a empezar. */
  rollDrainMs: 2600,
};

/** La escena de entrada «Anoche» (GDD §2.2): en qué milisegundo pasa cada cosa. */
export const ANOCHE = {
  at: {
    cramp: 3000,
    fart: 4200,
    /** Cuándo asoma cada cabezón. */
    dwarfs: [6200, 7500, 8800],
    lightsOut: 10_000,
    shout: 11_100,
    standUp: 13_000,
    /** Aquí se le bajan los brazos: se lo está pensando. */
    doubt: 13_850,
    /** Le rugen las tripas: por eso no va. */
    growl: 14_000,
    sit: 14_900,
    /** «…No voy.», con él ya casi sentado. */
    no: 15_400,
    /** Y, ya sentado, el pedo. */
    relief: 16_300,
    /** Se abre la puerta y salen con ella, ya están en la calle, arrancan y se han ido. */
    carry: 17_200,
    slow: 18_000,
    leave: 19_400,
    gone: 20_400,
    shoe: 19_000,
    /** Silencio, y enlaza con el título (`TITLE_DROP`). */
    end: 21_000,
  },
  /** Antes de asomar, cada enano llega corriendo, trepa por la fachada y se cuela por la ventana. */
  climb: { runMs: 900, upMs: 1100, inMs: 260 },
  /** Lo que dura el sonido de una carrera, para encadenar otra. */
  runSoundMs: 1450,
  /** Entre paso y paso de los enanos a la carrera. */
  stepMs: 240,
  shoeFallMs: 420,
};

/** La entrada a la tienda: del título hasta Pansin, andando. En qué milisegundo pasa cada cosa. */
export const ENTRADA = {
  stepMs: 640,
  walks: {
    toShop: { from: 300, steps: 4 },
    inside: { from: 4000, steps: 2 },
    toBathroom: { from: 9300, steps: 5 },
  },
  at: {
    /** Se abre la puerta de la calle, y se cruza. */
    door: 3000,
    enter: 3600,
    lookLeft: 5400,
    lookRight: 7100,
    /** Se abre la del baño, y ahí está. */
    open: 12_900,
    bathroom: 13_450,
    end: 16_200,
  },
  /** Lo que tarda en girar la cabeza, y en asentarse el plano del baño. */
  lookMs: 900,
  settleMs: 1600,
  /** Los ruidos, desde que se entra: casi pegados, y más seguidos al acercarse. Está en un buen apuro. */
  noises: [
    { at: 3250, sound: 'bell' },
    { at: 3900, sound: 'cramp' },
    { at: 4650, sound: 'fart' },
    { at: 5350, sound: 'plop' },
    { at: 6000, sound: 'cramp' },
    { at: 6700, sound: 'fart' },
    { at: 7350, sound: 'plop' },
    { at: 7950, sound: 'fart' },
    { at: 8600, sound: 'cramp' },
    { at: 9200, sound: 'fart' },
    { at: 9800, sound: 'plop' },
    { at: 10_350, sound: 'fart' },
    { at: 10_900, sound: 'cramp' },
    { at: 11_450, sound: 'fart' },
    { at: 11_950, sound: 'plop' },
    { at: 12_450, sound: 'fart' },
    { at: 13_600, sound: 'cramp' },
    { at: 14_150, sound: 'fart' },
    { at: 14_700, sound: 'plop' },
    { at: 15_200, sound: 'fart' },
  ] as const,
  /** Adónde mira la cámara, en cada decorado. */
  cameras: {
    street: { door: { x: 480, y: 430, zoom: 2.2 }, through: { x: 480, y: 440, zoom: 3.6 } },
    shop: {
      middle: { x: 480, y: 262, zoom: 1.5 },
      left: { x: 290, y: 245, zoom: 1.5 },
      right: { x: 670, y: 245, zoom: 1.5 },
      door: { x: 836, y: 215, zoom: 2.6 },
      through: { x: 836, y: 215, zoom: 3.6 },
    },
    bathroom: { x: 480, y: 260, zoom: 1.3 },
  },
};

/** Los finales (GDD §2.1): la misma calle, siete noches después. En qué milisegundo pasa cada cosa. */
export const ENDING = {
  /** Lo común a los tres. */
  at: {
    /** Pansin sale con el saco, lo deja, se retuerce y corre al baño. */
    out: 1700,
    drop: 3100,
    cramp: 3500,
    run: 4500,
    toilet: 5500,
    /** Llegan los tres. */
    dwarfs: 6000,
    arrived: 7600,
    /** Cuentan. */
    count: 7900,
    verdict: 10_100,
  },
  fleeMs: 1300,
  fadeMs: 700,
  /** `flee`: se van con el saco. `out`: vuelve a salir Pansin. `end`: ya en negro. */
  full: {
    flee: 11_500,
    carry: 13_200,
    dropped: 15_800,
    shout: 16_300,
    yes: 17_500,
    out: 18_700,
    end: 21_300,
  },
  partial: { flee: 11_600, back: 13_300, box: 14_400, out: 16_000, end: 19_000 },
  failed: { flee: 12_200, rain: 13_700, out: 14_900, end: 18_400 },
};

/** El título que cae sobre la fachada (GDD §2.3) y, detrás, los carteles del menú. */
export const TITLE_DROP = {
  /** Cuándo empieza a caer cada cosa; `flush` es la cisterna. */
  at: { pansin: 150, bakery: 850, flush: 2200, shitty: 2900, signs: 4000 },
  fallMs: 340,
  bounceMs: 320,
  bouncePx: 26,
  squashMs: 160,
  shakeMs: 280,
  shakePx: 9,
  dustMs: 650,
  /** Entre cartel y cartel, y lo que tarda cada uno. */
  signStepMs: 240,
  signFallMs: 230,
  signBounceMs: 180,
  signBouncePx: 9,
  /** SHITTY colgando del clavo: ángulos en grados, horario en positivo. */
  swing: {
    entry: -16,
    rest: 8,
    periodMs: 900,
    /** En cuánto se le va el primer balanceo. */
    dampMs: 800,
    idle: 1.2,
    idlePeriodMs: 2600,
  },
};

/** El menú principal (GDD §2.3). */
export const MENU = {
  /** Al cambiar de momento, cuánto se ignoran los toques. */
  tapGuardMs: 350,
  /** Tras el toque, la cámara baja del cielo a la panadería. */
  panMs: 1900,
  /** «Historia»: amanece y se lleva el título hacia arriba; la calle se queda para la entrada. */
  dawnMs: 1100,
  fadeMs: 700,
  /** El amanecer: cielo azul claro arriba y luz cálida a ras de calle. Un solo color lo teñía todo. */
  dawn: { sky: 0x3f7fc4, street: 0xf0a868, alpha: 0.62 },
  /** «Infinito», cerrado: cuánto se menea. */
  wobbleMs: 500,
  /** Los ruidos de Pansin: el primero, los huecos entre ellos y lo que dura cada uno. */
  noise: {
    firstMs: [3500, 5500] as const,
    gapMs: [6000, 11_000] as const,
    lastsMs: 900,
  },
};

/** La huida al baño, tras el «¡ME CAGO!»: del mostrador a la puerta del fondo, y se encierra. */
export const CARRERA = {
  at: {
    /** Aguanta un instante, apretando, y echa a correr. */
    run: 350,
    open: 1700,
    inside: 2450,
    slam: 2750,
    end: 4300,
  },
  /** La cámara se acerca un poco a la puerta con él. */
  camera: { x: 640, y: 250, zoom: 1.25 },
  /** Los pedos, uno por zancada y cada vez más seguidos; el último, ya encerrado. */
  farts: [450, 850, 1200, 1500, 1750, 1960, 2130, 2270, 2390],
  last: 3150,
};

/**
 * El portazo en las narices y la salida del baño (PLAN, T1B.39), sin cortes: la puerta se cierra, se oye
 * el apuro detrás, se abre, y se retrocede con él hasta el mostrador.
 */
export const PORTAZO = {
  at: {
    /** El golpe: hasta aquí la puerta se viene encima. */
    slam: 240,
    open: 4400,
    /** Sale corriendo y llega a su sitio, con los brazos en alto. */
    out: 4500,
    arrive: 6000,
    end: 6500,
  },
  /** Se retrocede a pasos cortos: viene derecho hacia ti. */
  back: { from: 4650, steps: 3 },
  stepMs: 450,
  wordMs: 1000,
  shakeMs: 450,
  dustMs: 900,
  /** `jolt`: cuánto se sacude la puerta con cada golpe de dentro. */
  noises: [
    { at: 240, word: 'slam', sound: 'intro.portazo', jolt: 1 },
    { at: 1000, word: 'flush', sound: 'intro.cisterna', jolt: 0 },
    { at: 1750, word: 'fart', sound: 'intro.pedo', jolt: 0 },
    { at: 2350, word: 'crash', sound: 'intro.chichon', jolt: 0.5 },
    { at: 2950, word: 'cramp', sound: 'intro.tripas', jolt: 0 },
    { at: 3500, word: 'crash', sound: 'derrumbe', jolt: 0.7 },
  ] as const,
  /** Frente a la puerta cerrada. */
  camera: { x: 836, y: 215, zoom: 2.6 },
};
