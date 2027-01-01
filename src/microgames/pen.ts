import type { Point } from './pointerGame';

/** Trazos básicos sobre un lienzo 2D, para los microjuegos que no se pueden pintar con Phaser. */

export type Pen = CanvasRenderingContext2D;

export const INK = '#1e130f';

export function saved(c: Pen, draw: () => void): void {
  c.save();
  draw();
  c.restore();
}
/** Lo que se pinte suma luz en vez de tapar. */
export function lit(c: Pen, draw: () => void): void {
  saved(c, () => {
    c.globalCompositeOperation = 'lighter';
    draw();
  });
}
export function stroke(c: Pen, path: Path2D, width: number, color: string): void {
  c.lineWidth = width;
  c.strokeStyle = color;
  c.lineCap = c.lineJoin = 'round';
  c.stroke(path);
}
export function oval(c: Pen, { x, y }: Point, rx: number, ry: number, color: string): void {
  c.beginPath();
  c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, Math.PI * 2);
  c.fillStyle = color;
  c.fill();
}
export function glow(c: Pen, { x, y }: Point, radius: number, rgb: string, alpha: number): void {
  const light = c.createRadialGradient(x, y, 0, x, y, radius);
  light.addColorStop(0, `rgba(${rgb},${alpha})`);
  light.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = light;
  c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}
export const segment = (from: Point, to: Point): Path2D => {
  const path = new Path2D();
  path.moveTo(from.x, from.y);
  path.lineTo(to.x, to.y);
  return path;
};
