/** Dónde va cada cosa de «Adivina el sueño», en píxeles de juego, y qué toca el dedo. Sin Phaser. */
import type { Point, Rect } from '../../ui/coords';
import type { Alarm } from './logic';

/** La nube donde sueña. */
export const CLOUD: Rect = { x: 424, y: 142, width: 376, height: 200 };
export const DREAM_AT: Point = { x: CLOUD.x + CLOUD.width / 2, y: CLOUD.y + CLOUD.height / 2 };
/** Píxeles por unidad de la silueta soñada. */
export const DREAM_SCALE = 1.35;
/** La moneda que se apaga. */
export const COIN = { x: 364, y: 222, r: 34 };
/** El tarro de sueños: ahí se ven los trozos. */
export const JAR: Rect = { x: 838, y: 160, width: 96, height: 172 };
export const HINT_Y = 357;

const CARD = { y: 374, width: 112, height: 136, gap: 10, center: 628 };

export function cardRects(count: number): Rect[] {
  const { y, width, height, gap, center } = CARD;
  const left = center - (count * width + (count - 1) * gap) / 2;
  return Array.from({ length: count }, (_, i) => ({
    x: left + i * (width + gap),
    y,
    width,
    height,
  }));
}

/** La carta que hay bajo el dedo, o -1. */
export const cardAt = (count: number, { x, y }: Point) =>
  cardRects(count).findIndex(
    (rect) => x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height,
  );

/** Los sitios de los despertadores: dos filas de cuatro. */
export const SLOTS: readonly Point[] = [310, 450].flatMap((y) =>
  [384, 508, 632, 756].map((x, i) => ({ x: x + (y > 400 ? 14 - i * 6 : 0), y })),
);
export const ALARM_REACH = 54;

/** El despertador que suena bajo el dedo, o -1. */
export const alarmAt = (alarms: readonly Alarm[], { x, y }: Point) =>
  alarms.findIndex((alarm) => {
    const at = SLOTS[alarm.slot]!;
    return alarm.ringing && Math.hypot(x - at.x, y - at.y) <= ALARM_REACH;
  });

/** El ojo que se le va abriendo y el medidor de ruido. */
export const EYE: Point = { x: 570, y: 180 };
export const METER: Rect = { x: 420, y: 224, width: 300, height: 26 };
