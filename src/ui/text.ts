import * as Phaser from 'phaser';
import { RENDER_SCALE } from '../config';

/**
 * Crea un texto nítido. La cámara amplía ×`RENDER_SCALE`, así que el texto se rasteriza a esa
 * resolución; posición y tamaño de letra siguen en píxeles de juego. Úsalo en lugar de `scene.add.text`.
 */
export function addText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  content: string,
  style: Phaser.Types.GameObjects.Text.TextStyle,
): Phaser.GameObjects.Text {
  return scene.add.text(x, y, content, { ...style, resolution: RENDER_SCALE });
}
