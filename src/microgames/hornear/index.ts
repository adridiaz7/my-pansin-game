import { es } from '../../i18n/es';
import type { MicrogameDefinition, MicrogameResult } from '../types';
import { BASE_DURATION_MS, createOven, VARIANTS } from './logic';
import { OvenView, preloadOven, PRODUCTS } from './view';

/** Une la lógica y la vista de "¡Sácalo!" y cumple el contrato. */
export const hornear: MicrogameDefinition = {
  kind: 'step',
  id: 'hornear',
  ...es.microgames.hornear,
  usesActionButton: false,
  needsFullWidth: true,
  variants: VARIANTS.length,
  sounds: ['sacar', 'error'],
  products: PRODUCTS,
  baseDurationMs: BASE_DURATION_MS,

  preload: preloadOven,

  create({ scene, difficulty, product, variant, durationMs, rng, input, area, playSound }) {
    const oven = createOven({ difficulty, variant, durationMs, rng });
    const view = new OvenView(scene, area, product, oven.pieces.length);
    view.draw(oven, 0);

    let resolve!: (result: MicrogameResult) => void;
    const result = new Promise<MicrogameResult>((done) => (resolve = done));
    let timeMs = 0;
    let started = false;
    let ended = false;

    const refresh = () => {
      if (ended) return;
      if (!oven.result) return view.draw(oven, timeMs);
      ended = true;
      view.finish(oven, oven.result.success);
      resolve(oven.result);
    };

    const off = input.on('pointerDown', ({ x, y }) => {
      if (!started || ended) return;
      const mouth = view.targets.findIndex((target) => target.contains(x, y));
      if (mouth < 0) return;
      const { mistakes } = oven;
      const wasOut = oven.pieces[mouth]!.state === 'out';
      oven.takeOut(mouth);
      if (oven.mistakes > mistakes) playSound('error');
      else if (!wasOut && oven.pieces[mouth]!.state === 'out') playSound('sacar');
      refresh();
    });

    return {
      start() {
        started = true;
      },
      update(dtMs) {
        timeMs += dtMs;
        oven.update(dtMs);
        refresh();
      },
      result,
      destroy() {
        off();
        view.destroy();
      },
      testHooks: {
        // El bot mira las piezas, como el jugador, y toca la boca de la que esté dorada.
        playToWin(bot) {
          const mouth = oven.pieces.findIndex((piece) => piece.state === 'golden');
          if (mouth < 0) return;
          const { centerX, centerY } = view.targets[mouth]!;
          const position = { x: centerX, y: centerY, pointerId: 1 };
          bot.pointerDown(position);
          bot.pointerUp(position);
        },
      },
    };
  },
};
