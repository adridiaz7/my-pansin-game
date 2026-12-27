import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { isShout } from '../bubbleShape';
import type { Rect } from '../coords';
import { addText } from '../text';
import { SHOUT, TEXT } from '../fonts';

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
    ...TEXT,
    fontSize: `${size}px`,
    color: INK_TEXT,
    align: 'center',
    ...(wrapWidth && { wordWrap: { width: wrapWidth } }),
  }).setOrigin(0.5);
}

/** Como `inkText`, con la letra de los rótulos: botones, títulos y marcadores. */
export function signText(...args: Parameters<typeof inkText>): Phaser.GameObjects.Text {
  return (
    inkText(...args)
      .setFontFamily(SHOUT.fontFamily)
      .setFontStyle(SHOUT.fontStyle)
      // De serie, los espacios son tan estrechos que las palabras se pegan.
      .setLetterSpacing(args[4] * 0.045)
  );
}

/** Lo que dice alguien: si lo grita, con la letra de gritar y más grande. */
export function lineText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  content: string,
  size: number,
  wrapWidth?: number,
): Phaser.GameObjects.Text {
  return isShout(content)
    ? signText(scene, x, y, content, Math.round(size * 1.25), wrapWidth)
    : inkText(scene, x, y, content, size, wrapWidth);
}

/** Encoge un texto que no cabe a lo ancho. */
export function fit(text: Phaser.GameObjects.Text, width: number): Phaser.GameObjects.Text {
  return text.setScale(Math.min(1, width / text.width));
}

export function button(scene: Phaser.Scene, rect: Rect, label: string) {
  const back = scene.add.graphics();
  drawBox(back, rect, COLORS.timer);
  const text = signText(scene, rect.x + rect.width / 2, rect.y + rect.height / 2, label, 21);
  fit(text, rect.width - 24);
  return { back, text };
}
