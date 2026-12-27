import type * as Phaser from 'phaser';
import { drawDisc, ICON } from '../sound/disc';
import { CONTROL_RADIUS, STORY_CONTROLS, type ControlsPlace } from './storyLayout';

/** El redondel de saltar: dos flechitas, a juego con el del sonido (`SoundButtonScene`). */
export function drawSkipIcon(
  scene: Phaser.Scene,
  place: ControlsPlace,
): Phaser.GameObjects.Graphics {
  const { x, y } = STORY_CONTROLS[place].skip.icon;
  const g = scene.add.graphics().setPosition(x, y);
  drawDisc(g, CONTROL_RADIUS);
  g.fillStyle(ICON.color, ICON.alpha);
  for (const left of [-7, 1]) g.fillTriangle(left, -7, left + 8, 0, left, 7);
  return g;
}

/** Dónde van ahora los botones de la historia, para que el del sonido se ponga al lado; sin ella, nada. */
const KEY = 'storyControls';
export const placeControls = (scene: Phaser.Scene, place: ControlsPlace | undefined) =>
  scene.registry.set(KEY, place);
export const controlsPlace = (scene: Phaser.Scene) =>
  scene.registry.get(KEY) as ControlsPlace | undefined;
