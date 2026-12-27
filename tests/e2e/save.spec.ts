import { expect, test, type Page } from '@playwright/test';
import { DAY_UI, STORY_DAYS } from '../../src/config';
import type { ShopScene } from '../../src/scenes/ShopScene';
import { es } from '../../src/i18n/es';
import { RESTART_BUTTON, RESTART_CONFIRM, resultButtons } from '../../src/ui/day/panelLayout';
import { CONFIRM_BUTTONS, signRects } from '../../src/ui/menu/menuLayout';
import { SKIP_BUTTON } from '../../src/ui/story/storyLayout';
import { openGame, skipEnding } from './harness';
import { advance, menuPhase, reachMenu } from './menuHarness';

/**
 * La partida guardada en el navegador. Aquí las direcciones van sin parámetros de prueba (salvo
 * `historia=0`), que es lo que hace que se guarde.
 */
type SaveWindow = Window & {
  __pansin: {
    game: {
      scene: {
        isActive(key: string): boolean;
        getScene(key: string): { children: { list: unknown[] } };
      };
    };
    shop(): ReturnType<ShopScene['snapshot']>;
    story(): unknown;
    advance(ms: number): void;
    playDay(): Promise<void>;
  };
};

const KEY = 'pansin.save';
/** Con partida: «Continuar» (o «Ver el final») y «Partida nueva». */
const [CONTINUE, NEW_GAME] = signRects(3);
const GAME = {
  version: 2,
  day: 3,
  pot: 500,
  clue: true,
  reputation: 60,
  seed: 'guardada',
  upgrades: [],
  unlocks: [],
};

const state = (page: Page) =>
  page.evaluate(() => (window as unknown as SaveWindow).__pansin.shop());
const active = (page: Page, key: string) =>
  page.evaluate(
    (k) => (window as unknown as Partial<SaveWindow>).__pansin?.game.scene.isActive(k) ?? false,
    key,
  );
/** Lo escrito en una escena, también dentro de sus carteles. */
const texts = (page: Page, key: string) =>
  page.evaluate((k) => {
    type Item = { text?: string; visible?: boolean; list?: Item[] };
    const read = (items: Item[]): string[] =>
      items.flatMap(({ text, visible, list }) =>
        visible === false ? [] : [...(text ? [text] : []), ...(list ? read(list) : [])],
      );
    const scene = (window as unknown as SaveWindow).__pansin.game.scene.getScene(k);
    return read(scene.children.list as Item[]);
  }, key);
const stored = (page: Page, key = KEY) => page.evaluate((k) => localStorage.getItem(k), key);
const savedGame = async (page: Page) => JSON.parse((await stored(page))!) as typeof GAME;

/** Deja `raw` como partida guardada y abre `url`. Recargar después no lo vuelve a escribir. */
async function openWith(page: Page, raw: string, url = '/?historia=0'): Promise<void> {
  await openGame(page, '/?seed=preparar');
  await page.evaluate(([key, value]) => localStorage.setItem(key!, value!), [KEY, raw]);
  await page.goto(url);
}

/** Al abrir sin más pasa por «Toca» y el título; con `historia=0` ya está puesto. */
const menuIsOpen = reachMenu;
const shopIsOpen = (page: Page) => expect.poll(() => active(page, 'shop')).toBe(true);
const notice = (page: Page) =>
  expect.poll(async () => (await active(page, 'saveNotice')) && texts(page, 'saveNotice'));

async function tap(page: Page, rect: { x: number; y: number; width: number; height: number }) {
  const canvas = page.locator('canvas');
  const box = (await canvas.boundingBox())!;
  const width = (await canvas.evaluate((el: HTMLCanvasElement) => el.width)) / 2;
  const zoom = box.width / width;
  const x = rect.x + rect.width / 2 + (width - 960) / 2;
  const point = [box.x + x * zoom, box.y + (rect.y + rect.height / 2) * zoom] as const;
  if (await page.evaluate(() => matchMedia('(pointer: coarse)').matches)) {
    await page.touchscreen.tap(...point);
  } else {
    await page.mouse.click(...point);
  }
}

/** Los paneles ignoran un momento los toques al cambiar. */
const settle = (page: Page) => page.waitForTimeout(DAY_UI.pressGuardMs + 200);

async function shot(page: Page, name: string) {
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
  await page.screenshot({ path: `tests/e2e/screenshots/guardado-${name}.png` });
}

