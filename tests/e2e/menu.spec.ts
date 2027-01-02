import { expect, test, type Page } from '@playwright/test';
import { ANOCHE, MENU, TITLE_DROP } from '../../src/config';
import { es } from '../../src/i18n/es';
import type { InfiniteBotOptions, InfiniteGoal } from '../../src/dev/infiniteBot';
import type { InfiniteScene } from '../../src/scenes/InfiniteScene';
import type { MenuScene } from '../../src/scenes/MenuScene';
import type { ShopScene } from '../../src/scenes/ShopScene';
import type { StoryScene } from '../../src/scenes/StoryScene';
import {
  CONFIRM_BUTTONS,
  SETTINGS_BUTTONS,
  SHOE_BUTTON,
  signRects,
} from '../../src/ui/menu/menuLayout';
import { titleReadyMs } from '../../src/ui/menu/titleDrop';
import { MUTE_BUTTON } from '../../src/ui/sound/muteLayout';
import { SKIP_BUTTON } from '../../src/ui/story/storyLayout';
import { missingImages } from './harness';
import {
  advance,
  ANYWHERE,
  comeDown,
  expectPhase,
  frames,
  GUARD_MS,
  menuPhase,
  menuState,
  reachMenu,
  tap,
} from './menuHarness';

/** El título que cae y el menú principal (GDD §2.3). */
type Win = Window & {
  __pansin: {
    clock: { pause(reason: string): void; resume(reason: string): void };
    game: {
      scene: {
        isActive(key: string): boolean;
        pause(key: string): void;
        resume(key: string): void;
        getScene(key: string): { children: { list: unknown[] } };
      };
    };
    shop(): ReturnType<ShopScene['snapshot']>;
    infinite(): ReturnType<InfiniteScene['snapshot']> | null;
    playInfinite(goal: InfiniteGoal, options?: InfiniteBotOptions): Promise<unknown>;
    story(): ReturnType<StoryScene['snapshot']>;
    sounds(): string[];
  };
};

const SAVE = {
  version: 2,
  day: 3,
  pot: 500,
  clue: true,
  reputation: 60,
  seed: 'guardada',
  upgrades: [],
  unlocks: [],
};
/** Sin partida: Historia, Infinito y Ajustes. */
const [STORY, INFINITE] = signRects(2);
const [CONTINUE, NEW_GAME] = signRects(3);
/** «Al menú», en el final del infinito (`InfiniteScene`). */
const OVER_MENU = { x: 490, y: 424, width: 220, height: 60 };
const infinite = (page: Page) =>
  page.evaluate(() => (window as unknown as Win).__pansin.infinite());
const { at, fallMs } = TITLE_DROP;

const story = (page: Page) => page.evaluate(() => (window as unknown as Win).__pansin.story());
const shop = (page: Page) => page.evaluate(() => (window as unknown as Win).__pansin.shop());
const sounds = (page: Page) => page.evaluate(() => (window as unknown as Win).__pansin.sounds());
const stored = (page: Page, key: string) => page.evaluate((k) => localStorage.getItem(k), key);
const texts = (page: Page) =>
  page.evaluate(() => {
    type Item = { text?: string; visible?: boolean; list?: Item[] };
    const read = (items: Item[]): string[] =>
      items.flatMap(({ text, visible, list }) =>
        visible === false ? [] : [...(text ? [text] : []), ...(list ? read(list) : [])],
      );
    const scene = (window as unknown as Win).__pansin.game.scene.getScene('menu');
    return read(scene.children.list as Item[]);
  });

async function shot(page: Page, name: string) {
  await frames(page);
  await page.screenshot({ path: `tests/e2e/screenshots/menu-${name}.png` });
}

async function open(page: Page, url = '/') {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto(url);
  await expect.poll(() => menuPhase(page)).not.toBeNull();
  return errors;
}

