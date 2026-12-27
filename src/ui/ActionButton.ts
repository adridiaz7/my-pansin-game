import * as Phaser from 'phaser';
import { ACTION_BUTTON, COLORS } from '../config';
import { es } from '../i18n/es';
import type { InputManager } from './InputManager';
import { addText } from './text';
import { TEXT } from './fonts';

const PRESSED_MS = 100;

/** Dibujo del botón táctil de acción: siempre igual y en el mismo sitio (ESPECIFICACIONES §3.1). */
export function addActionButton(scene: Phaser.Scene, input: InputManager): void {
  const { x, y, width, height } = ACTION_BUTTON;
  const background = scene.add.graphics();
  const label = addText(scene, x + width / 2, y + height / 2, es.actionButton, {
    ...TEXT,
    fontSize: '28px',
    color: COLORS.text,
  }).setOrigin(0.5);
  const button = scene.add.container(0, 0, [background, label]).setDepth(1000);

  const draw = (color: number) => {
    background.clear();
    background.fillStyle(COLORS.outline).fillRect(x, y, width, height);
    background.fillStyle(color).fillRect(x + 4, y + 4, width - 8, height - 8);
  };
  draw(COLORS.button);

  let pressedMs = 0;
  const off = input.on('action', () => {
    pressedMs = PRESSED_MS;
    draw(COLORS.buttonPressed);
  });
  const update = (_time: number, delta: number) => {
    button.setVisible(input.actionButtonVisible);
    if (pressedMs <= 0) return;
    pressedMs -= delta;
    if (pressedMs <= 0) draw(COLORS.button);
  };
  button.setVisible(input.actionButtonVisible);

  scene.events.on(Phaser.Scenes.Events.UPDATE, update);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    off();
    scene.events.off(Phaser.Scenes.Events.UPDATE, update);
  });
}
