/** Dónde va cada cosa de «Señales de humo» alrededor de la silueta, en píxeles de juego. Sin Phaser. */
import type { Point, Rect } from '../../ui/coords';

/** La columna del pedido, a la derecha de donde se dibuja. */
export const ORDER: Rect = { x: 802, y: 232, width: 140, height: 288 };
/** El barco lejano que recibe las señales. */
export const SHIP: Point = { x: 872, y: 198 };
/** El canuto, de abajo arriba, en cuatro tramos; las tres tabletas, apiladas a su lado. */
export const JOINT = { x: 836, bottom: 478, segment: 54 };
export const CHOCOLATE = { x: 902, bottom: 478, width: 60, height: 48 };
export const COUNT: Point = { x: 872, y: 502 };

export type Part = { kind: 'joint' | 'chocolate'; index: number };

/** En qué orden llega el pedido: una parte por señal. */
export const PARTS: readonly Part[] = Array.from({ length: 7 }, (_, i) => ({
  kind: i % 2 ? 'chocolate' : 'joint',
  index: Math.floor(i / 2),
}));

/** El centro de una parte. */
export function partAt({ kind, index }: Part): Point {
  return kind === 'joint'
    ? { x: JOINT.x, y: JOINT.bottom - JOINT.segment * (index + 0.5) }
    : { x: CHOCOLATE.x, y: CHOCOLATE.bottom - CHOCOLATE.height * (index + 0.5) };
}

/** Los carteles, en mitad de donde se dibuja, y la ayuda, abajo. */
export const BANNER: Point = { x: 558, y: 214 };
export const HINT: Point = { x: 558, y: 513 };
/** Por donde asoma el humo que echa él. */
export const MOUTH: Point = { x: 312, y: 262 };
