import { es } from '../../i18n/es';
import type { MicrogameDefinition, MicrogameResult } from '../types';
import { BASE_DURATION_MS, createDodge, createPilot, VARIANTS, type Phase } from './logic';
import { DodgeView } from './view';

/** Une la lógica y la vista de "¡Esquiva!" y cumple el contrato. */
export const esquivar: MicrogameDefinition = {
  kind: 'incident',
  id: 'esquivar',
  ...es.microgames.esquivar,
  usesActionButton: false,
  variants: VARIANTS.length,
  sounds: ['plop', 'aire', 'chof', 'plaf'],
  baseDurationMs: BASE_DURATION_MS,

  // Todo se dibuja por código: no hay assets que cargar.
  preload() {},

  create({ scene, difficulty, variant, durationMs, rng, input, area, playSound }) {
    const { width, height } = area;
    const dodge = createDodge({ difficulty, variant, durationMs, rng, width, height });
    const view = new DodgeView(scene, area);
    view.draw(dodge);

    let resolve!: (result: MicrogameResult) => void;
    const result = new Promise<MicrogameResult>((done) => (resolve = done));
    let ended = false;
    let phase: Phase = dodge.phase;
    let dodged = 0;

    const offs = [
      input.on('pointerDown', ({ x, pointerId }) => dodge.press(pointerId, x - area.x)),
      // Con ratón basta con moverlo, sin pulsar.
      input.on('pointerMove', ({ x, pointerId }) => dodge.point(pointerId, x - area.x)),
      input.on('steer', ({ direction }) => dodge.steer(direction)),
      input.on('pointerUp', ({ pointerId }) => dodge.release(pointerId)),
    ];

    const pilot = createPilot(dodge);
    let botX = area.centerX;
    let botDown = false;

    /** Cada cambio de la lógica suena una vez. */
    const sounds = () => {
      if (dodge.phase !== phase) {
        phase = dodge.phase;
        if (phase === 'warn' || phase === 'feint') playSound('plop');
        if (phase === 'flight' || phase === 'back' || phase === 'revenge') playSound('aire');
      }
      // La última no se estrella: vuelve.
      if (dodge.dodged > dodged && phase !== 'revenge') playSound('chof');
      dodged = dodge.dodged;
    };

    return {
      start() {},
      update(dtMs) {
        if (ended) return;
        dodge.update(dtMs);
        sounds();
        if (!dodge.result) return view.draw(dodge);
        ended = true;
        playSound('plaf');
        view.finish(dodge);
        resolve(dodge.result);
      },
      result,
      destroy() {
        for (const off of offs) off();
        view.destroy();
      },
      testHooks: {
        // El bot pone el dedo abajo y, cuando la marca se fija, lo lleva al otro lado.
        playToWin(bot) {
          if (dodge.result) return;
          const x = pilot();
          if (x !== undefined) botX = area.x + x;
          const position = { x: botX, y: area.bottom - 30, pointerId: 1 };
          if (!botDown) {
            botDown = true;
            bot.pointerDown(position);
          } else if (x !== undefined) bot.pointerMove(position);
        },
      },
    };
  },
};
