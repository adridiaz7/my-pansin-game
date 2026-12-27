import { expect, test, type Page } from '@playwright/test';
import { ANOCHE, ENTRADA, BOSS_UI } from '../../src/config';
import { es } from '../../src/i18n/es';
import type { ShopScene } from '../../src/scenes/ShopScene';
import { openGame, openMicrogame, play } from './harness';

/** Quién habla y cuándo. No se puede oír: se mira la lista de lo que se le pide al reproductor. */
type VoiceWindow = Window & {
  __pansin: {
    shop(): ReturnType<ShopScene['snapshot']>;
    story(): { id: string } | null;
    speech(): string[];
    sounds(): string[];
    advance(ms: number): void;
  };
};
const read = <T>(page: Page, get: (game: VoiceWindow['__pansin']) => T) =>
  page.evaluate(`(${get.toString()})(window.__pansin)`) as Promise<T>;
const speech = (page: Page) => read(page, (game) => game.speech());
const advance = (page: Page, ms: number) =>
  page.evaluate((time) => (window as unknown as VoiceWindow).__pansin.advance(time), ms);
const shot = async (page: Page, name: string) => {
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
  await page.screenshot({ path: `tests/e2e/screenshots/voces-${name}.png` });
};
test.use({ viewport: { width: 960, height: 540 } });

test('el cliente pide al llegar, y Pansin grita con los sucesos', async ({ page }) => {
  const errors = await openGame(page, '/?intro=0&suceso=pedo&relleno=todo&client=abuela&seed=voz');
  await page.mouse.click(700, 500);
  await advance(page, 5_000);
  await expect.poll(() => speech(page)).toContain('pansin/alterado/¡AGÁRRATE!');
  await advance(page, 3_000);
  await expect
    .poll(async () => (await speech(page)).filter((key) => key.startsWith('abuela/tranquilo/')))
    .toHaveLength(1);
  // Nadie le atiende: se queja y se va.
  await advance(page, 60_000);
  const said = await speech(page);
  expect(said.some((key) => key.startsWith('abuela/enfadado/'))).toBe(true);
  expect(errors).toEqual([]);
});

test('el primer jefe: se cierra, pasa un momento y Pansin echa a alguien en falta', async ({
  page,
}) => {
  const errors = await openGame(page, '/?duracion=1&relleno=todo&jefe=alcalde&seed=falta');
  expect((await speech(page)).length).toBeLessThanOrEqual(1);
  await page.mouse.click(480, 270);
  const stage = () => read(page, (game) => game.shop().boss?.intro);
  await advance(page, 300);
  await expect.poll(stage).toBe('closed');
  expect(await speech(page)).not.toContain(`pansin/tranquilo/${es.boss.missing}`);
  await advance(page, BOSS_UI.intro.closedMs);
  await expect.poll(stage).toBe('missing');
  await expect.poll(() => speech(page)).toContain(`pansin/tranquilo/${es.boss.missing}`);
  await advance(page, 500);
  await shot(page, 'falta-alguien');
  await advance(page, BOSS_UI.intro.missingMs);
  await expect.poll(stage).not.toBe('missing');
  expect(errors).toEqual([]);
});

test('en la historia, Pansin dice lo que se lee; en «Anoche», la pelea y ella', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?historia=1&relleno=todo&seed=voces');
  await page.waitForFunction(() => (window as unknown as VoiceWindow).__pansin?.story());
  const step = () => read(page, (game) => game.story()?.id);
  await expect.poll(step).toBe('toca');
  // El primer toque se ignora un momento, y la escena se entera del tiempo en el fotograma siguiente.
  await expect
    .poll(async () => {
      if ((await step()) === 'toca') await page.mouse.click(480, 270);
      return step();
    })
    .toBe('anoche');
  await advance(page, ANOCHE.at.shout + 300);
  await expect.poll(() => read(page, (game) => game.sounds())).toContain('intro.pansiiin');
  expect(await read(page, (game) => game.sounds())).toContain('intro.pelea');
  await shot(page, 'pelea');
  await advance(page, ANOCHE.at.end);
  await expect.poll(step).toBe('entrada');
  await advance(page, ENTRADA.at.end);
  // La entrada acaba sola: un toque aquí ya pasaría la frase.
  await expect.poll(step).toBe('bano-mira');
  await expect.poll(() => speech(page)).toContain(`pansin/tranquilo/${es.story.busy}`);
  expect(errors).toEqual([]);
});

test('el café suena mientras cae', async ({ page }) => {
  const errors = await openGame(page, '/?relleno=todo&seed=cafe');
  await page.mouse.click(480, 270);
  await openMicrogame(page, {
    id: 'servir',
    product: 'cafe',
    difficulty: 1,
    variant: 0,
    seed: 'cafe',
  });
  expect(await play(page, { bot: true })).toMatchObject({
    result: { success: true },
  });
  const heard = await read(page, (game) => game.sounds());
  expect(heard.filter((name) => name === 'llenar')).toHaveLength(1);
  expect(errors).toEqual([]);
});
