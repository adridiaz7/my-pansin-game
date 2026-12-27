import { expect, test, type Page } from '@playwright/test';
import { ANOCHE, ENTRADA, MENU, PORTAZO } from '../../src/config';
import type { ShopScene } from '../../src/scenes/ShopScene';
import type { StoryScene } from '../../src/scenes/StoryScene';
import { signRects } from '../../src/ui/menu/menuLayout';
import { SKIP_BUTTON } from '../../src/ui/story/storyLayout';
import { missingImages } from './harness';
import { advance, ANYWHERE, expectPhase, frames, reachMenu, tap } from './menuHarness';

/** La entrada a la tienda (PLAN, T1B.39): del título hasta Pansin, andando. */
type Win = Window & {
  __pansin: {
    clock: { pause(reason: string): void; resume(reason: string): void };
    shop(): ReturnType<ShopScene['snapshot']>;
    story(): (ReturnType<StoryScene['snapshot']> & { ms?: number }) | null;
    sounds(): string[];
  };
};

const { at, walks } = ENTRADA;
const MOMENTS = {
  '01-calle': 60,
  '02-andando': 1700,
  '03-puerta': at.door + 200,
  '04-luz': at.enter + 200,
  '05-dentro': at.enter + 900,
  '06-izquierda': at.lookLeft + 1200,
  '07-derecha': at.lookRight + 1500,
  '08-hacia-el-bano': walks.toBathroom.from + 1500,
  '09-ante-la-puerta': at.open - 100,
  '10-abre': at.bathroom + 200,
  '11-pansin': at.bathroom + 1000,
  '12-fin': at.end - 150,
};

const slam = PORTAZO.at;
const SLAM = {
  '1-se-viene': 150,
  '2-golpe': slam.slam + 160,
  '3-cisterna': 1300,
  '4-tropiezo': 2650,
  '5-abre': slam.open + 130,
  '6-sale': slam.out + 500,
  '7-retrocede': slam.out + 1000,
  '8-llega': slam.arrive + 150,
};

const story = (page: Page) => page.evaluate(() => (window as unknown as Win).__pansin.story());
const stepId = async (page: Page) => (await story(page))?.id ?? null;
const hold = (page: Page, paused: boolean) =>
  page.evaluate((stop) => {
    const { clock } = (window as unknown as Win).__pansin;
    if (stop) clock.pause('captura');
    else clock.resume('captura');
  }, paused);
const shot = async (page: Page, name: string) => {
  await frames(page);
  await page.screenshot({ path: `tests/e2e/screenshots/entrada-${name}.png` });
};

async function open(page: Page, url: string) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto(url);
  await expect.poll(() => page.evaluate(() => '__pansin' in window)).toBe(true);
  return errors;
}

for (const width of [960, 1200]) {
  test.describe(`a ${width} de ancho`, () => {
    test.use({ viewport: { width, height: 540 } });

    test('desde el título hasta Pansin, en una sola toma', async ({ page }) => {
      test.slow();
      const errors = await open(page, '/?menu=1&seed=entrada');
      const suffix = width === 960 ? '' : '-ancho';
      await reachMenu(page);
      await tap(page, signRects(2)[0]!);
      await expectPhase(page, 'dawn');
      await advance(page, MENU.dawnMs + MENU.fadeMs - 350);
      await shot(page, `00-se-va-el-titulo${suffix}`);
      await advance(page, 400);
      await expect.poll(() => stepId(page)).toBe('entrada');
      for (const [name, ms] of Object.entries(MOMENTS)) {
        await advance(page, Math.max(0, ms - ((await story(page))?.ms ?? 0)));
        // El reloj, parado mientras se mira.
        await hold(page, true);
        expect(await stepId(page)).toBe('entrada');
        expect(await missingImages(page)).toBe(0);
        await shot(page, name + suffix);
        await hold(page, false);
      }
      await advance(page, 400);
      await expect.poll(() => stepId(page)).toBe('bano-mira');
      await advance(page, 900);
      await shot(page, `13-ocupado${suffix}`);
      const heard = await page.evaluate(() => (window as unknown as Win).__pansin.sounds());
      expect(heard).toEqual(
        expect.arrayContaining(['intro.paso', 'intro.campanilla', 'intro.pedo', 'puertaBano']),
      );
      // Un toque lo despide de un portazo, y la historia sigue sola.
      await tap(page, ANYWHERE);
      await expect.poll(() => stepId(page)).toBe('portazo');
      for (const [name, ms] of Object.entries(SLAM)) {
        await advance(page, Math.max(0, ms - ((await story(page))?.ms ?? 0)));
        await hold(page, true);
        expect(await stepId(page)).toBe('portazo');
        expect(await missingImages(page)).toBe(0);
        await shot(page, `portazo-${name}${suffix}`);
        await hold(page, false);
      }
      await expect.poll(() => stepId(page)).toBe('mostrador');
      await advance(page, 400);
      await shot(page, `portazo-9-mostrador${suffix}`);
      expect(errors).toEqual([]);
    });
  });
}

test('saltarla lleva a Pansin; saltar otra vez, al día', async ({ page }) => {
  const errors = await open(page, '/?seed=entrada');
  await expect.poll(() => stepId(page)).toBe('toca');
  await advance(page, 500);
  await tap(page, ANYWHERE);
  await expect.poll(() => stepId(page)).toBe('anoche');
  await advance(page, ANOCHE.at.end);
  await expect.poll(() => stepId(page)).toBe('entrada');
  await tap(page, ANYWHERE);
  expect(await stepId(page)).toBe('entrada');
  await tap(page, SKIP_BUTTON);
  await expect.poll(() => stepId(page)).toBe('bano-mira');
  await tap(page, SKIP_BUTTON);
  await expect
    .poll(() => page.evaluate(() => (window as unknown as Win).__pansin.shop().phase))
    .toBe('intro');
  expect(errors).toEqual([]);
});
