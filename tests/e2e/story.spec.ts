import { expect, test, type Page } from '@playwright/test';
import { ANOCHE, DAY, DAY_UI, SHOP, STORY } from '../../src/config';
import { es } from '../../src/i18n/es';
import { money } from '../../src/i18n/money';
import type { MicrogameScene } from '../../src/scenes/MicrogameScene';
import type { ShopScene } from '../../src/scenes/ShopScene';
import type { StoryScene } from '../../src/scenes/StoryScene';
import type { InputManager } from '../../src/ui/InputManager';
import type { Rect } from '../../src/ui/coords';
import { resultButtons } from '../../src/ui/day/panelLayout';
import { BUBBLE } from '../../src/ui/shop/queueLayout';
import { OPTION_BUTTONS, SKIP_BUTTON } from '../../src/ui/story/storyLayout';
import { STORY_STEPS } from '../../src/ui/story/storySteps';
import { missingImages, openGame } from './harness';

/** La historia del principio, tocando como un jugador, hasta el día 1. */
type StoryWindow = Window & {
  __pansin: {
    game: {
      scene: {
        isActive(key: string): boolean;
        getScene(key: string): MicrogameScene;
      };
    };
    input: InputManager;
    shop(): ReturnType<ShopScene['snapshot']>;
    story(): ReturnType<StoryScene['snapshot']>;
    advance(ms: number): void;
  };
};

/** Con `?relleno=todo`: los botones de acertar y fallar del sustituto. */
const STAND_IN = { success: { x: 320, y: 330 }, failure: { x: 640, y: 330 } };

const center = ({ x, y, width, height }: Rect) => ({ x: x + width / 2, y: y + height / 2 });
const ANYWHERE = { x: 480, y: 270 };

const story = (page: Page) =>
  page.evaluate(() => (window as unknown as StoryWindow).__pansin.story());
const shop = (page: Page) =>
  page.evaluate(() => (window as unknown as StoryWindow).__pansin.shop());
const stepId = async (page: Page) => (await story(page))?.id ?? null;
const microgamePhase = (page: Page) =>
  page.evaluate(() => {
    const { game } = (window as unknown as StoryWindow).__pansin;
    return game.scene.isActive('microgame') ? game.scene.getScene('microgame').phase : null;
  });
/** Lo que hay escrito en la tienda, para leer la presentación del día. */
const shopTexts = (page: Page) =>
  page.evaluate(() =>
    (window as unknown as StoryWindow).__pansin.game.scene
      .getScene('shop')
      .children.list.map((child) => (child as { text?: string }).text ?? ''),
  );

const frames = (page: Page) =>
  page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );

/** Adelanta el tiempo y deja que la pantalla se entere. */
async function advance(page: Page, ms: number) {
  await page.evaluate((time) => (window as unknown as StoryWindow).__pansin.advance(time), ms);
  await frames(page);
}

async function tap(page: Page, { x, y }: { x: number; y: number }) {
  const canvas = page.locator('canvas');
  const box = (await canvas.boundingBox())!;
  const width = (await canvas.evaluate((el: HTMLCanvasElement) => el.width)) / 2;
  const zoom = box.width / width;
  const point = [box.x + (x + (width - 960) / 2) * zoom, box.y + y * zoom] as const;
  if (await page.evaluate(() => matchMedia('(pointer: coarse)').matches)) {
    await page.touchscreen.tap(...point);
  } else {
    await page.mouse.click(...point);
  }
}

async function shot(page: Page, name: string) {
  await frames(page);
  await page.screenshot({ path: `tests/e2e/screenshots/historia-${name}.png` });
}

async function open(page: Page, url = '/?relleno=todo&seed=historia') {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto(url);
  await expect.poll(() => page.evaluate(() => '__pansin' in window)).toBe(true);
  await expect.poll(() => stepId(page)).toBe('toca');
  return errors;
}

/** Tiempo de sobra para que salgan todos los ruidos y se atiendan los toques. */
const SETTLE_MS = STORY.tapGuardMs + STORY.soundStaggerMs * 6;

