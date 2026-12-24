/** Textos visibles del juego (ESPECIFICACIONES §9). */
export const es = {
  loading: 'Cargando…',
  rotateDevice: 'Gira el dispositivo para jugar',
  actionButton: '¡YA!',
  microgameSuccess: '¡BIEN!',
  microgameFailure: '¡PUAJ!',
  /** El día: presentación, avisos y evaluación. */
  day: {
    title: (day: number) => `Día ${day}`,
    goal: (goal: number) => `Gana ${goal} monedas antes de cerrar.`,
    reputation: 'REPUTACIÓN',
    open: 'Toca para abrir',
    goalReached: '¡Objetivo cumplido!',
    closed: 'CERRADO',
    rush: '¡HORA PUNTA!',
    /** Frases provisionales: las definitivas las pone el autor. */
    quake: '¡GRRROUUUM!\n¡AGÁRRATE!',
    paper: '¡NO QUEDA PAPEL!\n¡LÁNZAME ROLLOS!',
    throwPaper: (left: string) => `¡TÓCALOS! ${left}`,
    paperDelivered: '¡Salvado!',
    paperMissed: '¡HE USADO EL TUYO!',
    dwarfs: '¿Y ESE SEÑOR\nTAN ALTO?',
    clue: '¡SE LES HA CAÍDO\nUNA PISTA!',
    robbed: (coins: number) => `¡ERAN ELLOS!\n¡TE ROBAN ${coins}!`,
    dwarfsAway: '¡ERAN ELLOS!',
    blackout: '¡SE FUE LA LUZ!\n¡Y YO AQUÍ!',
    rushTips: 'PROPINAS x2',
    tip: (amount: number) => `propina +${amount}`,
    passed: 'Superado',
    failed: 'Suspendido',
    earned: (earned: number, goal: number) => `Ganado: ${earned} de ${goal}`,
    served: (served: number, perfect: number, lost: number) =>
      `Servidos: ${served} (perfectos: ${perfect}) · Perdidos: ${lost}`,
    ransom: (pot: number, price: number) => `Rescate: ${pot} de ${price}`,
    clueFound: 'pista: rebajado',
    stolen: (coins: number) => `robado: ${coins}`,
    streak: (count: number) => `RACHA x${count}`,
    streakBroken: '¡A LA MIERDA!',
    streakSummary: (best: number, earned: number) => `Mejor racha: ${best} (+${earned} monedas)`,
    repeat: 'Repetir el día',
    next: 'Siguiente día',
    toEnding: 'Pagar el rescate',
    copy: 'Copiar resumen',
    copied: 'Copiado',
    closeBox: 'Cerrar',
    /** Lo que dice Pansín al abrir cada día. Provisionales, salvo la primera. */
    openings: [
      'Yo estaré en el baño. No preguntes.',
      'Anoche cené lentejas. Si algo tiembla, soy yo.',
      'Queda poco papel. Estate atento a mis gritos.',
      'La luz parpadea. O soy yo, que me estoy yendo.',
      'Hoy tengo el cuerpo revuelto. Más.',
      'No te fíes de nadie. Y menos si es bajito.',
      'Es el último día. Hoy viene todo el barrio.',
    ],
    /** Los tres finales (GDD §2.1). Provisionales. */
    endings: {
      full: {
        title: 'Rescate completo',
        text: '¡Mi amada! ¡Has vuelto! Dame un abrazo… Espera. Ahora vengo.',
      },
      partial: {
        title: 'Rescate a medias',
        text: 'Me la devuelven por partes. De momento, el sombrero.',
      },
      failed: {
        title: 'Rescate fallido',
        text: 'Se la quedan. Al menos ellos tienen dos baños.',
      },
    },
    restart: 'Empezar de nuevo',
    verdicts: {
      three: 'Demasiado bien. Me preocupa que no me necesites.',
      two: 'Aceptable. He visto salir cosas peores de mí.',
      missed: 'Con esto no rescatamos ni una magdalena.',
      reputation: 'Hay una denuncia y una pintada. Cerramos.',
    },
  },
  /** La partida guardada: el panel del principio y sus avisos. Frases provisionales. */
  save: {
    title: 'Pansín',
    saved: 'Tienes una partida a medias.',
    finished: 'La semana ya ha terminado.',
    continue: (day: number) => `Continuar (día ${day})`,
    ending: 'Ver el final',
    newGame: 'Partida nueva',
    confirm: 'Se borrará la partida guardada. ¿Seguro?',
    erase: 'Sí, borrar',
    cancel: 'No, volver',
    notices: {
      damaged: 'La partida guardada estaba rota. Se ha apartado una copia y toca empezar de cero.',
      damagedNoBackup:
        'La partida guardada estaba rota y no se ha podido copiar. Toca empezar de cero.',
      future:
        'Tu partida es de una versión más nueva del juego. No se toca: ahora no se guarda nada.',
      noStorage: 'El navegador no deja guardar: se puede jugar, pero se perderá al cerrar.',
    },
  },
  /** El jefe del día 1 (GDD §5.5). Textos provisionales: las frases las pone el autor. */
  boss: {
    name: 'EL ALCALDE',
    bell: '¡TILÍN, TILÍN!',
    rules: 'Cada acierto pone un trozo de su estatua. Él se la va comiendo, y si fallas, más.',
    phrases: {
      enter: 'Joven, vengo a por mi estatua. Tamaño natural. Bueno, más grande.',
      won: 'Soy yo. Qué guapo. Póngala en la plaza, si llega.',
      lost: 'Me ha sabido a poco. Como su servicio.',
    },
    start: 'Toca para empezar',
    bite: '¡ÑAM!',
    completed: '¡ESTATUA LISTA!',
    timeUp: '¡SE ACABÓ!',
    summary: (pieces: number, total: number, coins: number) =>
      `Alcalde: ${pieces} de ${total} trozos (+${coins} monedas)`,
  },
  /** La historia del principio: el guion aprobado, al pie de la letra (PLAN, hito 1B). */
  story: {
    tap: 'Toca',
    skip: 'SALTAR',
    busy: '…Ocupado.',
    kidnapped: '¡Han secuestrado a mi amada!',
    dwarfs: 'Fue anoche. Vinieron tres enanos cabezones.',
    heard: 'Lo oí todo, pero me estaba cagando vivo.',
    ransom: 'Quieren una pasta. En siete días.',
    sevenDays: 'Joder, siete días… y yo sin poder salir del váter.',
    offer: '¡Eh, tú! ¿Te gustaría trabajar aquí?',
    no: 'No, la verdad',
    notAtAll: 'Para nada',
    toWork: 'Me la suda, a currar.',
    hint: '¡Toca el bocadillo, coño!',
    reputation: 'Ese rollo es tu reputación. Si la cagas, se gasta. Y sin papel, cerramos.',
    /** Si cambian el objetivo o la duración (`DAY`), cambia la frase: un test lo recuerda. */
    goal: 'Doscientas monedas al día. Y a los tres minutos, cierro.',
    streak:
      '¿Ya las tienes? Pues no pares: cada pedido sin cagarla paga más. Si fallas, a tomar por culo la racha.',
    run: 'Pues ya sabes. ¡ME CAGO!',
    /** Los sonidos, escritos mientras no haya audio. */
    sounds: {
      steps: 'TAP, TAP, TAP',
      bell: '¡TILÍN!',
      cramp: 'GRRRUIC',
      fart: 'PRRRT',
      waterfall: 'CHOF CHOF',
      plop: '¡PLOF!',
      slam: '¡PLAM!',
    },
  },
  /** Sustitutos de los microjuegos que faltan; solo en desarrollo (`?relleno=1`). */
  standIn: { instruction: '¡ELIGE!', success: 'ACERTAR', failure: 'FALLAR' },
  /** Onomatopeyas de "¡Espanta!". */
  espantar: { plaf: '¡PLAF!', pruu: '¡PRUU!', notThatOne: '¡ESA NO!' },
  /** Nombre e instrucción (1–3 palabras) de cada microjuego, por `id`. */
  microgames: {
    _plantilla: { name: '¡Dorado!', instruction: '¡DORADO!' },
    amasar: { name: 'Amasar', instruction: '¡AMASA!' },
    cortar: { name: 'Cortar', instruction: '¡CORTA!' },
    hornear: { name: 'Hornear', instruction: '¡SÁCALO!' },
    decorar: { name: 'Decorar', instruction: '¡DECORA!' },
    equilibrar: { name: 'Equilibrar', instruction: '¡EQUILIBRA!' },
    espantar: { name: 'Espantar palomas', instruction: '¡ESPANTA!' },
    buscar: { name: 'Objetos perdidos', instruction: '¡BUSCA!' },
    cobrar: { name: 'Cobrar', instruction: '¡COBRA!' },
    servir: { name: 'Servir café', instruction: '¡SIRVE!' },
    espolvorear: { name: 'Espolvorear', instruction: '¡ESPOLVOREA!' },
    empaquetar: { name: 'Empaquetar', instruction: '¡EMPAQUETA!' },
    aguantar: { name: 'Aguantar la puerta', instruction: '¡AGUANTA!' },
  },
  /** Onomatopeyas de "¡Cobra!". */
  cobrar: { achoo: '¡ACHÍS!' },
};
