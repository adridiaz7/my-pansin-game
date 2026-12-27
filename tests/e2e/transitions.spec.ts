import { expect, test, type Page } from '@playwright/test';
import { BOSS_MUSIC } from '../../src/audio/music';
import { BOSS, BOSS_UI, DAY_UI } from '../../src/config';
import { speechSound } from '../../src/audio/speech';
import { es } from '../../src/i18n/es';
import { readingMs } from '../../src/ui/boss/cinematic';
import type { ShopScene } from '../../src/scenes/ShopScene';
import { OPENINGS } from '../../src/ui/boss/openings';
import { resultButtons } from '../../src/ui/day/panelLayout';
import { MUTE_ICON } from '../../src/ui/sound/muteLayout';
import { BUBBLE } from '../../src/ui/shop/queueLayout';
import { openGame } from './harness';

/** Los pasos de una pantalla a otra alrededor del jefe: en movimiento y sin dejar nada a medias. */
type TransitionWindow = Window & {
  __pansin: {
    game: {
      scene: {
        isActive(key: string): boolean;
        isPaused(key: string): boolean;
        getScene(key: string): ShopScene;
        pause(key: string): void;
      };
    };
    shop(): ReturnType<ShopScene['snapshot']>;
    music(): string | null;
  };
};

const DURATION_MS = 40_000;
const URL = `/?duracion=${DURATION_MS / 1000}&intro=0&relleno=todo&imprevistos=0&seed=persiana`;
const { freezeMs, fleeMs, dropMs, silenceMs, knockMs, enterMs, shrinkMs, rulesMs } = BOSS_UI.intro;
const { enter } = es.boss.cast.alcalde;
/** Como en la tienda: lo que tarde en leerse o en decirse, lo que sea más. */
const talkMs = readingMs(enter, speechSound('alcalde', enter, 'tranquilo').totalS * 1000);
const { lookMs, enterMs: leaveEnterMs, talkMs: sayMs, closeMs } = BOSS_UI.outro;
const { leaveMs, riseMs, revealMs, raiseMs, settleMs } = BOSS_UI.transition;
const OPEN_MS = OPENINGS.alcalde.ms;
const CURTAIN_MS = freezeMs + fleeMs + dropMs + silenceMs + knockMs * 3;

const state = (page: Page) =>
  page.evaluate(() => (window as unknown as TransitionWindow).__pansin.shop());
const music = (page: Page) =>
  page.evaluate(() => (window as unknown as TransitionWindow).__pansin.music());
const microgame = (page: Page) =>
  page.evaluate(() => {
    const { scene } = (window as unknown as TransitionWindow).__pansin.game;
    return scene.isActive('microgame') || scene.isPaused('microgame');
  });
/** La tienda está parada: su tiempo solo pasa cuando lo dice el test. */
const pass = (page: Page, ms: number) =>
  page.evaluate((time) => {
    const shop = (window as unknown as TransitionWindow).__pansin.game.scene.getScene('shop');
    for (let left = time; left > 0; left -= 16) shop.tick(Math.min(16, left));
  }, ms);
const frames = (page: Page) =>
  page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );

async function tap(page: Page, { x, y }: { x: number; y: number }) {
  const canvas = page.locator('canvas');
  const box = (await canvas.boundingBox())!;
  const width = (await canvas.evaluate((el: HTMLCanvasElement) => el.width)) / 2;
  const zoom = box.width / width;
  await page.mouse.click(box.x + (x + (width - 960) / 2) * zoom, box.y + y * zoom);
}

/** Seis fotogramas repartidos por los siguientes `ms` de juego. */
async function strip(page: Page, name: string, ms: number) {
  for (let i = 0; i < 6; i++) {
    if (i > 0) await pass(page, ms / 5);
    await frames(page);
    await page.screenshot({ path: `tests/e2e/screenshots/transicion-${name}-${i + 1}.png` });
  }
}

async function almostClosing(page: Page) {
  const errors = await openGame(page, URL);
  await page.evaluate(() =>
    (window as unknown as TransitionWindow).__pansin.game.scene.pause('shop'),
  );
  // Dos toques al altavoz: el gesto que pide el navegador para sonar.
  await tap(page, MUTE_ICON);
  await tap(page, MUTE_ICON);
  await pass(page, DURATION_MS - 16_000);
  await tap(page, { x: BUBBLE.x + BUBBLE.width / 2, y: BUBBLE.y + BUBBLE.height / 2 });
  await pass(page, 1_000);
  await expect.poll(() => microgame(page)).toBe(true);
  // Que haya terminado la instrucción y se vea el microjuego de verdad.
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    const shop = (window as unknown as TransitionWindow).__pansin.game.scene.getScene('shop');
    for (let i = 0; i < 100_000 && shop.snapshot().phase === 'service'; i++) shop.tick(16);
  });
  return errors;
}

