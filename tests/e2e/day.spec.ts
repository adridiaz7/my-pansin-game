import { expect, test, type Page } from '@playwright/test';
import {
  CLIENT_PATIENCE_MS,
  UNLOCK_DAY,
  DAY_UI,
  PAPER,
  RANSOM,
  REPUTATION,
  SHOP,
  WEEK,
} from '../../src/config';
import type { ShopScene } from '../../src/scenes/ShopScene';
import { createArrivals } from '../../src/core/arrivals';
import { paperRect } from '../../src/ui/shop/paperLayout';
import { clientsOn } from '../../src/core/clients';
import type { StoryProductId } from '../../src/core/recipes';
import { nextDayReputation } from '../../src/core/reputation';
import { createRng } from '../../src/core/rng';
import { unlockedOn } from '../../src/core/unlocks';
import { es } from '../../src/i18n/es';
import { daySeed, repeatDay, startCampaign, type Campaign } from '../../src/ui/day/campaign';
import { RESTART_BUTTON, RESTART_CONFIRM, resultButtons } from '../../src/ui/day/panelLayout';
import { BUBBLE, slotRect } from '../../src/ui/shop/queueLayout';
import { SKIP_BUTTON } from '../../src/ui/story/storyLayout';
import { offeredProducts, openGame, skipEnding } from './harness';

/** Un día entero en el navegador: presentación, servicio, cierre y evaluación. */
type DayWindow = Window & {
  __pansin: {
    game: { scene: { isActive(key: string): boolean } };
    shop(): ReturnType<ShopScene['snapshot']>;
    advance(ms: number): void;
    playDay(): Promise<void>;
  };
};

/** Las escenas por dentro: dónde mira su cámara y qué textos tienen. */
type SceneWindow = {
  __pansin: {
    game: {
      scene: {
        getScene(key: string): {
          cameras: { main: { scrollX: number } };
          children: { list: { text?: string }[] };
        };
      };
    };
  };
};

const SHORT = '/?duracion=60&objetivo=60&seed=dia-corto';

/** El primer cliente que debe entrar en ese día. */
const firstArrival = (campaign: Campaign, products: readonly StoryProductId[]) =>
  createArrivals({
    rng: createRng(daySeed(campaign)),
    clientTypes: clientsOn(campaign.day),
    products: unlockedOn(campaign.day, products, UNLOCK_DAY.products),
  }).next([]);

const state = (page: Page) => page.evaluate(() => (window as unknown as DayWindow).__pansin.shop());
const advance = (page: Page, ms: number) =>
  page.evaluate((time) => (window as unknown as DayWindow).__pansin.advance(time), ms);
const active = (page: Page, key: string) =>
  page.evaluate((k) => (window as unknown as DayWindow).__pansin.game.scene.isActive(k), key);
const playDay = (page: Page) =>
  page.evaluate(() => (window as unknown as DayWindow).__pansin.playDay());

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

const center = ({
  x,
  y,
  width,
  height,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
}) => ({
  x: x + width / 2,
  y: y + height / 2,
});

async function shot(page: Page, name: string) {
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
  await page.screenshot({ path: `tests/e2e/screenshots/dia-${name}.png` });
}

/** Espera a que la evaluación atienda a los toques y pulsa un botón. */
async function press(page: Page, button: 'repeat' | 'next' | 'copy') {
  await expect.poll(() => active(page, 'results')).toBe(true);
  await page.waitForTimeout(DAY_UI.pressGuardMs + 200);
  await tap(page, center(resultButtons(true)[button]!));
}

/** Deja el día sin atender a nadie hasta que se acabe. */
async function letItEnd(page: Page) {
  await expect
    .poll(async () => {
      await advance(page, 30_000);
      return (await state(page)).phase;
    })
    .toBe('results');
}

test.use({ viewport: { width: 960, height: 540 } });

