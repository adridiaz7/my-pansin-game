import { existsSync, readdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { MICROGAME } from '../../src/config';
import { PRODUCT_IDS, RECIPES, type RecipeStep } from '../../src/core/recipes';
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
  PRODUCT_IDS.filter((product) => RECIPES[product].includes(step));

const DIFFICULTIES = [1, 2, 3] as const;
const SEEDS = ['a', 'b', 'c'];
/** Un fotograma de más, por el redondeo. */
const FRAME_MS = 17;

const shot = (page: Page, name: string) =>
  page.screenshot({ path: `tests/e2e/screenshots/microjuego-${name}.png` });

test.use({ viewport: { width: 1280, height: 720 } });

test('cada carpeta de microjuego está registrada con su nombre, y cumple los mínimos', async ({
  page,
}) => {
  const errors = await openGame(page);
  const list = await listMicrogames(page);
  expect(list.map((item) => item.id).sort()).toEqual([...ids].sort());
  for (const { id, instruction, variants, products } of list) {
    expect(variants, `variantes de ${id}`).toBeGreaterThanOrEqual(2);
    expect(products.length, `productos de ${id}`).toBeGreaterThanOrEqual(1);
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
      expect([...microgame.products].sort(), step).toEqual(productsWith(step).sort());
    }
  }
});

// Se activa cuando estén los 4 microjuegos (T1.9 del PLAN): sin ellos, la tienda no puede preparar todo.
test.fixme('todos los pasos de las recetas tienen su microjuego', () => {
  expect(ids).toEqual(expect.arrayContaining(STEPS));
});

for (const id of ids) {
  for (const difficulty of DIFFICULTIES) {
    test.describe(`${id}, dificultad ${difficulty}`, () => {
      test('sin tocar nada se pierde por tiempo, sin salirse de su zona y sin dejar restos', async ({
        page,
      }) => {
        const errors = await openGame(page);
        const { products } = (await listMicrogames(page)).find((item) => item.id === id)!;
        const cases = products.flatMap((product) => SEEDS.map((seed, i) => ({ product, seed, i })));
        for (const { product, seed, i } of cases) {
          await openMicrogame(page, { id, product, difficulty, seed, rush: i === 1 });
          if (i === 0) await shot(page, `${id}-${difficulty}-${product}-inicio`);
          expect(await pixelsOutside(page), 'píxeles fuera al empezar').toBe(0);
          const { durationMs } = await play(page, { bot: false, untilMs: 0 });
          await play(page, { bot: false, untilMs: durationMs / 2 });
          expect(await pixelsOutside(page), 'píxeles fuera a la mitad').toBe(0);

          const end = await play(page, { bot: false });
          expect(end.result).toMatchObject({ success: false });
          expect(end.playedMs).toBeLessThanOrEqual(durationMs + MICROGAME.overtimeMs);
          if (i === 0) await shot(page, `${id}-${difficulty}-${product}-fallo`);
          expect(await pixelsOutside(page), 'píxeles fuera al acabar').toBe(0);
          await expectClean(page);
        }
        expect(errors).toEqual([]);
      });

      test('el bot gana con todos los productos y variantes, y siempre igual con la misma semilla', async ({
        page,
      }) => {
        const errors = await openGame(page);
        const { variants, products } = (await listMicrogames(page)).find((item) => item.id === id)!;
        const cases = products.flatMap((product) =>
          Array.from({ length: variants }, (_, variant) => ({ product, variant })),
        );
        for (const { product, variant } of cases) {
          for (const seed of SEEDS) {
            const options = { id, product, difficulty, seed, variant };
            await openMicrogame(page, options);
            const first = await play(page, { bot: true });
            expect(first.result, `${product}, variante ${variant}, semilla ${seed}`).toMatchObject({
              success: true,
            });
            expect(first.playedMs).toBeLessThanOrEqual(first.durationMs + FRAME_MS);
            if (seed === SEEDS[0]) {
              await shot(page, `${id}-${difficulty}-${product}-acierto-${variant}`);
              expect(await pixelsOutside(page), 'píxeles fuera al acertar').toBe(0);
            }
            await expectClean(page);

            await openMicrogame(page, options);
            expect(await play(page, { bot: true }), 'repetición').toEqual(first);
            await expectClean(page);
          }
        }
        expect(errors).toEqual([]);
      });
    });
  }
}
