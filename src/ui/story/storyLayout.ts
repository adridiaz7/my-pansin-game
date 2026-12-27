import { GAME_HEIGHT } from '../../config';
import type { Point, Rect } from '../coords';

/** Dónde va cada cosa de la historia, sin Phaser: así los tests saben dónde tocar. */

/**
 * Saltar y el sonido, dos redondeles juntos. La zona que se toca es mucho mayor que el dibujo, para el dedo.
 */
export interface StoryControls {
  mute: { zone: Rect; icon: Point };
  skip: { zone: Rect; icon: Point };
}
const controlsAt = (x: number, y: number, iconY: number): StoryControls => ({
  mute: { zone: { x, y, width: 80, height: 80 }, icon: { x: x + 55, y: iconY } },
  skip: { zone: { x: x + 80, y, width: 80, height: 80 }, icon: { x: x + 105, y: iconY } },
});
export const STORY_CONTROLS = {
  top: controlsAt(800, 0, 34),
  /** Al explicar el marcador: la esquina de arriba es suya, y la de abajo a la derecha, de Pansin. */
  low: controlsAt(0, 460, 506),
};
export type ControlsPlace = keyof typeof STORY_CONTROLS;
export const CONTROL_RADIUS = 15;
/** En su sitio de casi siempre, fuera de la zona de los microjuegos. */
export const SKIP_BUTTON: Rect = STORY_CONTROLS.top.skip.zone;

/** El texto de un paso. */
export const TEXT_BOX: Rect = { x: 120, y: 410, width: 720, height: 100 };

/** El triangulito de "toca para seguir": en la esquina del texto, haya o no texto. */
export const NEXT_CUE = { x: 812, y: 484 };

/** La pregunta y sus dos respuestas. */
export const QUESTION_BOX: Rect = { x: 390, y: 180, width: 500, height: 130 };
/** La pregunta tras el mostrador: a la derecha de Pansin, para no taparle la cara ni el libro. */
export const COUNTER_QUESTION: Rect = { x: 636, y: 130, width: 310, height: 140 };
/** Las respuestas: tus bocadillos, que salen de abajo, y la zona que se toca de cada uno. */
export const OPTION_BUBBLES: readonly [Rect, Rect] = [
  { x: 160, y: 432, width: 190, height: 50 },
  { x: 476, y: 432, width: 380, height: 50 },
];
/** Hacia ti, que estás abajo y en medio. */
export const OPTION_TAILS: readonly [Point, Point] = [
  { x: 310, y: 545 },
  { x: 620, y: 545 },
];
export const OPTION_BUTTONS: readonly [Rect, Rect] = [
  { x: 135, y: 410, width: 240, height: 100 },
  { x: 455, y: 410, width: 422, height: 100 },
];

/** Lo que queda iluminado en el pedido guiado: la abuela y su bocadillo. */
export const SPOTLIGHT: Rect = { x: 92, y: 8, width: 252, height: 112 };
/** Punta de la mano que enseña a tocar el bocadillo. */
export const HAND_TIP = { x: 284, y: 92 };

/** Cuando enseña algo, Pansin se asoma por abajo a la derecha, y habla hacia la izquierda. */
export const TEACHER: Point = { x: 800, y: GAME_HEIGHT + 60 };
export const TEACHER_TAIL: Point = { x: 758, y: 352 };
/** Lo que dice: una explicación, o un grito corto. */
export const TEACHER_BOX: Rect = { x: 210, y: 256, width: 465, height: 146 };
export const SHOUT_BOX: Rect = { x: 270, y: 290, width: 400, height: 84 };

/** El tutorial sobre el marcador de verdad: qué se ilumina y dónde señala la mano, desde abajo. */
export const POINTERS = {
  reputation: { light: { x: 6, y: 8, width: 82, height: 92 }, hand: { x: 47, y: 104 } },
  goal: { light: { x: 784, y: 4, width: 176, height: 80 }, hand: { x: 872, y: 88 } },
  streak: { light: { x: 784, y: 4, width: 176, height: 118 }, hand: { x: 876, y: 128 } },
} as const satisfies Record<string, { light: Rect; hand: Point }>;
/** El triangulito de seguir, dentro de ese bocadillo. */
export const LESSON_CUE = { x: 650, y: 378 };

/** El libro que Pansin tiene en las manos: el centro de su lomo por arriba, su ancho y su alto. */
export const BOOK = { x: 434, y: 265, width: 106, height: 78 };
