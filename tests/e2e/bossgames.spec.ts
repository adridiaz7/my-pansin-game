import { existsSync, readdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import type { ShopScene } from '../../src/scenes/ShopScene';
import { missingImages, openGame } from './harness';

/**
 * Lo que cumple el juego propio de cualquier jefe (`src/bossgames/types.ts`). Recorre las carpetas: uno
 * nuevo queda cubierto sin tocar este archivo. El del alcalde vive en `src/ui/boss/sculpture`.
 */
const ids = [
  'alcalde',
  ...readdirSync('src/bossgames', { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(`src/bossgames/${entry.name}/index.ts`))
    .map((entry) => entry.name),
];
const SEEDS = ['a', 'b', 'c'];
/** De sobra para cualquier pelea, despedida incluida. */
const LONG_MS = 120_000;

type GameWindow = Window & {
  __pansin: {
    game: { scene: { getScene(key: string): ShopScene; pause(key: string): void } };
    shop(): ReturnType<ShopScene['snapshot']>;
    playDay(): Promise<void>;
  };
};

const state = (page: Page) =>
  page.evaluate(() => (window as unknown as GameWindow).__pansin.shop());

/** Pasa tiempo hasta que la pelea esté en `until`, sin tocar nada. */
const wait = (page: Page, until: 'boss' | 'results', maxMs: number) =>
  page.evaluate(
    ([phase, limit]) => {
      const { game } = (window as unknown as GameWindow).__pansin;
      const shop = game.scene.getScene('shop');
      let ms = 0;
      for (; ms < limit && shop.snapshot().phase !== phase; ms += 16) shop.tick(16);
      return ms;
    },
    [until, maxMs] as const,
  );

test.use({ viewport: { width: 960, height: 540 } });

/** El bot juega la pelea entera y devuelve cómo ha quedado. */
async function playWhole(page: Page, id: string, seed: string) {
  const errors = await openGame(page, `/?jefe=${id}&seed=${seed}`);
  await page.evaluate(() => (window as unknown as GameWindow).__pansin.playDay());
  const { boss, summary } = await state(page);
  expect(boss!.phase, 'sin juego propio en el registro').toBeDefined();
  expect(errors).toEqual([]);
  return { result: boss!.result, boss: summary!.boss };
}

for (const id of ids) {
  for (const seed of SEEDS) {
    test(`${id}: el bot lo completa, semilla ${seed}`, async ({ page }) => {
      expect((await playWhole(page, id, seed)).result).toMatchObject({ completed: true });
    });
  }

  test(`${id}: con la misma semilla sale igual`, async ({ page }) => {
    // Dos peleas enteras en la misma prueba.
    test.slow();
    expect(await playWhole(page, id, 'igual')).toEqual(await playWhole(page, id, 'igual'));
  });

  test(`${id}: sin tocar nada se acaba por tiempo, sin fallos y sin imágenes rotas`, async ({
    page,
  }) => {
    const errors = await openGame(page, `/?jefe=${id}&intro=0&seed=quieto`);
    await expect.poll(async () => (await state(page)).boss?.intro).toBeDefined();
    await page.evaluate(() => (window as unknown as GameWindow).__pansin.game.scene.pause('shop'));
    await wait(page, 'boss', LONG_MS);
    await page.screenshot({ path: `tests/e2e/screenshots/juego-${id}-inicio.png` });
    expect(await missingImages(page), 'imágenes sin cargar').toBe(0);
    expect(await wait(page, 'results', LONG_MS)).toBeLessThan(LONG_MS);
    const { boss } = await state(page);
    expect(boss!.result).toMatchObject({ completed: false, leftMs: 0 });
    expect(errors).toEqual([]);
  });
}
