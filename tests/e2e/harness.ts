import { expect, type Page } from '@playwright/test';
import { UNLOCK_DAY } from '../../src/config';
import { unlockedOn } from '../../src/core/unlocks';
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

/** Salta el final de la semana hasta su resumen; `skip` toca el botón de saltar. */
export async function skipEnding(page: Page, skip: () => Promise<void>): Promise<void> {
  type Story = { __pansin: { story(): { kind: string } | null } };
  const kind = () =>
    page.evaluate(() => (window as unknown as Story).__pansin.story()?.kind ?? null);
  // Primero la calle y luego la viñeta.
  for (const step of ['cutscene', 'show']) {
    await expect.poll(kind).toBe(step);
    await skip();
  }
}

/** Cuántas imágenes hay en pantalla sin cargar: Phaser no da error, pinta un cuadrado de aviso. */
export const missingImages = (page: Page) =>
  page.evaluate(() => {
    type Item = { texture?: { key: string }; list?: Item[] };
    type Scenes = { scene: { getScenes(active: boolean): { children: { list: Item[] } }[] } };
    const { game } = (window as unknown as { __pansin: { game: Scenes } }).__pansin;
    const count = (items: Item[]): number =>
      items.reduce(
        (sum, { texture, list }) =>
          sum + (texture?.key === '__MISSING' ? 1 : 0) + (list ? count(list) : 0),
        0,
      );
    return game.scene
      .getScenes(true)
      .map(({ children }) => count(children.list))
      .reduce((a, b) => a + b, 0);
  });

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

/** Lo que ofrece la tienda sin `?relleno` ese día: lo que se sabe preparar y ya está desbloqueado. */
export const offeredProducts = async (page: Page, day = 1) =>
  unlockedOn(day, availableProducts(await listMicrogames(page)), UNLOCK_DAY.products);

/** Destruye el microjuego y comprueba que no se deja nada vivo. */
export async function expectClean(page: Page): Promise<void> {
  for (const [what, left] of Object.entries(await leaks(page))) expect(left, what).toBe(0);
}
