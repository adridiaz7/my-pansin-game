import { expect, test, type Page } from '@playwright/test';
import type { Clock } from '../../src/core/clock';

interface Snapshot {
  phase: string;
  mood: string;
  ratio: number;
  drop: number;
  texture: string;
}

type PansinWindow = Window & {
  __pansin?: {
    game: {
      scene: {
        isActive(key: string): boolean;
        pause(key: string): void;
        resume(key: string): void;
      };
    };
    clock: Clock;
    client(): Snapshot;
    advance(ms: number): void;
  };
};

const PATIENCE = 20_000;

async function openShop(page: Page, url = '/') {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto(url);
  await page.waitForFunction(() =>
    (window as unknown as PansinWindow).__pansin?.game.scene.isActive('shop'),
  );
  await setRealTime(page, false);
  return errors;
}

/**
 * Parada, la escena se sigue pintando pero los fotogramas reales ya no mueven su reloj:
 * el tiempo solo pasa cuando el test llama a `advance`.
 */
const setRealTime = (page: Page, running: boolean) =>
  page.evaluate((run) => {
    const { scene } = (window as unknown as PansinWindow).__pansin!.game;
    if (run) scene.resume('shop');
    else scene.pause('shop');
  }, running);

const client = (page: Page) =>
  page.evaluate(() => (window as unknown as PansinWindow).__pansin!.client());

const advance = (page: Page, ms: number) =>
  page.evaluate((time) => (window as unknown as PansinWindow).__pansin!.advance(time), ms);

async function shot(page: Page, name: string) {
  await twoFrames(page);
  await page.screenshot({ path: `tests/e2e/screenshots/${name}.png` });
}

/** Deja pasar dos fotogramas, para que lo último dibujado llegue a la pantalla. */
const twoFrames = (page: Page) =>
  page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );

/** Deja correr la escena con fotogramas reales un rato y la vuelve a parar. */
async function runRealFrames(page: Page) {
  await setRealTime(page, true);
  await page.waitForTimeout(300);
  await setRealTime(page, false);
}

const setHidden = (page: Page, hidden: boolean) =>
  page.evaluate((value) => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);

/** Ni con fotogramas reales ni adelantando el tiempo baja la paciencia. */
async function expectStopped(page: Page) {
  const before = (await client(page)).ratio;
  await runRealFrames(page);
  await advance(page, PATIENCE);
  expect((await client(page)).ratio).toBe(before);
}

async function expectRunning(page: Page) {
  const before = (await client(page)).ratio;
  await advance(page, 1000);
  expect((await client(page)).ratio).toBeLessThan(before);
}

test.use({ viewport: { width: 1920, height: 1080 } });

test('la abuela pasa por los tres estados en orden', async ({ page }) => {
  const errors = await openShop(page);
  expect(await client(page)).toMatchObject({
    phase: 'waiting',
    mood: 'calm',
    texture: 'abuela_tranquilo',
  });
  await shot(page, 'tranquila');

  await advance(page, PATIENCE * 0.5);
  expect(await client(page)).toMatchObject({
    phase: 'waiting',
    mood: 'upset',
    texture: 'abuela_alterado',
  });
  await shot(page, 'alterada');

  await advance(page, PATIENCE * 0.3);
  expect(await client(page)).toMatchObject({
    phase: 'waiting',
    mood: 'angry',
    texture: 'abuela_enfadado',
  });
  await shot(page, 'enfadada');
  expect(errors).toEqual([]);
});

test('?client pone a otro personaje, y lo que le falte por dibujar usa el tranquilo', async ({
  page,
}) => {
  const errors = await openShop(page, '/?client=gallina');
  expect((await client(page)).texture).toBe('gallina_tranquilo');
  await advance(page, PATIENCE * 0.8);
  expect(await client(page)).toMatchObject({ mood: 'angry', texture: 'gallina_tranquilo' });
  await shot(page, 'cliente-gallina');
  expect(errors).toEqual([]);
});

