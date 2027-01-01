import type { Point } from '../pointerGame';

/**
 * Las bocas de la escena. No hay un dibujo por gesto: el labio de abajo se aparta del de arriba y la barbilla se encoge
 * para hacerle sitio, así que el contorno de la cara no se mueve. Solo medidas, en píxeles de cada dibujo.
 */

export interface LipsPlan {
  /** La raya de la boca, de una comisura a la otra. */
  line: readonly Point[];
  /** Hasta dónde cede la barbilla: justo antes de su contorno. */
  chin: number;
  /** Lo que se abre, como mucho. */
  open: number;
  /** Los dos dientes de Eloise. */
  teeth: boolean;
}
export const LIPS = {
  eloise: {
    line: [
      { x: 222, y: 237 },
      { x: 240, y: 224 },
      { x: 259, y: 220 },
      { x: 282, y: 226 },
      { x: 303, y: 244 },
    ],
    chin: 288,
    open: 30,
    teeth: true,
  },
  agarra: {
    line: [
      { x: 157, y: 144 },
      { x: 166, y: 136 },
      { x: 177, y: 133 },
      { x: 190, y: 136 },
      { x: 200, y: 144 },
    ],
    chin: 161,
    open: 13,
    teeth: true,
  },
  suelta: {
    line: [
      { x: 200, y: 289 },
      { x: 220, y: 277 },
      { x: 246, y: 274 },
      { x: 272, y: 278 },
      { x: 294, y: 291 },
    ],
    chin: 316,
    open: 24,
    teeth: true,
  },
  /** Pansin, justo por debajo del bigote. */
  pansin: {
    line: [
      { x: 268, y: 300 },
      { x: 290, y: 297 },
      { x: 311, y: 293 },
      { x: 332, y: 297 },
      { x: 354, y: 300 },
    ],
    chin: 338,
    open: 31,
    teeth: false,
  },
  pansinSuelta: {
    line: [
      { x: 184, y: 519 },
      { x: 198, y: 516 },
      { x: 212, y: 513 },
      { x: 226, y: 516 },
      { x: 240, y: 519 },
    ],
    chin: 543,
    open: 22,
    teeth: false,
  },
  hamster: {
    line: [
      { x: 105, y: 129 },
      { x: 110, y: 134 },
      { x: 116, y: 136 },
      { x: 124, y: 133 },
      { x: 131, y: 128 },
    ],
    chin: 156,
    open: 11,
    teeth: false,
  },
} as const satisfies Record<string, LipsPlan>;
export type LipsName = keyof typeof LIPS;

/** Dónde buscar el bigote de Pansin en cada dibujo, y lo gordo de su contorno (`ui/story/mustacheMask.ts`). */
export const MUSTACHES = {
  pansin: { x: 172, y: 224, width: 258, height: 121, line: 3.8 },
  suelta: { x: 128, y: 472, width: 172, height: 58, line: 3.4 },
} as const;
export type MustacheName = keyof typeof MUSTACHES;

/** A qué altura queda el labio de arriba en esa columna, y cuánto baja el otro: nada en las comisuras. */
export function gapAt({ line, open }: LipsPlan, x: number, share: number) {
  const left = line[0]!;
  const right = line[line.length - 1]!;
  if (x <= left.x || x >= right.x) return null;
  const i = line.findIndex((point) => point.x > x);
  const [a, b] = [line[i - 1]!, line[i]!];
  const top = a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x);
  const side = ((x - left.x) / (right.x - left.x)) * 2 - 1;
  return { top, drop: open * share * (1 - side ** 2) };
}