async function openWithSave(page: Page) {
  await page.goto('/?historia=0&seed=preparar');
  await page.evaluate((value) => localStorage.setItem('pansin.save', value), JSON.stringify(SAVE));
  return open(page);
}

async function firstTap(page: Page) {
  await advance(page, GUARD_MS);
  await tap(page, ANYWHERE);
  await comeDown(page);
}

/**
 * Lleva la caída del título hasta ese instante y la deja quieta, para que la captura salga clavada: la
 * escena en pausa se sigue pintando, pero el reloj real ya no la mueve.
 */
async function dropTo(page: Page, ms: number) {
  await page.evaluate((target) => {
    const { game } = (window as unknown as Win).__pansin;
    if (game.scene.isActive('menu')) game.scene.pause('menu');
    const scene = game.scene.getScene('menu') as unknown as MenuScene;
    for (let left = target - scene.snapshot().dropMs; left > 0; left -= 50) {
      scene.tick(Math.min(left, 50));
    }
  }, ms);
  await frames(page);
}

test.use({ viewport: { width: 960, height: 540 } });

test('sin partida: «Toca», «Anoche», el título golpe a golpe y el menú; al volver a abrir, igual', async ({
  page,
}) => {
  test.slow();
  const errors = await open(page);
  expect(await menuPhase(page)).toBe('toca');
  await shot(page, '00-toca');
  await firstTap(page);
  await expectPhase(page, 'anoche');
  await advance(page, ANOCHE.at.end - 1000);
  await shot(page, '01-fin-de-anoche');
  await advance(page, 1000);
  await expectPhase(page, 'drop');

  const moments = {
    '02-pansins': at.pansin + fallMs + 60,
    '03-bakery': at.bakery + fallMs + 60,
    '04-hueco': at.flush - 100,
    '05-cisterna': at.flush + 300,
    '06-shitty-cae': at.shitty + fallMs - 90,
    '07-shitty': at.shitty + fallMs + 90,
    '08-carteles': at.signs + TITLE_DROP.signStepMs + 150,
  };
  for (const [name, ms] of Object.entries(moments)) {
    await dropTo(page, ms);
    await shot(page, name);
  }
  await dropTo(page, titleReadyMs(2) + 3000);
  await page.evaluate(() => (window as unknown as Win).__pansin.game.scene.resume('menu'));
  await expectPhase(page, 'menu');
  expect(await missingImages(page)).toBe(0);
  expect(await texts(page)).toEqual(
    expect.arrayContaining([
      es.menu.title.pansin,
      es.menu.title.shitty,
      es.menu.title.bakery,
      es.menu.story,
      es.menu.infinite,
      es.menu.settings,
    ]),
  );
  expect(await sounds(page)).toEqual(
    expect.arrayContaining(['intro.tablon', 'intro.shitty', 'intro.carteles']),
  );
  await shot(page, '09-menu');

  await page.reload();
  await expectPhase(page, 'toca');
  await firstTap(page);
  await expectPhase(page, 'anoche');
  expect(errors).toEqual([]);
});

test('SALTAR lleva al título y otro toque completa la caída', async ({ page }) => {
  const errors = await open(page);
  await firstTap(page);
  await expectPhase(page, 'anoche');
  await tap(page, ANYWHERE);
  expect(await menuPhase(page)).toBe('anoche');
  await tap(page, SKIP_BUTTON);
  await expectPhase(page, 'drop');
  await advance(page, MENU.tapGuardMs);
  await tap(page, ANYWHERE);
  await expectPhase(page, 'menu');
  expect((await menuState(page))!.dropMs).toBeGreaterThanOrEqual(titleReadyMs(2));
  expect(errors).toEqual([]);
});