/** Deja el día sin atender a nadie hasta que se acabe, jefe incluido: de ahí los saltos tan largos. */
async function letItEnd(page: Page) {
  await expect
    .poll(async () => {
      await page.evaluate(() => (window as unknown as SaveWindow).__pansin.advance(60_000));
      return (await state(page)).phase;
    })
    .toBe('results');
  await expect.poll(() => active(page, 'results')).toBe(true);
}

/** El día empieza en su presentación: hay que abrir antes de dejarlo correr. */
async function openDoors(page: Page) {
  await settle(page);
  await tap(page, { x: 430, y: 220, width: 100, height: 100 });
  await expect.poll(async () => (await state(page)).phase).toBe('service');
}

const storyStep = (page: Page) =>
  page.evaluate(
    () =>
      (window as unknown as { __pansin: { story(): { id: string } | null } }).__pansin.story()?.id,
  );

test.use({ viewport: { width: 960, height: 540 } });

test('al superar el día se guarda, y al recargar en la evaluación se continúa', async ({
  page,
}) => {
  // Un día entero, con su duración real en tiempo simulado.
  test.setTimeout(240_000);
  const errors = await openGame(page);
  expect(await stored(page)).toBeNull();
  await page.evaluate(() => (window as unknown as SaveWindow).__pansin.playDay());
  const { summary } = await state(page);
  expect(summary).toMatchObject({ outcome: 'passed' });
  // Sin haber pulsado ningún botón.
  await expect.poll(async () => (await stored(page)) !== null).toBe(true);
  expect(await savedGame(page)).toMatchObject({ day: 2, pot: summary!.potEnd });

  await page.reload();
  await menuIsOpen(page);
  expect(await texts(page, 'menu')).toContain(es.save.continue(2));
  await shot(page, '01-continuar');
  await tap(page, CONTINUE!);
  await shopIsOpen(page);
  expect(await state(page)).toMatchObject({ phase: 'intro', day: 2, pot: summary!.potEnd });
  await shot(page, '02-dia-2');
  expect(errors).toEqual([]);
});

test('un día fallido se queda guardado; repetir o seguir manda', async ({ page }) => {
  const errors = await openGame(page);
  await openDoors(page);
  await letItEnd(page);
  expect((await state(page)).summary).toMatchObject({ outcome: 'failed' });
  expect(await savedGame(page)).toMatchObject({ day: 1, pot: 0 });

  await settle(page);
  await tap(page, resultButtons(true).repeat);
  await expect.poll(async () => (await state(page)).phase).toBe('intro');
  expect(await savedGame(page)).toMatchObject({ day: 1 });

  await openDoors(page);
  await letItEnd(page);
  await settle(page);
  await tap(page, resultButtons(true).next);
  await expect.poll(async () => (await state(page)).day).toBe(2);
  expect(await savedGame(page)).toMatchObject({ day: 2 });
  expect(errors).toEqual([]);
});

test('el Espacio continúa la partida, sin repetir la historia', async ({ page }) => {
  await openWith(page, JSON.stringify(GAME), '/');
  await menuIsOpen(page);
  await page.keyboard.press('Space');
  await shopIsOpen(page);
  expect(await state(page)).toMatchObject({ day: 3, pot: 500, startReputation: 60 });
  expect(await active(page, 'story')).toBe(false);
});

test('partida nueva pide confirmación, y hasta entonces no borra nada', async ({ page }) => {
  await openWith(page, JSON.stringify(GAME), '/');
  await menuIsOpen(page);
  // Doble toque: el segundo no llega a confirmar nada.
  await tap(page, NEW_GAME!);
  await tap(page, NEW_GAME!);
  expect(await texts(page, 'menu')).toContain(es.save.confirm);
  await shot(page, '03-confirmar');

  // El Espacio, en la confirmación, se vuelve atrás.
  await settle(page);
  await page.keyboard.press('Space');
  await expect.poll(() => menuPhase(page)).toBe('menu');
  expect(await texts(page, 'menu')).not.toContain(es.save.confirm);
  expect(await savedGame(page)).toEqual(GAME);

  await settle(page);
  await tap(page, NEW_GAME!);
  await settle(page);
  await tap(page, CONFIRM_BUTTONS.erase);
  // Primero «Anoche», y amanece antes de la intro.
  await expect.poll(() => menuPhase(page)).toBe('anoche');
  await tap(page, SKIP_BUTTON);
  await advance(page, 2500);
  await shopIsOpen(page);
  await expect.poll(() => active(page, 'story')).toBe(true);
  expect(await state(page)).toMatchObject({ day: 1, pot: 0, phase: 'story' });
  expect(await stored(page)).toBeNull();
});

