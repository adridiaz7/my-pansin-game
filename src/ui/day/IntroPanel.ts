import * as Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, MAX_GAME_WIDTH, RENDER_SCALE } from '../../config';
import { es } from '../../i18n/es';
import { RESTART_BUTTON, RESTART_CONFIRM } from './panelLayout';
import { button, drawBox, inkText } from './panelParts';

export const PANSIN_TEXTURE = 'pansin_tranquilo';

const PANEL = { x: 200, y: 120, width: 560, height: 300 };
const TEXT_X = 550;

/** Pansín presenta el día, o se despide al acabar la semana. Devuelve cómo quitarlo. */
export function showPansinPanel(
  scene: Phaser.Scene,
  depth: number,
  content: {
    title: string;
    lines: string[];
    action: 'open' | 'restart' | 'confirm';
    /** false: sin Pansín, con el texto centrado. */
    portrait?: boolean;
  },
): () => void {
  const back = scene.add.graphics();
  back
    .fillStyle(COLORS.ink, 0.55)
    .fillRect(-(MAX_GAME_WIDTH - GAME_WIDTH) / 2, 0, MAX_GAME_WIDTH, GAME_HEIGHT);
  drawBox(back, PANEL, COLORS.bubble);
  const { portrait = true } = content;
  const textX = portrait ? TEXT_X : PANEL.x + PANEL.width / 2;
  const objects: Phaser.GameObjects.GameObject[] = [back];
  if (portrait) {
    objects.push(
      scene.add.image(PANEL.x + 90, PANEL.y + 150, PANSIN_TEXTURE).setScale(1 / RENDER_SCALE),
    );
  }
  objects.push(
    inkText(scene, textX, PANEL.y + 46, content.title, 30, 360),
    inkText(scene, textX, PANEL.y + 135, content.lines.join('\n\n'), 18, 340),
  );
  const buttons = {
    open: [],
    restart: [[RESTART_BUTTON, es.day.restart]],
    confirm: [
      [RESTART_CONFIRM.erase, es.save.erase],
      [RESTART_CONFIRM.cancel, es.save.cancel],
    ],
  } as const;
  if (content.action === 'open') {
    objects.push(inkText(scene, textX, PANEL.y + 250, es.day.open, 20));
  }
  for (const [rect, label] of buttons[content.action]) {
    const { back: box, text } = button(scene, rect, label);
    objects.push(box, text);
  }
  for (const object of objects) (object as Phaser.GameObjects.Image).setDepth(depth);
  return () => {
    for (const object of objects) object.destroy();
  };
}
