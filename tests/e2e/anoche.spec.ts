import { expect, test, type Page } from '@playwright/test';
import { ANOCHE, DAY_UI } from '../../src/config';
import type { ShopScene } from '../../src/scenes/ShopScene';
import type { StoryScene } from '../../src/scenes/StoryScene';
import type { Rect } from '../../src/ui/coords';
import { MENU_BUTTONS } from '../../src/ui/save/saveMenuLayout';
import { SKIP_BUTTON } from '../../src/ui/story/storyLayout';
import { missingImages } from './harness';

/** «Anoche», la escena de entrada (GDD §2.2). */
type Win = Window & {
  __pansin: {
    clock: { pause(reason: string): void; resume(reason: string): void };
    game: { scene: { isActive(key: string): boolean } };
    shop(): ReturnType<ShopScene['snapshot']>;
    story(): (ReturnType<StoryScene['snapshot']> & { ms?: number }) | null;
    advance(ms: number): void;
    sounds(): string[];
  };
};

const { at } = ANOCHE;
/** Un momento por fila de la tabla del GDD, para las capturas. */
const MOMENTS = {
  '1-calle': 1800,
  '2-retortijon': at.fart + 500,
  '3-cabezones': at.dwarfs[2]! + 700,
  '4-estrellitas': at.shout + 700,
  '5-duda': at.standUp + 500,
  '5b-tripas': at.growl + 400,
  '5c-pedo': at.relief + 250,
  '6-sombras': at.shoe + 250,
  '7-titulo': at.title + ANOCHE.titleFallMs + 900,
};

const frames = (page: Page) =>
  page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
const story = (page: Page) => page.evaluate(() => (window as unknown as Win).__pansin.story());
const stepId = async (page: Page) => (await story(page))?.id ?? null;
const sceneMs = async (page: Page) => (await story(page))?.ms ?? 0;
const phase = (page: Page) => page.evaluate(() => (window as unknown as Win).__pansin.shop().phase);
const sounds = (page: Page) => page.evaluate(() => (window as unknown as Win).__pansin.sounds());

async function advance(page: Page, ms: number) {
  await page.evaluate((time) => (window as unknown as Win).__pansin.advance(time), ms);
  await frames(page);
}

/** Lleva la escena hasta ese instante. El reloj real también corre, así que puede pasarse algo. */
async function goTo(page: Page, ms: number) {
  await advance(page, Math.max(0, ms - (await sceneMs(page))));
}

