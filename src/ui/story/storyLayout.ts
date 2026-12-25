import type { Rect } from '../coords';

/** Dónde va cada cosa de la historia, sin Phaser: así los tests saben dónde tocar. */

/** Siempre visible, arriba a la derecha: fuera de la zona de los microjuegos. */
export const SKIP_BUTTON: Rect = { x: 856, y: 24, width: 88, height: 80 };

/** El texto de un paso. */
export const TEXT_BOX: Rect = { x: 120, y: 410, width: 720, height: 100 };

/** El triangulito de "toca para seguir": en la esquina del texto, haya o no texto. */
export const NEXT_CUE = { x: 812, y: 484 };

/** La pregunta y sus dos respuestas. */
export const QUESTION_BOX: Rect = { x: 390, y: 180, width: 500, height: 130 };
/** La pregunta en el baño: a la derecha de Pansín, para no taparle la cara ni el libro. */
export const BATHROOM_QUESTION: Rect = { x: 636, y: 130, width: 310, height: 140 };
export const OPTION_BUTTONS: readonly [Rect, Rect] = [
  { x: 150, y: 420, width: 300, height: 80 },
  { x: 510, y: 420, width: 300, height: 80 },
];

/** Lo que queda iluminado en el pedido guiado: la abuela y su bocadillo. */
export const SPOTLIGHT: Rect = { x: 92, y: 8, width: 252, height: 112 };
/** Punta de la mano que enseña a tocar el bocadillo. */
export const HAND_TIP = { x: 284, y: 92 };

/** El grito de Pansín durante el pedido guiado: a la derecha del bocadillo. */
export const HINT_BOX: Rect = { x: 370, y: 28, width: 340, height: 64 };
