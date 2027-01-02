import { expect, test, type Page } from '@playwright/test';
import { DUEL_MUSIC, SHOP_MUSIC } from '../../src/audio/music';
import type { InfiniteBotOptions, InfiniteGoal } from '../../src/dev/infiniteBot';
import { missingImages } from './harness';

/** El prototipo del modo infinito: la dimensión sin gravedad, jugada de verdad por el bot. */

test.use({ viewport: { width: 1280, height: 720 } });

interface Snapshot {
  phase: string;
  lap: number;
  timeMs: number;
  money: number;
  clog: number;
  toilet: number;
  fragments: number;
  bocatas: number;
  hand: string[];
  over: boolean;
  commander: string | null;
  commanderBroken: number;
  dread: number;
  awarding: boolean;
  forcing: boolean;
  served?: number;
  force: { owned: boolean; count: number; ready: boolean };
  panel: boolean;
  guide: { form: string; line: string | null; quarrel: boolean; chasing: boolean };
  customers: { patienceRatio: number }[];
}
type Win = {
  __pansin?: {
    game: { scene: { isActive(key: string): boolean } };
    infinite(): Snapshot | null;
    music(): string | null;
    playInfinite(goal: InfiniteGoal, options?: InfiniteBotOptions): Promise<Snapshot>;
  };
};

async function open(page: Page, query = 'directo'): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto(`/?infinito=${query}&seed=orbita`);
  await page.waitForFunction(() => (window as unknown as Win).__pansin?.infinite() != null);
  return errors;
}

const play = (page: Page, goal: InfiniteGoal, options: InfiniteBotOptions = {}) =>
  page.evaluate(
    ([where, extra]) => (window as unknown as Win).__pansin!.playInfinite(where, extra),
    [goal, options] as const,
  );
const microgameOpen = (page: Page) =>
  page.evaluate(() => (window as unknown as Win).__pansin!.game.scene.isActive('microgame'));
const music = (page: Page) => page.evaluate(() => (window as unknown as Win).__pansin!.music());
const shot = (page: Page, name: string) =>
  page.screenshot({ path: `tests/e2e/screenshots/infinito-${name}.png` });

test('primera partida: la bronca, el abrazo y el gas, que acaba siendo el botón', async ({
  page,
}) => {
  // Recorre la dimensión entera.
  test.slow();
  const errors = await open(page, '1');
  const start = await play(page, 'scolded');
  // Aún no ha empezado nada: ni carta, ni clientes, ni botón.
  expect(start).toMatchObject({ phase: 'service', panel: false, customers: [], hand: [] });
  await shot(page, '20-bronca');
  await play(page, 'hug', { extraMs: 1_000 });
  await shot(page, '21-abrazo');
  await play(page, 'misfire', { extraMs: 900 });
  await shot(page, '21b-gatillazo');
  await play(page, 'isOpen', { extraMs: 3_000 });
  await shot(page, '21c-esta-abierto');
  const mute = await play(page, 'puff', { extraMs: 100 });
  expect(mute.guide).toMatchObject({ form: 'puff', line: null });
  await shot(page, '22-gas-mudo');
  await play(page, 'gasSmells', { extraMs: 2_000 });
  await shot(page, '22b-gas-huele');
  await play(page, 'gasSpeaks', { extraMs: 700 });
  await shot(page, '23-gas-habla');
  const button = await play(page, 'gasButton', { extraMs: 1_200 });
  expect(button.guide.form).toBe('button');
  await shot(page, '24-gas-boton');
  await play(page, 'plunger', { extraMs: 900 });
  await shot(page, '25-desatascador');
  const lesson = await play(page, 'cardsLesson', { extraMs: 900 });
  // Lo último, y cuanto antes: con un bocata y un desatascador.
  expect(lesson).toMatchObject({ hand: [], fragments: 1 });
  expect(lesson.bocatas).toBeLessThanOrEqual(1);
  await shot(page, '25b-cartas');
  const choosing = await play(page, 'firstCard', { idle: true });
  expect(choosing.customers.length).toBeGreaterThan(0);
  await shot(page, '25c-primera-carta');
  await play(page, 'gasReady', { extraMs: 500 });
  await shot(page, '26-gas-listo');
  const away = await play(page, 'nextDimension');
  expect(away.lap).toBe(2);
  expect(away.guide.line).toBeNull();
  expect(await missingImages(page)).toBe(0);
  expect(errors).toEqual([]);
});

