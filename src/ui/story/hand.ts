import type * as Phaser from 'phaser';
import { COLORS } from '../../config';

/** Una mano de cómic con el índice hacia arriba; la punta del dedo queda en (0, 0). */
export function drawHand(g: Phaser.GameObjects.Graphics): void {
  const SKIN = 0xe0a070;
  const parts = [
    // El puño, el pulgar y el índice: `x`, `y`, ancho, alto y radio.
    [-13, 30, 42, 34, 12],
    [-25, 34, 20, 15, 7],
    [-8, 0, 17, 44, 8],
  ] as const;
  g.fillStyle(COLORS.ink);
  for (const [x, y, w, h, r] of parts) g.fillRoundedRect(x - 3, y - 3, w + 6, h + 6, r + 2);
  g.fillStyle(SKIN);
  for (const [x, y, w, h, r] of parts) g.fillRoundedRect(x, y, w, h, r);
  // Los otros dedos, doblados.
  g.fillStyle(COLORS.ink);
  for (const x of [10, 20]) g.fillRect(x, 32, 2.5, 14);
  // El puño de la camisa.
  g.fillRoundedRect(-13, 62, 42, 17, 4);
  g.fillStyle(COLORS.bubble).fillRoundedRect(-10, 65, 36, 11, 3);
}