async function tap(page: Page, rect: Rect) {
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

const ANYWHERE = { x: 430, y: 220, width: 100, height: 100 };

async function shot(page: Page, name: string) {
  await frames(page);
  await page.screenshot({ path: `tests/e2e/screenshots/anoche-${name}.png` });
}

/** Abre una partida nueva y da el toque que arranca la historia. */
async function start(page: Page, url = '/?seed=anoche') {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto(url);
  await expect.poll(() => page.evaluate(() => '__pansin' in window)).toBe(true);
  await expect.poll(() => stepId(page)).toBe('toca');
  await advance(page, 500);
  await tap(page, ANYWHERE);
  await expect.poll(() => stepId(page)).toBe('anoche');
  return errors;
}

test.use({ viewport: { width: 960, height: 540 } });

test('se ve entera, con sus sonidos, y enlaza con la intro', async ({ page }) => {
  test.slow();
  const errors = await start(page);
  for (const [name, ms] of Object.entries(MOMENTS)) {
    await goTo(page, ms);
    expect(await stepId(page)).toBe('anoche');
    expect(await missingImages(page)).toBe(0);
    await shot(page, name);
    // Un toque fuera de SALTAR no la pasa.
    await tap(page, ANYWHERE);
    expect(await stepId(page)).toBe('anoche');
  }
  await goTo(page, at.fade - 500);
  await shot(page, '8-amanece');
  await goTo(page, at.end);
  await expect.poll(() => stepId(page)).toBe('negro');
  expect(await sounds(page)).toEqual(
    expect.arrayContaining(['pedoSismico-1', 'pasos-1', 'apagon-2', 'saltar-2', 'portazo-1']),
  );
  await shot(page, '9-empieza-la-intro');
  expect(errors).toEqual([]);
});

for (const [when, ms] of [
  ['al principio', 0],
  ['a la mitad', at.shout],
  ['mientras cae el título', at.title + 150],
] as const) {
  test(`saltarla ${when} lleva a la intro`, async ({ page }) => {
    const errors = await start(page);
    await goTo(page, ms);
    await tap(page, SKIP_BUTTON);
    await expect.poll(() => stepId(page)).toBe('negro');
    expect(await missingImages(page)).toBe(0);
    // Ya en la intro, saltar hace lo de siempre: ir al día.
    await advance(page, 500);
    await tap(page, SKIP_BUTTON);
    await expect.poll(() => phase(page)).toBe('intro');
    expect(errors).toEqual([]);
  });
}

test('la pausa la para', async ({ page }) => {
  const errors = await start(page);
  await goTo(page, at.cramp);
  await page.evaluate(() => (window as unknown as Win).__pansin.clock.pause('test'));
  await frames(page);
  const stopped = await sceneMs(page);
  await advance(page, 5000);
  expect(await sceneMs(page)).toBe(stopped);
  await page.evaluate(() => (window as unknown as Win).__pansin.clock.resume('test'));
  await advance(page, 1000);
  expect(await sceneMs(page)).toBeGreaterThan(stopped);
  expect(errors).toEqual([]);
});

test('no sale al continuar una partida, y sí al empezar otra', async ({ page }) => {
  await page.goto('/?historia=0&seed=preparar');
  await page.evaluate(() =>
    localStorage.setItem(
      'pansin.save',
      JSON.stringify({
        version: 2,
        day: 3,
        pot: 500,
        clue: true,
        reputation: 60,
        seed: 'guardada',
        upgrades: [],
        unlocks: [],
      }),
    ),
  );
  await page.goto('/');
  const menu = () =>
    page.evaluate(() =>
      (window as unknown as Partial<Win>).__pansin?.game.scene.isActive('saveMenu'),
    );
  await expect.poll(menu).toBe(true);
  await page.waitForTimeout(DAY_UI.pressGuardMs + 200);
  await tap(page, MENU_BUTTONS.left);
  await expect.poll(menu).toBe(false);
  await expect.poll(() => phase(page)).toBe('intro');
  expect(await story(page)).toBeNull();

  await page.reload();
  await expect.poll(menu).toBe(true);
  await page.waitForTimeout(DAY_UI.pressGuardMs + 200);
  await tap(page, MENU_BUTTONS.right);
  await page.waitForTimeout(DAY_UI.pressGuardMs + 200);
  await tap(page, MENU_BUTTONS.left);
  await expect.poll(() => stepId(page)).toBe('toca');
  await advance(page, 500);
  await tap(page, ANYWHERE);
  await expect.poll(() => stepId(page)).toBe('anoche');
});

test('con `anoche=1` se repite sola', async ({ page }) => {
  const errors = await start(page, '/?anoche=1');
  await goTo(page, at.end);
  await expect.poll(() => stepId(page)).toBe('toca');
  expect(errors).toEqual([]);
});

test.describe('en una pantalla más ancha', () => {
  test.use({ viewport: { width: 1200, height: 540 } });

  test('la calle llega a los bordes', async ({ page }) => {
    const errors = await start(page);
    await goTo(page, MOMENTS['4-estrellitas']);
    await shot(page, 'ancho-4-estrellitas');
    await goTo(page, MOMENTS['6-sombras']);
    await shot(page, 'ancho-6-sombras');
    expect(errors).toEqual([]);
  });
});

test.describe('en un móvil', () => {
  test.use({
    viewport: { width: 844, height: 390 },
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
  });

  test('se ve y se salta con el dedo', async ({ page }) => {
    const errors = await start(page);
    await goTo(page, MOMENTS['5-duda']);
    await shot(page, 'movil-5-duda');
    await goTo(page, at.no + 700);
    await shot(page, 'movil-5-no-voy');
    await tap(page, SKIP_BUTTON);
    await expect.poll(() => stepId(page)).toBe('negro');
    expect(errors).toEqual([]);
  });
});
