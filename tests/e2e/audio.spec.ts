import { expect, test, type Page } from '@playwright/test';
import { AUDIO, DAY_UI } from '../../src/config';
import type { ShopScene } from '../../src/scenes/ShopScene';
import { MUTE_ICON } from '../../src/ui/sound/muteLayout';
import { openGame, openMicrogame, play } from './harness';
import { SKIP_BUTTON } from '../../src/ui/story/storyLayout';

/**
 * Qué se le pide sonar y cuándo, con el ratón y el dedo de verdad. No se puede oír: se mira la lista
 * de lo que llega al reproductor.
 */
type AudioWindow = Window & {
  __pansin: {
    game: { scene: { isActive(key: string): boolean; getScene(key: string): { phase: string } } };
    shop(): ReturnType<ShopScene['snapshot']>;
    story(): { id: string } | null;
    sounds(): string[];
    advance(ms: number): void;
  };
};

const sounds = (page: Page) =>
  page.evaluate(() => (window as unknown as AudioWindow).__pansin.sounds());
const phase = (page: Page) =>
  page.evaluate(() => (window as unknown as AudioWindow).__pansin.shop().phase);
const advance = (page: Page, ms: number) =>
  page.evaluate((time) => (window as unknown as AudioWindow).__pansin.advance(time), ms);

/** Toca un punto de la zona segura, esté donde esté el lienzo. */
async function tap(page: Page, x: number, y: number) {
  const canvas = page.locator('canvas');
  const box = (await canvas.boundingBox())!;
  const width = (await canvas.evaluate((el: HTMLCanvasElement) => el.width)) / 2;
  const zoom = box.width / width;
  const point = [box.x + (x + (width - 960) / 2) * zoom, box.y + y * zoom] as const;
  if (await page.evaluate(() => matchMedia('(pointer: coarse)').matches)) {
    await page.touchscreen.tap(...point);
  } else {
    await page.mouse.click(...point);
  }
}

const tapMute = (page: Page) => tap(page, MUTE_ICON.x, MUTE_ICON.y);

async function shot(page: Page, name: string) {
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
  await page.screenshot({ path: `tests/e2e/screenshots/audio-${name}.png` });
}

test('suenan el botón, el cliente que llega, el acierto y las monedas', async ({ page }) => {
  const errors = await openGame(page, '/?relleno=todo&client=abuela&seed=audio');
  expect(await sounds(page)).toEqual([]);

  await tap(page, 480, 270);
  await expect.poll(() => phase(page)).toBe('service');
  await advance(page, 4000);
  await expect.poll(() => sounds(page)).toContain('campanilla');
  expect(await sounds(page)).toContain('tocarBoton');

  // El pedido entero con los sustitutos: se toca el cliente y «ACERTAR» en cada paso.
  await expect
    .poll(
      async () => {
        const playing = await page.evaluate(() => {
          const { game } = (window as unknown as AudioWindow).__pansin;
          return game.scene.isActive('microgame')
            ? game.scene.getScene('microgame').phase
            : 'closed';
        });
        if (playing === 'closed') await tap(page, 160, 70);
        if (playing === 'playing') await tap(page, 320, 330);
        await advance(page, 300);
        return sounds(page);
      },
      { timeout: 20_000 },
    )
    .toEqual(expect.arrayContaining(['acierto', 'clienteContento', 'moneda']));
  expect(errors).toEqual([]);
});

test('el botón silencia sin tocar el juego, se recuerda y no toca la partida', async ({ page }) => {
  const errors = await openGame(page);
  await shot(page, 'sonando');

  await tapMute(page);
  // El toque no llega a la tienda: el día sigue sin abrir.
  await page.waitForTimeout(300);
  expect(await phase(page)).toBe('intro');
  const stored = () =>
    page.evaluate(() => [
      localStorage.getItem('pansin.audio.muted'),
      localStorage.getItem('pansin.save'),
    ]);
  expect(await stored()).toEqual(['1', null]);
  await shot(page, 'silencio');

  await tap(page, 480, 270);
  await expect.poll(() => phase(page)).toBe('service');
  await advance(page, 4000);
  expect(await sounds(page)).toEqual([]);

  await page.reload();
  await page.waitForFunction(() =>
    (window as unknown as Partial<AudioWindow>).__pansin?.game.scene.isActive('soundButton'),
  );
  await tap(page, 480, 270);
  await expect.poll(() => phase(page)).toBe('service');
  expect(await sounds(page)).toEqual([]);

  // Al quitar el silencio se oye enseguida que ha vuelto.
  await tapMute(page);
  await expect.poll(() => sounds(page)).toEqual(['tocarBoton']);
  expect(await stored()).toEqual([null, null]);
  expect(errors).toEqual([]);
});

