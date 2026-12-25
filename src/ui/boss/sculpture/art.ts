import type * as Phaser from 'phaser';
import { COLORS } from '../../../config';

/** Lo que toca ahora, en un dibujo: la sábana y una flecha que tira hacia abajo. Unos 100×100. */
export function drawNext(scene: Phaser.Scene): Phaser.GameObjects.Container {
  const g = scene.add.graphics();
  g.fillStyle(COLORS.ink).fillTriangle(-46, 40, -6, -52, 22, 40);
  g.fillStyle(0xf4ead8).fillTriangle(-38, 35, -7, -40, 15, 35);
  g.lineStyle(3, 0xd6c6ab).lineBetween(-10, -20, -20, 30).lineBetween(-4, -12, 2, 30);
  g.fillStyle(COLORS.ink).fillRect(24, -44, 22, 52).fillTriangle(12, 4, 58, 4, 35, 40);
  g.fillStyle(COLORS.bubble).fillRect(29, -39, 12, 48).fillTriangle(21, 9, 49, 9, 35, 31);
  return scene.add.container(0, 0, [g]);
}
