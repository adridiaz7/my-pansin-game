import { expect, test, type Page } from '@playwright/test';
import { BOSS_UI, DAY_UI, SHOP } from '../../src/config';
import { speechSound } from '../../src/audio/speech';
import { es } from '../../src/i18n/es';
import { readingMs } from '../../src/ui/boss/cinematic';
import type { ShopScene } from '../../src/scenes/ShopScene';
import { OPENINGS } from '../../src/ui/boss/openings';
import { BUBBLE } from '../../src/ui/shop/queueLayout';
import { missingImages, openGame } from './harness';

/** La persiana (GDD §6.3): el paso de la tienda al jefe, y su caída antes de la evaluación. */
type CurtainWindow = Window & {
  __pansin: {
    game: {
      scene: {
        isActive(key: string): boolean;
        getScene(key: string): ShopScene;
        pause(key: string): void;
      };
    };
    shop(): ReturnType<ShopScene['snapshot']>;
  };
};

const DURATION_MS = 40_000;
const URL = `/?duracion=${DURATION_MS / 1000}&intro=0&relleno=todo&imprevistos=0&seed=persiana`;
const { freezeMs, fleeMs, dropMs, silenceMs, knockMs, enterMs } = BOSS_UI.intro;
const { enter } = es.boss.cast.alcalde;
/** Como en la tienda: lo que tarde en leerse o en decirse, lo que sea más. */
const talkMs = readingMs(enter, speechSound('alcalde', enter, 'tranquilo').totalS * 1000);
const OPEN_MS = OPENINGS.alcalde.ms;

const state = (page: Page) =>
  page.evaluate(() => (window as unknown as CurtainWindow).__pansin.shop());
const microgame = (page: Page) =>
  page.evaluate(() =>
    (window as unknown as CurtainWindow).__pansin.game.scene.isActive('microgame'),
  );
/** El tiempo de la tienda solo pasa cuando lo dice el test, fotograma a fotograma. */
const pass = (page: Page, ms: number) =>
  page.evaluate((time) => {
    const shop = (window as unknown as CurtainWindow).__pansin.game.scene.getScene('shop');
    for (let left = time; left > 0; left -= 16) shop.tick(Math.min(16, left));
  }, ms);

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
  await page.screenshot({ path: `tests/e2e/screenshots/persiana-${name}.png` });
}

/** Con gente en la tienda, un pedido a medias y a un instante de cerrar. */
async function almostClosing(page: Page) {
  const errors = await openGame(page, URL);
  await page.evaluate(() => (window as unknown as CurtainWindow).__pansin.game.scene.pause('shop'));
  // Se deja entrar a la gente al final, para que no se hayan hartado de esperar.
  await pass(page, DURATION_MS - 16_000);
  await tap(page, { x: BUBBLE.x + BUBBLE.width / 2, y: BUBBLE.y + BUBBLE.height / 2 });
  await pass(page, 1_000);
  await expect.poll(() => microgame(page)).toBe(true);
  return errors;
}

/** Pasa hasta el cierre justo, sin comerse nada de la persiana. */
async function toClosing(page: Page) {
  await page.evaluate(() => {
    const shop = (window as unknown as CurtainWindow).__pansin.game.scene.getScene('shop');
    for (let i = 0; i < 100_000 && shop.snapshot().phase === 'service'; i++) shop.tick(16);
  });
  await expect.poll(() => microgame(page)).toBe(false);
  // El primer fotograma sin microjuego es el que lo pone en marcha.
  await pass(page, 1);
}

