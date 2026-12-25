import { expect, test, type Page } from '@playwright/test';
import { BOSS_MUSIC } from '../../src/audio/music';
import { BOSS, BOSS_UI, DAY_UI, MICROGAME_AREA } from '../../src/config';
import { readingMs } from '../../src/ui/boss/cinematic';
import { BOSS_IDS, type BossId } from '../../src/core/bosses';
import { es } from '../../src/i18n/es';
import type { ShopScene } from '../../src/scenes/ShopScene';
import { OPENINGS } from '../../src/ui/boss/openings';
import { MUTE_ICON } from '../../src/ui/sound/muteLayout';
import { missingImages, openGame } from './harness';

/** El jefe del día en el navegador: presentación, pelea, pago y evaluación. */
type BossWindow = Window & {
  __pansin: {
    game: { scene: { isActive(key: string): boolean } };
    shop(): ReturnType<ShopScene['snapshot']>;
    advance(ms: number): void;
    playDay(): Promise<void>;
  };
};

/** Con pedidos encadenados: el juego propio del alcalde se prueba en `sculpture.spec.ts`. */
const URL = '/?jefe=pedidos&intro=0&relleno=todo&seed=alcalde';
/** Botones del sustituto de cada microjuego. */
const { full } = MICROGAME_AREA.boss;
const CENTER = { x: full.x + full.width / 2, y: full.y + full.height / 2 };
const SUCCESS = { x: CENTER.x - 160, y: CENTER.y };
const FAILURE = { x: CENTER.x + 160, y: CENTER.y };

const state = (page: Page) =>
  page.evaluate(() => (window as unknown as BossWindow).__pansin.shop());
const pieces = async (page: Page) => (await state(page)).boss?.pieces;
const advance = (page: Page, ms: number) =>
  page.evaluate((time) => (window as unknown as BossWindow).__pansin.advance(time), ms);
const microgame = (page: Page) =>
  page.evaluate(() => (window as unknown as BossWindow).__pansin.game.scene.isActive('microgame'));

async function tap(page: Page, { x, y }: { x: number; y: number }) {
  const canvas = page.locator('canvas');
  const box = (await canvas.boundingBox())!;
  const width = (await canvas.evaluate((el: HTMLCanvasElement) => el.width)) / 2;
  const zoom = box.width / width;
  await page.mouse.click(box.x + (x + (width - 960) / 2) * zoom, box.y + y * zoom);
}

async function shot(page: Page, name: string) {
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
  await page.screenshot({ path: `tests/e2e/screenshots/jefe-${name}.png` });
}

/** Lo que dura hasta que sale en grande: la persiana entera, abierta a la manera de ese jefe. */
function curtainMs(id: BossId = 'alcalde') {
  const { freezeMs, fleeMs, dropMs, silenceMs, knockMs } = BOSS_UI.intro;
  return freezeMs + fleeMs + dropMs + silenceMs + knockMs * 3 + OPENINGS[id].ms;
}

/** Se salta lo que quede de persiana, presentación y reglas: un toque por cada cosa y ni uno más. */
async function startFight(page: Page) {
  await expect.poll(async () => (await state(page)).boss?.intro).toBeDefined();
  for (let i = 0; i < 3; i++) {
    await advance(page, DAY_UI.pressGuardMs);
    // Un toque de más caería ya en la pelea, sobre el botón de acertar.
    if ((await state(page)).phase !== 'bossIntro') break;
    await tap(page, { x: 480, y: 270 });
  }
  await expect.poll(async () => (await state(page)).phase).toBe('boss');
}

/** Toca hasta que la estatua cambia. */
async function playStep(page: Page, button: { x: number; y: number }) {
  const before = await pieces(page);
  await expect
    .poll(async () => {
      await tap(page, button);
      return pieces(page);
    })
    .not.toBe(before);
}

test.use({ viewport: { width: 960, height: 540 } });