test('Pansin presenta el día y nada avanza hasta que se abre', async ({ page }) => {
  const errors = await openGame(page, SHORT);
  await advance(page, 30_000);
  expect(await state(page)).toMatchObject({ phase: 'intro', customers: [], earned: 0 });
  await shot(page, '01-inicio');

  await tap(page, { x: 480, y: 270 });
  await expect.poll(async () => (await state(page)).phase).toBe('service');
  await advance(page, SHOP.firstArrivalMs + 2000);
  await expect.poll(async () => (await state(page)).bubble).toBe(true);
  expect((await state(page)).hud).toMatchObject({ money: '0' });
  expect(errors).toEqual([]);
});

test('el bot juega un día corto de principio a fin, y se puede pasar al siguiente', async ({
  page,
}) => {
  const errors = await openGame(page, SHORT);
  await playDay(page);
  const end = await state(page);
  expect(end.summary).toMatchObject({
    outcome: 'passed',
    lostByPatience: 0,
    lostByRetries: 0,
    failedSteps: 0,
  });
  expect(end.summary!.served).toBeGreaterThanOrEqual(3);
  expect(end.summary!.earned).toBeGreaterThanOrEqual(60);
  await shot(page, '02-evaluacion');

  await press(page, 'next');
  await expect.poll(async () => (await state(page)).day).toBe(2);
  expect(await state(page)).toMatchObject({
    phase: 'intro',
    pot: end.summary!.potEnd,
    startReputation: nextDayReputation(end.summary!.reputationEnd),
    earned: 0,
    customers: [],
  });
  expect(await active(page, 'results')).toBe(false);
  expect(errors).toEqual([]);
});

test('el último pedido deja ver su resultado antes de la evaluación; repetir trae otros clientes', async ({
  page,
}) => {
  const errors = await openGame(page, `${SHORT}&intro=0`);
  const today = startCampaign('dia-corto');
  const products = await offeredProducts(page);
  await advance(page, SHOP.firstArrivalMs);
  expect((await state(page)).customers[0]).toMatchObject({ ...firstArrival(today, products) });
  await letItEnd(page);
  expect((await state(page)).summary).toMatchObject({ reason: 'goalMissed', stars: 1 });
  await shot(page, '03-suspendido');

  await press(page, 'repeat');
  await expect.poll(async () => (await state(page)).phase).toBe('service');
  expect(await state(page)).toMatchObject({ day: 1, pot: 0, startReputation: REPUTATION.start });
  await advance(page, SHOP.firstArrivalMs);
  expect((await state(page)).customers[0]).toMatchObject({
    ...firstArrival(repeatDay(today), products),
  });
  expect(errors).toEqual([]);
});

test('con la reputación a cero a media faena se cierra el microjuego y se evalúa', async ({
  page,
}) => {
  // Luchadores, que aguantan poco, y un día largo: al final se hunde la reputación jugando.
  const errors = await openGame(page, '/?client=luchador&intro=0&seed=hundido&duracion=900');
  await advance(page, SHOP.firstArrivalMs + 2000);
  // Se pierde gente hasta que queda para una sola marcha más.
  await page.evaluate((lost) => {
    const game = (window as unknown as DayWindow).__pansin;
    for (let i = 0; i < 300 && game.shop().reputation! > lost; i++) game.advance(1000);
  }, REPUTATION.lost);
  expect((await state(page)).reputation).toBeLessThanOrEqual(REPUTATION.lost);
  await expect.poll(async () => (await state(page)).bubble).toBe(true);
  await tap(page, center(BUBBLE));
  await expect.poll(() => active(page, 'microgame')).toBe(true);

  await advance(page, CLIENT_PATIENCE_MS.luchador);
  await expect.poll(() => active(page, 'results')).toBe(true);
  expect(await active(page, 'microgame')).toBe(false);
  expect(await state(page)).toMatchObject({
    phase: 'results',
    reputation: 0,
    attempt: null,
    summary: { reason: 'reputation' },
  });
  await shot(page, '04-reputacion-cero');
  expect(errors).toEqual([]);
});

