import { expect, test, type Page } from '@playwright/test';
import { DAY_UI, ENDING } from '../../src/config';
import { es } from '../../src/i18n/es';
import type { ShopScene } from '../../src/scenes/ShopScene';
import type { StoryScene } from '../../src/scenes/StoryScene';
import { resultButtons } from '../../src/ui/day/panelLayout';
import { endingEndMs } from '../../src/ui/story/ending';
import { missingImages } from './harness';

/** Los tres finales (GDD §2.1): la calle, la viñeta y el resumen. */
type Win = Window & {
  __pansin: {
    clock: { pause(reason: string): void };
    game: { scene: { getScene(key: string): { children: { list: { text?: string }[] } } } };
    shop(): ReturnType<ShopScene['snapshot']>;
    story(): (ReturnType<StoryScene['snapshot']> & { ms?: number }) | null;
    advance(ms: number): void;
    sounds(): string[];
  };
};

const story = (page: Page) => page.evaluate(() => (window as unknown as Win).__pansin.story());
const phase = (page: Page) => page.evaluate(() => (window as unknown as Win).__pansin.shop().phase);
const stepId = async (page: Page) => (await story(page))?.id ?? null;
const frames = (page: Page) =>
  page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );

async function advance(page: Page, ms: number) {
  await page.evaluate((time) => (window as unknown as Win).__pansin.advance(time), ms);
  await frames(page);
}

async function tap(page: Page, x: number, y: number) {
  const canvas = page.locator('canvas');
  const box = (await canvas.boundingBox())!;
  const width = (await canvas.evaluate((el: HTMLCanvasElement) => el.width)) / 2;
  const zoom = box.width / width;
  await page.mouse.click(box.x + (x + (width - 960) / 2) * zoom, box.y + y * zoom);
  await frames(page);
}

const { at, full, partial, failed } = ENDING;
const COMMON = { cartel: 1200, saco: at.cramp + 400, cuenta: at.verdict - 700 };
const CASES = {
  completo: {
    ending: 'full',
    moments: {
      ...COMMON,
      veredicto: at.verdict + 700,
      huida: full.flee + 400,
      hombros: full.dropped - 400,
      grito: full.shout + 600,
      voy: full.yes + 600,
      sale: full.out + 1300,
    },
  },
  parcial: {
    ending: 'partial',
    moments: { ...COMMON, caja: partial.box - 200, sale: partial.out + 1300 },
  },
  fallido: {
    ending: 'failed',
    moments: { ...COMMON, veredicto: at.verdict + 700, lluvia: failed.out + 1300 },
  },
} as const;

for (const [name, { ending, moments }] of Object.entries(CASES)) {
  test(`final ${name}: la calle, la viñeta y el resumen`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await page.goto(`/?final=${name}`);
    await expect.poll(() => page.evaluate(() => '__pansin' in window)).toBe(true);
    await expect.poll(() => stepId(page)).toBe(`final-${ending}`);
    for (const [moment, ms] of Object.entries(moments)) {
      const now = (await story(page))!.ms!;
      await advance(page, Math.max(0, ms - now));
      await page.screenshot({ path: `tests/e2e/screenshots/final-${name}-${moment}.png` });
    }
    expect(await missingImages(page)).toBe(0);
    await advance(page, ENDING[ending].end - (await story(page))!.ms! + 50);
    for (let i = 1; i <= es.finale[ending].lines.length; i++) {
      await expect.poll(() => stepId(page)).toBe(`final-${ending}-${i}`);
      await advance(page, 900);
      await page.screenshot({ path: `tests/e2e/screenshots/final-${name}-vineta-${i}.png` });
      await tap(page, 480, 300);
    }
    await expect.poll(() => phase(page)).toBe('weekOver');
    const texts = await page.evaluate(() =>
      (window as unknown as Win).__pansin.game.scene
        .getScene('shop')
        .children.list.map(({ text }) => text),
    );
    expect(texts).toContain(es.day.endings[ending].title);
    await page.screenshot({ path: `tests/e2e/screenshots/final-${name}-resumen.png` });
    expect(errors).toEqual([]);
  });
}

test('saltar la calle lleva a la viñeta, y saltar la viñeta, al resumen', async ({ page }) => {
  await page.goto('/?final=parcial');
  await expect.poll(() => page.evaluate(() => '__pansin' in window)).toBe(true);
  await expect.poll(() => stepId(page)).toBe('final-partial');
  await tap(page, 900, 64);
  await expect.poll(() => stepId(page)).toBe('final-partial-1');
  await tap(page, 900, 64);
  await expect.poll(() => phase(page)).toBe('weekOver');
});

test('del resumen del día 7, jefe incluido, se pasa a «Siete noches después» desde el principio', async ({
  page,
}) => {
  test.slow();
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?dia=7&duracion=1&bote=3000&jefe=alcalde&relleno=todo&seed=ultimo');
  await expect.poll(() => phase(page).catch(() => null)).toBe('intro');
  await page.evaluate(() =>
    (window as unknown as { __pansin: { playDay(): Promise<void> } }).__pansin.playDay(),
  );
  await expect.poll(() => phase(page)).toBe('results');
  await advance(page, DAY_UI.pressGuardMs + 100);
  const { next } = resultButtons(true);
  // Con doble toque, como quien viene con prisa.
  await tap(page, next.x + next.width / 2, next.y + next.height / 2);
  await tap(page, next.x + next.width / 2, next.y + next.height / 2);
  await expect.poll(() => stepId(page)).toBe('final-full');
  await advance(page, 1200);
  await page.screenshot({ path: 'tests/e2e/screenshots/final-desde-el-dia-7.png' });
  expect(await stepId(page)).toBe('final-full');
  await advance(page, endingEndMs('full'));
  await expect.poll(() => stepId(page)).toBe('final-full-1');
  expect(errors).toEqual([]);
});
