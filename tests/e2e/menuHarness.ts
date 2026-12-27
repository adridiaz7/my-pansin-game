import { expect, type Page } from '@playwright/test';
import { DAY_UI, MENU } from '../../src/config';
import type { MenuScene } from '../../src/scenes/MenuScene';
import type { Rect } from '../../src/ui/coords';
import { SKIP_BUTTON } from '../../src/ui/story/storyLayout';

/** Lo que hace falta para manejar el menú principal desde un test. */
type MenuWindow = Window & {
  __pansin?: {
    menu(): ReturnType<MenuScene['snapshot']> | null;
    advance(ms: number): void;
  };
};

export const ANYWHERE: Rect = { x: 430, y: 220, width: 100, height: 100 };
/** De sobra para pasar cualquier guarda contra el doble toque. */
export const GUARD_MS = Math.max(MENU.tapGuardMs, DAY_UI.pressGuardMs) + 100;

export const menuState = (page: Page) =>
  page.evaluate(() => (window as unknown as MenuWindow).__pansin?.menu() ?? null);
export const menuPhase = async (page: Page) => (await menuState(page))?.phase ?? null;
export const expectPhase = (page: Page, phase: string) =>
  expect.poll(() => menuPhase(page)).toBe(phase);

export const frames = (page: Page) =>
  page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );

export async function advance(page: Page, ms: number) {
  await page.evaluate((time) => (window as unknown as MenuWindow).__pansin!.advance(time), ms);
  await frames(page);
}

export async function tap(page: Page, rect: Rect) {
  const canvas = page.locator('canvas');
  const box = (await canvas.boundingBox())!;
  const width = (await canvas.evaluate((el: HTMLCanvasElement) => el.width)) / 2;
  const zoom = box.width / width;
  const x = rect.x + rect.width / 2 + (width - 960) / 2;
  const point = [box.x + x * zoom, box.y + (rect.y + rect.height / 2) * zoom] as const;
  if (await page.evaluate(() => matchMedia('(pointer: coarse)').matches)) {
    await page.touchscreen.tap(...point);
  } else {
    await page.mouse.click(...point);
  }
}

/** Tras el primer toque, la cámara baja del cielo a la calle. */
export async function comeDown(page: Page) {
  await expect.poll(() => menuPhase(page)).not.toBe('toca');
  await advance(page, MENU.panMs);
  await expect.poll(() => menuPhase(page)).not.toBe('pan');
}

/** Desde «Toca» (o donde esté) hasta el menú ya listo para elegir. */
export async function reachMenu(page: Page) {
  await expect.poll(() => menuPhase(page)).not.toBeNull();
  if ((await menuPhase(page)) === 'toca') {
    await advance(page, GUARD_MS);
    await tap(page, ANYWHERE);
    await comeDown(page);
  }
  if ((await menuPhase(page)) === 'anoche') {
    await tap(page, SKIP_BUTTON);
    await expectPhase(page, 'drop');
  }
  if ((await menuPhase(page)) === 'drop') {
    await advance(page, GUARD_MS);
    await tap(page, ANYWHERE);
  }
  await expectPhase(page, 'menu');
  await advance(page, GUARD_MS);
}