test('Historia sin partida: amanece, funde y empieza la intro, sin otro «Toca»', async ({
  page,
}) => {
  const errors = await open(page);
  await reachMenu(page);
  await tap(page, STORY!);
  await expectPhase(page, 'dawn');
  await advance(page, MENU.dawnMs - 200);
  await shot(page, '10-amanece');
  await advance(page, MENU.fadeMs + 400);
  await expect.poll(async () => (await story(page))?.id).toBe('entrada');
  expect(await menuPhase(page)).toBeNull();
  await advance(page, 500);
  await tap(page, SKIP_BUTTON);
  await expect.poll(async () => (await story(page))?.id).toBe('bano-mira');
  await tap(page, SKIP_BUTTON);
  await expect.poll(async () => (await shop(page)).phase).toBe('intro');
  expect(errors).toEqual([]);
});

test('con partida: continuar manda, y borrar pide confirmación', async ({ page }) => {
  const errors = await openWithSave(page);
  await reachMenu(page);
  expect(await texts(page)).toEqual(expect.arrayContaining([es.save.continue(3), es.save.newGame]));
  await shot(page, '11-menu-con-partida');

  // Doble toque: el segundo no contesta a la pregunta.
  await tap(page, NEW_GAME!);
  await tap(page, NEW_GAME!);
  await expectPhase(page, 'confirm');
  await shot(page, '12-confirmar');
  await advance(page, GUARD_MS);
  await tap(page, CONFIRM_BUTTONS.cancel);
  await expectPhase(page, 'menu');
  expect(JSON.parse((await stored(page, 'pansin.save'))!)).toEqual(SAVE);

  await advance(page, GUARD_MS);
  await tap(page, NEW_GAME!);
  await expectPhase(page, 'confirm');
  await advance(page, GUARD_MS);
  await tap(page, CONFIRM_BUTTONS.erase);
  await expectPhase(page, 'anoche');
  expect(await stored(page, 'pansin.save')).toBeNull();
  await advance(page, 5000);
  await shot(page, '12-anoche-partida-nueva');
  await tap(page, SKIP_BUTTON);
  await expectPhase(page, 'dawn');
  await advance(page, MENU.dawnMs + MENU.fadeMs + 200);
  await expect.poll(async () => (await story(page))?.id).toBe('entrada');
  expect(await shop(page)).toMatchObject({ day: 1, pot: 0 });
  expect(errors).toEqual([]);
});

test('con partida: continuar entra en su día, sin historia', async ({ page }) => {
  const errors = await openWithSave(page);
  await reachMenu(page);
  await tap(page, CONTINUE!);
  await expect.poll(() => menuPhase(page)).toBeNull();
  await expect.poll(async () => (await shop(page)).phase).toBe('intro');
  expect(await shop(page)).toMatchObject({ day: 3, pot: 500 });
  expect(await story(page)).toBeNull();
  expect(errors).toEqual([]);
});

test('Infinito: la primera vez con tutorial; al perder se vuelve al menú, y ya no se repite', async ({
  page,
}) => {
  test.slow();
  const errors = await open(page);
  await reachMenu(page);
  await tap(page, INFINITE!);
  await expect.poll(() => infinite(page), { timeout: 20_000 }).not.toBeNull();
  expect(await infinite(page)).toMatchObject({ guide: { quarrel: true }, hand: [] });
  await shot(page, '13-infinito-entra');
  // El tutorial entero; después, nadie atiende y se acaba desbordando.
  await page.evaluate(async () => {
    const { playInfinite } = (window as unknown as Win).__pansin;
    await playInfinite('firstCard');
    await playInfinite('over', { idle: true });
  });
  await page.waitForTimeout(1_200);
  await shot(page, '13b-infinito-final');
  await tap(page, OVER_MENU);
  await expectPhase(page, 'menu');
  expect(await stored(page, 'pansin.infinite.learned')).toBe('1');
  expect(await stored(page, 'pansin.save')).toBeNull();
  await shot(page, '13c-de-vuelta');

  await advance(page, GUARD_MS);
  await tap(page, INFINITE!);
  await expect.poll(async () => (await infinite(page))?.phase).toBe('entryCard');
  expect(await infinite(page)).toMatchObject({ panel: true, guide: { quarrel: false } });
  expect(await missingImages(page)).toBe(0);
  expect(errors).toEqual([]);
});

