import { expect, test, type Page } from '@playwright/test';
import type { MicrogameDefinition, MicrogameResult } from '../../src/microgames/types';
import { expectClean, leaks, openGame, pixelsOutside, play, type PansinWindow } from './harness';

/**
 * Prueba el propio test de contrato: con microjuegos rotos a propósito, cada comprobación tiene que
 * saltar. Un detector que nunca falla no detecta nada.
 */
type Defect = 'none' | 'outside' | 'leaks' | 'hangs' | 'sound';

async function openFake(page: Page, defect: Defect) {
  await page.evaluate(async (kind) => {
    const { microgames } = (window as unknown as PansinWindow).__pansin!;
    const definition: MicrogameDefinition = {
      kind: 'step',
      id: 'falso',
      sounds: ['bien'],
      name: 'Falso',
      instruction: '¡FALSO!',
      usesActionButton: true,
      variants: 2,
      products: ['barra'],
      baseDurationMs: 1000,
      preload() {},
      create({ scene, area, input, durationMs, playSound }) {
        const x = kind === 'outside' ? area.x - 10 : area.x;
        const box = scene.add.graphics().fillStyle(0xffffff).fillRect(x, area.y, 50, 50);
        let elapsed = 0;
        let resolve!: (result: MicrogameResult) => void;
        const result = new Promise<MicrogameResult>((done) => (resolve = done));
        const off = input.on('action', () =>
          resolve({ success: true, score: 1, timeLeftMs: durationMs - elapsed }),
        );
        const tween = scene.tweens.add({ targets: box, alpha: 0.5, duration: 200, repeat: -1 });
        const timer = scene.time.addEvent({ delay: 50, loop: true });
        return {
          start: () => playSound(kind === 'sound' ? 'mal' : 'bien'),
          update(dtMs) {
            elapsed += dtMs;
            if (kind !== 'hangs' && elapsed >= durationMs) {
              resolve({ success: false, score: 0, timeLeftMs: 0 });
            }
          },
          result,
          destroy() {
            if (kind === 'leaks') return;
            off();
            tween.remove();
            timer.remove();
            box.destroy();
          },
          testHooks: { playToWin: (bot) => bot.action() },
        };
      },
    };
    microgames.register(definition);
    await microgames.open({ id: 'falso', product: 'barra', difficulty: 1, seed: 'a' });
  }, defect);
}

test('uno correcto pasa: gana el bot, no se sale y no deja nada', async ({ page }) => {
  const errors = await openGame(page);
  await openFake(page, 'none');
  expect(await pixelsOutside(page)).toBe(0);
  expect((await play(page, { bot: true })).result).toMatchObject({ success: true });
  await expectClean(page);
  expect(errors).toEqual([]);
});

test('detecta que se dibuja fuera de la zona', async ({ page }) => {
  await openGame(page);
  await openFake(page, 'outside');
  expect(await pixelsOutside(page)).toBeGreaterThan(100);
});

test('detecta objetos, tweens, temporizadores y suscripciones sin limpiar', async ({ page }) => {
  await openGame(page);
  await openFake(page, 'leaks');
  await play(page, { bot: false });
  expect(await leaks(page)).toMatchObject({
    objects: 1,
    tweens: 1,
    timers: 1,
    listeners: 1,
  });
});

test('detecta un sonido sin declarar', async ({ page }) => {
  const errors = await openGame(page);
  await openFake(page, 'sound');
  expect(errors.join()).toContain('no declara el sonido "mal"');
});

test('si no se resuelve nunca, la escena lo corta como fallo y avisa', async ({ page }) => {
  const errors = await openGame(page);
  await openFake(page, 'hangs');
  expect((await play(page, { bot: false })).result).toMatchObject({ success: false });
  expect(errors.join()).toContain('no se resuelve a tiempo');
});
