import { expect, type Page } from '@playwright/test';
import type { HarnessOptions, MicrogameHarness } from '../../src/dev/microgameHarness';
import { availableProducts } from '../../src/ui/shop/availableProducts';

export type PansinWindow = Window & {
  __pansin?: {
    game: { scene: { isActive(key: string): boolean } };
    microgames: MicrogameHarness;
  };
};

/** Abre la tienda y devuelve la lista donde se irán anotando los errores de la consola. */
export async function openGame(page: Page, url = '/'): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  // La historia del principio tiene su propio test; aquí se abre la tienda directamente.
  await page.goto(`${url}${url.includes('?') ? '&' : '?'}historia=0`);
  await page.waitForFunction(() =>
    (window as unknown as PansinWindow).__pansin?.game.scene.isActive('shop'),
  );
  return errors;
}

const inPage = {
  open: (options: HarnessOptions) =>
    (window as unknown as PansinWindow).__pansin!.microgames.open(options),
  play: (options: { bot: boolean; untilMs?: number }) =>
    (window as unknown as PansinWindow).__pansin!.microgames.play(options),
  list: () => (window as unknown as PansinWindow).__pansin!.microgames.list(),
  pixelsOutside: () => (window as unknown as PansinWindow).__pansin!.microgames.pixelsOutsideArea(),
  leaks: () => (window as unknown as PansinWindow).__pansin!.microgames.leaks(),
};

/** El banco de pruebas de la página, manejado desde el test. */
export const listMicrogames = (page: Page) => page.evaluate(inPage.list);
export const openMicrogame = (page: Page, options: HarnessOptions) =>
  page.evaluate(inPage.open, options);
export const play = (page: Page, options: { bot: boolean; untilMs?: number }) =>
  page.evaluate(inPage.play, options);
export const pixelsOutside = (page: Page) => page.evaluate(inPage.pixelsOutside);
export const leaks = (page: Page) => page.evaluate(inPage.leaks);

/** Lo que ofrece la tienda sin `?relleno`: depende de los microjuegos ya hechos. */
export const offeredProducts = async (page: Page) => availableProducts(await listMicrogames(page));

/** Destruye el microjuego y comprueba que no se deja nada vivo. */
export async function expectClean(page: Page): Promise<void> {
  for (const [what, left] of Object.entries(await leaks(page))) expect(left, what).toBe(0);
}