test('al cobrar suben las monedas y se avisa al cumplir el objetivo', async ({ page }) => {
  const errors = await openGame(page, '/?duracion=60&objetivo=5&intro=0&relleno=todo&seed=cobro');
  await advance(page, SHOP.firstArrivalMs + 2000);
  await expect.poll(async () => (await state(page)).bubble).toBe(true);
  await tap(page, center(BUBBLE));
  // Cada paso es un sustituto: se toca su botón de acertar hasta servir el pedido.
  await expect
    .poll(async () => {
      await tap(page, { x: 320, y: 330 });
      return (await state(page)).earned;
    })
    .toBeGreaterThan(0);
  await expect.poll(async () => (await state(page)).hud!.notice).toBe(es.day.goalReached);
  await shot(page, '07-cobro');
  expect(errors).toEqual([]);
});

test('tras el objetivo sale la racha, crece con cada pedido perfecto y se cae al fallar', async ({
  page,
}) => {
  const errors = await openGame(
    page,
    '/?duracion=600&objetivo=1&intro=0&relleno=todo&imprevistos=0&client=abuela&seed=racha',
  );
  const hud = async () => (await state(page)).hud!;
  const success = { x: 320, y: 330 };
  const failure = { x: 640, y: 330 };
  const start = async () => {
    await advance(page, SHOP.arrivalIntervalMs.max);
    await expect.poll(async () => (await state(page)).bubble).toBe(true);
    await tap(page, center(BUBBLE));
    await expect.poll(async () => (await state(page)).attempt).not.toBeNull();
  };
  const serve = async () => {
    const before = (await state(page)).earned!;
    await start();
    await expect
      .poll(async () => {
        await tap(page, success);
        return (await state(page)).earned;
      })
      .toBeGreaterThan(before);
  };

  expect((await hud()).streak).toBeNull();
  await serve();
  expect((await hud()).streak).toBe(es.day.streak(0));
  await serve();
  await serve();
  await expect.poll(async () => (await hud()).streak).toBe(es.day.streak(2));
  await shot(page, '08-racha');

  await start();
  await expect
    .poll(async () => {
      await tap(page, failure);
      return (await state(page)).streak;
    })
    .toBe(0);
  await shot(page, '09-racha-cae');
  await expect.poll(async () => (await hud()).notice).toBe(es.day.streakBroken);
  await shot(page, '09-racha-rota');
  expect(errors).toEqual([]);
});

test('cada día se juega con su objetivo y su dificultad, y la dirección manda si los fija', async ({
  page,
}) => {
  const errors = await openGame(page, '/?intro=0&seed=curva&dia=6');
  expect(await state(page)).toMatchObject({
    day: 6,
    goal: WEEK[5]!.goal,
    difficulty: { hardShare: WEEK[5]!.hardShare },
  });
  await openGame(page, '/?intro=0&seed=curva&dia=6&objetivo=50&dificultad=1');
  expect(await state(page)).toMatchObject({ day: 6, goal: 50, difficulty: 1 });
  expect(errors).toEqual([]);
});

test('el día 7 acaba en hora punta: cartel, propinas dobles y la cola llena', async ({ page }) => {
  const errors = await openGame(page, '/?intro=0&seed=punta&dia=7&client=abuela&duracion=40');
  // En un día de 40 s empieza a los 26,7.
  await advance(page, 26_000);
  expect(await state(page)).toMatchObject({ rush: false, hud: { big: null } });
  await advance(page, 1_500);
  expect(await state(page)).toMatchObject({
    rush: true,
    hud: { big: `${es.boss.bell}\n${es.day.rush}`, notice: es.day.rushTips },
  });
  await shot(page, '10-hora-punta');
  await advance(page, DAY_UI.bannerMs);
  expect((await state(page)).hud).toMatchObject({ big: null, notice: es.day.rushTips });
  await shot(page, '11-hora-punta-sigue');

  await openGame(page, '/?intro=0&seed=punta&dia=1&client=abuela&duracion=40');
  await advance(page, 35_000);
  expect((await state(page)).rush).toBe(false);
  expect(errors).toEqual([]);
});

