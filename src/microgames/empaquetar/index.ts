import { es } from '../../i18n/es';
import type { MicrogameDefinition, MicrogameResult } from '../types';
import { BASE_DURATION_MS, createPacking, VARIANTS, type Point } from './logic';
import { PackingView } from './view';

/** Lo que avanza el dedo del bot en cada fotograma. */
const BOT_STEP = 60;

/** Une la lógica y la vista de "¡Empaqueta!" y cumple el contrato. */
export const empaquetar: MicrogameDefinition = {
  kind: 'step',
  id: 'empaquetar',
  ...es.microgames.empaquetar,
  usesActionButton: false,
  needsFullWidth: true,
  variants: VARIANTS.length,
  sounds: ['coger', 'encajar', 'cerrar'],
  products: ['caja_rosquillas'],
  baseDurationMs: BASE_DURATION_MS,

  // Todo se dibuja por código: no hay assets que cargar.
  preload() {},

  create({ scene, difficulty, variant, durationMs, rng, input, area, playSound }) {
    const { width, height } = area;
    const packing = createPacking({ difficulty, variant, durationMs, rng, width, height });
    const view = new PackingView(scene, area);
    view.draw(packing);

    let resolve!: (result: MicrogameResult) => void;
    const result = new Promise<MicrogameResult>((done) => (resolve = done));
    let ended = false;
    /** Dónde tiene el bot el dedo; sin valor, levantado. */
    let finger: { at: Point; to: Point } | undefined;

    const local = ({ x, y }: Point): Point => ({ x: x - area.x, y: y - area.y });
    const refresh = () => {
      if (ended) return;
      if (!packing.result) return view.draw(packing);
      ended = true;
      view.finish(packing, packing.result.success);
      if (packing.result.success) playSound('cerrar');
      resolve(packing.result);
    };

    const offs = [
      input.on('pointerDown', (data) => {
        if (ended || packing.activePointer !== undefined) return;
        packing.press(data.pointerId, local(data));
        if (packing.activePointer !== undefined) playSound('coger');
        refresh();
      }),
      input.on('pointerMove', (data) => {
        if (ended || packing.activePointer !== data.pointerId) return;
        packing.drag(data.pointerId, local(data));
        refresh();
      }),
      input.on('pointerUp', (data) => {
        if (ended || packing.activePointer !== data.pointerId) return;
        packing.drag(data.pointerId, local(data));
        const fits = !data.cancelled && packing.snap !== undefined;
        packing.release(data.pointerId, local(data), data.cancelled);
        if (fits) playSound('encajar');
        refresh();
      }),
    ];

    return {
      start() {
        packing.start();
      },
      update(dtMs) {
        packing.update(dtMs);
        refresh();
      },
      result,
      destroy() {
        for (const off of offs) off();
        view.destroy();
      },
      testHooks: {
        // El bot coge una pieza, la arrastra hasta su hueco y la suelta: un paso por fotograma.
        playToWin(bot) {
          if (packing.result) return;
          const screen = ({ x, y }: Point) => ({ x: area.x + x, y: area.y + y, pointerId: 1 });
          if (!finger) {
            const move = packing.hint();
            if (!move) return;
            finger = { at: move.from, to: move.to };
            return bot.pointerDown(screen(move.from));
          }
          const { at, to } = finger;
          const left = Math.hypot(to.x - at.x, to.y - at.y);
          if (left === 0) {
            finger = undefined;
            return bot.pointerUp(screen(to));
          }
          const share = Math.min(1, BOT_STEP / left);
          finger.at =
            share === 1 ? to : { x: at.x + (to.x - at.x) * share, y: at.y + (to.y - at.y) * share };
          bot.pointerMove(screen(finger.at));
        },
      },
    };
  },
};
