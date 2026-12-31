import { INK, type C } from '../art';

/** Los trazos con los que se dibuja todo lo de las cartas: manchas redondas y tubos con contorno de tinta. */

export const SKIN = '#f58fb0';
export const SKIN_DARK = '#d9648c';
export const SKIN_LIGHT = '#ffd3e0';
export const POOP = '#7b4a1f';
export const POOP_LIGHT = '#a56a31';
export const SNOT = '#9fd04a';
export const GOLD = '#e0b83c';
export const CREAM = '#fff6d8';

export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
export const mix = (from: number, to: number, share: number) => from + (to - from) * share;
/** Pasa de 0 a 1 entre `from` y `to`, con arranque y frenada suaves. */
export const ease = (t: number, from: number, to: number) => {
  const share = clamp((t - from) / (to - from));
  return share * share * (3 - 2 * share);
};
/** Siempre el mismo desorden: es decorado. */
export const scatter = (seed: number) => {
  const wild = Math.sin(seed * 127.1 + 3.7) * 43_758.5453;
  return wild - Math.floor(wild);
};

export function within(c: C, draw: () => void): void {
  c.save();
  draw();
  c.restore();
}

export function blob(
  c: C,
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill: string | null,
  line = 0,
  rotation = 0,
): void {
  c.beginPath();
  c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rotation, 0, Math.PI * 2);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (line === 0) return;
  c.lineWidth = line;
  c.strokeStyle = INK;
  c.stroke();
}

export function trace(c: C, path: Path2D, width: number, color: string): void {
  c.lineCap = c.lineJoin = 'round';
  c.lineWidth = width;
  c.strokeStyle = color;
  c.stroke(path);
}

/** Un tubo de carne: primero la tinta y encima el relleno. */
export function tube(c: C, path: Path2D, width: number, fill = SKIN): void {
  trace(c, path, width + 12, INK);
  trace(c, path, width, fill);
}

export function wart(c: C, x: number, y: number, size = 4): void {
  blob(c, x, y, size, size, SKIN_DARK);
  blob(c, x - 1, y - 1.5, size * 0.4, size * 0.4, SKIN_LIGHT);
}

export function coin(c: C, x: number, y: number, radius: number, spin = 0): void {
  const width = Math.max(0.25, Math.abs(Math.cos(spin)));
  blob(c, x, y, radius * width, radius, GOLD, radius * 0.3);
  blob(
    c,
    x - radius * 0.2 * width,
    y - radius * 0.2,
    radius * 0.35 * width,
    radius * 0.45,
    '#fbe68a',
  );
}
