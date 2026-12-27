/**
 * Cuándo se explica que se puede colar a alguien (GDD §8.3): una vez, el día que se desbloquea, y solo
 * cuando hay a quién elegir y nada más que atender. Sin Phaser; pintarlo es cosa de `ChoiceLessonView`.
 */
import { DAY_UI } from '../../config';
import type { Point, Rect } from '../coords';
import { SLOT_X, slotRect } from './queueLayout';

export interface ShopMoment {
  day: number;
  /** Los que esperan detrás del atendido y ya están quietos en su sitio. */
  waiting: number;
  /** Hay un pedido en marcha, o un microjuego aún en pantalla. */
  serving: boolean;
  /** Hay un suceso: apagón, papel… Bastante tiene ya. */
  busyEvent: boolean;
}

export const isTimeToTeach = ({ day, waiting, serving, busyEvent }: ShopMoment): boolean =>
  day === DAY_UI.chooseFromDay && waiting > 0 && !serving && !busyEvent;

/** Lo iluminado: todos los que se pueden colar. */
export function waitingLight(waiting: number): Rect {
  const first = slotRect(1);
  const last = slotRect(Math.min(waiting, SLOT_X.length - 1));
  return { x: first.x - 6, y: 8, width: last.x + last.width - first.x + 12, height: 112 };
}

/** La punta de la mano, bajo el segundo de la cola. */
export const CHOICE_HAND: Point = { x: SLOT_X[1]!, y: 124 };