test('el día 4 se va la luz a ratos, y se puede seguir jugando', async ({ page }) => {
  const errors = await openGame(page, '/?intro=0&seed=luz&dia=4&client=abuela&duracion=60');
  await advance(page, 14_000);
  expect((await state(page)).dark).toBe(false);
  await advance(page, 1_100);
  expect(await state(page)).toMatchObject({ dark: true, hud: { big: es.day.blackout } });
  await advance(page, 1_000);
  await shot(page, '12-apagon');
  await tap(page, center(BUBBLE));
  await expect.poll(async () => (await state(page)).attempt).not.toBeNull();
  await expect.poll(() => active(page, 'microgame')).toBe(true);
  await advance(page, 1_500);
  await shot(page, '13-apagon-microjuego');
  await advance(page, 3_000);
  expect((await state(page)).dark).toBe(false);
  expect(errors).toEqual([]);
});

test('el pedo sísmico sacude la tienda y el microjuego, y luego todo vuelve a su sitio', async ({
  page,
}) => {
  const errors = await openGame(page, '/?intro=0&seed=pedo&dia=2&client=abuela&suceso=pedo');
  const view = () =>
    page.evaluate(() => {
      const { game } = (window as unknown as SceneWindow).__pansin;
      return ['shop', 'microgame'].map((key) => game.scene.getScene(key).cameras.main.scrollX);
    });
  await advance(page, 3_500);
  const still = await view();
  await tap(page, center(BUBBLE));
  await expect.poll(() => active(page, 'microgame')).toBe(true);
  await advance(page, 700);
  expect((await state(page)).hud).toMatchObject({ big: es.day.quake });
  await advance(page, 1_500);
  await shot(page, '14-pedo-sismico');
  const shaken = await view();
  expect(shaken[0]).not.toBeCloseTo(still[0]!, 1);
  await advance(page, 3_500);
  expect((await state(page)).shaking).toBe(false);
  expect((await view())[0]).toBeCloseTo(still[0]!, 5);
  expect(errors).toEqual([]);
});

test('sin papel: los rollos se lanzan tocándolos, y si no llegan se gasta el de la reputación', async ({
  page,
}) => {
  const url = '/?intro=0&seed=papel&dia=3&client=abuela&suceso=papel';
  const errors = await openGame(page, url);
  await advance(page, 4_500);
  expect(await state(page)).toMatchObject({
    paperLeft: PAPER.rolls,
    hud: { big: es.day.paper },
  });
  await shot(page, '15-sin-papel');
  // Ni el cliente, ni su bocadillo, ni tocar fuera, ni las teclas se saltan el encargo.
  for (const at of [center(BUBBLE), center(slotRect(0)), { x: 900, y: 500 }]) await tap(page, at);
  for (const key of ['Space', 'Enter', 'Escape', 'KeyA']) await page.keyboard.press(key);
  await advance(page, 300);
  expect(await state(page)).toMatchObject({ ordering: null, paperLeft: PAPER.rolls });
  for (let i = 0; i < PAPER.rolls; i++) {
    await tap(page, center(paperRect(i, PAPER.rolls)));
    // Tocar dos veces el mismo no cuenta doble.
    await tap(page, center(paperRect(i, PAPER.rolls)));
    expect((await state(page)).paperLeft).toBe(PAPER.rolls - i - 1);
  }
  await advance(page, 200);
  await shot(page, '16-papel-lanzado');
  expect((await state(page)).hud).toMatchObject({ notice: es.day.paperDelivered });

  await openGame(page, url);
  await advance(page, 4_000 + PAPER.totalMs + 200);
  expect(await state(page)).toMatchObject({
    paperLeft: 0,
    reputation: REPUTATION.start - PAPER.penalty,
    hud: { notice: es.day.paperMissed },
  });
  expect(errors).toEqual([]);
});

test('los enanos vienen disfrazados', async ({ page }) => {
  const errors = await openGame(page, '/?intro=0&seed=enanos&dia=6&client=abuela&suceso=enanos');
  await advance(page, 5_500);
  const { customers } = await state(page);
  expect(customers.map(({ type }) => type)).toEqual(['abuela', 'enanos']);
  expect(customers[1]!.texture).toBe('enanos_tranquilo');
  await shot(page, '17-enanos');
  expect(errors).toEqual([]);
});

