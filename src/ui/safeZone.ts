import * as Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, RENDER_SCALE } from '../config';

/**
 * Amplía la cámara a `RENDER_SCALE` y la centra en la zona segura: así (0, 0) es su esquina aunque el
 * lienzo sea más ancho. Toda escena que dibuje la llama en su create().
 */
export function followSafeZone(scene: Phaser.Scene): void {
  const apply = () => {
    scene.cameras.main.setZoom(RENDER_SCALE).centerOn(GAME_WIDTH / 2, GAME_HEIGHT / 2);
  };
  apply();
  scene.scale.on(Phaser.Scale.Events.RESIZE, apply);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.scale.off(Phaser.Scale.Events.RESIZE, apply);
  });
}
