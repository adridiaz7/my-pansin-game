import { existsSync, readdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { SHOW } from '../../src/bossgames/shared/show';
import type { ShopScene } from '../../src/scenes/ShopScene';
import type { InputManager } from '../../src/ui/InputManager';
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

/** Juega con el bot hasta que la pelea llegue a `until`; con `holdMs`, se para en el último trozo. */
const botUntil = (page: Page, until: string[], holdMs = 0) =>
  page.evaluate(
    ([phases, hold]) => {
      const { game } = (window as unknown as GameWindow).__pansin;
      const shop = game.scene.getScene('shop');
      const input = (shop.registry.get('input') as InputManager)!;
      for (let i = 0; i < 20_000; i++) {
        const { boss } = shop.snapshot();
        if (phases.includes(boss!.phase!)) return boss!;
        // Para gastar reloj: con seis trozos no toca nada (los pelos tardan 3,8 s en comerse otro).
        const idle = hold > 0 && boss!.pieces === 6 && boss!.leftMs > hold;
        if (!idle) shop.bossGame!.playToWin(input);
        shop.tick(16);
      }
      throw new Error(`No se llega a ${phases.join(' o ')}`);
    },
    [until, holdMs] as const,
  );

const advance = (page: Page, ms: number) =>
  page.evaluate((time) => {
    const shop = (window as unknown as GameWindow).__pansin.game.scene.getScene('shop');
    for (let t = 0; t < time; t += 16) shop.tick(16);
  }, ms);

const touch = (page: Page) =>
  page.evaluate(() => {
    const shop = (window as unknown as GameWindow).__pansin.game.scene.getScene('shop');
    const input = shop.registry.get('input') as InputManager;
    input.pointerDown({ x: 480, y: 270, pointerId: 9 });
    input.pointerUp({ x: 480, y: 270, pointerId: 9 });
  });

async function startFight(page: Page, id: string) {
  const errors = await openGame(page, `/?jefe=${id}&intro=0&seed=otra`);
  await expect.poll(async () => (await state(page)).boss?.intro).toBeDefined();
  await page.evaluate(() => (window as unknown as GameWindow).__pansin.game.scene.pause('shop'));
  await wait(page, 'boss', LONG_MS);
  return errors;
}

test('bohemio: intermedio que se salta, y bis que paga más de 80', async ({ page }) => {
  const errors = await startFight(page, 'bohemio');
  const before = await botUntil(page, ['intermission']);
  expect(before.pieces).toBe(7);
  await advance(page, 300);
  // Dentro de la guarda no vale.
  await touch(page);
  expect((await state(page)).boss).toMatchObject({ phase: 'intermission', leftMs: before.leftMs });
  await advance(page, SHOW.intermission.guardMs);
  await touch(page);
  expect((await state(page)).boss!.phase).toBe('finale');

  const bis = await botUntil(page, ['encore']);
  expect(bis.leftMs).toBeGreaterThanOrEqual(SHOW.encore.minLeftMs);
  expect(bis.result).toBeNull();
  await botUntil(page, ['ended']);
  await wait(page, 'results', LONG_MS);
  const { boss, summary } = await state(page);
  expect(boss!.result).toMatchObject({ completed: true, pieces: 7, leftMs: 0 });
  expect(summary!.boss!.coins).toBeGreaterThan(80);
  expect(summary!.boss!.coins).toBeLessThanOrEqual(80 + SHOW.encore.maxCoins);
  expect(errors).toEqual([]);
});

test('bohemio: ganando con el reloj apurado no hay bis y cobra lo de siempre', async ({ page }) => {
  const errors = await startFight(page, 'bohemio');
  const end = await botUntil(page, ['announce', 'encore', 'ended'], 4_500);
  expect(end.phase).toBe('ended');
  expect(end.result).toMatchObject({ completed: true, coins: 80 });
  expect(end.result!.leftMs).toBeLessThan(SHOW.encore.minLeftMs);
  expect(errors).toEqual([]);
});

test('gigante: intermedio que se salta, y bis de dados que paga más de 80', async ({ page }) => {
  const errors = await startFight(page, 'gigante');
  const before = await botUntil(page, ['intermission']);
  expect(before.pieces).toBe(7);
  await advance(page, 300);
  // Dentro de la guarda no vale.
  await touch(page);
  expect((await state(page)).boss).toMatchObject({ phase: 'intermission', leftMs: before.leftMs });
  await advance(page, SHOW.intermission.guardMs);
  await touch(page);
  expect((await state(page)).boss!.phase).toBe('finale');

  const bis = await botUntil(page, ['encore']);
  expect(bis.leftMs).toBeGreaterThanOrEqual(SHOW.encore.minLeftMs);
  expect(bis.result).toBeNull();
  await botUntil(page, ['ended']);
  await wait(page, 'results', LONG_MS);
  const { boss, summary } = await state(page);
  expect(boss!.result).toMatchObject({ completed: true, pieces: 7, leftMs: 0 });
  expect(summary!.boss!.coins).toBeGreaterThan(80);
  expect(summary!.boss!.coins).toBeLessThanOrEqual(80 + SHOW.encore.maxCoins);
  expect(errors).toEqual([]);
});

test('informatico: intermedio que se salta, y bis de ventanas que paga más de 80', async ({
  page,
}) => {
  const errors = await startFight(page, 'informatico');
  const before = await botUntil(page, ['intermission']);
  expect(before.pieces).toBe(7);
  await advance(page, 300);
  // Dentro de la guarda no vale.
  await touch(page);
  expect((await state(page)).boss).toMatchObject({ phase: 'intermission', leftMs: before.leftMs });
  await advance(page, SHOW.intermission.guardMs);
  await touch(page);
  expect((await state(page)).boss!.phase).toBe('finale');

  const bis = await botUntil(page, ['encore']);
  expect(bis.leftMs).toBeGreaterThanOrEqual(SHOW.encore.minLeftMs);
  expect(bis.result).toBeNull();
  await botUntil(page, ['ended']);
  await wait(page, 'results', LONG_MS);
  const { boss, summary } = await state(page);
  expect(boss!.result).toMatchObject({ completed: true, pieces: 7, leftMs: 0 });
  expect(summary!.boss!.coins).toBeGreaterThan(80);
  expect(summary!.boss!.coins).toBeLessThanOrEqual(80 + SHOW.encore.maxCoins);
  expect(errors).toEqual([]);
});

test('dormilon: intermedio que se salta, y bis de ovejas sobre lo que valgan los sueños', async ({
  page,
}) => {
  const errors = await startFight(page, 'dormilon');
  const before = await botUntil(page, ['intermission']);
  expect(before.pieces).toBe(7);
  await advance(page, 300);
  // Dentro de la guarda no vale.
  await touch(page);
  expect((await state(page)).boss).toMatchObject({ phase: 'intermission', leftMs: before.leftMs });
  await advance(page, SHOW.intermission.guardMs);
  await touch(page);
  expect((await state(page)).boss!.phase).toBe('finale');

  const bis = await botUntil(page, ['encore']);
  expect(bis.leftMs).toBeGreaterThanOrEqual(SHOW.encore.minLeftMs);
  expect(bis.result).toBeNull();
  await botUntil(page, ['ended']);
  await wait(page, 'results', LONG_MS);
  const { boss, summary } = await state(page);
  expect(boss!.result).toMatchObject({ completed: true, pieces: 7, leftMs: 0 });
  // El bot acierta enseguida: los 80 enteros y, encima, el extra.
  expect(summary!.boss!.coins).toBeGreaterThan(80);
  expect(summary!.boss!.coins).toBeLessThanOrEqual(80 + SHOW.encore.maxCoins);
  expect(errors).toEqual([]);
});
