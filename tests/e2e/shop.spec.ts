import { expect, test, type Page } from '@playwright/test';
import { CLIENT_PATIENCE_MS, SHOP, SHOP_UI, UNLOCK_DAY } from '../../src/config';
import { createArrivals } from '../../src/core/arrivals';
import { PRODUCT_IDS, type StoryProductId } from '../../src/core/recipes';
import { createRng } from '../../src/core/rng';
import { unlockedOn } from '../../src/core/unlocks';
import { daySeed, startCampaign } from '../../src/ui/day/campaign';
import type { MicrogameScene } from '../../src/scenes/MicrogameScene';
import type { ShopScene } from '../../src/scenes/ShopScene';
import type { InputManager } from '../../src/ui/InputManager';
import { BUBBLE, SLOT_X } from '../../src/ui/shop/queueLayout';
import { offeredProducts, openGame } from './harness';

/** La tienda jugada con fotogramas y ratón reales. Casi todo usa los sustitutos de `?relleno=todo`. */
type ShopWindow = Window & {
  __pansin: {
    game: { scene: { getScene(key: string): MicrogameScene; isActive(key: string): boolean } };
    input: InputManager;
    shop(): ReturnType<ShopScene['snapshot']>;
    advance(ms: number): void;
  };
};

/** Busca una semilla cuyo primer cliente del día 1 pida ese producto. */
function seedFor(
  product: StoryProductId,
  products: readonly StoryProductId[] = PRODUCT_IDS,
): string {
  for (let i = 0; ; i++) {
    const seed = `tienda-${i}`;
    const arrivals = createArrivals({
      rng: createRng(daySeed(startCampaign(seed))),
      clientTypes: ['abuela'],
      products: unlockedOn(1, products, UNLOCK_DAY.products),
    });
    if (arrivals.next([]).product === product) return seed;
  }
}

/** Centro de la zona sin botón y de los dos botones del sustituto, en píxeles de juego. */
const STAND_IN = { success: { x: 320, y: 330 }, failure: { x: 640, y: 330 } };

const shop = (page: Page) => page.evaluate(() => (window as unknown as ShopWindow).__pansin.shop());

const advance = (page: Page, ms: number) =>
  page.evaluate((time) => (window as unknown as ShopWindow).__pansin.advance(time), ms);

const microgame = (page: Page) =>
  page.evaluate(() => {
    const { game } = (window as unknown as ShopWindow).__pansin;
    if (!game.scene.isActive('microgame')) return null;
    const scene = game.scene.getScene('microgame');
    return { phase: scene.phase, area: scene.plan.area };
  });

/** Toca un punto de la zona segura, esté donde esté el lienzo. */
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

const slot = (index: number) => ({ x: SLOT_X[index]!, y: 70 });
const bubble = { x: BUBBLE.x + BUBBLE.width / 2, y: BUBBLE.y + BUBBLE.height / 2 };

async function shot(page: Page, name: string) {
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
  await page.screenshot({ path: `tests/e2e/screenshots/tienda-${name}.png` });
}

/** Abre la tienda y espera a que el primer cliente esté en el mostrador. */
async function openShop(page: Page, url: string) {
  const errors = await openGame(page, url);
  // Se adelanta también el paseo: con la máquina cargada, a fotogramas reales tarda demasiado.
  await advance(page, SHOP.firstArrivalMs + 2000);
  await expect.poll(async () => (await shop(page)).bubble).toBe(true);
  return errors;
}

const openWith = (page: Page, product: StoryProductId, filling = 'todo', extra = '') =>
  openShop(page, `/?relleno=${filling}&client=abuela&intro=0&seed=${seedFor(product)}${extra}`);

const waitForStep = async (page: Page, step: string) => {
  await expect.poll(async () => (await shop(page)).attempt?.step).toBe(step);
  await expect.poll(async () => (await microgame(page))?.phase).toBe('playing');
};