test('del primer cliente al tercer esbirro', async ({ page }) => {
  // Recorre la dimensión entera.
  test.slow();
  const errors = await open(page);
  await shot(page, '1-carta');
  await play(page, 'service', { idle: true, extraMs: 9_000 });
  await shot(page, '2-servicio');
  await play(page, 'minion', { extraMs: 1_200 });
  await shot(page, '3-esbirro');
  const state = await play(page, 'bossEnters');
  test.info().annotations.push({
    type: 'hasta el miniboss, sin fallar',
    description: `${Math.round(state.timeMs / 1000)} s y ${state.money} monedas`,
  });
  expect(state.fragments).toBe(3);
  expect(await missingImages(page)).toBe(0);
  expect(errors).toEqual([]);
});

test('el jefe sale de la oscuridad, el duelo empieza solo, y al vencerlo se compra una carta', async ({
  page,
}) => {
  // El duelo entero, con su final.
  test.slow();
  const errors = await open(page, 'jefe');
  // Sin un gesto, el navegador no deja sonar la música.
  await page.keyboard.press('Shift');
  await page.mouse.click(640, 700);
  await play(page, 'bossEnters', { extraMs: 2_700 });
  expect(await music(page)).toBeNull();
  await shot(page, '4-jefe-entra');
  // Sin tocar nada.
  await play(page, 'bossPlaying', { idle: true, extraMs: 300 });
  await shot(page, '5-jefe-a-oscuras');
  const untouched = await play(page, 'bossPlaying', { extraMs: 4_500 });
  expect(untouched.commanderBroken).toBe(0);
  expect(await music(page)).toBe(DUEL_MUSIC);
  await shot(page, '6-duelo');
  // Cada corte parado le consume el porro.
  const hurt = await play(page, 'bossHurt', { extraMs: 100 });
  expect(hurt.commanderBroken).toBeGreaterThanOrEqual(0.4);
  await shot(page, '6b-duelo-avanzado');
  await play(page, 'awarding', { extraMs: 500 });
  await shot(page, '6c-olla');
  const award = await play(page, 'awarding', { extraMs: 1_500 });
  expect(award.awarding).toBe(true);
  await shot(page, '6d-sello');
  const prize = await play(page, 'prize', { extraMs: 1_120 });
  expect(prize.force.owned).toBe(true);
  expect(await music(page)).toBe(SHOP_MUSIC);
  await shot(page, '7-premio');
  const state = await play(page, 'overtime');
  expect(state.phase).toBe('service');
  await shot(page, '7b-prorroga');
  expect(await missingImages(page)).toBe(0);
  expect(errors).toEqual([]);
});

test('con los tres desatascadores, el jefe acecha unos clientes antes de llegar', async ({
  page,
}) => {
  const errors = await open(page, 'acecho');
  const stalked = await play(page, 'stalked', { extraMs: 600 });
  expect(stalked).toMatchObject({ commander: null, fragments: 3, phase: 'service' });
  await shot(page, '4b-jefe-acecha');
  const state = await play(page, 'bossEnters');
  expect(state.phase).toBe('boss');
  expect(await missingImages(page)).toBe(0);
  expect(errors).toEqual([]);
});

test('la Fuerza hace un pedido ella sola, sin abrir ningún microjuego', async ({ page }) => {
  const errors = await open(page, 'fuerza');
  const ready = await play(page, 'forcing', { extraMs: 1_200 });
  expect(ready.force).toMatchObject({ owned: true, count: 0 });
  expect(await microgameOpen(page)).toBe(false);
  await shot(page, '27-fuerza');
  const before = ready.money;
  // Nadie toca nada, y el pedido se cobra.
  const after = await play(page, 'service', { idle: true, extraMs: 2_500 });
  expect(after.money).toBeGreaterThan(before);
  expect(await missingImages(page)).toBe(0);
  expect(errors).toEqual([]);
});

test('al perder el duelo, el jefe vuelve a por ti sin que haya que tocar nada', async ({
  page,
}) => {
  test.slow();
  const errors = await open(page, 'jefe');
  const before = await play(page, 'bossPlaying', { idle: true });
  const again = await play(page, 'bossAgain', { idle: true, extraMs: 600 });
  expect(again.clog).toBe(before.clog + 1);
  await shot(page, '5b-jefe-repite');
  const playing = await play(page, 'bossPlaying', { idle: true });
  expect(playing.phase).toBe('boss');
  expect(errors).toEqual([]);
});

