import { es } from '../../i18n/es';
import type { MicrogameDefinition, MicrogameResult } from '../types';
import { BASE_DURATION_MS, createPiping, VARIANTS, type PipedProduct, type Point } from './logic';
import { PipingView, preloadPiping } from './view';

/** Cada cuántos píxeles de trazo suena la crema: así sigue la velocidad de la mano. */
const CREAM_EVERY = 45;

/** El bot termina el trazo en esta parte del tiempo. */
const BOT_SHARE = 0.65;

/** Une la lógica y la vista de "¡Decora!" y cumple el contrato. */
export const decorar: MicrogameDefinition = {
  kind: 'step',
  id: 'decorar',
  ...es.microgames.decorar,
  usesActionButton: false,
  needsFullWidth: true,
  variants: VARIANTS.length,
  sounds: ['crema', 'chof'],
  products: ['magdalena', 'tarta', 'torre_profiteroles'],
  baseDurationMs: BASE_DURATION_MS,

  preload: preloadPiping,

  create({ scene, difficulty, product, variant, durationMs, rng, input, area, playSound }) {
    const { width, height } = area;
    // `planMicrogame` solo deja llegar aquí a los productos declarados arriba.
    const piped = product as PipedProduct;
    const piping = createPiping({
      difficulty,
      variant,
      product: piped,
      durationMs,
      rng,
      width,
      height,
    });
    const view = new PipingView(scene, area, piped);
    view.draw(piping, 0);

    let resolve!: (result: MicrogameResult) => void;
    const result = new Promise<MicrogameResult>((done) => (resolve = done));
    let timeMs = 0;
    let started = false;
    let ended = false;
    let creamAt = 0;
    let blobs = 0;

    const local = ({ x, y }: Point): Point => ({ x: x - area.x, y: y - area.y });
    const refresh = () => {
      if (ended) return;
      if (piping.distance >= creamAt && piping.distance > 0) {
        playSound('crema');
        creamAt = piping.distance + CREAM_EVERY;
      }
      if (piping.blobs.length > blobs) playSound('chof');
      blobs = piping.blobs.length;
      if (!piping.result) return view.draw(piping, timeMs);
      ended = true;
      view.finish(piping, piping.result.success);
      resolve(piping.result);
    };

    const offs = [
      input.on('pointerDown', (data) => {
        if (!started || ended || piping.activePointer !== undefined) return;
        piping.press(data.pointerId, local(data));
        if (piping.activePointer === data.pointerId) view.pointAt(local(data));
        refresh();
      }),
      input.on('pointerMove', (data) => {
        if (ended || piping.activePointer !== data.pointerId) return;
        piping.drag(data.pointerId, local(data));
        view.pointAt(local(data));
        refresh();
      }),
      input.on('pointerUp', (data) => {
        if (ended || piping.activePointer !== data.pointerId) return;
        piping.release(data.pointerId, local(data), data.cancelled);
        view.pointAt(undefined);
        refresh();
      }),
    ];

    return {
      start() {
        started = true;
      },
      update(dtMs) {
        timeMs += dtMs;
        piping.update(dtMs);
        refresh();
      },
      result,
      destroy() {
        for (const off of offs) off();
        view.destroy();
      },
      testHooks: {
        // El bot pone el dedo en la punta y lo arrastra por el trazo, un poco cada fotograma.
        playToWin(bot) {
          if (piping.result) return;
          const down = piping.activePointer !== undefined;
          const distance = down
            ? piping.length * Math.min(1, piping.elapsedMs / (durationMs * BOT_SHARE))
            : piping.distance;
          const { x, y } = piping.toScreen(piping.pointAt(distance));
          const position = { x: area.x + x, y: area.y + y, pointerId: 1 };
          if (down) bot.pointerMove(position);
          else bot.pointerDown(position);
        },
      },
    };
  },
};
