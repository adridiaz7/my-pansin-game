import type * as Phaser from 'phaser';
import { COLORS } from '../../../config';

/** Lo que toca ahora, en un dibujo: la tela y una flecha que tira hacia abajo. Unos 100×100. */
export function drawNext(scene: Phaser.Scene): Phaser.GameObjects.Container {
  const sheet = scene.add.image(-14, -4, 'alcalde_tela').setDisplaySize(84, 90);
  const g = scene.add.graphics();
  g.fillStyle(COLORS.ink).fillRect(24, -44, 22, 52).fillTriangle(12, 4, 58, 4, 35, 40);
  g.fillStyle(COLORS.bubble).fillRect(29, -39, 12, 48).fillTriangle(21, 9, 49, 9, 35, 31);
  return scene.add.container(0, 0, [sheet, g]);
}
