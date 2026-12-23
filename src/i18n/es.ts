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
    bathroom: 'Yo estaré en el baño. No preguntes.',
    reputation: 'REPUTACIÓN',
    open: 'Toca para abrir',
    goalReached: '¡Objetivo cumplido!',
    closed: 'CERRADO',
    tip: (amount: number) => `propina +${amount}`,
    passed: 'Superado',
    failed: 'Suspendido',
    earned: (earned: number, goal: number) => `Ganado: ${earned} de ${goal}`,
    served: (served: number, perfect: number) => `Servidos: ${served} (perfectos: ${perfect})`,
    lost: (lost: number) => `Perdidos: ${lost}`,
    streak: (count: number) => `RACHA x${count}`,
    streakBroken: '¡A LA MIERDA!',
    streakSummary: (best: number, earned: number) => `Mejor racha: ${best} (+${earned} monedas)`,
    repeat: 'Repetir el día',
    next: 'Siguiente día',
    copy: 'Copiar resumen',
    copied: 'Copiado',
    closeBox: 'Cerrar',
    weekOver: 'Se acabó la semana',
    pot: (pot: number) => `Bote: ${pot} monedas`,
    restart: 'Empezar de nuevo',
    verdicts: {
      three: 'Demasiado bien. Me preocupa que no me necesites.',
      two: 'Aceptable. He visto salir cosas peores de mí.',
      missed: 'Con esto no rescatamos ni una magdalena.',
      reputation: 'Hay una denuncia y una pintada. Cerramos.',
      week: 'Siete días. Sigo vivo. Más o menos.',
    },
  },
  /** El jefe del día 1 (GDD §5.5). Textos provisionales: las frases las pone el autor. */
  boss: {
    name: 'EL ALCALDE',
    order: 'Quiere una estatua suya de chocolate. Gigante.',
    rules: 'Cada acierto pone un trozo. Él se la va comiendo, y si fallas, más.',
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
  },
  /** Onomatopeyas de "¡Cobra!". */
  cobrar: { achoo: '¡ACHÍS!' },
};