test('en la primera partida, el foco sigue al primer harto y Ventosín explica el váter', async ({
  page,
}) => {
  test.slow();
  const errors = await open(page, '1');
  await play(page, 'gasButton', { extraMs: 1_200 });
  const chased = await play(page, 'chasing', { extraMs: 700 });
  expect(chased.guide.chasing).toBe(true);
  await shot(page, '24b-foco-harto');
  const pretending = await play(page, 'overflow', { extraMs: 600 });
  expect(pretending.guide.line).toBe('overflow');
  await shot(page, '24c-vater-de-mentira');
  const after = await play(page, 'service', { extraMs: 5_000 });
  expect(after.toilet).toBe(after.clog);
  expect(await missingImages(page)).toBe(0);
  expect(errors).toEqual([]);
});

test('el pedo lleva a otra dimensión en mitad de un microjuego', async ({ page }) => {
  const errors = await open(page, 'pedo');
  await play(page, 'playing', { extraMs: 900 });
  await shot(page, '8-pedo-listo');
  const flying = await play(page, 'jumping', { extraMs: 1_250 });
  await shot(page, '9-pedo');
  expect(await microgameOpen(page)).toBe(false);
  // Uno se queda siempre pegado.
  expect(flying.clog).toBe(1);
  const state = await play(page, 'nextDimension');
  expect(state.lap).toBe(2);
  expect(state.toilet).toBe(1);
  await shot(page, '10-otra-dimension');
  expect(await missingImages(page)).toBe(0);
  expect(errors).toEqual([]);
});

test('romper un fragmento tira de la cadena, y el último harto lo desborda', async ({ page }) => {
  const errors = await open(page, 'vater');
  const before = await play(page, 'service', { idle: true, extraMs: 6_000 });
  expect(before).toMatchObject({ clog: 4, toilet: 4, fragments: 2 });
  await shot(page, '12-vater-a-punto');
  // Se toca el propio váter.
  await page.mouse.click(1195, 620);
  const flushing = await play(page, 'service', { idle: true, extraMs: 500 });
  expect(flushing).toMatchObject({ clog: 0, fragments: 1 });
  await shot(page, '13-cadena');
  const after = await play(page, 'service', { idle: true, extraMs: 700 });
  expect(after.toilet).toBe(0);
  for (const { patienceRatio } of after.customers) expect(patienceRatio).toBeGreaterThan(0.85);
  await play(page, 'turdFlying', { idle: true, extraMs: 350 });
  await shot(page, '14-zurullo-volando');
  await play(page, 'flooding', { idle: true, extraMs: 900 });
  await shot(page, '15-desborde');
  expect(await missingImages(page)).toBe(0);
  expect(errors).toEqual([]);
});

test('quien no atiende a nadie los ve hartarse, irse y cerrar la tienda', async ({ page }) => {
  const errors = await open(page);
  await play(page, 'service', { idle: true, extraMs: 9_000 });
  await shot(page, '11a-sin-atender');
  const state = await play(page, 'over', { idle: true });
  expect(state.clog).toBe(5);
  expect(state.toilet).toBe(5);
  await shot(page, '11-final');
  await page.waitForTimeout(1_200);
  // «Otra vez».
  await page.mouse.click(480, 605);
  await expect
    .poll(() => page.evaluate(() => (window as unknown as Win).__pansin!.infinite()?.phase))
    .toBe('entryCard');
  expect(errors).toEqual([]);
});

test('con cuatro cartas en una dimensión avanzada, actúan sin romper nada', async ({ page }) => {
  const errors = await open(page, 'directo&cartas=mano,ojo,buche,salpicadura&dimension=3');
  const start = await play(page, 'service', { idle: true });
  expect(start.lap).toBe(3);
  expect(start.hand).toEqual(expect.arrayContaining(['ojo']));
  await shot(page, '16-cartas');
  // Sin atender a nadie, el buche y la salpicadura tienen trabajo de sobra.
  await play(page, 'turdFlying', { idle: true, extraMs: 2_600 });
  await shot(page, '17-salpicadura');
  await play(page, 'over', { idle: true });
  expect(await missingImages(page)).toBe(0);
  expect(errors).toEqual([]);
});
