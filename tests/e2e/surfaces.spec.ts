import { expect, test, type Page } from '@playwright/test';
import type { ShopScene } from '../../src/scenes/ShopScene';
import type { InputManager } from '../../src/ui/InputManager';
import { missingImages, openGame } from './harness';

/** El mundo y la mesa de cada jefe: cuáles se ven y capturas con la pelea en marcha, para mirarlas. */
type GameWindow = Window & {
  __pansin: { game: { scene: { getScene(key: string): ShopScene; pause(key: string): void } } };
};

const BOSSES = {
  alcalde: 'alcalde',
  bohemio: 'bohemio',
  escritor: 'escritor',
  gigante: 'gigante',
  pirata: 'pirata',
  informatico: 'otaku',
  dormilon: 'dormilon',
};

const state = (page: Page) =>
  page.evaluate(() =>
    (window as unknown as GameWindow).__pansin.game.scene.getScene('shop').snapshot(),
  );

/** Los mundos y las mesas que hay en pantalla, por su textura. */
const scenery = (page: Page) =>
  page.evaluate(() => {
    type Item = { visible: boolean; texture?: { key: string }; list?: Item[] };
    const shop = (window as unknown as GameWindow).__pansin.game.scene.getScene('shop');
    const keys = (items: Item[]): string[] =>
      items
        .filter(({ visible }) => visible)
        .flatMap(({ texture, list }) => [texture?.key ?? '', ...keys(list ?? [])]);
    return keys(shop.children.list as unknown as Item[]).filter((key) => /^(jefe|mesa)_/.test(key));
  });

/** El bot juega un rato. */
const play = (page: Page, ms: number) =>
  page.evaluate((time) => {
    const shop = (window as unknown as GameWindow).__pansin.game.scene.getScene('shop');
    const input = shop.registry.get('input') as InputManager;
    for (let t = 0; t < time; t += 16) {
      shop.bossGame?.playToWin(input);
      shop.tick(16);
    }
  }, ms);

async function start(page: Page, url: string) {
  const errors = await openGame(page, url);
  await expect.poll(async () => (await state(page)).boss?.intro).toBeDefined();
  await page.evaluate(() => (window as unknown as GameWindow).__pansin.game.scene.pause('shop'));
  await page.evaluate(() => {
    const shop = (window as unknown as GameWindow).__pansin.game.scene.getScene('shop');
    for (let ms = 0; ms < 60_000 && shop.snapshot().phase !== 'boss'; ms += 16) shop.tick(16);
  });
  return errors;
}

for (const [width, shape] of [
  [960, 'normal'],
  [1200, 'alargada'],
] as const) {
  for (const [id, name] of Object.entries(BOSSES)) {
    test(`${id}: su mundo y su mesa, pantalla ${shape}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 540 });
      const errors = await start(page, `/?jefe=${id}&intro=0&seed=otra`);
      await play(page, 2400);
      expect(await scenery(page)).toEqual([`jefe_${name}`, `mesa_${name}`]);
      await page.screenshot({ path: `tests/e2e/screenshots/mundo-${id}-${shape}.png` });
      expect(await missingImages(page)).toBe(0);
      expect(errors).toEqual([]);
    });
  }
}

test('con pedidos, el jefe sigue jugando sobre la madera', async ({ page }) => {
  const errors = await start(page, '/?jefe=pedidos&relleno=todo&intro=0');
  expect(await scenery(page)).toEqual(['jefe_alcalde']);
  expect(errors).toEqual([]);
});
