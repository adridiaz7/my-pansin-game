import { expect, test, type Page } from '@playwright/test';
import type { MicrogameScene } from '../../src/scenes/MicrogameScene';
import { openGame } from './harness';

/** La página de prueba (`?microgame=<id>`), con fotogramas y entrada reales: sin banco de pruebas. */
type GameWindow = Window & {
  __pansin: {
    game: { scene: { getScene(key: string): MicrogameScene } };
    shop(): { customers: { patienceRatio: number }[] };
    advance(ms: number): void;
  };
};

const phase = (page: Page) =>
  page.evaluate(
    () => (window as unknown as GameWindow).__pansin.game.scene.getScene('microgame').phase,
  );

const waitForPhase = (page: Page, wanted: string) =>
  page.waitForFunction(
    (value) =>
      (window as unknown as GameWindow).__pansin.game.scene.getScene('microgame').phase === value,
    wanted,
  );

/** Centro de la zona del microjuego, en una pantalla de 16:9. */
async function clickBread(page: Page) {
  const { width, height } = page.viewportSize()!;
  await page.mouse.click(width / 2, (350 / 540) * height);
}

test.use({ viewport: { width: 960, height: 540 } });

test('se juega con el ratón, muestra el resultado y empieza otra ronda', async ({ page }) => {
  const errors = await openGame(page, '/?microgame=_plantilla&difficulty=2');
  for (let round = 0; round < 2; round++) {
    await waitForPhase(page, 'playing');
    await clickBread(page);
    expect(await phase(page)).toBe('outcome');
  }
  await waitForPhase(page, 'playing');
  expect(errors).toEqual([]);
});

test('la paciencia del cliente sigue bajando mientras se juega', async ({ page }) => {
  await openGame(page, '/?microgame=_plantilla');
  const ratio = () =>
    page.evaluate(
      () => (window as unknown as GameWindow).__pansin.shop().customers[0]!.patienceRatio,
    );
  // El primer cliente tarda un segundo en llegar.
  await page.evaluate(() => (window as unknown as GameWindow).__pansin.advance(1000));
  await waitForPhase(page, 'playing');
  const before = await ratio();
  await page.waitForTimeout(300);
  expect(await ratio()).toBeLessThan(before);
});

test('con la pestaña oculta el microjuego se para', async ({ page }) => {
  await openGame(page, '/?microgame=_plantilla');
  await waitForPhase(page, 'playing');
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const played = () =>
    page.evaluate(
      () => (window as unknown as GameWindow).__pansin.game.scene.getScene('microgame').playedMs,
    );
  await page.waitForTimeout(100);
  const before = await played();
  await page.waitForTimeout(300);
  expect(await played()).toBe(before);
});

test('se puede elegir el producto, y uno que no prepara avisa y deja la tienda en marcha', async ({
  page,
}) => {
  const errors = await openGame(page, '/?microgame=_plantilla&product=barra');
  await waitForPhase(page, 'playing');
  expect(errors).toEqual([]);

  const wrong = await openGame(page, '/?microgame=_plantilla&product=tarta');
  expect(wrong.join()).toContain('no sabe preparar "tarta"');
  expect(await phase(page)).toBe('closed');
});

test('un microjuego que no existe avisa y deja la tienda en marcha', async ({ page }) => {
  const errors = await openGame(page, '/?microgame=nada');
  expect(errors.join()).toContain('No existe el microjuego');
  expect(await phase(page)).toBe('closed');
});
