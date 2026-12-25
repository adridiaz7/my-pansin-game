import { es } from '../../i18n/es';
import type { MicrogameDefinition, MicrogameResult } from '../types';
import { BASE_DURATION_MS, createCup, VARIANTS } from './logic';
import { CupView } from './view';

/** Une la lógica y la vista de "¡Sirve!" y cumple el contrato. */
export const servir: MicrogameDefinition = {
  kind: 'step',
  id: 'servir',
  ...es.microgames.servir,
  usesActionButton: false,
  needsFullWidth: true,
  variants: VARIANTS.length,
  sounds: ['chorro', 'rebosar', 'listo'],
  products: ['cafe'],
  baseDurationMs: BASE_DURATION_MS,

  // Todo se dibuja por código: no hay assets que cargar.
  preload() {},

  create({ scene, difficulty, variant, durationMs, rng, input, area, playSound }) {
    const cup = createCup({ difficulty, variant, durationMs, rng });
    const view = new CupView(scene, area);
    view.draw(cup, 0);

    let resolve!: (result: MicrogameResult) => void;
    const result = new Promise<MicrogameResult>((done) => (resolve = done));
    let timeMs = 0;
    let started = false;

    const offs = [
      input.on('pointerDown', ({ x, y, pointerId }) => {
        if (!started || cup.result || !area.contains(x, y)) return;
        const wasPouring = cup.state === 'pouring';
        cup.press(pointerId);
        if (wasPouring) return;
        playSound('chorro');
        view.draw(cup, timeMs);
      }),
      // También llega si lo suelta el sistema (`cancelled`): el chorro se corta igual.
      input.on('pointerUp', ({ pointerId }) => cup.release(pointerId)),
    ];

    return {
      start() {
        started = true;
      },
      update(dtMs) {
        if (cup.result) return;
        timeMs += dtMs;
        cup.update(dtMs);
        if (!cup.result) return view.draw(cup, timeMs);
        if (cup.state === 'filled') playSound('listo');
        if (cup.state === 'spilled') playSound('rebosar');
        view.finish(cup, timeMs);
        resolve(cup.result);
      },
      result,
      destroy() {
        for (const off of offs) off();
        view.destroy();
      },
      testHooks: {
        // El bot mantiene el dedo y lo levanta contando con lo que aún va a caer, como el jugador.
        playToWin(bot) {
          if (cup.result) return;
          const position = { x: area.centerX, y: area.centerY, pointerId: 1 };
          if (cup.state === 'idle') bot.pointerDown(position);
          else if (cup.state === 'pouring' && cup.predictedLevel >= cup.target) {
            bot.pointerUp(position);
          }
        },
      },
    };
  },
};