/**
 * Juega el microjuego en marcha con su propio bot, por la misma entrada que el jugador y, como pide el
 * contrato, una vez por fotograma y antes de `update`.
 */
const botWins = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((done) => {
        const { game, input } = (window as unknown as ShopWindow).__pansin;
        const scene = game.scene.getScene('microgame');
        const step = () => {
          if (scene.phase === 'playing') {
            scene.instance!.testHooks.playToWin(input);
          } else {
            scene.events.off('preupdate', step);
            done();
          }
        };
        scene.events.on('preupdate', step);
      }),
  );

test.use({ viewport: { width: 960, height: 540 } });

test('el pedido espera a que se toque, y una tarta se prepara en tres pasos seguidos', async ({
  page,
}) => {
  const errors = await openWith(page, 'tarta');
  const served = (await shop(page)).customers[0]!.id;
  await page.waitForTimeout(400);
  expect((await shop(page)).attempt).toBeNull();
  await shot(page, '01-esperando');

  await tap(page, bubble);
  for (const [index, step] of ['amasar', 'hornear', 'decorar'].entries()) {
    await waitForStep(page, step);
    expect((await shop(page)).customers[0]!.stepIndex).toBe(index);
    await shot(page, `02-paso-${index + 1}-${step}`);
    await botWins(page);
    await shot(page, `03-paso-${index + 1}-resultado`);
  }
  // Mientras se preparaba puede haber llegado alguien más: se mira que se haya ido la atendida, y que no
  // quede nadie dibujado de más.
  await expect
    .poll(async () => (await shop(page)).customers.map(({ id }) => id))
    .not.toContain(served);
  await expect
    .poll(async () => {
      const { visible, customers } = await shop(page);
      return visible - customers.length;
    })
    .toBe(0);
  expect((await shop(page)).ordering).toBeNull();
  expect(errors).toEqual([]);
});

test('al fallar se repite el mismo paso, con menos paciencia y un reintento menos', async ({
  page,
}) => {
  const errors = await openWith(page, 'magdalena');
  await tap(page, slot(0));
  await waitForStep(page, 'hornear');
  const before = (await shop(page)).customers[0]!;
  const first = (await shop(page)).attempt!.id;

  await tap(page, STAND_IN.failure);
  await shot(page, '04-fallo');
  await expect.poll(async () => (await shop(page)).attempt?.id).toBeGreaterThan(first);
  await waitForStep(page, 'hornear');
  const after = (await shop(page)).customers[0]!;
  expect(after).toMatchObject({ stepIndex: 0, retriesLeft: before.retriesLeft - 1 });
  expect(after.patienceRatio).toBeLessThan(before.patienceRatio - SHOP.failurePenalty / 2);
  expect(errors).toEqual([]);
});

test('sin reintentos se va enfadado y la tienda sigue', async ({ page }) => {
  const errors = await openWith(page, 'magdalena');
  await tap(page, slot(0));
  for (let i = 0; i <= SHOP.retriesPerOrder; i++) {
    await waitForStep(page, 'hornear');
    const id = (await shop(page)).attempt!.id;
    await tap(page, STAND_IN.failure);
    await expect.poll(async () => (await shop(page)).attempt?.id).not.toBe(id);
  }
  expect(await shop(page)).toMatchObject({ customers: [], ordering: null });
  await expect.poll(async () => await microgame(page)).toBeNull();
  await advance(page, SHOP.arrivalIntervalMs.max);
  await expect.poll(async () => (await shop(page)).bubble).toBe(true);
  expect(errors).toEqual([]);
});