test('Pansin hace ruido de vez en cuando', async ({ page }) => {
  const errors = await open(page);
  await reachMenu(page);
  const before = (await sounds(page)).length;
  await advance(page, MENU.noise.firstMs[1]);
  const heard = (await sounds(page)).slice(before);
  expect(heard.some((sound) => /^intro\.(tripas|pedo)$/.test(sound))).toBe(true);
  await advance(page, 300);
  await shot(page, '14-ruido');
  expect(errors).toEqual([]);
});

test('Ajustes: silenciar, que se recuerde, y volver a ver «Anoche»', async ({ page }) => {
  const errors = await open(page);
  await reachMenu(page);
  await tap(page, SHOE_BUTTON);
  await expectPhase(page, 'settings');
  await shot(page, '15-ajustes');
  await advance(page, GUARD_MS);
  await tap(page, SETTINGS_BUTTONS.sound);
  await expect.poll(() => stored(page, 'pansin.audio.muted')).toBe('1');
  expect(await texts(page)).toContain(es.menu.soundOff);
  await shot(page, '16-ajustes-sin-sonido');
  await tap(page, MUTE_BUTTON);
  await expect.poll(() => stored(page, 'pansin.audio.muted')).toBeNull();

  await tap(page, SETTINGS_BUTTONS.back);
  await expectPhase(page, 'menu');
  await advance(page, GUARD_MS);
  await tap(page, SHOE_BUTTON);
  await advance(page, GUARD_MS);
  await tap(page, SETTINGS_BUTTONS.replay);
  await expectPhase(page, 'anoche');
  await tap(page, SKIP_BUTTON);
  await expectPhase(page, 'drop');
  expect(errors).toEqual([]);
});

test('la pausa para la caída del título', async ({ page }) => {
  const errors = await open(page);
  await firstTap(page);
  await tap(page, SKIP_BUTTON);
  await expectPhase(page, 'drop');
  await page.evaluate(() => (window as unknown as Win).__pansin.clock.pause('test'));
  await frames(page);
  const stopped = (await menuState(page))!.dropMs;
  await advance(page, 3000);
  expect((await menuState(page))!.dropMs).toBe(stopped);
  await page.evaluate(() => (window as unknown as Win).__pansin.clock.resume('test'));
  await advance(page, 500);
  expect((await menuState(page))!.dropMs).toBeGreaterThan(stopped);
  expect(errors).toEqual([]);
});

test('`?menu=1` abre el menú sin «Anoche», y las direcciones de prueba entran directas', async ({
  page,
}) => {
  const errors = await open(page, '/?menu=1&seed=menu');
  await firstTap(page);
  await expectPhase(page, 'drop');

  await page.goto('/?dia=3');
  await expect
    .poll(() =>
      page.evaluate(() =>
        (window as unknown as Partial<Win>).__pansin?.game.scene.isActive('shop'),
      ),
    )
    .toBe(true);
  expect(await menuPhase(page)).toBeNull();
  expect(errors).toEqual([]);
});

async function tour(page: Page, prefix: string) {
  const errors = await openWithSave(page);
  await reachMenu(page);
  await advance(page, 2000);
  expect(await missingImages(page)).toBe(0);
  await shot(page, `${prefix}-menu`);
  await tap(page, NEW_GAME!);
  await expectPhase(page, 'confirm');
  await shot(page, `${prefix}-confirmar`);
  expect(errors).toEqual([]);
}

test.describe('en una pantalla más ancha', () => {
  test.use({ viewport: { width: 1200, height: 540 } });

  test('la calle llega a los bordes', async ({ page }) => {
    await tour(page, '17-ancho');
  });
});

test.describe('en un móvil', () => {
  test.use({
    viewport: { width: 844, height: 390 },
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
  });

  test('se maneja con el dedo', async ({ page }) => {
    await tour(page, '18-movil');
  });
});
