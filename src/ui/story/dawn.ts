import * as Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, MAX_GAME_WIDTH, MENU } from '../../config';

/** Margen por fuera de la pantalla, para cuando la calle tiembla. */
const EDGE = 24;

/** La luz del amanecer sobre la calle. La comparten el menú y la entrada, que son un solo plano. */
export function createDawn(scene: Phaser.Scene): Phaser.GameObjects.Graphics {
  const { sky, street, alpha } = MENU.dawn;
  return scene.add
    .graphics()
    .fillGradientStyle(sky, sky, street, street, 1)
    .fillRect(
      -(MAX_GAME_WIDTH - GAME_WIDTH) / 2 - EDGE,
      -EDGE,
      MAX_GAME_WIDTH + EDGE * 2,
      GAME_HEIGHT + EDGE * 2,
    )
    .setBlendMode(Phaser.BlendModes.SCREEN)
    .setAlpha(alpha);
}