test('los sonidos de un microjuego llegan al reproductor', async ({ page }) => {
  const errors = await openGame(page, '/?intro=0');
  // Dos toques en el botón: un gesto que no cambia nada.
  await tapMute(page);
  await tapMute(page);
  await openMicrogame(page, {
    id: 'servir',
    product: 'cafe',
    difficulty: 1,
    seed: 'audio',
  });
  expect((await play(page, { bot: true })).result?.success).toBe(true);
  expect(await sounds(page)).toEqual(expect.arrayContaining(['llenar', 'listo-1', 'acierto']));
  expect(errors).toEqual([]);
});

test('las onomatopeyas de la historia suenan al aparecer', async ({ page }) => {
  await page.goto('/?seed=audio');
  const step = () =>
    page.evaluate(() => (window as unknown as Partial<AudioWindow>).__pansin?.story()?.id);
  await expect.poll(step).toBe('toca');
  await expect
    .poll(async () => {
      if ((await step()) === 'toca') await tap(page, 480, 270);
      return step();
    })
    .toBe('anoche');
  // La escena de entrada va antes: su SALTAR lleva a la entrada a la tienda.
  await expect
    .poll(async () => {
      if ((await step()) === 'anoche') {
        await tap(
          page,
          SKIP_BUTTON.x + SKIP_BUTTON.width / 2,
          SKIP_BUTTON.y + SKIP_BUTTON.height / 2,
        );
      }
      return step();
    })
    .toBe('entrada');
  await expect.poll(() => sounds(page)).toContain('intro.paso');
});

test.describe('en un móvil apaisado', () => {
  test.use({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });

  test('el botón se ve y responde al dedo', async ({ page }) => {
    const errors = await openGame(page, '/?relleno=todo&client=abuela&seed=audio');
    await tapMute(page);
    await expect
      .poll(() => page.evaluate(() => localStorage.getItem('pansin.audio.muted')))
      .toBe('1');
    await tapMute(page);
    await expect.poll(() => sounds(page)).toEqual(['tocarBoton']);
    await tap(page, 480, 270);
    await advance(page, 4000);
    await shot(page, 'movil');
    expect(errors).toEqual([]);
  });
});

test('la música se acelera cuando avisa el reloj, en su tono, y el jefe empieza a su ritmo', async ({
  page,
}) => {
  test.slow();
  // Se apunta cada tema que se abre, para poder mirar a qué velocidad va.
  await page.addInitScript(() => {
    const songs: HTMLAudioElement[] = [];
    const Original = window.Audio;
    Object.assign(window, { songs });
    window.Audio = function (url?: string) {
      const song = new Original(url);
      songs.push(song);
      return song;
    } as unknown as typeof Audio;
  });
  const errors = await openGame(page, '/?duracion=60&relleno=todo&client=abuela&seed=prisa');
  const song = () =>
    page.evaluate(() => {
      const { songs } = window as unknown as { songs: HTMLAudioElement[] };
      const last = songs.at(-1);
      return last && { rate: last.playbackRate, pitch: last.preservesPitch, playing: !last.paused };
    });
  await advance(page, 700);
  await tap(page, 480, 270);
  await advance(page, 5000);
  await expect.poll(song).toEqual({ rate: 1, pitch: true, playing: true });

  await advance(page, 60_000 - DAY_UI.hurryMs - 4000);
  expect((await song())!.rate).toBe(1);
  await advance(page, 4000);
  await expect.poll(async () => (await song())!.rate).toBeGreaterThan(1.02);
  await expect.poll(async () => (await song())!.rate).toBe(AUDIO.musicHurry.rate);
  expect((await song())!.pitch).toBe(true);

  // Cerrado y sin clientes, viene el jefe: su tema no hereda la prisa.
  await advance(page, 90_000);
  await expect.poll(async () => (await song())!.rate).toBe(1);
  expect(errors).toEqual([]);
});
