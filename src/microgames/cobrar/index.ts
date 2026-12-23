import { es } from '../../i18n/es';
import type { MicrogameDefinition, MicrogameResult } from '../types';
import { BASE_DURATION_MS, createChange, VARIANTS, type Point } from './logic';
import { ChangeView } from './view';

/** Dónde suelta el bot lo que saca de la mano, respecto a la esquina de abajo a la izquierda. */
const BOT_OUT = { x: 40, fromBottom: 40 };

/** Une la lógica y la vista de "¡Cobra!" y cumple el contrato. */
export const cobrar: MicrogameDefinition = {
  kind: 'incident',
  id: 'cobrar',
  ...es.microgames.cobrar,
  usesActionButton: false,
  variants: VARIANTS.length,
  sounds: ['moneda_coger', 'moneda_soltar', 'estornudo', 'caja'],
  baseDurationMs: BASE_DURATION_MS,

  // Todo se dibuja por código: no hay assets que cargar.
  preload() {},

  create({ scene, difficulty, variant, durationMs, rng, input, area, playSound }) {
    const { width, height } = area;
    const change = createChange({ difficulty, variant, durationMs, rng, width, height });
    const view = new ChangeView(scene, area);
    view.draw(change, 0);

    let resolve!: (result: MicrogameResult) => void;
    const result = new Promise<MicrogameResult>((done) => (resolve = done));
    let timeMs = 0;
    let started = false;
    let ended = false;

    const local = ({ x, y }: Point): Point => ({ x: x - area.x, y: y - area.y });
    const refresh = () => {
      if (ended) return;
      if (!change.result) return view.draw(change, timeMs);
      ended = true;
      view.finish(change, change.result.success);
      if (change.result.success) playSound('caja');
      resolve(change.result);
    };

    const offs = [
      input.on('pointerDown', (data) => {
        if (!started || ended || change.activePointer !== undefined) return;
        change.press(data.pointerId, local(data));
        if (change.activePointer !== undefined) playSound('moneda_coger');
        refresh();
      }),
      input.on('pointerMove', (data) => {
        if (ended || change.activePointer !== data.pointerId) return;
        change.drag(data.pointerId, local(data));
        refresh();
      }),
      input.on('pointerUp', (data) => {
        if (ended || change.activePointer !== data.pointerId) return;
        const { total, sneezes } = change;
        change.release(data.pointerId, local(data), data.cancelled);
        if (change.sneezes > sneezes) playSound('estornudo');
        else if (change.total !== total) playSound('moneda_soltar');
        refresh();
      }),
    ];

    return {
      start() {
        started = true;
      },
      update(dtMs) {
        timeMs += dtMs;
        change.update(dtMs);
        refresh();
      },
      result,
      destroy() {
        for (const off of offs) off();
        view.destroy();
      },
      testHooks: {
        // El bot coge la moneda que toca, la lleva y la suelta: un paso por fotograma.
        playToWin(bot) {
          if (change.result) return;
          const screen = ({ x, y }: Point) => ({ x: area.x + x, y: area.y + y, pointerId: 1 });
          const to = () =>
            screen(
              change.variant === 0
                ? change.hand
                : { x: BOT_OUT.x, y: area.height - BOT_OUT.fromBottom },
            );
          const { held } = change;
          if (!held) {
            const coin = change.hint();
            if (coin && !change.sneezing) bot.pointerDown(screen(coin));
          } else if (Math.hypot(area.x + held.x - to().x, area.y + held.y - to().y) > 90) {
            bot.pointerMove(to());
          } else bot.pointerUp(to());
        },
      },
    };
  },
};
