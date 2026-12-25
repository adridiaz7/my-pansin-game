import { expect, test, type Page } from '@playwright/test';
import type { ShopScene } from '../../src/scenes/ShopScene';
import type { InputManager } from '../../src/ui/InputManager';
import { missingImages, openGame } from './harness';

/** La superficie de juego de cada jefe: cuál se pinta y capturas para mirarla. */
type GameWindow = Window & {
  __pansin: { game: { scene: { getScene(key: string): ShopScene; pause(key: string): void } } };
};

const state = (page: Page) =>
  page.evaluate(() =>
    (window as unknown as GameWindow).__pansin.game.scene.getScene('shop').snapshot(),
  );

/** Cuáles se han pintado: la textura solo existe si se ha usado. */
const painted = (page: Page) =>
  page.evaluate(() => {
    const shop = (window as unknown as GameWindow).__pansin.game.scene.getScene('shop');
    return ['alcalde', 'bohemio', 'pirata'].filter((id) =>
      shop.textures.exists(`jefe_superficie_${id}`),
    );
  });

/** El bot juega hasta que se cumpla la condición; devuelve la pelea. */
const playUntil = (page: Page, pieces: number, phase?: string) =>
  page.evaluate(
    ([count, until]) => {
      const shop = (window as unknown as GameWindow).__pansin.game.scene.getScene('shop');
      const input = shop.registry.get('input') as InputManager;
      for (let i = 0; i < 20_000; i++) {
        const { boss } = shop.snapshot();
        // `hairy` no es una fase: es el cubo del bohemio lleno de pelos.
        const reached =
          until === 'hairy'
            ? (shop.bossGame!.fight as { hairy?: boolean }).hairy
            : until
              ? boss!.phase === until
              : boss!.pieces >= count;
        if (reached) return;
        shop.bossGame!.playToWin(input);
        shop.tick(16);
      }
      throw new Error(`No se llega a ${until ?? count}`);
    },
    [pieces, phase] as const,
  );

const pass = (page: Page, ms: number) =>
  page.evaluate((time) => {
    const shop = (window as unknown as GameWindow).__pansin.game.scene.getScene('shop');
    for (let t = 0; t < time; t += 16) shop.tick(16);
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

/** Los momentos que se miran de cada juego, por orden. */
const MOMENTS: Record<string, [name: string, pieces: number, phase?: string][]> = {
  alcalde: [
    ['mitad', 4],
    ['sabana', 0, 'sheet'],
  ],
  bohemio: [
    ['mitad', 3],
    ['pelos', 0, 'hairy'],
    ['final', 0, 'finale'],
    ['bis', 0, 'encore'],
  ],
};

for (const [width, shape] of [
  [960, 'normal'],
  [1200, 'alargada'],
] as const) {
  for (const [id, moments] of Object.entries(MOMENTS)) {
    test(`${id}: su superficie, pantalla ${shape}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 540 });
      const shot = (name: string) =>
        page.screenshot({
          path: `tests/e2e/screenshots/superficie-${id}-${shape}-${name}.png`,
        });
      const errors = await start(page, `/?jefe=${id}&intro=0&seed=otra`);
      expect(await painted(page)).toEqual([id]);
      await pass(page, 600);
      await shot('inicio');
      for (const [name, pieces, phase] of moments) {
        await playUntil(page, pieces, phase);
        await pass(page, name === 'bis' ? 1800 : 320);
        await shot(name);
      }
      expect(await missingImages(page)).toBe(0);
      expect(errors).toEqual([]);
    });
  }
}

test('con pedidos, o sin superficie propia, sigue la madera', async ({ page }) => {
  for (const url of ['/?jefe=pedidos&relleno=todo&intro=0', '/?jefe=pirata&intro=0']) {
    const errors = await start(page, url);
    expect(await painted(page), url).toEqual([]);
    expect(errors).toEqual([]);
  }
});