/** Toca hasta llegar a un paso, guardando una captura de cada uno. */
/** Sirve a todos los de un pedido guiado, con los sustitutos. */
async function serveAll(page: Page, id: string) {
  while ((await stepId(page)) === id) {
    await advance(page, 400);
    const { bubble, ordering } = await shop(page);
    if (bubble && ordering === null) await tap(page, center(BUBBLE));
    else if ((await microgamePhase(page)) === 'playing') await tap(page, STAND_IN.success);
  }
}

async function playUntil(page: Page, target: string, prefix?: string) {
  for (let i = STORY_STEPS.findIndex(({ id }) => id === 'toca'); ; i++) {
    const current = (await stepId(page))!;
    if (current === target) return;
    await advance(page, SETTLE_MS);
    const step = STORY_STEPS.find(({ id }) => id === current)!;
    if (step.kind === 'show' && step.autoMs !== undefined) {
      // Avanza solo.
      await advance(page, step.autoMs);
    } else if (step.kind === 'guidedOrder') {
      await serveAll(page, current);
    } else if (step.kind === 'cutscene') {
      // Corre sola: se deja llegar al final. Tiene su propio test (anoche.spec.ts).
      await advance(page, ANOCHE.at.end);
    } else {
      if (prefix !== undefined)
        await shot(page, `${prefix}${String(i + 1).padStart(2, '0')}-${current}`);
      const where = step.kind === 'choice' ? center(OPTION_BUTTONS[1]) : ANYWHERE;
      await tap(page, where);
    }
    await expect.poll(() => stepId(page)).not.toBe(current);
  }
}

async function startGuidedOrder(page: Page) {
  await advance(page, SHOP.firstArrivalMs + 3000);
  await expect.poll(async () => (await shop(page)).bubble).toBe(true);
  await tap(page, center(BUBBLE));
  await expect.poll(() => microgamePhase(page)).toBe('playing');
}

test.use({ viewport: { width: 960, height: 540 } });

test('la historia entera: se falla tres veces el pedido, se sirve y empieza el día 1', async ({
  page,
}) => {
  test.slow();
  const errors = await open(page);
  await playUntil(page, 'pedido', '');

  await advance(page, 5 * 60_000);
  expect(await shop(page)).toMatchObject({
    phase: 'story',
    customers: [{ type: 'abuela', product: 'pan_rebanadas', patienceRatio: 1 }],
  });
  await shot(page, '14-pedido');
  await startGuidedOrder(page);
  await shot(page, '14-pedido-microjuego');

  const attempt = (await shop(page)).attempt;
  for (let i = 0; i < SHOP.retriesPerOrder + 1; i++) {
    await expect.poll(() => microgamePhase(page)).toBe('playing');
    await tap(page, STAND_IN.failure);
    await expect.poll(() => microgamePhase(page)).not.toBe('playing');
  }
  await expect.poll(() => microgamePhase(page)).toBe('playing');
  expect(await shop(page)).toMatchObject({
    attempt,
    customers: [{ patienceRatio: 1, retriesLeft: SHOP.retriesPerOrder }],
  });
  await tap(page, STAND_IN.success);

  await expect.poll(() => stepId(page)).toBe('reputacion');
  await advance(page, SETTLE_MS);
  await shot(page, '15-reputacion');
  await tap(page, ANYWHERE);
  for (const id of ['objetivo', 'racha']) {
    await expect.poll(() => stepId(page)).toBe(id);
    await advance(page, SETTLE_MS);
    await shot(page, `15-${id}`);
    await tap(page, ANYWHERE);
  }
  // La práctica: dos a la vez. Se les agria la cara, pero no se van por mucho que se tarde.
  await expect.poll(() => stepId(page)).toBe('practica');
  await advance(page, 3000);
  await expect.poll(async () => (await shop(page)).bubble).toBe(true);
  await shot(page, '15-practica-1');
  await advance(page, 5 * 60_000);
  const pair = (await shop(page)).customers;
  expect(pair).toHaveLength(2);
  expect(pair.some(({ mood }) => mood === 'angry')).toBe(true);
  await tap(page, center(BUBBLE));
  await expect.poll(() => microgamePhase(page)).toBe('playing');
  await tap(page, STAND_IN.success);
  await expect
    .poll(async () => {
      await advance(page, 400);
      const { bubble, ordering, customers } = await shop(page);
      return bubble && ordering === null && customers.length === 1;
    })
    .toBe(true);
  await shot(page, '15-practica-2');
  await serveAll(page, 'practica');
  await expect.poll(() => stepId(page)).toBe('huida');
  await advance(page, SETTLE_MS);
  await shot(page, '16-huida');
  await tap(page, ANYWHERE);
  await expect.poll(() => stepId(page)).toBe('portazo-final');
  await shot(page, '17-portazo-final');
  // El portazo sigue solo: no hay que tocar en una pantalla en negro.
  await advance(page, STORY.slamMs);
  await expect.poll(() => stepId(page)).toBe('calma');
  await playUntil(page, 'campanilla');
  await advance(page, STORY.calm.bellMs);

  await expect.poll(async () => (await shop(page)).phase).toBe('intro');
  expect(await story(page)).toBeNull();
  expect(await shop(page)).toMatchObject({ day: 1, pot: 0, earned: 0, customers: [] });
  // Pansin acaba de huir: solo el título y el objetivo.
  expect(await shopTexts(page)).not.toContain(es.day.openings[0]!);
  expect((await shopTexts(page)).join('|')).toContain(es.day.title(1));
  await shot(page, '18-panel-dia-1');

  await advance(page, STORY.tapGuardMs);
  await tap(page, ANYWHERE);
  await expect.poll(async () => (await shop(page)).phase).toBe('service');

  // Repetir el día no repite la historia, y el panel vuelve a ser el de siempre.
  await expect
    .poll(async () => {
      await advance(page, 60_000);
      return (await shop(page)).phase;
    })
    .toBe('results');
  await page.waitForTimeout(DAY_UI.pressGuardMs + 200);
  await tap(page, center(resultButtons(true).repeat));
  await expect.poll(async () => (await shop(page)).phase).toBe('intro');
  expect(await story(page)).toBeNull();
  expect((await shopTexts(page)).join('|')).toContain(es.day.openings[0]!);
  expect(errors).toEqual([]);
});

