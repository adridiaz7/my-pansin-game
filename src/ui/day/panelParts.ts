import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { isShout } from '../bubbleShape';
import type { Rect } from '../coords';
import { addText } from '../text';
import { SHOUT, TEXT } from '../fonts';
import { ART } from '../story/anocheLayout';

/** Piezas de los paneles del día: fondo, texto en tinta y botón. Provisionales, sin adornos. */

const BORDER = 4;
/** Las tablas del cartel del menú, en píxeles de su imagen, y lo que ocupan sus puntas con los clavos. */
const PLANKS = {
  left: 14,
  width: 468,
  middle: { y: 174, height: 74 },
  bottom: { y: 248, height: 60 },
  end: 56,
};
const DARK_WOOD = 0xa8907c;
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

/**
 * La tabla de los botones, sacada del cartel del menú: la de abajo, la de en medio y otra vez la de abajo, vuelta.
 * Así tiene sus cuatro clavos y ninguna cadena.
 */
function woodTexture(scene: Phaser.Scene): string {
  const key = 'boton-madera';
  if (scene.textures.exists(key)) return key;
  const image = scene.textures.get(ART.signs.plain).getSourceImage() as HTMLImageElement;
  const { left, width, middle, bottom } = PLANKS;
  const texture = scene.textures.createCanvas(key, width, middle.height + bottom.height * 2)!;
  const { context } = texture;
  const paint = (from: { y: number; height: number }, to: number) =>
    context.drawImage(image, left, from.y, width, from.height, 0, to, width, from.height);
  context.save();
  context.scale(1, -1);
  paint(bottom, -bottom.height);
  context.restore();
  paint(middle, bottom.height);
  paint(bottom, bottom.height + middle.height);
  texture.refresh();
  return key;
}

export interface WoodButton {
  readonly back: Phaser.GameObjects.NineSlice;
  readonly text: Phaser.GameObjects.Text;
}

/** Un botón: una tabla clavada. Los que no son la opción principal (`main`), de madera más oscura. */
export function button(scene: Phaser.Scene, rect: Rect, label: string, main = true): WoodButton {
  const middle = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
  const key = woodTexture(scene);
  // Solo se estira el centro: los clavos y las puntas no se deforman.
  const scale = rect.height / scene.textures.get(key).getSourceImage().height;
  const back = scene.add
    .nineslice(middle.x, middle.y, key, undefined, rect.width / scale, 0, PLANKS.end, PLANKS.end)
    .setScale(scale);
  if (!main) back.setTint(DARK_WOOD);
  const text = signText(scene, middle.x, middle.y, label, 23)
    .setColor(main ? '#fff0d8' : '#e2cdb2')
    .setStroke(INK_TEXT, 7)
    .setPadding(6, 4);
  return { back, text: fit(text, rect.width - 26) };
}
