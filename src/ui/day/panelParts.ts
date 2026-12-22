import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import type { Rect } from '../coords';
import { addText } from '../text';

/** Piezas de los paneles del día: fondo, texto en tinta y botón. Provisionales, sin adornos. */

const BORDER = 4;
export const INK_TEXT = '#1e130f';

export function drawBox(g: Phaser.GameObjects.Graphics, rect: Rect, color: number, radius = 16) {
  const { x, y, width, height } = rect;
  g.fillStyle(COLORS.ink).fillRoundedRect(x, y, width, height, radius);
  g.fillStyle(color).fillRoundedRect(
    x + BORDER,
    y + BORDER,
    width - BORDER * 2,
    height - BORDER * 2,
    radius - BORDER,
  );
}

/** Texto centrado en (x, y). */
export function inkText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  content: string,
  size: number,
  wrapWidth?: number,
): Phaser.GameObjects.Text {
  return addText(scene, x, y, content, {
    fontFamily: 'monospace',
    fontStyle: 'bold',
    fontSize: `${size}px`,
    color: INK_TEXT,
    align: 'center',
    ...(wrapWidth && { wordWrap: { width: wrapWidth } }),
  }).setOrigin(0.5);
}

export function button(scene: Phaser.Scene, rect: Rect, label: string) {
  const back = scene.add.graphics();
  drawBox(back, rect, COLORS.timer);
  const text = inkText(scene, rect.x + rect.width / 2, rect.y + rect.height / 2, label, 18);
  return { back, text };
}
