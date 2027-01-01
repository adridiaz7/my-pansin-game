import type { Point } from '../pointerGame';
import type { Line } from './logic';

/** Las poses del jefe y su geometría: dónde queda la boca del sable según dónde tenga los pies. Solo números. */

export type Stance = 'guardia' | 'arma' | 'baja' | 'lado' | 'fuerza';

interface StanceArt {
  /** Los tramos del mango a la vista, desde la boca hacia la mano: se encienden con la hoja. */
  grip: readonly (readonly [from: number, to: number])[];
  /** La boca del mango y los pies, en píxeles del dibujo. */
  mouth: readonly [number, number];
  feet: readonly [number, number];
  /** Hacia dónde apunta el mango. */
  angle: number;
  /** Para que la cabeza mida lo mismo en todas. */
  scale: number;
  /** La capa ondea; en los golpes no, para no doblar el mango. */
  waves: boolean;
}

export const STANCES: Readonly<Record<Stance, StanceArt>> = {
  guardia: {
    grip: [[0, 138]],
    mouth: [48, 66],
    feet: [190, 590],
    angle: -1.83,
    scale: 1,
    waves: true,
  },
  arma: {
    grip: [[0, 108]],
    mouth: [128, 22],
    feet: [195, 592],
    angle: -1.17,
    scale: 1.09,
    waves: true,
  },
  baja: {
    grip: [[0, 100]],
    mouth: [200, 490],
    feet: [220, 530],
    angle: 1.94,
    scale: 1.04,
    waves: false,
  },
  lado: {
    grip: [[0, 112]],
    mouth: [20, 262],
    feet: [370, 585],
    angle: -2.85,
    scale: 0.94,
    waves: false,
  },
  fuerza: {
    grip: [
      [0, 30],
      [76, 124],
    ],
    mouth: [428, 436],
    feet: [290, 622],
    angle: 2.25,
    scale: 0.95,
    waves: true,
  },
};
/** La mano con la que tira de tu barra, en la pose de la fuerza. */
export const PULLING_HAND = [70, 160] as const;

/** El jefe en un momento: la pose y dónde tiene los pies. */
export interface Body {
  stance: Stance;
  flip: boolean;
  x: number;
  y: number;
  scale: number;
  rotation: number;
}
export interface Aim extends Point {
  angle: number;
}

/** Por el camino corto. */
export function turn(from: number, to: number): number {
  const full = 2 * Math.PI;
  const around = (to - from) % full;
  return around > Math.PI ? around - full : around < -Math.PI ? around + full : around;
}

/** Un punto del dibujo, en la escena. */
export function spotOf(body: Body, [px, py]: readonly [number, number]): Point {
  const { feet, scale: size } = STANCES[body.stance];
  const scale = body.scale * size;
  const x = (px - feet[0]) * scale * (body.flip ? -1 : 1);
  const y = (py - feet[1]) * scale;
  const [cos, sin] = [Math.cos(body.rotation), Math.sin(body.rotation)];
  return { x: body.x + x * cos - y * sin, y: body.y + x * sin + y * cos };
}

export function mouthOf(body: Body): Aim {
  const { mouth, angle } = STANCES[body.stance];
  return {
    ...spotOf(body, mouth),
    angle: (body.flip ? Math.PI - angle : angle) + body.rotation,
  };
}

const MAX_LEAN = 0.5;
/** Dónde tiene que ponerse para que la boca del mango quede justo ahí, apuntando hacia allá. */
export function pin(stance: Stance, flip: boolean, aim: Aim, scale: number): Body {
  const rest = mouthOf({ stance, flip, x: 0, y: 0, scale, rotation: 0 }).angle;
  const rotation = Math.max(-MAX_LEAN, Math.min(MAX_LEAN, turn(rest, aim.angle)));
  const mouth = mouthOf({ stance, flip, x: 0, y: 0, scale, rotation });
  return { stance, flip, x: aim.x - mouth.x, y: aim.y - mouth.y, scale, rotation };
}

export const strikeOf = (line: Line, scale: number): Body =>
  pin(line.side ? 'lado' : 'baja', line.flip, line, scale);
