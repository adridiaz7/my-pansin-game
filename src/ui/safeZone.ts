import * as Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, RENDER_SCALE } from '../config';
import { FULL_VIEW, toWorld, type Point, type View } from './coords';

/** Descoloca la vista de una escena respecto a la zona segura; con (0, 0) vuelve a su sitio. */
export function shakeView(scene: Phaser.Scene, { x, y }: Point): void {
  scene.cameras.main.centerOn(GAME_WIDTH / 2 - x, GAME_HEIGHT / 2 - y);
}

/**
 * Amplía la cámara a `RENDER_SCALE` y la centra en la zona segura: así (0, 0) es su esquina aunque el
 * lienzo sea más ancho. Toda escena que dibuje la llama en su create(). Con `view`, además se encoge.
 */
export function followSafeZone(scene: Phaser.Scene, view: View = FULL_VIEW): void {
  const center = toWorld({ x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2 }, view);
  const apply = () => {
    scene.cameras.main.setZoom(RENDER_SCALE * view.scale).centerOn(center.x, center.y);
  };
  apply();
  scene.scale.on(Phaser.Scale.Events.RESIZE, apply);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.scale.off(Phaser.Scale.Events.RESIZE, apply);
  });
}