test('el pedido guiado se puede servir con el microjuego de verdad', async ({ page }) => {
  const errors = await open(page, '/?seed=historia');
  await playUntil(page, 'pedido');
  await startGuidedOrder(page);
  await shot(page, '14-pedido-cortar');
  await page.evaluate(
    () =>
      new Promise<void>((done) => {
        const { game, input } = (window as unknown as StoryWindow).__pansin;
        const play = () => {
          const scene = game.scene.getScene('microgame');
          if (scene.phase !== 'playing') return done();
          scene.instance!.testHooks.playToWin(input);
          requestAnimationFrame(play);
        };
        play();
      }),
  );
  await expect.poll(() => stepId(page)).toBe('reputacion');
  expect(errors).toEqual([]);
});

for (const width of [960, 1200]) {
  test.describe(`el libro, a ${width} de ancho`, () => {
    test.use({ viewport: { width, height: 540 } });

    test('la viñeta se aleja hasta el libro y un toque de más no se salta el texto', async ({
      page,
    }) => {
      const errors = await open(page);
      const suffix = width === 960 ? '' : '-ancho';
      const capture = async (name: string) => {
        await frames(page);
        await page.screenshot({ path: `tests/e2e/screenshots/libro-${name}${suffix}.png` });
      };
      await playUntil(page, 'vineta-3');
      await advance(page, SETTLE_MS);
      await tap(page, ANYWHERE);
      await expect.poll(() => stepId(page)).toBe('vuelta');
      // Ya pasada la guarda normal de toques, pero a medio alejarse: el texto aún no se ha podido
      // leer. La captura, después: el reloj real también corre y se comería el margen.
      await advance(page, STORY.tapGuardMs + 50);
      await tap(page, ANYWHERE);
      expect(await stepId(page)).toBe('vuelta');
      await capture('1-alejandose');
      await advance(page, SETTLE_MS);
      await capture('2-leyendo');
      for (const [id, name] of [
        ['fin-libro', '2b-fin-del-libro'],
        ['oferta', '3-oferta'],
        ['a-currar', '4-a-currar'],
      ] as const) {
        await tap(page, id === 'a-currar' ? center(OPTION_BUTTONS[0]) : ANYWHERE);
        await expect.poll(() => stepId(page)).toBe(id);
        if (id === 'fin-libro') {
          await advance(page, STORY.pageTurn.delayMs + STORY.pageTurn.ms / 3);
          await capture('2a-pasa-la-pagina');
        }
        await advance(page, SETTLE_MS);
        await capture(name);
      }
      expect(await missingImages(page)).toBe(0);
      expect(errors).toEqual([]);
    });
  });
}