test('si la paciencia se agota a media faena, el microjuego se cierra y se puede seguir', async ({
  page,
}) => {
  const errors = await openWith(page, 'magdalena');
  const first = (await shop(page)).customers[0]!.id;
  await tap(page, slot(0));
  await waitForStep(page, 'hornear');

  await advance(page, CLIENT_PATIENCE_MS.abuela);
  await expect.poll(async () => await microgame(page)).toBeNull();
  const state = await shop(page);
  expect(state).toMatchObject({ attempt: null, ordering: null });
  expect(state.customers[0]!.id).not.toBe(first);

  await expect.poll(async () => (await shop(page)).bubble).toBe(true);
  await page.waitForTimeout(SHOP_UI.startGuardMs);
  await tap(page, bubble);
  await expect.poll(async () => (await shop(page)).attempt).not.toBeNull();
  expect(errors).toEqual([]);
});

test('un imprevisto irrumpe en el pedido; al fallarlo se pierde paciencia y el pedido sigue', async ({
  page,
}) => {
  const errors = await openWith(page, 'pan_rebanadas', 'todo', '&imprevistos=todos');
  await tap(page, bubble);
  await expect.poll(async () => (await shop(page)).attempt?.incident).toBe(true);
  await expect.poll(async () => (await microgame(page))?.phase).toBe('playing');
  await shot(page, '09-imprevisto');
  const before = (await shop(page)).customers[0]!;
  await tap(page, STAND_IN.failure);

  await waitForStep(page, 'cortar');
  const after = (await shop(page)).customers[0]!;
  expect(after).toMatchObject({ id: before.id, stepIndex: 0, retriesLeft: before.retriesLeft });
  expect(after.patienceRatio).toBeLessThan(before.patienceRatio - SHOP.incidentPenalty / 2);
  await tap(page, STAND_IN.success);
  await expect
    .poll(async () => (await shop(page)).customers.map(({ id }) => id))
    .not.toContain(before.id);
  expect(errors).toEqual([]);
});

test('el día 1 la cola es estricta', async ({ page }) => {
  const errors = await openWith(page, 'magdalena');
  await advance(page, SHOP.arrivalIntervalMs.max * 3);
  const ids = async () => (await shop(page)).customers.map(({ id }) => id);
  const before = await ids();
  await tap(page, slot(1));
  await page.waitForTimeout(300);
  expect(await ids()).toEqual(before);
  expect(errors).toEqual([]);
});

test('desde el día 3 se elige entre pedidos, pero no con uno a medias', async ({ page }) => {
  // Aquí da igual lo que pidan.
  const errors = await openShop(page, '/?relleno=todo&client=abuela&intro=0&dia=3&seed=elegir');
  await advance(page, SHOP.arrivalIntervalMs.max * 3);
  await expect
    .poll(async () => (await shop(page)).customers.filter(({ arrived }) => arrived).length)
    .toBe(SHOP.queueSize);
  await shot(page, '05-cola');
  const ids = async () => (await shop(page)).customers.map(({ id }) => id);
  const [first, second, third, fourth] = await ids();

  await tap(page, slot(2));
  await expect.poll(ids).toEqual([third, first, second, fourth]);
  // El elegido camina hasta el mostrador antes de poder atenderlo.
  await expect.poll(async () => (await shop(page)).customers[0]!.x).toBe(SLOT_X[0]);

  await tap(page, slot(0));
  await expect.poll(async () => (await shop(page)).attempt).not.toBeNull();
  await tap(page, slot(1));
  expect(await ids()).toEqual([third, first, second, fourth]);
  expect(errors).toEqual([]);
});

test('sin ?relleno solo se piden los productos que se pueden preparar', async ({ page }) => {
  await openGame(page);
  // Lo que se puede preparar depende de los microjuegos que ya estén registrados.
  const available = await offeredProducts(page);
  const seed = seedFor('pan_rebanadas', available);
  const errors = await openShop(page, `/?client=abuela&intro=0&seed=${seed}`);
  await advance(page, SHOP.arrivalIntervalMs.max * 3);
  const { customers } = await shop(page);
  expect(customers).toHaveLength(SHOP.queueSize);
  for (const { product } of customers) expect(available).toContain(product);
  const first = customers[0]!.id;
  await tap(page, slot(0));
  await waitForStep(page, 'cortar');
  await shot(page, '06-cortar');
  await botWins(page);
  // Con la cola llena puede entrar otro en el acto: se mira quién se ha ido, no cuántos quedan.
  await expect
    .poll(async () => (await shop(page)).customers.map(({ id }) => id))
    .not.toContain(first);
  await shot(page, '07-servido');
  expect(errors).toEqual([]);
});

