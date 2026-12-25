import { expect, test, type Page } from '@playwright/test';
import { SHOW } from '../../src/bossgames/shared/show';
import { DAY_UI, SCULPTURE } from '../../src/config';
import type { Sculpture } from '../../src/core/sculpture';
import type { ShopScene } from '../../src/scenes/ShopScene';
import type { Doves } from '../../src/ui/boss/sculpture/encore';
import { handAt, markAt, STATUE } from '../../src/ui/boss/sculpture/layout';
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
    const { phase, marks, hand, order, pieces, leftMs } = bossGame!.fight as Sculpture;
    return { phase: phase as string, marks: [...marks], hand, order, pieces, leftMs };
  });
const shot = (page: Page, name: string) =>
  page.screenshot({ path: `tests/e2e/screenshots/estatua-${name}.png` });

const juego = (page: Page, name: string) =>
  page.screenshot({ path: `tests/e2e/screenshots/juego-alcalde-${name}.png` });
/** Las palomas en vuelo. */
const flying = (page: Page) =>
  page.evaluate(() => {
    const { bossGame } = (window as unknown as SculptureWindow).__pansin.game.scene.getScene(
      'shop',
    );
    const { doves } = bossGame!.fight as unknown as { doves: Doves };
    return doves.doves.filter(({ perched }) => !perched);
  });
/** Las escalas de los trozos de la estatua: a lo ancho y a lo alto han de ser iguales, siempre. */
const statueScales = (page: Page) =>
  page.evaluate(() => {
    const shop = (window as unknown as SculptureWindow).__pansin.game.scene.getScene('shop');
    type Node = { texture?: { key: string }; list?: Node[]; scaleX: number; scaleY: number };
    const found: [number, number][] = [];
    const walk = (node: Node) => {
      if (node.texture?.key === 'alcalde_estatua') found.push([node.scaleX, node.scaleY]);
      node.list?.forEach(walk);
    };
    (shop.children.list as unknown as Node[]).forEach(walk);
    return found;
  });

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
  // Un toque salta la persiana y otro su presentación: quedan las reglas.
  for (let i = 0; i < 2; i++) {
    await pass(page, DAY_UI.pressGuardMs + 50);
    await tap(page, { x: 480, y: 270 });
  }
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
  for (let i = 1; i < SCULPTURE.hitsPerPart; i++) await carve(page);
  // En pleno bote: la estatua no se estira.
  await pass(page, 100);
  await shot(page, '2-parte');
  const scales = await statueScales(page);
  expect(scales.length).toBeGreaterThan(0);
  for (const [x, y] of scales) expect(x).toBeCloseTo(y);
  while ((await fight(page)).pieces < SCULPTURE.trapsFrom) {
    await carve(page);
    await pass(page, 32);
  }

  // Golpear donde ha dicho que no: se protesta, pero la estatua no cambia.
  const { marks } = await fight(page);
  const trap = marks.find((mark) => mark.trap)!;
  await tap(page, markAt(trap));
  await pass(page, 100);
  await shot(page, '3-ahi-no');
  expect((await fight(page)).pieces).toBe(SCULPTURE.trapsFrom);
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
  expect((await fight(page)).phase).toBe('intermission');
  await pass(page, 1_000);
  await juego(page, 'intermedio-1');
  const { leftMs } = await fight(page);
  // Un toque de verdad lo salta; el clic no tira de la sábana.
  await tap(page, { x: 480, y: 270 });
  expect((await fight(page)).phase).toBe('sheet');
  expect((await fight(page)).leftMs).toBe(leftMs);
  await pass(page, 100);
  await shot(page, '6-sabana');
  expect(await missingImages(page), 'imágenes sin cargar').toBe(0);
  await page.mouse.move(STATUE.x, 240);
  await page.mouse.down();
  await page.mouse.move(STATUE.x, 240 + SCULPTURE.pullPx + 20, { steps: 5 });
  await page.mouse.up();
  await pass(page, 300);
  await shot(page, '7-inaugurada');
  expect((await fight(page)).phase).toBe('announce');
  await pass(page, 800);
  await juego(page, 'bis-1-anuncio');
  await pass(page, SHOW.encore.introMs);
  expect((await fight(page)).phase).toBe('encore');
  await juego(page, 'bis-2-palomas');

  // Con el ratón se espanta la primera que haya.
  await tap(page, (await flying(page))[0]!);
  await pass(page, 100);
  await juego(page, 'bis-3-espantada');
  // Sin tocar un rato, se posan.
  await pass(page, 3_500);
  await juego(page, 'bis-4-posadas');
  for (const [x, y] of await statueScales(page)) expect(x).toBeCloseTo(y);
  while ((await fight(page)).phase === 'encore') {
    const [dove] = await flying(page);
    if (dove) await tap(page, dove);
    await pass(page, 320);
  }
  await pass(page, 400);
  await juego(page, 'bis-5-final');
  const { boss, phase } = await state(page);
  expect(phase).toBe('wrapUp');
  expect(boss!.result).toMatchObject({ completed: true, leftMs: 0 });
  expect(boss!.result!.coins).toBeGreaterThan(SCULPTURE.reward);
  expect(boss!.result!.coins).toBeLessThanOrEqual(SCULPTURE.reward + SHOW.encore.maxCoins);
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
  expect((await state(page)).summary!.boss).toMatchObject({ completed: true });
  expect((await state(page)).summary!.boss!.coins).toBeGreaterThan(SCULPTURE.reward);
  expect(errors).toEqual([]);
});

test('con el reloj apurado no hay bis y cobra lo de siempre', async ({ page }) => {
  const errors = await start(page);
  await pass(page, SCULPTURE.durationMs - 4_000);
  while ((await fight(page)).phase === 'sculpt') await carve(page);
  await pass(page, SHOW.intermission.durationMs + 100);
  await page.mouse.move(STATUE.x, 240);
  await page.mouse.down();
  await page.mouse.move(STATUE.x, 240 + SCULPTURE.pullPx + 20, { steps: 5 });
  await page.mouse.up();
  await pass(page, 100);
  const { boss, phase } = await state(page);
  expect(phase).toBe('wrapUp');
  expect(boss!.result).toMatchObject({ completed: true, coins: SCULPTURE.reward });
  expect(errors).toEqual([]);
});