test('la calma tras el portazo: no se salta de un toque de más y acaba en el día 1', async ({
  page,
}) => {
  test.slow();
  const errors = await open(page);
  const capture = async (name: string) => {
    await frames(page);
    await page.screenshot({ path: `tests/e2e/screenshots/calma-${name}.png` });
  };
  await playUntil(page, 'pedido');
  await startGuidedOrder(page);
  await tap(page, STAND_IN.success);
  await expect.poll(() => stepId(page)).toBe('reputacion');
  await playUntil(page, 'portazo-final');
  await advance(page, STORY.slamMs);
  // Un toque de más cae ya en la calma y no cuenta.
  await tap(page, ANYWHERE);
  await expect.poll(() => stepId(page)).toBe('calma');
  await advance(page, STORY.calm.fadeMs);
  expect(await stepId(page)).toBe('calma');
  await capture('1-calma');
  // Sin tocar, avanza sola.
  await advance(page, STORY.calm.silenceMs);
  for (const [id, name] of [
    ['tras-la-puerta-1', '2-sigues-ahi'],
    ['tras-la-puerta-2', '3-cafe'],
    ['tras-la-puerta-3', '4-papel'],
  ] as const) {
    await expect.poll(() => stepId(page)).toBe(id);
    await advance(page, STORY.tapGuardMs);
    await capture(name);
    await tap(page, ANYWHERE);
  }
  await expect.poll(() => stepId(page)).toBe('campanilla');
  await advance(page, 300);
  await capture('5-campanilla');
  await advance(page, STORY.calm.bellMs);
  await expect.poll(async () => (await shop(page)).phase).toBe('intro');
  expect(await story(page)).toBeNull();
  expect(errors).toEqual([]);
});

for (const target of ['toca', 'oferta', 'pedido']) {
  test(`saltar en "${target}" lleva a la presentación completa del día 1`, async ({ page }) => {
    const errors = await open(page);
    await playUntil(page, target);
    await tap(page, center(SKIP_BUTTON));
    await expect.poll(async () => (await shop(page)).phase).toBe('intro');
    expect(await story(page)).toBeNull();
    expect(await shopTexts(page)).toEqual(
      expect.arrayContaining([money(DAY.goal), es.day.openings[0]!]),
    );
    if (target === 'toca') await shot(page, '19-saltada');
    expect(errors).toEqual([]);
  });
}

test('saltar a mitad del microjuego lo cierra', async ({ page }) => {
  const errors = await open(page);
  await playUntil(page, 'pedido');
  await startGuidedOrder(page);
  await tap(page, center(SKIP_BUTTON));
  await expect.poll(async () => (await shop(page)).phase).toBe('intro');
  expect(await microgamePhase(page)).toBeNull();
  await advance(page, STORY.tapGuardMs);
  await tap(page, ANYWHERE);
  await expect.poll(async () => (await shop(page)).phase).toBe('service');
  expect(errors).toEqual([]);
});

test('con `historia=0` se abre directamente la presentación del día', async ({ page }) => {
  await openGame(page, '/');
  expect((await shop(page)).phase).toBe('intro');
  expect(await story(page)).toBeNull();
});

test.describe('en un móvil', () => {
  test.use({
    viewport: { width: 844, height: 390 },
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
  });

  test('la historia se ve y se toca', async ({ page }) => {
    test.slow();
    const errors = await open(page);
    await playUntil(page, 'pedido', 'movil-');
    await advance(page, SHOP.firstArrivalMs + 3000);
    await shot(page, 'movil-14-pedido');
    await startGuidedOrder(page);
    await shot(page, 'movil-14-pedido-microjuego');
    await tap(page, STAND_IN.success);
    await expect.poll(() => stepId(page)).toBe('reputacion');
    await advance(page, SETTLE_MS);
    await shot(page, 'movil-15-reputacion');
    await playUntil(page, 'campanilla', 'movil-tras-');
    await advance(page, STORY.calm.bellMs);
    await expect.poll(async () => (await shop(page)).phase).toBe('intro');
    await shot(page, 'movil-17-panel-dia-1');
    expect(errors).toEqual([]);
  });
});
