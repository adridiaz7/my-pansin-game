import { expect, test, type Page } from '@playwright/test';
import type { Clock } from '../../src/core/clock';

interface Snapshot {
  phase: string;
  mood: string;
  ratio: number;
  drop: number;
}

type PansinWindow = Window & {
  __pansin?: {
    game: { scene: { isActive(key: string): boolean } };
    clock: Clock;
    client(): Snapshot;
    advance(ms: number): void;
  };
};

const PATIENCE = 20_000;

async function openShop(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto('/');
  await page.waitForFunction(() =>
    (window as unknown as PansinWindow).__pansin?.game.scene.isActive('shop'),
  );
  return errors;
}

const client = (page: Page) =>
  page.evaluate(() => (window as unknown as PansinWindow).__pansin!.client());

const advance = (page: Page, ms: number) =>
  page.evaluate((time) => (window as unknown as PansinWindow).__pansin!.advance(time), ms);

/** Congela el reloj para que la captura salga siempre en el mismo instante. */
async function shot(page: Page, name: string) {
  await page.evaluate(() => (window as unknown as PansinWindow).__pansin!.clock.pause('menu'));
  // Dos fotogramas para que lo último dibujado llegue a la pantalla.
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
  await page.screenshot({ path: `tests/e2e/screenshots/${name}.png` });
  await page.evaluate(() => (window as unknown as PansinWindow).__pansin!.clock.resume('menu'));
}

/** Deja pasar tiempo real, para comprobar que en pausa no cuenta. */
const frames = (page: Page) => page.waitForTimeout(300);

test.use({ viewport: { width: 1920, height: 1080 } });

test('la abuela pasa por los tres estados en orden', async ({ page }) => {
  const errors = await openShop(page);
  expect(await client(page)).toMatchObject({ phase: 'waiting', mood: 'calm' });
  await shot(page, 'tranquila');

  await advance(page, PATIENCE * 0.5);
  expect(await client(page)).toMatchObject({ phase: 'waiting', mood: 'upset' });
  await shot(page, 'alterada');

  await advance(page, PATIENCE * 0.3);
  expect(await client(page)).toMatchObject({ phase: 'waiting', mood: 'angry' });
  await shot(page, 'enfadada');
  expect(errors).toEqual([]);
});

test('al agotarse la paciencia se hunde tras el mostrador y vuelve a empezar', async ({ page }) => {
  const errors = await openShop(page);
  await advance(page, PATIENCE);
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

test('con la pestaña oculta la paciencia no baja', async ({ page }) => {
  await openShop(page);
  const setHidden = (hidden: boolean) =>
    page.evaluate((value) => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);

  await setHidden(true);
  const before = (await client(page)).ratio;
  await frames(page);
  await advance(page, PATIENCE);
  expect((await client(page)).ratio).toBe(before);

  await setHidden(false);
  await advance(page, 2000);
  expect((await client(page)).ratio).toBeLessThan(before);
});

test.describe('en un móvil', () => {
  test.use({
    viewport: { width: 844, height: 390 },
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
  });

  test('con el aviso de girar la paciencia no baja, aunque la pestaña vuelva a verse', async ({
    page,
  }) => {
    await openShop(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator('#rotate-notice')).toBeVisible();
    const before = (await client(page)).ratio;
    // Quitar la otra causa de pausa no debe reanudar.
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await frames(page);
    await advance(page, PATIENCE);
    expect((await client(page)).ratio).toBe(before);

    await page.setViewportSize({ width: 844, height: 390 });
    await expect(page.locator('#rotate-notice')).toBeHidden();
    await advance(page, PATIENCE * 0.8);
    expect((await client(page)).mood).toBe('angry');
    await shot(page, 'movil-enfadada');
  });
});
