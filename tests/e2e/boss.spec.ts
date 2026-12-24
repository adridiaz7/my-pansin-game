import { expect, test, type Page } from '@playwright/test';
import { BOSS, BOSS_UI, DAY_UI } from '../../src/config';
import { es } from '../../src/i18n/es';
import type { ShopScene } from '../../src/scenes/ShopScene';
import { missingImages, openGame } from './harness';

/** El jefe del día en el navegador: presentación, pelea, pago y evaluación. */
type BossWindow = Window & {
  __pansin: {
    game: { scene: { isActive(key: string): boolean } };
    shop(): ReturnType<ShopScene['snapshot']>;
    advance(ms: number): void;
    playDay(): Promise<void>;
  };
};

const URL = '/?jefe=ya&intro=0&relleno=todo&seed=alcalde';
/** Botones del sustituto de cada microjuego. */
const SUCCESS = { x: 320, y: 330 };
const FAILURE = { x: 640, y: 330 };

const state = (page: Page) =>
  page.evaluate(() => (window as unknown as BossWindow).__pansin.shop());
const pieces = async (page: Page) => (await state(page)).boss?.pieces;
const advance = (page: Page, ms: number) =>
  page.evaluate((time) => (window as unknown as BossWindow).__pansin.advance(time), ms);
const microgame = (page: Page) =>
  page.evaluate(() => (window as unknown as BossWindow).__pansin.game.scene.isActive('microgame'));

async function tap(page: Page, { x, y }: { x: number; y: number }) {
  const canvas = page.locator('canvas');
  const box = (await canvas.boundingBox())!;
  const width = (await canvas.evaluate((el: HTMLCanvasElement) => el.width)) / 2;
  const zoom = box.width / width;
  await page.mouse.click(box.x + (x + (width - 960) / 2) * zoom, box.y + y * zoom);
}

async function shot(page: Page, name: string) {
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
  await page.screenshot({ path: `tests/e2e/screenshots/jefe-${name}.png` });
}

async function startFight(page: Page) {
  await expect.poll(async () => (await state(page)).boss?.intro).toBeDefined();
  await advance(page, DAY_UI.pressGuardMs);
  await tap(page, { x: 480, y: 270 });
  await expect.poll(async () => (await state(page)).boss?.intro).toBe('rules');
  await advance(page, DAY_UI.pressGuardMs);
  await tap(page, { x: 480, y: 270 });
  await expect.poll(async () => (await state(page)).phase).toBe('boss');
}

/** Toca hasta que la estatua cambia. */
async function playStep(page: Page, button: { x: number; y: number }) {
  const before = await pieces(page);
  await expect
    .poll(async () => {
      await tap(page, button);
      return pieces(page);
    })
    .not.toBe(before);
}

test.use({ viewport: { width: 960, height: 540 } });

test('entra a lo grande, se encoge hasta su sitio y explica las reglas', async ({ page }) => {
  const errors = await openGame(page, URL);
  await expect.poll(async () => (await state(page)).boss?.intro).toBe('dark');
  await shot(page, 'entrada-1-campanilla');
  // Se pasa de golpe por cada tramo: con fotogramas reales, el momento de la captura bailaría.
  const { darkMs, enterMs, talkMs, shrinkMs, rulesMs } = BOSS_UI.intro;
  await advance(page, darkMs + enterMs);
  expect((await state(page)).boss?.intro).toBe('big');
  await shot(page, 'entrada-2-grande');
  expect(await missingImages(page), 'imágenes sin cargar').toBe(0);
  await expect
    .poll(
      async () => {
        await advance(page, 40);
        return (await state(page)).boss?.intro;
      },
      { intervals: [0], timeout: talkMs },
    )
    .toBe('shrink');
  await advance(page, shrinkMs / 3);
  await shot(page, 'entrada-3-encoge');
  await advance(page, shrinkMs);
  expect((await state(page)).boss?.intro).toBe('rules');
  await shot(page, 'entrada-4-reglas');
  await advance(page, rulesMs);
  expect((await state(page)).phase).toBe('boss');
  expect(errors).toEqual([]);
});

test('se presenta, se construye, muerde al fallar y paga al completarla', async ({ page }) => {
  const errors = await openGame(page, URL);
  await startFight(page);

  for (let i = 0; i < 3; i++) await playStep(page, SUCCESS);
  await shot(page, '02-construyendo');
  const before = (await pieces(page))!;
  await playStep(page, FAILURE);
  expect(await pieces(page)).toBe(before - 1);
  await advance(page, BOSS_UI.biteMs / 4);
  await shot(page, '03-mordisco');
  expect(await missingImages(page), 'imágenes sin cargar').toBe(0);

  await expect
    .poll(
      async () => {
        await tap(page, SUCCESS);
        return (await state(page)).boss!.result;
      },
      { timeout: 25_000 },
    )
    .toMatchObject({ completed: true, coins: BOSS.reward });
  await expect.poll(async () => (await state(page)).hud!.notice).toBe(es.boss.completed);
  await shot(page, '04-completa');
  await expect.poll(() => microgame(page)).toBe(false);
  await advance(page, BOSS_UI.outro.lookMs + BOSS_UI.outro.enterMs);
  await shot(page, '04-despedida');
  await expect.poll(async () => (await state(page)).phase).toBe('results');
  expect((await state(page)).summary).toMatchObject({
    earned: BOSS.reward,
    boss: { pieces: BOSS.pieces, total: BOSS.pieces, coins: BOSS.reward },
  });
  await shot(page, '05-evaluacion');
  expect(errors).toEqual([]);
});

test('si se acaba el tiempo, corta el microjuego y paga lo que queda', async ({ page }) => {
  const errors = await openGame(page, URL);
  await startFight(page);
  await expect.poll(() => microgame(page)).toBe(true);
  await advance(page, BOSS.durationMs);
  await expect.poll(() => microgame(page)).toBe(false);
  const { boss, summary } = await state(page);
  expect(boss!.result).toMatchObject({ completed: false, leftMs: 0 });
  expect(summary).toMatchObject({ reason: 'goalMissed', boss: { coins: boss!.result!.coins } });
  await advance(page, BOSS_UI.outro.lookMs + BOSS_UI.outro.enterMs);
  await shot(page, '06-tiempo');
  expect(await missingImages(page), 'imágenes sin cargar').toBe(0);
  // Tocar durante la despedida lleva a la evaluación sin esperar.
  await advance(page, DAY_UI.pressGuardMs + 100);
  await tap(page, { x: 480, y: 270 });
  await expect.poll(async () => (await state(page)).phase).toBe('results');
  expect(errors).toEqual([]);
});

test('el bot le gana con los microjuegos de verdad', async ({ page }) => {
  const errors = await openGame(page, '/?jefe=ya&seed=alcalde');
  await page.evaluate(() => (window as unknown as BossWindow).__pansin.playDay());
  expect((await state(page)).summary!.boss).toMatchObject({ coins: BOSS.reward });
  expect(errors).toEqual([]);
});

test('viene todos los días, y con `jefe=0` ninguno', async ({ page }) => {
  for (const day of [2, 7]) {
    await openGame(page, `/?duracion=1&intro=0&seed=con-jefe&dia=${day}`);
    await expect
      .poll(async () => {
        await advance(page, 10_000);
        return (await state(page)).boss?.pieces;
      })
      .toBeDefined();
  }

  await openGame(page, '/?duracion=1&intro=0&seed=sin-jefe&jefe=0');
  await expect
    .poll(async () => {
      await advance(page, 10_000);
      return (await state(page)).phase;
    })
    .toBe('results');
  expect((await state(page)).summary!.boss).toBeNull();
});