for (const [size, viewport] of [
  ['', { width: 960, height: 540 }],
  ['-ancha', { width: 1200, height: 540 }],
] as const) {
  test.describe(`a ${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport });

    test('cae, la aporrean, la abre el alcalde y vuelve a caer al final', async ({ page }) => {
      const errors = await almostClosing(page);
      expect((await state(page)).customers.length).toBeGreaterThan(1);
      await toClosing(page);
      expect(await state(page)).toMatchObject({
        phase: 'bossIntro',
        attempt: null,
        customers: [],
        boss: { intro: 'freeze', shutter: 0 },
      });
      expect((await state(page)).visible).toBeGreaterThan(0);
      await shot(page, `1-quietos${size}`);

      await pass(page, freezeMs + fleeMs / 3);
      expect((await state(page)).boss!.intro).toBe('flee');
      await shot(page, `2-huida${size}`);

      await pass(page, (fleeMs * 2) / 3 + dropMs * 0.75);
      expect((await state(page)).boss!.intro).toBe('drop');
      await shot(page, `3-cayendo${size}`);
      await pass(page, dropMs / 4 + 100);
      expect((await state(page)).boss!.shutter).toBeGreaterThan(0.9);
      await shot(page, `3-cerrada${size}`);

      await pass(page, silenceMs - 100 + knockMs * 2 + 60);
      expect((await state(page)).boss!.intro).toBe('knocks');
      await shot(page, `4-golpes${size}`);

      await pass(page, knockMs - 60 + OPEN_MS * 0.3);
      expect((await state(page)).boss!.intro).toBe('open');
      await shot(page, `5-llave${size}`);
      await pass(page, OPEN_MS * 0.45);
      expect((await state(page)).boss!.shutter).toBeLessThan(1);
      await shot(page, `5-subiendo${size}`);

      await pass(page, OPEN_MS * 0.25 + enterMs + 200);
      expect((await state(page)).boss).toMatchObject({ intro: 'big', shutter: 0 });
      await shot(page, `6-presentacion${size}`);
      expect(await missingImages(page), 'imágenes sin cargar').toBe(0);

      await pass(page, talkMs + BOSS_UI.intro.shrinkMs + BOSS_UI.intro.rulesMs);
      expect((await state(page)).phase).toBe('boss');

      // Sin tocar nada, la pelea acaba por tiempo y llega la despedida.
      await pass(page, 60_000);
      await expect
        .poll(async () => {
          await pass(page, 500);
          return (await state(page)).phase;
        })
        .toBe('results');
      expect((await state(page)).boss!.shutter).toBe(1);
      // La evaluación aparece poco a poco, y aquí el tiempo solo pasa si se dice.
      await page.waitForTimeout(100);
      await pass(page, BOSS_UI.transition.revealMs);
      await shot(page, `7-evaluacion${size}`);
      expect(errors).toEqual([]);
    });
  });
}

test.describe('saltándola', () => {
  test.use({ viewport: { width: 960, height: 540 } });

  test('tres toques con calma llegan a la pelea, sin perderse nada', async ({ page }) => {
    const errors = await almostClosing(page);
    await toClosing(page);
    const stage = async () => (await state(page)).boss!.intro;
    // Se llega machacando: esto no salta nada.
    await tap(page, { x: 480, y: 270 });
    expect(await stage()).toBe('freeze');
    for (const next of ['big', 'rules']) {
      await pass(page, DAY_UI.pressGuardMs);
      await tap(page, { x: 480, y: 270 });
      await tap(page, { x: 480, y: 270 });
      expect(await stage()).toBe(next);
    }
    await pass(page, DAY_UI.pressGuardMs);
    await tap(page, { x: 480, y: 270 });
    await pass(page, 16);
    expect((await state(page)).phase).toBe('boss');
    expect(errors).toEqual([]);
  });

  test('en pausa no avanza', async ({ page }) => {
    const errors = await openGame(page, '/?jefe=ya&intro=0&seed=pausa');
    await expect.poll(async () => (await state(page)).boss?.intro).toBeDefined();
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    const before = (await state(page)).boss!.intro;
    await pass(page, SHOP.firstArrivalMs + 10_000);
    expect((await state(page)).boss!.intro).toBe(before);
    expect(errors).toEqual([]);
  });
});
