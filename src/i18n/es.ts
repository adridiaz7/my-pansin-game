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
    open: 'Toca para abrir',
    goalReached: '¡Objetivo cumplido!',
    closed: 'CERRADO',
    tip: (amount: number) => `propina +${amount}`,
    passed: 'Superado',
    failed: 'Suspendido',
    earned: (earned: number, goal: number) => `Ganado: ${earned} de ${goal}`,
    served: (served: number, perfect: number) => `Servidos: ${served} (perfectos: ${perfect})`,
    lost: (lost: number) => `Perdidos: ${lost}`,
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
  /** Sustitutos de los microjuegos que faltan; solo en desarrollo (`?relleno=1`). */
  standIn: { instruction: '¡ELIGE!', success: 'ACERTAR', failure: 'FALLAR' },
  /** Nombre e instrucción (1–3 palabras) de cada microjuego, por `id`. */
  microgames: {
    _plantilla: { name: '¡Dorado!', instruction: '¡DORADO!' },
    amasar: { name: 'Amasar', instruction: '¡AMASA!' },
    cortar: { name: 'Cortar', instruction: '¡CORTA!' },
    hornear: { name: 'Hornear', instruction: '¡SÁCALO!' },
    decorar: { name: 'Decorar', instruction: '¡DECORA!' },
  },
};