test('?client con un nombre que no existe avisa y deja a la abuela', async ({ page }) => {
  const errors = await openShop(page, '/?client=nadie');
  expect(errors.join()).toContain('No existe el cliente "nadie"');
  expect((await client(page)).texture).toBe('abuela_tranquilo');
});

test('al agotarse la paciencia se hunde tras el mostrador y vuelve a empezar', async ({ page }) => {
  const errors = await openShop(page);
  // Justo lo que queda: el hundimiento empieza en su instante cero.
  await advance(page, (await client(page)).ratio * PATIENCE);
  expect((await client(page)).phase).toBe('leaving');

  await advance(page, 650);
  const sinking = await client(page);
  expect(sinking.drop).toBeGreaterThan(0.1);
  expect(sinking.drop).toBeLessThan(1);
  await shot(page, 'hundiendose');

  await advance(page, 500);
  expect(await client(page)).toMatchObject({ phase: 'gone', drop: 1 });

  await advance(page, 1500);
  const back = await client(page);
  expect(back).toMatchObject({ phase: 'waiting', mood: 'calm', drop: 0 });
  expect(back.ratio).toBeGreaterThan(0.9);
  expect(errors).toEqual([]);
});

test('con fotogramas reales la paciencia baja sola', async ({ page }) => {
  await openShop(page);
  const before = (await client(page)).ratio;
  await runRealFrames(page);
  expect((await client(page)).ratio).toBeLessThan(before);
});

test('con la pestaña oculta la paciencia no baja', async ({ page }) => {
  await openShop(page);
  await setHidden(page, true);
  await expectStopped(page);

  await setHidden(page, false);
  await expectRunning(page);
});

test.describe('en un móvil', () => {
  test.use({
    viewport: { width: 844, height: 390 },
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
  });

  const rotate = async (page: Page, portrait: boolean) => {
    await page.setViewportSize(
      portrait ? { width: 390, height: 844 } : { width: 844, height: 390 },
    );
    const notice = page.locator('#rotate-notice');
    if (portrait) await expect(notice).toBeVisible();
    else await expect(notice).toBeHidden();
  };

  test('con el aviso de girar la paciencia no baja', async ({ page }) => {
    await openShop(page);
    await rotate(page, true);
    await expectStopped(page);

    await rotate(page, false);
    await advance(page, PATIENCE * 0.8);
    expect((await client(page)).mood).toBe('angry');
    await shot(page, 'movil-enfadada');
  });

  test('girado y oculto a la vez: quitar una causa no reanuda, en los dos órdenes', async ({
    page,
  }) => {
    await openShop(page);
    const bothCauses = async () => {
      await rotate(page, true);
      await setHidden(page, true);
      await expectStopped(page);
    };

    await bothCauses();
    await rotate(page, false);
    await expectStopped(page);
    await setHidden(page, false);
    await expectRunning(page);

    await bothCauses();
    await setHidden(page, false);
    await expectStopped(page);
    await rotate(page, false);
    await expectRunning(page);
  });
});

// Capturas para revisar a ojo en pantallas pequeñas y medianas (ESPECIFICACIONES §10.5).
const reviewScreens = [
  { name: '844x390-dpr3', width: 844, height: 390, dpr: 3, touch: true },
  { name: '844x390-dpr1', width: 844, height: 390, dpr: 1, touch: true },
  { name: '1366x768-dpr1', width: 1366, height: 768, dpr: 1, touch: false },
];

for (const screen of reviewScreens) {
  test.describe(screen.name, () => {
    test.use({
      viewport: { width: screen.width, height: screen.height },
      deviceScaleFactor: screen.dpr,
      hasTouch: screen.touch,
      isMobile: screen.touch,
    });

    test('capturas de los tres estados', async ({ page }) => {
      const errors = await openShop(page);
      await shot(page, `${screen.name}-tranquila`);
      await advance(page, PATIENCE * 0.5);
      await shot(page, `${screen.name}-alterada`);
      await advance(page, PATIENCE * 0.3);
      await shot(page, `${screen.name}-enfadada`);
      expect(errors).toEqual([]);
    });
  });
}
