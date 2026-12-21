import * as Phaser from 'phaser';
import { GAME_WIDTH } from '../config';

/**
 * Coloca la cámara para que (0, 0) sea la esquina de la zona segura aunque el lienzo sea más ancho.
 * Toda escena que dibuje la llama en su create().
 */
export function followSafeZone(scene: Phaser.Scene): void {
  const apply = () => {
    scene.cameras.main.setScroll(-(scene.scale.width - GAME_WIDTH) / 2, 0);
  };
  apply();
  scene.scale.on(Phaser.Scale.Events.RESIZE, apply);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.scale.off(Phaser.Scale.Events.RESIZE, apply);
  });
}
