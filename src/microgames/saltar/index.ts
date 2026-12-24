import { es } from '../../i18n/es';
import type { MicrogameDefinition, MicrogameResult } from '../types';
import { BASE_DURATION_MS, botShouldTap, createRun, VARIANTS } from './logic';
import { RunView } from './view';

/** Cada cuánto suena una zancada. */
const STEP_SOUND_MS = 280;

/** Une la lógica y la vista de "¡Salta!" y cumple el contrato. */
export const saltar: MicrogameDefinition = {
  kind: 'incident',
  id: 'saltar',
  ...es.microgames.saltar,
  usesActionButton: true,
  variants: VARIANTS.length,
  sounds: ['saltar', 'chof', 'plaf', 'pasos'],
  baseDurationMs: BASE_DURATION_MS,

  // Todo se dibuja por código: no hay assets que cargar.
  preload() {},

  create({ scene, difficulty, variant, durationMs, rng, input, area, playSound }) {
    const run = createRun({ difficulty, variant, durationMs, rng });
    const view = new RunView(scene, area);
    view.draw(run);

    let resolve!: (result: MicrogameResult) => void;
    const result = new Promise<MicrogameResult>((done) => (resolve = done));
    let started = false;
    let finished = false;
    let stepMs = 0;
    let splayAtMs = run.splayAtMs;

    const tap = () => {
      if (!started || finished || !run.jump()) return;
      playSound('saltar');
      view.draw(run);
    };
    // Botón (o Espacio) y toque en la zona valen lo mismo.
    const offs = [input.on('action', tap), input.on('pointerDown', tap)];

    return {
      start() {
        started = true;
      },
      update(dtMs) {
        if (finished) return;
        const before = { falls: run.falls, riding: run.riding };
        run.update(dtMs);

        if (run.falls > before.falls) playSound('chof');
        if (run.splayAtMs !== splayAtMs) {
          splayAtMs = run.splayAtMs;
          playSound('plaf');
        }
        if (run.riding && !before.riding) playSound('saltar');
        stepMs += dtMs;
        if (stepMs >= STEP_SOUND_MS && !run.airborne && !run.riding && !run.splayed) {
          stepMs = 0;
          playSound('pasos');
        }

        view.draw(run);
        if (run.result) {
          finished = true;
          view.finish(run);
          resolve(run.result);
        }
      },
      result,
      destroy() {
        for (const off of offs) off();
        view.destroy();
      },
      testHooks: {
        // El bot alterna botón y toque, para que el contrato pruebe las dos formas de jugar.
        playToWin(bot) {
          if (!botShouldTap(run)) return;
          if (run.jumps % 2 === 0) {
            bot.action();
          } else {
            const position = { x: area.centerX, y: area.centerY, pointerId: 1 };
            bot.pointerDown(position);
            bot.pointerUp(position);
          }
        },
      },
    };
  },
};
