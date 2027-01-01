import { describe, expect, it } from 'vitest';
import { ACTION_BUTTON, GAME_HEIGHT, GAME_WIDTH, MICROGAME_AREA } from '../../config';
import type { Rect } from '../coords';
import { RESTART_BUTTON, RESTART_CONFIRM, resultButtons } from '../day/panelLayout';
import { CONFIRM_BUTTONS, SETTINGS_BUTTONS, signRects } from '../menu/menuLayout';
import { paperRect } from '../shop/paperLayout';
import { BUBBLE, slotRect } from '../shop/queueLayout';
import { CONTROL_RADIUS, OPTION_BUTTONS, STORY_CONTROLS, TEXT_BOX } from '../story/storyLayout';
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
    // El duelo ocupa la pantalla entera a propósito: un toque ahí solo cuesta un golpe al machacar.
    const { infiniteDuel, ...zones } = MICROGAME_AREA;
    expect(infiniteDuel.full).toMatchObject({ width: GAME_WIDTH, height: GAME_HEIGHT });
    const touchable: Rect[] = [
      ...Object.values(zones).flatMap(({ full, withButton }) => [full, withButton]),
      ACTION_BUTTON,
      BUBBLE,
      ...[0, 1, 2, 3].map(slotRect),
      ...[0, 1, 2, 3].map((i) => paperRect(i, 4)),
      RESTART_BUTTON,
      RESTART_CONFIRM.erase,
      RESTART_CONFIRM.cancel,
      ...Object.values(resultButtons(true)),
      ...signRects(2),
      ...signRects(3),
      ...Object.values(CONFIRM_BUTTONS),
      ...Object.values(SETTINGS_BUTTONS),
    ];
    for (const rect of touchable) {
      expect(overlap(MUTE_BUTTON, rect), JSON.stringify(rect)).toBe(false);
    }
  });

  it('en la historia va pegado al de saltar: cada uno con su zona, sin pisar nada que se toque', () => {
    for (const { mute, skip } of Object.values(STORY_CONTROLS)) {
      expect(skip.icon.x - mute.icon.x).toBeLessThan(60);
      expect(skip.icon.y).toBe(mute.icon.y);
      expect(overlap(mute.zone, skip.zone)).toBe(false);
      for (const { zone, icon } of [mute, skip]) {
        expect(Math.min(zone.width, zone.height)).toBeGreaterThanOrEqual(80);
        expect(zone.x + zone.width).toBeLessThanOrEqual(GAME_WIDTH);
        expect(zone.y + zone.height).toBeLessThanOrEqual(GAME_HEIGHT);
        expect(icon.x - CONTROL_RADIUS).toBeGreaterThanOrEqual(zone.x);
        expect(icon.x + CONTROL_RADIUS).toBeLessThanOrEqual(zone.x + zone.width);
      }
    }
    const { mute, skip } = STORY_CONTROLS.top;
    for (const { zone } of [mute, skip]) {
      const { full, withButton } = MICROGAME_AREA.normal;
      for (const rect of [full, withButton, BUBBLE, slotRect(0), TEXT_BOX, ...OPTION_BUTTONS]) {
        expect(overlap(zone, rect), JSON.stringify(rect)).toBe(false);
      }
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
