/** Dónde va cada cosa de «Tacha la frase», en píxeles de juego, y qué cruza un trazo. Sin Phaser. */
import type { Point, Rect } from '../../ui/coords';

/** La hoja donde escribe, arriba de la mesa. */
export const PAGE: Rect = { x: 326, y: 146, width: 604, height: 116 };
/** Altura del centro de la línea escrita. */
export const LINE_Y = 208;
/** Alto de la zona de cada palabra: más que la letra, que el dedo no es una pluma. */
const WORD_HEIGHT = 60;
/** Qué parte de una palabra hay que cruzar para tacharla, y lo mínimo en píxeles. */
const CROSSED = 0.6;
const MIN_CROSSED = 26;

/** La bellota: su centro y la altura de su base. */
export const ACORN = { x: 628, bottom: 508, width: 190 };
/** Por dónde sale el ladrón y dónde llega, y lo cerca que hay que tocarle. */
export const TRAIL_START: Point = { x: 882, y: 300 };
export const TRAIL_END: Point = { x: 724, y: 430 };
export const THIEF_REACH = 56;

/** El «Fin» del final: dónde empieza, el trozo de papel suelto y dónde hay que dejarlo. */
export const ENDING = {
  fin: { x: 540, y: LINE_Y },
  /** Justo detrás de la «n». */
  target: { x: 684, y: LINE_Y },
  scrap: { x: 838, y: 440 },
  reach: 60,
};

/** Las zonas de las palabras, seguidas y centradas en la página, a partir de lo que mide cada una. */
export function wordBoxes(widths: readonly number[], space: number): Rect[] {
  const total = widths.reduce((sum, width) => sum + width, space * (widths.length - 1));
  let x = PAGE.x + (PAGE.width - total) / 2;
  return widths.map((width) => {
    const box = { x, y: LINE_Y - WORD_HEIGHT / 2, width, height: WORD_HEIGHT };
    x += width + space;
    return box;
  });
}

/** El tramo horizontal que un segmento recorre dentro de una caja, o `null` si no entra. */
function inside(from: Point, to: Point, box: Rect): [number, number] | null {
  let [t0, t1] = [0, 1];
  const d = { x: to.x - from.x, y: to.y - from.y };
  for (const axis of ['x', 'y'] as const) {
    const min = box[axis];
    const max = min + (axis === 'x' ? box.width : box.height);
    if (d[axis] === 0) {
      if (from[axis] < min || from[axis] > max) return null;
      continue;
    }
    const [a, b] = [(min - from[axis]) / d[axis], (max - from[axis]) / d[axis]];
    t0 = Math.max(t0, Math.min(a, b));
    t1 = Math.min(t1, Math.max(a, b));
  }
  if (t0 > t1) return null;
  const [p, q] = [from.x + d.x * t0, from.x + d.x * t1];
  return [Math.min(p, q), Math.max(p, q)];
}

/** Un trazo del dedo: va sumando lo que recorre dentro de cada palabra. */
export function createStroke(boxes: readonly Rect[]) {
  const spans = boxes.map(() => [Infinity, -Infinity]);
  return {
    /** Las palabras que lleva cruzadas el trazo entero. */
    move(from: Point, to: Point): number[] {
      return boxes.flatMap((box, i) => {
        const span = spans[i]!;
        const part = inside(from, to, box);
        if (part) {
          span[0] = Math.min(span[0]!, part[0]);
          span[1] = Math.max(span[1]!, part[1]);
        }
        const needed = Math.max(box.width * CROSSED, Math.min(box.width, MIN_CROSSED));
        return span[1]! - span[0]! >= needed ? [i] : [];
      });
    },
  };
}

/** Por dónde va el ladrón, según lo que lleve recorrido: a saltitos. */
export const thiefAt = (progress: number): Point => ({
  x: TRAIL_START.x + (TRAIL_END.x - TRAIL_START.x) * progress,
  y:
    TRAIL_START.y +
    (TRAIL_END.y - TRAIL_START.y) * progress -
    Math.abs(Math.sin(progress * Math.PI * 4)) * 22,
});
