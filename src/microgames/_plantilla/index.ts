import { es } from '../../i18n/es';
import type { MicrogameDefinition, MicrogameResult } from '../types';
import { createToast, VARIANTS } from './logic';
import { PRODUCTS, ToastView } from './view';

/** Une la lógica y la vista de "¡Dorado!" y cumple el contrato. Es la referencia que se copia. */
export const plantilla: MicrogameDefinition = {
  kind: 'step',
  id: '_plantilla',
  ...es.microgames._plantilla,
  usesActionButton: false,
  variants: VARIANTS.length,
  sounds: ['saltar'],
  products: PRODUCTS,
  baseDurationMs: 5000,

  // Todo se dibuja por código: no hay assets que cargar.
  preload() {},

  create({ scene, difficulty, product, variant, durationMs, rng, input, area, playSound }) {
    const toast = createToast({ difficulty, variant, durationMs, rng });
    const view = new ToastView(scene, area, product);
    view.draw(toast, 0);

    let resolve!: (result: MicrogameResult) => void;
    const result = new Promise<MicrogameResult>((done) => (resolve = done));
    let timeMs = 0;
    let started = false;

    const off = input.on('pointerDown', ({ x, y }) => {
      if (!started || toast.result || !view.target.contains(x, y)) return;
      toast.takeOut();
      view.pop();
      playSound('saltar');
      resolve(toast.result!);
    });

    return {
      start() {
        started = true;
      },
      update(dtMs) {
        timeMs += dtMs;
        toast.update(dtMs);
        view.draw(toast, timeMs);
        if (toast.result) resolve(toast.result);
      },
      result,
      destroy() {
        off();
        view.destroy();
      },
      testHooks: {
        // El bot mira el pan, como el jugador, y lo toca cuando está dorado.
        playToWin(bot) {
          if (toast.state !== 'golden') return;
          const position = { x: view.target.centerX, y: view.target.centerY, pointerId: 1 };
          bot.pointerDown(position);
          bot.pointerUp(position);
        },
      },
    };
  },
};