for (const [name, pot] of [
  ['full', RANSOM.total],
  ['partial', Math.ceil(RANSOM.total * RANSOM.partialFrom)],
  ['failed', 0],
] as const) {
  test(`final de la semana: ${name}`, async ({ page }) => {
    const errors = await openGame(
      page,
      `/?intro=0&seed=final&dia=7&client=abuela&duracion=1&bote=${pot}`,
    );
    await letItEnd(page);
    await shot(page, `18-evaluacion-${name}`);
    await press(page, 'next');
    await skipEnding(page, () => tap(page, center(SKIP_BUTTON)));
    await expect.poll(async () => (await state(page)).phase).toBe('weekOver');
    await shot(page, `19-final-${name}`);
    const texts = await page.evaluate(() =>
      (window as unknown as SceneWindow).__pansin.game.scene
        .getScene('shop')
        .children.list.map(({ text }) => text),
    );
    expect(texts).toContain(es.day.endings[name].title);
    expect(errors).toEqual([]);
  });
}

test('a la hora de cierre se avisa y el reloj lo dice', async ({ page }) => {
  const errors = await openGame(page, `${SHORT}&intro=0`);
  await advance(page, 60_000);
  expect((await state(page)).hud).toMatchObject({ time: '0:00', notice: es.day.closed });
  await shot(page, '05-cerrado');
  expect(errors).toEqual([]);
});

test('el resumen se puede copiar', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const errors = await openGame(page, `${SHORT}&intro=0`);
  await playDay(page);
  await press(page, 'copy');
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toContain('semilla dia-corto/dia-1');
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toContain('Por microjuego:');
  expect(text).toContain('acierto');
  expect(errors).toEqual([]);
});

test('sin portapapeles, el resumen sale en un cuadro para copiarlo a mano', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined }),
  );
  await openGame(page, `${SHORT}&intro=0`);
  await letItEnd(page);
  await press(page, 'copy');
  await expect(page.locator('#pansin-text-box textarea')).toHaveValue(/Pansin, día 1/);
  await page.getByRole('button', { name: es.day.closeBox }).click();
  await expect(page.locator('#pansin-text-box')).toHaveCount(0);
});

test('tras el día 7 se acaba la semana y se puede empezar de nuevo', async ({ page }) => {
  const errors = await openGame(page, `${SHORT}&intro=0&dia=7`);
  await letItEnd(page);
  await press(page, 'next');
  await skipEnding(page, () => tap(page, center(SKIP_BUTTON)));
  await expect.poll(async () => (await state(page)).phase).toBe('weekOver');
  await shot(page, '06-fin-de-semana');
  await page.waitForTimeout(DAY_UI.pressGuardMs + 200);
  await tap(page, center(RESTART_BUTTON));
  await page.waitForTimeout(DAY_UI.pressGuardMs + 200);
  await tap(page, center(RESTART_CONFIRM.erase));
  await expect.poll(async () => (await state(page)).day).toBe(1);
  expect(errors).toEqual([]);
});

test('un salto de tiempo no hace pasar por colgado a un microjuego que sí ha terminado', async ({
  page,
}) => {
  const errors = await openGame(page, '/?microgame=hornear');
  const phase = () =>
    page.evaluate(() => {
      const { game } = (
        window as unknown as {
          __pansin: { game: { scene: { getScene(key: string): { phase: string } | null } } };
        }
      ).__pansin;
      return game.scene.getScene('microgame')?.phase;
    });
  await expect.poll(phase).toBe('playing');
  await advance(page, 30_000);
  await expect.poll(phase).not.toBe('playing');
  expect(errors).toEqual([]);
});

test.describe('en un móvil', () => {
  test.use({
    viewport: { width: 844, height: 390 },
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
  });

  test('presentación, servicio y evaluación', async ({ page }) => {
    const errors = await openGame(page, SHORT);
    await shot(page, 'movil-inicio');
    await tap(page, { x: 480, y: 270 });
    await advance(page, SHOP.firstArrivalMs + SHOP.arrivalIntervalMs.max * 2);
    await expect.poll(async () => (await state(page)).bubble).toBe(true);
    await shot(page, 'movil-servicio');
    await letItEnd(page);
    await shot(page, 'movil-evaluacion');
    expect(errors).toEqual([]);
  });
});