test('con la semana terminada se puede volver a ver el final', async ({ page }) => {
  await openWith(page, JSON.stringify({ ...GAME, day: STORY_DAYS + 1, pot: 99_999 }));
  await menuIsOpen(page);
  expect(await texts(page, 'menu')).toContain(es.save.ending);
  await shot(page, '04-semana-terminada');
  await tap(page, CONTINUE!);
  await shopIsOpen(page);
  await skipEnding(page, () => tap(page, SKIP_BUTTON));
  await expect.poll(async () => (await state(page)).phase).toBe('weekOver');
  expect(await texts(page, 'shop')).toContain(es.day.endings.full.title);
  await shot(page, '05-final');

  await settle(page);
  // Un doble toque no borra: hay que contestar a la pregunta.
  await tap(page, RESTART_BUTTON);
  await tap(page, RESTART_CONFIRM.erase);
  await settle(page);
  expect(await texts(page, 'shop')).toContain(es.save.confirm);
  expect(await stored(page)).not.toBeNull();
  await shot(page, '10-final-confirmar');
  await tap(page, RESTART_CONFIRM.cancel);
  await settle(page);
  expect(await texts(page, 'shop')).toContain(es.day.restart);
  expect(await stored(page)).not.toBeNull();

  await tap(page, RESTART_BUTTON);
  await settle(page);
  await tap(page, RESTART_CONFIRM.erase);
  await expect.poll(async () => (await state(page)).day).toBe(1);
  expect(await stored(page)).toBeNull();
  // Como en cualquier partida nueva: «Anoche» y la historia.
  await expect.poll(() => storyStep(page)).toBe('anoche');
  await tap(page, SKIP_BUTTON);
  await expect.poll(() => storyStep(page)).toBe('entrada');
});

test('un guardado dañado se copia, se avisa y el juego arranca', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openWith(page, '{roto');
  await shopIsOpen(page);
  await notice(page).toEqual([es.save.notices.damaged]);
  expect(await state(page)).toMatchObject({ day: 1, phase: 'intro' });
  expect(await stored(page, `${KEY}.backup`)).toBe('{roto');
  await shot(page, '06-aviso-danado');
  expect(errors).toEqual([]);
});

test('un guardado de una versión futura no se toca', async ({ page }) => {
  const future = '{"version":99,"algo":"nuevo"}';
  await openWith(page, future);
  await shopIsOpen(page);
  await notice(page).toEqual([es.save.notices.future]);
  await shot(page, '07-aviso-version-futura');
  await openDoors(page);
  await letItEnd(page);
  expect(await stored(page)).toBe(future);
});

test('sin almacenamiento se avisa y se juega igual', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get: () => {
        throw new Error('bloqueado');
      },
    }),
  );
  const errors = await openGame(page);
  await notice(page).toEqual([es.save.notices.noStorage]);
  await shot(page, '08-aviso-sin-almacenamiento');
  await openDoors(page);
  await letItEnd(page);
  expect(errors).toEqual([]);
});

test('las direcciones de prueba no leen ni escriben la partida', async ({ page }) => {
  // Abre la página entera cuatro veces: con el equipo cargado no cabe en el tiempo normal.
  test.slow();
  const raw = JSON.stringify(GAME);
  await openWith(page, raw, '/?historia=0&dia=5&bote=10&duracion=1');
  await shopIsOpen(page);
  expect(await active(page, 'menu')).toBe(false);
  expect(await state(page)).toMatchObject({ day: 5, pot: 10 });
  await openDoors(page);
  await letItEnd(page);
  await settle(page);
  await tap(page, resultButtons(true).next);
  await expect.poll(async () => (await state(page)).day).toBe(6);
  expect(await stored(page)).toBe(raw);

  for (const query of ['seed=x', 'microgame=hornear', 'client=monja']) {
    await page.goto(`/?historia=0&${query}`);
    await shopIsOpen(page);
    expect(await active(page, 'menu'), query).toBe(false);
    expect(await state(page), query).toMatchObject({ day: 1, pot: 0 });
    expect(await stored(page), query).toBe(raw);
  }
});

test.describe('en un móvil', () => {
  test.use({
    viewport: { width: 844, height: 390 },
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
  });

  test('el menú se maneja con el dedo', async ({ page }) => {
    await openWith(page, JSON.stringify(GAME));
    await menuIsOpen(page);
    await shot(page, '09-movil');
    await tap(page, CONTINUE!);
    await shopIsOpen(page);
    expect(await state(page)).toMatchObject({ day: 3 });
  });
});