test('con ?microgame= la tienda no lanza pedidos', async ({ page }) => {
  await openGame(page, '/?microgame=amasar&client=abuela');
  await advance(page, SHOP.firstArrivalMs);
  await expect.poll(async () => (await shop(page)).bubble).toBe(true);
  await shot(page, '08-amasar-suelto');
  await tap(page, slot(0));
  expect((await shop(page)).attempt).toBeNull();
});

test.describe('en un móvil', () => {
  test.use({
    viewport: { width: 844, height: 390 },
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
  });

  test('la cola se ve entera y un pedido de dos pasos se juega tocando', async ({ page }) => {
    const errors = await openWith(page, 'magdalena');
    await advance(page, SHOP.arrivalIntervalMs.max * 2);
    await expect
      .poll(async () => (await shop(page)).customers.filter(({ arrived }) => arrived).length)
      .toBeGreaterThanOrEqual(3);
    await shot(page, 'movil-cola');
    const first = (await shop(page)).customers[0]!.id;

    await tap(page, bubble);
    for (const step of ['hornear', 'decorar']) {
      await waitForStep(page, step);
      await shot(page, `movil-relleno-${step}`);
      await tap(page, STAND_IN.success);
    }
    await expect
      .poll(async () => (await shop(page)).customers.map(({ id }) => id))
      .not.toContain(first);
    expect(errors).toEqual([]);
  });

  test('en un paso con botón, el botón táctil aparece junto al mostrador', async ({ page }) => {
    // Con el microjuego de verdad: es el que declara el botón.
    await openGame(page);
    const seed = seedFor('tarta', await offeredProducts(page));
    const errors = await openShop(page, `/?client=abuela&intro=0&seed=${seed}`);
    await tap(page, bubble);
    await waitForStep(page, 'amasar');
    await shot(page, 'movil-amasar');
    expect(errors).toEqual([]);
  });
});

test('el día 3, Pansin para el tiempo y explica que se puede colar a otro', async ({ page }) => {
  const errors = await openGame(page, '/?relleno=todo&dia=3&seed=explica&punta=0&apagon=0');
  await expect.poll(async () => (await shop(page)).phase).toBe('intro');
  await tap(page, { x: 480, y: 270 });
  await expect.poll(async () => (await shop(page)).phase).toBe('service');
  await expect
    .poll(
      async () => {
        await advance(page, 400);
        return (await shop(page)).teaching;
      },
      { timeout: 20_000 },
    )
    .toBe(true);
  await advance(page, 700);
  await shot(page, '06-explica-la-cola');
  // El tiempo está parado: nadie pierde la paciencia.
  const before = (await shop(page)).customers;
  await advance(page, 60_000);
  const { customers } = await shop(page);
  expect(customers.map(({ patienceRatio }) => patienceRatio)).toEqual(
    before.map(({ patienceRatio }) => patienceRatio),
  );
  // Al atendido no se le puede tocar todavía; al que espera, sí, y pasa delante.
  await tap(page, slot(0));
  expect(await shop(page)).toMatchObject({ teaching: true, ordering: null });
  await tap(page, slot(1));
  await expect.poll(async () => (await shop(page)).teaching).toBe(false);
  expect((await shop(page)).customers[0]!.id).toBe(before[1]!.id);
  await advance(page, 1000);
  expect((await shop(page)).customers[0]!.patienceRatio).toBeLessThan(before[1]!.patienceRatio);
  expect(errors).toEqual([]);
});
