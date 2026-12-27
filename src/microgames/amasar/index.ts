import { es } from '../../i18n/es';
import type { MicrogameDefinition, MicrogameResult } from '../types';
import { BASE_DURATION_MS, createDough, VARIANTS } from './logic';
import { DoughView, preloadDough, PRODUCTS } from './view';

/** Ritmo del bot: unos 6 golpes por segundo, al alcance de una persona. */
const BOT_WAIT_MS = 170;

/** Une la lógica y la vista de "¡Amasa!" y cumple el contrato. */
export const amasar: MicrogameDefinition = {
  kind: 'step',
  id: 'amasar',
  ...es.microgames.amasar,
  usesActionButton: true,
  variants: VARIANTS.length,
  sounds: ['masa'],
  products: PRODUCTS,
  baseDurationMs: BASE_DURATION_MS,

  preload: preloadDough,

  create({ scene, difficulty, product, variant, durationMs, rng, input, area, playSound }) {
    const dough = createDough({ difficulty, variant, durationMs });
    const view = new DoughView(scene, area, product, VARIANTS[variant]!.rebel, rng);
    let timeMs = 0;
    let started = false;
    let finished = false;
    view.draw(dough, 0);

    let resolve!: (result: MicrogameResult) => void;
    const result = new Promise<MicrogameResult>((done) => (resolve = done));

    const finish = () => {
      if (finished || !dough.result) return;
      finished = true;
      view.finish(dough.result.success, dough.amount);
      resolve(dough.result);
    };

    const press = () => {
      if (!started || finished) return;
      dough.press();
      playSound('masa');
      view.draw(dough, timeMs);
      finish();
    };
    // Botón (o Espacio) y toque en la zona valen lo mismo.
    const offs = [input.on('action', press), input.on('pointerDown', press)];

    return {
      start() {
        started = true;
      },
      update(dtMs) {
        if (finished) return;
        timeMs += dtMs;
        dough.update(dtMs);
        view.draw(dough, timeMs);
        finish();
      },
      result,
      destroy() {
        for (const off of offs) off();
        view.destroy();
      },
      testHooks: {
        // El bot alterna botón y toque, para que el contrato pruebe las dos formas de jugar.
        playToWin(bot) {
          if (dough.result || (dough.presses > 0 && dough.idleMs < BOT_WAIT_MS)) return;
          if (dough.presses % 2 === 0) {
            bot.action();
          } else {
            const position = { ...view.target, pointerId: 1 };
            bot.pointerDown(position);
            bot.pointerUp(position);
          }
        },
      },
    };
  },
};
