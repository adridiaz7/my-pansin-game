import { BLACKOUT, GAME_WIDTH, MICROGAME_AREA } from '../../config';
import type { Point } from '../coords';

/** Lo que comparten la tienda y el microjuego para pintar la misma oscuridad. */
export interface Lights {
  /** De 0 (luz normal) a 1 (a oscuras). */
  level: number;
  /** El último sitio por el que ha pasado el dedo o el ratón. */
  pointer: Point;
  /** En táctil mirar es tocar: la oscuridad es menos cerrada. */
  touch: boolean;
}

export const createLights = (): Lights => ({
  level: 0,
  pointer: { x: GAME_WIDTH / 2, y: MICROGAME_AREA.normal.full.y + 190 },
  touch: false,
});

/** Un parpadeo de fluorescente viejo: dos amagos y se va del todo. Pocos y lentos, para no molestar. */
const FLICKER = [
  { untilMs: 180, level: 0.7 },
  { untilMs: 480, level: 0.15 },
  { untilMs: 660, level: 0.85 },
  { untilMs: 900, level: 0.3 },
];

/** Cómo de oscuro está a los `sinceMs` de irse la luz, o de volver. */
export function blackoutLevel(dark: boolean, sinceMs: number): number {
  if (!dark) return Math.max(0, 1 - sinceMs / BLACKOUT.returnMs);
  return FLICKER.find(({ untilMs }) => sinceMs < untilMs)?.level ?? 1;
}

/** Dónde cae la luz: con el dedo, salvo en los de machacar y los de `BLACKOUT.fixed`, que la tienen en el centro. */
export function lightSpot(
  { pointer }: Lights,
  microgame?: {
    id: string;
    usesActionButton: boolean;
    area: Point & { width: number; height: number };
  },
): Point & { radius: number } {
  if (!microgame) return { ...pointer, radius: BLACKOUT.radius };
  const { id, usesActionButton, area } = microgame;
  const fixed = BLACKOUT.fixed.includes(id);
  if (!fixed && !usesActionButton) {
    const wide = BLACKOUT.wide.includes(id);
    return { ...pointer, radius: wide ? BLACKOUT.wideRadius : BLACKOUT.radius };
  }
  return {
    x: area.x + area.width / 2,
    y: area.y + area.height / 2,
    radius: fixed ? BLACKOUT.fixedRadius : BLACKOUT.wideRadius,
  };
}
