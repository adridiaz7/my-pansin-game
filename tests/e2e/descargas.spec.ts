import { expect, test, type Page } from '@playwright/test';
import { missingImages } from './harness';

/** Los jefes y los finales llegan mientras se juega: si aún no están, la tienda espera (`LaterScene`). */
type Win = Window & {
  __pansin: {
    game: { registry: { get(key: string): unknown } };
    shop(): { phase: string; boss: unknown };
    story(): { id: string } | null;
    advance(ms: number): void;
  };
};
const read = <T>(page: Page, get: (game: Win['__pansin']) => T) =>
  page.evaluate(`(${get.toString()})(window.__pansin)`) as Promise<T>;
const ready = (page: Page) => read(page, (g) => g.game.registry.get('laterReady') === true);
const advance = (page: Page, ms: number) =>
  page.evaluate((time) => (window as unknown as Win).__pansin.advance(time), ms);

/** Abre el juego con los fondos de los jefes y los finales atascados; devuelve cómo soltarlos. */
async function openSlow(page: Page, url: string) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  let release = () => {};
  const gate = new Promise<void>((done) => (release = done));
  await page.route(/\/backgrounds\/(jefe|final)_\w+\.webp$/, async (route) => {
    await gate;
    await route.continue();
  });
  await page.goto(url);
  await page.waitForFunction(() => {
    try {
      return !!(window as unknown as Win).__pansin.shop();
    } catch {
      return false;
    }
  });
  return { errors, release };
}

test.use({ viewport: { width: 960, height: 540 } });

test('el jefe espera a sus dibujos y luego sale entero', async ({ page }) => {
  test.slow();
  const { errors, release } = await openSlow(page, '/?descargas=1&intro=0&jefe=ya&seed=lento');
  await advance(page, 3000);
  expect(await ready(page)).toBe(false);
  expect(await read(page, (g) => g.shop().boss)).toBeNull();
  await page.screenshot({ path: 'tests/e2e/screenshots/descargas-jefe-espera.png' });
  release();
  await expect.poll(() => ready(page), { timeout: 20_000 }).toBe(true);
  await advance(page, 3000);
  await expect.poll(() => read(page, (g) => g.shop().boss)).not.toBeNull();
  expect(await missingImages(page)).toBe(0);
  expect(errors).toEqual([]);
});

test('el final también espera', async ({ page }) => {
  test.slow();
  const { errors, release } = await openSlow(page, '/?descargas=1&final=completo');
  await advance(page, 1000);
  expect(await read(page, (g) => g.story())).toBeNull();
  release();
  await expect
    .poll(
      async () => {
        await advance(page, 50);
        return read(page, (g) => g.story()?.id ?? null);
      },
      { timeout: 20_000 },
    )
    .toBe('final-full');
  await advance(page, 1000);
  expect(await missingImages(page)).toBe(0);
  expect(errors).toEqual([]);
});
