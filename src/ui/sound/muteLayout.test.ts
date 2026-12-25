import { describe, expect, it } from 'vitest';
import { ACTION_BUTTON, GAME_HEIGHT, GAME_WIDTH, MICROGAME_AREA } from '../../config';
import type { Rect } from '../coords';
import { RESTART_BUTTON, RESTART_CONFIRM, resultButtons } from '../day/panelLayout';
import { CONFIRM_BUTTONS, SETTINGS_BUTTONS, signRects } from '../menu/menuLayout';
import { paperRect } from '../shop/paperLayout';
import { BUBBLE, slotRect } from '../shop/queueLayout';
import { OPTION_BUTTONS, SKIP_BUTTON } from '../story/storyLayout';
import { MUTE_BUTTON, MUTE_ICON } from './muteLayout';

const overlap = (a: Rect, b: Rect) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

describe('botón de silencio', () => {
  it('cumple el mínimo para el dedo y cabe en la zona segura', () => {
    expect(MUTE_BUTTON.width).toBeGreaterThanOrEqual(80);
    expect(MUTE_BUTTON.height).toBeGreaterThanOrEqual(80);
    expect(MUTE_BUTTON.x).toBeGreaterThanOrEqual(0);
    expect(MUTE_BUTTON.y).toBeGreaterThanOrEqual(0);
    expect(MUTE_BUTTON.x + MUTE_BUTTON.width).toBeLessThanOrEqual(GAME_WIDTH);
    expect(MUTE_BUTTON.y + MUTE_BUTTON.height).toBeLessThanOrEqual(GAME_HEIGHT);
  });

  it('no le quita toques a nada', () => {
    const touchable: Rect[] = [
      ...Object.values(MICROGAME_AREA).flatMap(({ full, withButton }) => [full, withButton]),
      ACTION_BUTTON,
      BUBBLE,
      ...[0, 1, 2, 3].map(slotRect),
      ...[0, 1, 2, 3].map((i) => paperRect(i, 4)),
      SKIP_BUTTON,
      ...OPTION_BUTTONS,
      RESTART_BUTTON,
      RESTART_CONFIRM.erase,
      RESTART_CONFIRM.cancel,
      ...Object.values(resultButtons(true)),
      ...signRects(3),
      ...signRects(4),
      ...Object.values(CONFIRM_BUTTONS),
      ...Object.values(SETTINGS_BUTTONS),
    ];
    for (const rect of touchable) {
      expect(overlap(MUTE_BUTTON, rect), JSON.stringify(rect)).toBe(false);
    }
  });

  it('el dibujo queda dentro de la zona tocable', () => {
    const { x, y, radius } = MUTE_ICON;
    expect(x - radius).toBeGreaterThanOrEqual(MUTE_BUTTON.x);
    expect(x + radius).toBeLessThanOrEqual(MUTE_BUTTON.x + MUTE_BUTTON.width);
    expect(y - radius).toBeGreaterThanOrEqual(MUTE_BUTTON.y);
    expect(y + radius).toBeLessThanOrEqual(MUTE_BUTTON.y + MUTE_BUTTON.height);
  });
});
