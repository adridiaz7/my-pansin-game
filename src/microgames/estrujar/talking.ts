import { mustacheMask } from '../../ui/story/mustacheMask';
import { INK, oval, saved, stroke, type Pen } from '../pen';
import { gapAt, LIPS, MUSTACHES, type LipsName, type MustacheName } from './mouths';

/** Dibuja hablando a los de la escena. Todo va en píxeles del dibujo, con el lienzo ya puesto en su sitio. */

type Picture = CanvasImageSource & { width: number; height: number };
const INSIDE = '#4a1512';
const TONGUE = '#b5483a';
const TOOTH = '#f4ead8';
/** Por debajo no se nota: se deja el dibujo tal cual. */
const SHUT = 0.06;

/** Aparta el labio de abajo, columna a columna, y encoge la barbilla para hacerle sitio. */
export function paintLips(c: Pen, picture: Picture, name: LipsName, open: number): void {
  if (open < SHUT) return;
  const lips = LIPS[name];
  const { line, chin } = lips;
  const left = line[0].x;
  const right = line[line.length - 1]!.x;
  const upper: [number, number][] = [[left, line[0].y]];
  const lower: [number, number][] = [];
  for (let x = left + 1; x < right; x++) {
    const gap = gapAt(lips, x, open);
    if (!gap) continue;
    const { top, drop } = gap;
    c.drawImage(picture, x, top, 1, chin - top, x, top + drop, 1.3, chin - top - drop);
    upper.push([x, top]);
    lower.push([x, top + drop]);
  }
  upper.push([right, line[line.length - 1]!.y]);
  const mouth = new Path2D();
  for (const [x, y] of [...upper, ...lower.reverse()]) mouth.lineTo(x, y);
  mouth.closePath();
  const middle = (left + right) / 2;
  const width = right - left;
  const { top, drop } = gapAt(lips, middle, open)!;
  saved(c, () => {
    c.clip(mouth);
    c.fillStyle = INSIDE;
    c.fillRect(left, top - width, width, width * 2);
    oval(c, { x: middle, y: top + drop * 1.05 }, width * 0.26, drop * 0.45, TONGUE);
    if (!lips.teeth) return;
    c.fillStyle = TOOTH;
    for (const side of [-1, 0]) {
      c.fillRect(middle + side * width * 0.125, top - 4, width * 0.117, 4 + drop * 0.42);
    }
  });
  stroke(c, mouth, Math.max(1.6, width * 0.035), INK);
}

export interface Mustache {
  piece: HTMLCanvasElement;
  /** Dónde está en el dibujo. */
  x: number;
  y: number;
}
/** El bigote de Pansin, recortado, para poder moverlo por encima del suyo. */
export function cutMustache(picture: Picture, name: MustacheName): Mustache {
  const { x, y, width, height, line } = MUSTACHES[name];
  const piece = document.createElement('canvas');
  Object.assign(piece, { width, height });
  const c = piece.getContext('2d', { willReadFrequently: true })!;
  c.drawImage(picture, -x, -y);
  const pixels = c.getImageData(0, 0, width, height);
  mustacheMask(pixels.data, width, height, line).forEach((value, i) => {
    const [r, g, b] = [pixels.data[i * 4]!, pixels.data[i * 4 + 1]!, pixels.data[i * 4 + 2]!];
    // La piel del borde se queda fuera: al moverse, haría un cerco claro.
    if (!value || r + g + b > 260) pixels.data[i * 4 + 3] = 0;
  });
  c.putImageData(pixels, 0, 0);
  return { piece, x, y };
}

/**
 * El bigote acompaña a cada sílaba: se encoge y se ladea. Se mueve poco y por encima del dibujado, que se queda debajo:
 * si se levantara, asomaría la piel que no está pintada.
 */
export function paintMustache(c: Pen, { piece, x, y }: Mustache, open: number, ms: number): void {
  if (open < SHUT) return;
  const { width, height } = piece;
  saved(c, () => {
    c.translate(x + width / 2, y + height / 2 - height * 0.035 * open);
    c.rotate(Math.sin(ms / 85) * 0.045 * open);
    c.scale(1 + 0.03 * open, 1 + 0.05 * open);
    c.drawImage(piece, -width / 2, -height / 2);
  });
}
