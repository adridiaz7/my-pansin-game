import { expect, test, type Page } from '@playwright/test';
import type { ShopScene } from '../../src/scenes/ShopScene';
import { markAt } from '../../src/ui/boss/sculpture/layout';
import type { InputManager } from '../../src/ui/InputManager';
import { missingImages, openGame } from './harness';

/** Capturas de los dibujos de cada jefe en sus momentos, para revisarlas a ojo (no se comparan). */
type GameWindow = Window & {
  __pansin: {
    game: { scene: { getScene(key: string): ShopScene; pause(key: string): void } };
  };
};

test.use({ viewport: { width: 960, height: 540 } });

/** Pasa el tiempo (con el bot jugando o sin él) hasta que la pelea esté en `phase`. */
const until = (page: Page, phase: string, bot = true) =>
  page.evaluate(
    ([wanted, playing]) => {
      const shop = (window as unknown as GameWindow).__pansin.game.scene.getScene('shop');
      const input = shop.registry.get('input') as InputManager;
      for (let i = 0; i < 20_000; i++) {
        const { phase: now, boss } = shop.snapshot();
        if (now === 'boss' && boss!.phase === wanted) return;
        if (playing && now === 'boss') shop.bossGame!.playToWin(input);
        shop.tick(16);
      }
      throw new Error(`No se llega a ${wanted}`);
    },
    [phase, bot] as const,
  );

const advance = (page: Page, ms: number, bot = false) =>
  page.evaluate(
    ([time, playing]) => {
      const shop = (window as unknown as GameWindow).__pansin.game.scene.getScene('shop');
      const input = shop.registry.get('input') as InputManager;
      for (let t = 0; t < time; t += 16) {
        if (playing) shop.bossGame!.playToWin(input);
        shop.tick(16);
      }
    },
    [ms, bot] as const,
  );

const touch = (page: Page, at: { x: number; y: number }) =>
  page.evaluate((point) => {
    const shop = (window as unknown as GameWindow).__pansin.game.scene.getScene('shop');
    const input = shop.registry.get('input') as InputManager;
    input.pointerDown({ ...point, pointerId: 9 });
    input.pointerUp({ ...point, pointerId: 9 });
    shop.tick(16);
  }, at);

async function start(page: Page, id: string) {
  const errors = await openGame(page, `/?jefe=${id}&intro=0&seed=otra`);
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (window as unknown as GameWindow).__pansin.game.scene.getScene('shop').snapshot().boss
            ?.intro,
      ),
    )
    .toBeDefined();
  await page.evaluate(() => (window as unknown as GameWindow).__pansin.game.scene.pause('shop'));
  return errors;
}

/** Sin tocar nada hasta que se acaba el tiempo del pedido. */
const loseByTime = (page: Page) =>
  page.evaluate(() => {
    const shop = (window as unknown as GameWindow).__pansin.game.scene.getScene('shop');
    for (let i = 0; i < 20_000 && !shop.snapshot().boss!.result; i++) shop.tick(16);
  });

/** Hasta que alguna paloma se ve ya posada (su dibujo está visible). */
const untilPerched = (page: Page) =>
  page.evaluate(() => {
    type Item = { visible: boolean; texture?: { key: string }; list?: Item[] };
    const shop = (window as unknown as GameWindow).__pansin.game.scene.getScene('shop');
    const perched = (items: Item[]): boolean =>
      items.some(
        ({ visible, texture, list }) =>
          (visible && texture?.key === 'alcalde_paloma_posada') || (!!list && perched(list)),
      );
    for (let i = 0; i < 600 && !perched(shop.children.list as unknown as Item[]); i++)
      shop.tick(16);
    if (!perched(shop.children.list as unknown as Item[])) throw new Error('Ninguna se posa');
  });

async function shot(page: Page, id: string, moment: string) {
  await page.screenshot({ path: `tests/e2e/screenshots/imagenes-jefes-${id}-${moment}.png` });
  expect(await missingImages(page), 'imágenes sin cargar').toBe(0);
}

/** Del intermedio a la pelea otra vez, con un toque. */
async function skipIntermission(page: Page) {
  await advance(page, 1_200);
  await touch(page, { x: 480, y: 270 });
}

for (const id of ['dormilon', 'gigante', 'pirata']) {
  test(`${id}: sus dibujos en la pelea, el intermedio y el bis`, async ({ page }) => {
    const errors = await start(page, id);
    await until(page, 'learn', false);
    await advance(page, 900);
    await shot(page, id, '1-pelea');
    await advance(page, 7_000, true);
    await shot(page, id, '2-pelea-avanzada');
    await until(page, 'intermission');
    await advance(page, 900);
    await shot(page, id, '3-intermedio');
    await skipIntermission(page);
    await advance(page, 700);
    await shot(page, id, '4-final');
    if (id === 'dormilon') {
      // Con alguno ya callado, para ver que se distingue de los que suenan.
      await advance(page, 300, true);
      await shot(page, id, '4b-callados');
    }
    await until(page, 'encore');
    await advance(page, 1_500);
    await shot(page, id, '5-bis');
    expect(errors).toEqual([]);
  });
}

test('alcalde: discurso, indignado y palomas', async ({ page }) => {
  const errors = await start(page, 'alcalde');
  await until(page, 'sculpt', false);
  await advance(page, 600);
  await shot(page, 'alcalde', '1-tranquilo');
  // Se juega hasta que pida algo con trampa, y se le da justo ahí.
  const trap = await page.evaluate(() => {
    const shop = (window as unknown as GameWindow).__pansin.game.scene.getScene('shop');
    const input = shop.registry.get('input') as InputManager;
    for (let i = 0; i < 4_000; i++) {
      const fight = shop.bossGame!.fight as unknown as {
        hand: unknown;
        marks: { trap: boolean; part: 'face'; spot: number }[];
      };
      const mark = fight.marks.find(({ trap }) => trap);
      if (mark && !fight.hand) return { part: mark.part, spot: mark.spot };
      shop.bossGame!.playToWin(input);
      shop.tick(16);
    }
    return null;
  });
  expect(trap, 'no sale ninguna trampa').not.toBeNull();
  await touch(page, markAt(trap as Parameters<typeof markAt>[0]));
  await advance(page, 200);
  await shot(page, 'alcalde', '2-ahi-no');
  await until(page, 'intermission');
  await advance(page, 900);
  await shot(page, 'alcalde', '3-discurso');
  await skipIntermission(page);
  await until(page, 'encore');
  await advance(page, 900);
  await shot(page, 'alcalde', '4-bis');
  await untilPerched(page);
  await shot(page, 'alcalde', '5-bis-posadas');
  expect(errors).toEqual([]);
});

test('alcalde: sin estatua se va indignado', async ({ page }) => {
  const errors = await start(page, 'alcalde');
  await loseByTime(page);
  await advance(page, 2_600);
  await shot(page, 'alcalde', '6-despedida');
  expect(errors).toEqual([]);
});