test('entra a lo grande, se aparta hasta su sitio y explica las reglas', async ({ page }) => {
  const errors = await openGame(page, URL);
  await expect.poll(async () => (await state(page)).boss?.intro).toBeDefined();
  // Se pasa de golpe por cada tramo: con fotogramas reales, el momento de la captura bailaría.
  const { enterMs, shrinkMs, rulesMs } = BOSS_UI.intro;
  await advance(page, curtainMs() + enterMs);
  expect((await state(page)).boss?.intro).toBe('big');
  await shot(page, 'entrada-2-grande');
  expect(await missingImages(page), 'imágenes sin cargar').toBe(0);
  await expect
    .poll(
      async () => {
        await advance(page, 40);
        return (await state(page)).boss?.intro;
      },
      { intervals: [0], timeout: readingMs(es.boss.cast.alcalde.enter) },
    )
    .toBe('shrink');
  await advance(page, shrinkMs / 3);
  await shot(page, 'entrada-3-aparta');
  await advance(page, shrinkMs);
  expect((await state(page)).boss?.intro).toBe('rules');
  await shot(page, 'entrada-4-reglas');
  await advance(page, rulesMs);
  expect((await state(page)).phase).toBe('boss');
  expect(errors).toEqual([]);
});

test('se presenta, se construye, muerde al fallar y paga al completarla', async ({ page }) => {
  const errors = await openGame(page, URL);
  await startFight(page);

  for (let i = 0; i < 3; i++) await playStep(page, SUCCESS);
  await shot(page, '02-construyendo');
  const before = (await pieces(page))!;
  await playStep(page, FAILURE);
  expect(await pieces(page)).toBe(before - 1);
  await advance(page, BOSS_UI.biteMs / 4);
  await shot(page, '03-mordisco');
  expect(await missingImages(page), 'imágenes sin cargar').toBe(0);

  await expect
    .poll(
      async () => {
        await tap(page, SUCCESS);
        return (await state(page)).boss!.result;
      },
      { timeout: 25_000 },
    )
    .toMatchObject({ completed: true, coins: BOSS.reward });
  await expect
    .poll(async () => (await state(page)).hud!.notice)
    .toBe(es.boss.cast.alcalde.completed);
  await shot(page, '04-completa');
  await expect.poll(() => microgame(page)).toBe(false);
  await advance(page, BOSS_UI.outro.lookMs + BOSS_UI.outro.enterMs);
  await shot(page, '04-despedida');
  await expect.poll(async () => (await state(page)).phase).toBe('results');
  expect((await state(page)).summary).toMatchObject({
    earned: BOSS.reward,
    boss: { pieces: BOSS.pieces, total: BOSS.pieces, coins: BOSS.reward },
  });
  await shot(page, '05-evaluacion');
  expect(errors).toEqual([]);
});

test('si se acaba el tiempo, corta el microjuego y paga lo que queda', async ({ page }) => {
  const errors = await openGame(page, URL);
  await startFight(page);
  await expect.poll(() => microgame(page)).toBe(true);
  await advance(page, BOSS.durationMs);
  await expect.poll(() => microgame(page)).toBe(false);
  const { boss, summary } = await state(page);
  expect(boss!.result).toMatchObject({ completed: false, leftMs: 0 });
  expect(summary).toMatchObject({ reason: 'goalMissed', boss: { coins: boss!.result!.coins } });
  await advance(page, BOSS_UI.outro.lookMs + BOSS_UI.outro.enterMs);
  await shot(page, '06-tiempo');
  expect(await missingImages(page), 'imágenes sin cargar').toBe(0);
  // Tocar durante la despedida lleva a la evaluación sin esperar.
  await advance(page, DAY_UI.pressGuardMs + 100);
  await tap(page, { x: 480, y: 270 });
  await expect.poll(async () => (await state(page)).phase).toBe('results');
  expect(errors).toEqual([]);
});

test('el bot le gana con los microjuegos de verdad', async ({ page }) => {
  const errors = await openGame(page, '/?jefe=pedidos&seed=alcalde');
  await page.evaluate(() => (window as unknown as BossWindow).__pansin.playDay());
  expect((await state(page)).summary!.boss).toMatchObject({ coins: BOSS.reward });
  expect(errors).toEqual([]);
});

