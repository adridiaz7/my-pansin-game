import { existsSync, readdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { MICROGAME, TEMPO } from '../../src/config';
import { INCIDENT_IDS } from '../../src/core/incidents';
import { RECIPES, type ProductId, type RecipeStep } from '../../src/core/recipes';
import {
  expectClean,
  listMicrogames,
  openGame,
  openMicrogame,
  pixelsOutside,
  play,
} from './harness';

/**
 * Test de contrato (ESPECIFICACIONES §10.3). Recorre solo las carpetas de src/microgames: un microjuego
 * nuevo queda cubierto sin tocar este archivo.
 */
const ids = readdirSync('src/microgames', { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && existsSync(`src/microgames/${entry.name}/index.ts`))
  .map((entry) => entry.name);

const STEPS = [...new Set(Object.values(RECIPES).flat())];
const productsWith = (step: RecipeStep) =>
  (Object.keys(RECIPES) as ProductId[]).filter((product) => RECIPES[product].includes(step));

/**
 * Lo que un paso aún no sabe preparar. La tienda no ofrece esos productos mientras tanto. Al ampliarlo,
 * se borra de aquí.
 */
const PENDING: Partial<Record<RecipeStep, readonly ProductId[]>> = {};

const DIFFICULTIES = [1, 2, 3] as const;
const SEEDS = ['a', 'b', 'c'];
/** Una zona por semilla: hay que caber en las tres. Con el jefe solo salen pasos, no imprevistos. */
const zonesOf = (kind: string) => ['normal', 'rush', kind === 'step' ? 'boss' : 'normal'] as const;
/** Un fotograma de más, por el redondeo. */
const FRAME_MS = 17;

const shot = (page: Page, name: string) =>
  page.screenshot({ path: `tests/e2e/screenshots/microjuego-${name}.png` });

/** Con qué se prueba cada uno: un paso, con sus productos; un imprevisto, sin ninguno. */
const orders = ({ products }: { products: readonly ProductId[] }) =>
  (products.length > 0 ? products : [undefined]).map((product) => ({
    label: product ?? 'imprevisto',
    ...(product && { product }),
  }));

test.use({ viewport: { width: 1280, height: 720 } });

test('cada carpeta de microjuego está registrada con su nombre, y cumple los mínimos', async ({
  page,
}) => {
  const errors = await openGame(page);
  const list = await listMicrogames(page);
  expect(list.map((item) => item.id).sort()).toEqual([...ids].sort());
  for (const { kind, id, instruction, variants, products } of list) {
    expect(variants, `variantes de ${id}`).toBeGreaterThanOrEqual(2);
    if (kind === 'step') {
      expect(products.length, `productos de ${id}`).toBeGreaterThanOrEqual(1);
    }
    expect(instruction.split(/\s+/).length, `palabras de ${id}`).toBeLessThanOrEqual(3);
  }
  expect(errors).toEqual([]);
});

test('los microjuegos de las recetas declaran justo los productos que llevan ese paso', async ({
  page,
}) => {
  await openGame(page);
  const list = await listMicrogames(page);
  for (const step of STEPS) {
    // Los que aún no existen los reclama el test siguiente.
    const microgame = list.find(({ id }) => id === step);
    if (microgame) {
      const declared = [...microgame.products, ...(PENDING[step] ?? [])];
      expect(declared.sort(), step).toEqual(productsWith(step).sort());
    }
  }
});

test('los imprevistos del core son justo los microjuegos de ese tipo', async ({ page }) => {
  await openGame(page);
  const list = await listMicrogames(page);
  const incidents = list.filter(({ kind }) => kind === 'incident').map(({ id }) => id);
  expect(incidents.sort()).toEqual([...INCIDENT_IDS].sort());
});

// Sin todos, la tienda no podría preparar todos los productos.
test('todos los pasos de las recetas tienen su microjuego', () => {
  expect(ids).toEqual(expect.arrayContaining(STEPS));
});

for (const id of ids) {
  // El nivel 3 no se acelera (`microgameLauncher`).
  for (const difficulty of [1, 2] as const) {
    test(`${id}, dificultad ${difficulty}: el bot también gana con el ritmo al máximo`, async ({
      page,
    }) => {
      const errors = await openGame(page);
      const microgame = (await listMicrogames(page)).find((item) => item.id === id)!;
      for (const order of orders(microgame)) {
        for (let variant = 0; variant < microgame.variants; variant++) {
          for (const seed of SEEDS) {
            const options = { id, ...order, difficulty, seed, variant, speed: TEMPO.maxSpeed };
            await openMicrogame(page, options);
            const { result } = await play(page, { bot: true });
            const label = `${order.label}, variante ${variant}, semilla ${seed}`;
            expect.soft(result, label).toMatchObject({ success: true });
            await expectClean(page);
          }
        }
      }
      expect(errors).toEqual([]);
    });
  }

  for (const difficulty of DIFFICULTIES) {
    test.describe(`${id}, dificultad ${difficulty}`, () => {
      test('sin tocar nada se pierde por tiempo, sin salirse de su zona y sin dejar restos', async ({
        page,
      }) => {
        const errors = await openGame(page);
        const microgame = (await listMicrogames(page)).find((item) => item.id === id)!;
        const products = orders(microgame);
        const zones = zonesOf(microgame.kind);
        const cases = products.flatMap((order) => SEEDS.map((seed, i) => ({ order, seed, i })));
        for (const { order, seed, i } of cases) {
          await openMicrogame(page, { id, ...order, difficulty, seed, zone: zones[i]! });
          if (i === 0) await shot(page, `${id}-${difficulty}-${order.label}-inicio`);
          expect(await pixelsOutside(page), 'píxeles fuera al empezar').toBe(0);
          const { durationMs } = await play(page, { bot: false, untilMs: 0 });
          await play(page, { bot: false, untilMs: durationMs / 2 });
          expect(await pixelsOutside(page), 'píxeles fuera a la mitad').toBe(0);

          const end = await play(page, { bot: false });
          expect(end.result).toMatchObject({ success: false });
          expect(end.playedMs).toBeLessThanOrEqual(durationMs + MICROGAME.overtimeMs);
          if (i === 0) await shot(page, `${id}-${difficulty}-${order.label}-fallo`);
          expect(await pixelsOutside(page), 'píxeles fuera al acabar').toBe(0);
          await expectClean(page);
        }
        expect(errors).toEqual([]);
      });

      test('el bot gana con todos los productos y variantes, y siempre igual con la misma semilla', async ({
        page,
      }) => {
        // Son muchas partidas seguidas: con varias ventanas a la vez no caben en el tiempo normal.
        test.slow();
        const errors = await openGame(page);
        const microgame = (await listMicrogames(page)).find((item) => item.id === id)!;
        const { variants } = microgame;
        const products = orders(microgame);
        const cases = products.flatMap((order) =>
          Array.from({ length: variants }, (_, variant) => ({ order, variant })),
        );
        for (const { order, variant } of cases) {
          for (const seed of SEEDS) {
            const options = { id, ...order, difficulty, seed, variant };
            await openMicrogame(page, options);
            const first = await play(page, { bot: true });
            expect(
              first.result,
              `${order.label}, variante ${variant}, semilla ${seed}`,
            ).toMatchObject({
              success: true,
            });
            expect(first.playedMs).toBeLessThanOrEqual(first.durationMs + FRAME_MS);
            if (seed === SEEDS[0]) {
              await shot(page, `${id}-${difficulty}-${order.label}-acierto-${variant}`);
              expect(await pixelsOutside(page), 'píxeles fuera al acertar').toBe(0);
            }
            await expectClean(page);

            await openMicrogame(page, options);
            expect(await play(page, { bot: true }), 'repetición').toEqual(first);
            await expectClean(page);
            if (microgame.kind !== 'step' || seed !== SEEDS[0]) continue;
            await openMicrogame(page, { ...options, zone: 'boss' });
            expect((await play(page, { bot: true })).result, 'con el jefe').toMatchObject({
              success: true,
            });
            await expectClean(page);
          }
        }
        expect(errors).toEqual([]);
      });
    });
  }
}
