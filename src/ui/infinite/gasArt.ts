import type * as Phaser from 'phaser';
import { GAS_ART } from '../../microgames/estrujar/art';
import { bake, INK, type C } from './art';

/**
 * El gas que hace de guía. El cuerpo son las nubes de la intro; la cara, por código, hasta que haya un dibujo suyo.
 * Todo se mide en un cuadrado de 300 con el centro en medio.
 */
export const GAS_BOX = 300;
export const GAS_FACES = { open: 'gas-cara', blink: 'gas-cara-guino', talk: 'gas-cara-habla' };
/** El botón del pedo dimensional: provisional, a la espera de su imagen. */
export const GAS_BADGE = 'gas-boton';

export interface Puff {
  key: string;
  x: number;
  y: number;
  height: number;
  /** Los que solo salen cuando ya tiene cara. */
  grown?: boolean;
}
export const PUFFS: readonly Puff[] = [
  { key: GAS_ART.brownCurl, x: 18, y: 106, height: 120, grown: true },
  { key: GAS_ART.greenCurl, x: -8, y: 78, height: 150, grown: true },
  { key: GAS_ART.brown, x: -58, y: 14, height: 165 },
  { key: GAS_ART.brown, x: 60, y: 24, height: 152 },
  { key: GAS_ART.green, x: 0, y: -14, height: 226 },
];

const MUSTACHE =
  'M0 14 C-22 -4 -58 4 -76 30 C-88 44 -106 38 -104 20 C-116 52 -88 70 -62 58 C-36 48 -16 44 0 34 C16 44 36 48 62 58 C88 70 116 52 104 20 C106 38 88 44 76 30 C58 4 22 -4 0 14 Z';

function drawFace(c: C, look: keyof typeof GAS_FACES): void {
  c.save();
  c.translate(GAS_BOX / 2, GAS_BOX / 2 - 12);
  c.scale(0.86, 0.86);
  for (const side of [-1, 1]) {
    c.lineWidth = 7;
    if (look === 'blink') {
      c.beginPath();
      c.arc(side * 38, -44, 20, 0.15 * Math.PI, 0.85 * Math.PI);
      c.stroke();
    } else {
      c.beginPath();
      c.ellipse(side * 38, -40, 24, 30, 0, 0, Math.PI * 2);
      c.fillStyle = '#fffdf0';
      c.fill();
      c.stroke();
      c.beginPath();
      c.arc(side * 36, -36, 9, 0, Math.PI * 2);
      c.fillStyle = INK;
      c.fill();
    }
    c.save();
    c.strokeStyle = '#3c2412';
    c.lineWidth = 13;
    c.beginPath();
    c.moveTo(side * 14, -84 - (look === 'talk' ? 6 : 0));
    c.lineTo(side * 62, -88);
    c.stroke();
    c.restore();
  }
  if (look === 'talk') {
    c.beginPath();
    c.ellipse(0, 56, 26, 25, 0, 0, Math.PI * 2);
    c.fillStyle = '#24400f';
    c.fill();
    c.lineWidth = 6;
    c.stroke();
  }
  const mustache = new Path2D(MUSTACHE);
  c.fillStyle = '#2c1709';
  c.fill(mustache);
  c.lineWidth = 5;
  c.stroke(mustache);
  c.restore();
}

/** Con las nubes ya cargadas; se hace una sola vez. */
export function bakeGasArt(scene: Phaser.Scene): void {
  const box = { width: GAS_BOX, height: GAS_BOX };
  for (const look of Object.keys(GAS_FACES) as (keyof typeof GAS_FACES)[]) {
    bake(scene, GAS_FACES[look], box, 1, (c) => drawFace(c, look));
  }
  const size = 64;
  bake(scene, GAS_BADGE, { width: size, height: size }, 4, (c) => {
    c.beginPath();
    c.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    c.fillStyle = '#4b6327';
    c.fill();
    c.clip();
    c.translate(size / 2, size / 2 + 2);
    c.scale(0.235, 0.235);
    for (const { key, x, y, height, grown } of PUFFS) {
      if (grown) continue;
      const image = scene.textures.get(key).getSourceImage() as HTMLImageElement;
      const width = (height * image.width) / image.height;
      c.drawImage(image, x - width / 2, y - height / 2, width, height);
    }
    c.translate(-GAS_BOX / 2, -GAS_BOX / 2);
    drawFace(c, 'open');
  });
}