test('viene todos los días, y con `jefe=0` ninguno', async ({ page }) => {
  for (const day of [2, 7]) {
    await openGame(page, `/?duracion=1&intro=0&seed=con-jefe&dia=${day}`);
    await expect
      .poll(async () => {
        await advance(page, 10_000);
        return (await state(page)).boss?.pieces;
      })
      .toBeDefined();
  }

  await openGame(page, '/?duracion=1&intro=0&seed=sin-jefe&jefe=0');
  await expect
    .poll(async () => {
      await advance(page, 10_000);
      return (await state(page)).phase;
    })
    .toBe('results');
  expect((await state(page)).summary!.boss).toBeNull();
});

for (const id of BOSS_IDS.filter((boss) => boss !== 'alcalde')) {
  test(`${id}: entra en su mundo, le da la manía y sale en la evaluación`, async ({ page }) => {
    const errors = await openGame(page, `/?jefe=${id}&intro=0&relleno=todo&seed=${id}`);
    await expect.poll(async () => (await state(page)).boss?.intro).toBeDefined();
    await advance(page, curtainMs(id) + BOSS_UI.intro.enterMs + 100);
    await shot(page, `${id}-1-entrada`);
    await startFight(page);
    await playStep(page, SUCCESS);
    await playStep(page, SUCCESS);
    await shot(page, `${id}-2-pelea`);
    await playStep(page, FAILURE);
    expect(await pieces(page)).toBe(1);
    await advance(page, BOSS_UI.biteMs / 4);
    await shot(page, `${id}-3-mania`);
    expect(await missingImages(page), 'imágenes sin cargar').toBe(0);
    await advance(page, BOSS.durationMs);
    // La despedida no empieza hasta que se cierra el último microjuego.
    await expect.poll(() => microgame(page)).toBe(false);
    await advance(page, BOSS_UI.outro.lookMs + BOSS_UI.outro.enterMs + BOSS_UI.outro.talkMs);
    await expect.poll(async () => (await state(page)).phase).toBe('results');
    expect(errors).toEqual([]);
  });
}

test('habla con su voz y suena su música, que calla con el silencio y al acabar', async ({
  page,
}) => {
  type SoundWindow = { __pansin: { speech(): string[]; music(): string | null } };
  const heard = () =>
    page.evaluate(() => {
      const { speech, music } = (window as unknown as SoundWindow).__pansin;
      return { speech: speech(), music: music() };
    });
  const errors = await openGame(page, '/?jefe=pirata&intro=0&relleno=todo&seed=musica');
  await expect.poll(async () => (await state(page)).boss?.intro).toBeDefined();
  // Dos toques al altavoz: el gesto que pide el navegador, sin cambiar nada.
  await tap(page, MUTE_ICON);
  await tap(page, MUTE_ICON);
  expect((await heard()).speech).toEqual([]);
  await advance(page, curtainMs('pirata') + BOSS_UI.intro.enterMs + 100);
  await expect.poll(heard).toEqual({ speech: ['pirata/enter'], music: BOSS_MUSIC.pirata });

  await tap(page, MUTE_ICON);
  expect((await heard()).music).toBeNull();
  await tap(page, MUTE_ICON);
  expect((await heard()).music).toBe(BOSS_MUSIC.pirata);

  await startFight(page);
  await advance(page, BOSS.durationMs);
  await expect.poll(() => microgame(page)).toBe(false);
  await advance(page, BOSS_UI.outro.lookMs + BOSS_UI.outro.enterMs + 100);
  await expect.poll(async () => (await heard()).speech).toEqual(['pirata/enter', 'pirata/lost']);
  await advance(page, BOSS_UI.outro.talkMs);
  await expect.poll(async () => (await state(page)).phase).toBe('results');
  expect((await heard()).music).toBeNull();
  expect(errors).toEqual([]);
});