/** La cámara de la tienda en su sitio y lo del jefe también. */
async function expectSettled(page: Page) {
  const { transition } = await state(page);
  expect(transition.camera.zoom).toBeCloseTo(1);
  expect(transition.camera.x).toBeCloseTo(0);
  expect(transition.camera.y).toBeCloseTo(0);
  expect(transition.world).toEqual({ zoom: 1, tableY: 0, tableAlpha: 1 });
  expect(transition.drawings.length).toBeGreaterThan(0);
  for (const drawing of transition.drawings) expect(drawing).toEqual({ y: 0, alpha: 1 });
  expect(transition.leaving).toBe(false);
  expect(await microgame(page)).toBe(false);
}

for (const [size, viewport] of [
  ['', { width: 960, height: 540 }],
  ['ancha-', { width: 1200, height: 540 }],
] as const) {
  test.describe(`a ${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport });

    test('cada paso, en movimiento', async ({ page }) => {
      test.slow();
      const errors = await almostClosing(page);

      await strip(page, `${size}1-corte`, leaveMs);
      await pass(page, 16);
      expect(await microgame(page)).toBe(false);

      // La música calla mientras sube la persiana y entra cuando aparece él.
      await pass(page, CURTAIN_MS - leaveMs - 16);
      expect(await state(page)).toMatchObject({ boss: { intro: 'open', shutter: 1 } });
      expect(await music(page)).toBeNull();
      await pass(page, OPEN_MS * 0.45);
      expect(await music(page)).toBeNull();
      await strip(page, `${size}2-sube`, OPEN_MS * 0.55 + settleMs);
      expect(await music(page)).toBe(BOSS_MUSIC.alcalde);
      expect((await state(page)).transition.world!.zoom).toBe(1);

      await pass(page, enterMs + talkMs + shrinkMs - settleMs - 16);
      await strip(page, `${size}3-reglas`, riseMs);
      await pass(page, rulesMs - riseMs + 100);
      expect((await state(page)).phase).toBe('boss');
      await expectSettled(page);

      await pass(page, BOSS.durationMs);
      await expect.poll(() => microgame(page)).toBe(false);
      await pass(page, lookMs - 16);
      await strip(page, `${size}4-despedida`, leaveEnterMs + 200);
      await pass(page, sayMs + closeMs - 200);
      await expect
        .poll(async () => {
          await pass(page, 16);
          return (await state(page)).phase;
        })
        .toBe('results');
      await frames(page);
      await strip(page, `${size}5-evaluacion`, revealMs);
      await pass(page, 100);
      await expectSettled(page);

      // Al pasar de día, la persiana sube y deja ver la tienda.
      await pass(page, DAY_UI.pressGuardMs);
      await tap(page, {
        x: resultButtons(true).next.x + 90,
        y: resultButtons(true).next.y + 40,
      });
      await expect.poll(async () => (await state(page)).day).toBe(2);
      // La escena se ha reiniciado y vuelve a correr sola: se para otra vez.
      await page.evaluate(() =>
        (window as unknown as TransitionWindow).__pansin.game.scene.pause('shop'),
      );
      expect((await state(page)).transition.raising).not.toBeNull();
      await strip(page, `${size}6-diaSiguiente`, raiseMs);
      await pass(page, raiseMs);
      expect((await state(page)).transition).toMatchObject({ raising: null, world: null });
      expect(errors).toEqual([]);
    });
  });
}

test.describe('saltándolo todo', () => {
  test.use({ viewport: { width: 960, height: 540 } });

  test('la pelea empieza con todo en su sitio', async ({ page }) => {
    const errors = await almostClosing(page);
    await pass(page, 1);
    for (let i = 0; i < 3 && (await state(page)).phase === 'bossIntro'; i++) {
      await pass(page, DAY_UI.pressGuardMs);
      await tap(page, { x: 480, y: 270 });
    }
    await pass(page, 16);
    expect((await state(page)).phase).toBe('boss');
    await expectSettled(page);
    expect(await music(page)).toBe(BOSS_MUSIC.alcalde);
    expect(errors).toEqual([]);
  });
});
