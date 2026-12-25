import { expect, test, type Page } from '@playwright/test';
import { DAY_UI, SCULPTURE } from '../../src/config';
import type { Sculpture } from '../../src/core/sculpture';
import type { ShopScene } from '../../src/scenes/ShopScene';
import { handAt, markAt, STATUE } from '../../src/ui/boss/sculpture/layout';
import { es } from '../../src/i18n/es';
import { missingImages, openGame } from './harness';

/** El juego del alcalde en el navegador: esculpir, órdenes, su mano y la inauguración. */
type SculptureWindow = Window & {
  __pansin: {
    game: { scene: { getScene(key: string): ShopScene; pause(key: string): void } };
    shop(): ReturnType<ShopScene['snapshot']>;
    playDay(): Promise<void>;
  };
};

const state = (page: Page) =>
  page.evaluate(() => (window as unknown as SculptureWindow).__pansin.shop());
/** El tiempo solo pasa cuando lo dice el test. */
const tick = (page: Page, ms: number) =>
  page.evaluate(
    (time) =>
      (window as unknown as SculptureWindow).__pansin.game.scene.getScene('shop').tick(time),
    ms,
  );
async function pass(page: Page, ms: number) {
  await page.evaluate((time) => {
    const shop = (window as unknown as SculptureWindow).__pansin.game.scene.getScene('shop');
    for (let left = time; left > 0; left -= 16) shop.tick(16);
  }, ms);
}
const fight = (page: Page) =>
  page.evaluate(() => {
    const { bossGame } = (window as unknown as SculptureWindow).__pansin.game.scene.getScene(
      'shop',
    );
    const { phase, marks, hand, order, pieces, flaws, leftMs } = bossGame!.fight as Sculpture;
    return { phase, marks: [...marks], hand, order, pieces, flaws: { ...flaws }, leftMs };
  });
/** Si ese texto se está viendo, también dentro de los grupos de la escena. */
const sees = (page: Page, text: string) =>
  page.evaluate((wanted) => {
    type Item = { visible: boolean; text?: string; list?: Item[] };
    const seen = (item: Item): boolean =>
      item.visible && (item.text === wanted || (item.list ?? []).some(seen));
    const shop = (window as unknown as SculptureWindow).__pansin.game.scene.getScene('shop');
    return (shop.children.list as unknown as Item[]).some(seen);
  }, text);
const shot = (page: Page, name: string) =>
  page.screenshot({ path: `tests/e2e/screenshots/estatua-${name}.png` });

/** Con la ventana a 960×540, un píxel de juego es uno de pantalla. */
const tap = (page: Page, { x, y }: { x: number; y: number }) => page.mouse.click(x, y);
const carve = async (page: Page) => {
  const { marks } = await fight(page);
  await tap(page, markAt(marks.find(({ trap }) => !trap)!));
};

async function start(page: Page) {
  const errors = await openGame(page, '/?jefe=ya&intro=0&seed=alcalde');
  await expect.poll(async () => (await state(page)).boss?.intro).toBeDefined();
  await page.evaluate(() =>
    (window as unknown as SculptureWindow).__pansin.game.scene.pause('shop'),
  );
  await pass(page, DAY_UI.pressGuardMs + 50);
  await tap(page, { x: 480, y: 270 });
  await pass(page, DAY_UI.pressGuardMs + 50);
  await shot(page, '1-reglas');
  await tap(page, { x: 480, y: 270 });
  await tick(page, 16);
  expect((await state(page)).phase).toBe('boss');
  return errors;
}

test.use({ viewport: { width: 960, height: 540 } });

test('se esculpe a golpes, se le aparta la mano y se inaugura tirando de la sábana', async ({
  page,
}) => {
  const errors = await start(page);
  await carve(page);
  await pass(page, 100);
  await shot(page, '2-golpe');
  while ((await fight(page)).pieces < SCULPTURE.trapsFrom) {
    await carve(page);
    await pass(page, 32);
  }

  // Golpear donde ha dicho que no deforma esa parte.
  const { marks } = await fight(page);
  const trap = marks.find((mark) => mark.trap)!;
  await tap(page, markAt(trap));
  await pass(page, 100);
  await shot(page, '3-ahi-no');
  expect((await fight(page)).flaws[trap.part]).toBe(1);
  expect(await sees(page, es.boss.sculpture.wrong)).toBe(true);
  await pass(page, SCULPTURE.stunMs);

  while (!(await fight(page)).hand) await pass(page, 100);
  await pass(page, SCULPTURE.handReachMs * 0.7);
  await shot(page, '4-mano');
  await tap(page, handAt((await fight(page)).hand!));
  await pass(page, 80);
  await shot(page, '5-manotazo');
  expect((await fight(page)).hand).toBeNull();

  while ((await fight(page)).phase === 'sculpt') {
    const { hand } = await fight(page);
    if (hand) await tap(page, handAt(hand));
    else await carve(page);
    await pass(page, 32);
  }
  await pass(page, 100);
  await shot(page, '6-sabana');
  expect(await missingImages(page), 'imágenes sin cargar').toBe(0);
  await page.mouse.move(STATUE.x, 240);
  await page.mouse.down();
  await page.mouse.move(STATUE.x, 240 + SCULPTURE.pullPx + 20, { steps: 5 });
  await page.mouse.up();
  await pass(page, 600);
  await shot(page, '7-inaugurada');
  const crooked = Object.values((await fight(page)).flaws).some((count) => count > 0);
  expect(await sees(page, es.boss.sculpture.crooked)).toBe(crooked);
  const { boss, phase } = await state(page);
  expect(phase).toBe('wrapUp');
  expect(boss!.result).toMatchObject({ completed: true, coins: SCULPTURE.reward });
  expect(errors).toEqual([]);
});

test('si nadie le aparta la mano, se la come; y al acabarse el tiempo paga lo que quede', async ({
  page,
}) => {
  const errors = await start(page);
  while ((await fight(page)).pieces < SCULPTURE.handFrom) await carve(page);
  await pass(page, SCULPTURE.handEveryMs + SCULPTURE.handReachMs + 200);
  await shot(page, '8-se-la-come');
  expect((await fight(page)).pieces).toBe(SCULPTURE.handFrom - 1);
  await pass(page, SCULPTURE.durationMs);
  const { boss } = await state(page);
  expect(boss!.result).toMatchObject({ completed: false, leftMs: 0 });
  await pass(page, 400);
  await shot(page, '9-tiempo');
  expect(errors).toEqual([]);
});

test('el bot la termina entera', async ({ page }) => {
  const errors = await openGame(page, '/?jefe=ya&seed=alcalde');
  await page.evaluate(() => (window as unknown as SculptureWindow).__pansin.playDay());
  expect((await state(page)).summary!.boss).toMatchObject({ coins: SCULPTURE.reward });
  expect(errors).toEqual([]);
});
