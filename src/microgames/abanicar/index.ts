import type { PointerPosition } from '../../core/input';
import { es } from '../../i18n/es';
import { trackHeld } from '../heldPointer';
import type { MicrogameDefinition, MicrogameResult } from '../types';
import { BASE_DURATION_MS, createFanning, planSweep, VARIANTS, type Point } from './logic';
import { FanView } from './view';

/** El bot barre como mucho una vez cada tanto: al alcance de una persona. */
const BOT_WAIT_MS = 320;

/** Une la lógica y la vista de "¡Abanica!" y cumple el contrato. */
export const abanicar: MicrogameDefinition = {
  kind: 'incident',
  id: 'abanicar',
  ...es.microgames.abanicar,
  usesActionButton: false,
  variants: VARIANTS.length,
  sounds: ['aire', 'plop', 'listo', 'banoPansin', 'estornudo', 'chof'],
  baseDurationMs: BASE_DURATION_MS,

  // Todo se dibuja por código: no hay assets que cargar.
  preload() {},

  create({ scene, difficulty, variant, durationMs, rng, input, area, playSound }) {
    const { width, height } = area;
    const game = createFanning({ difficulty, variant, durationMs, rng, width, height });
    const view = new FanView(scene, area, game);
    view.draw(game, 0);

    let resolve!: (result: MicrogameResult) => void;
    const result = new Promise<MicrogameResult>((done) => (resolve = done));
    let timeMs = 0;
    let started = false;
    let ended = false;
    const heard = { pushes: 0, splits: 0, escaped: 0, puffs: 0 };

    const local = ({ x, y }: Point): Point => ({ x: x - area.x, y: y - area.y });
    /** Suena lo que haya cambiado y, si ya está decidido, remata. */
    const check = () => {
      if (ended) return;
      // Al partirse ya suena el plop: no hace falta además el aire.
      if (game.splits > heard.splits) playSound('plop');
      else if (game.pushes > heard.pushes) playSound('aire');
      if (game.escaped > heard.escaped) playSound('listo');
      if (game.puffs > heard.puffs) playSound('banoPansin');
      const { pushes, splits, escaped, puffs } = game;
      Object.assign(heard, { pushes, splits, escaped, puffs });
      if (!game.result) return;
      ended = true;
      if (game.result.success) playSound('estornudo');
      else if (game.spoiled) playSound('chof');
      view.finish(game, timeMs);
      resolve(game.result);
    };

    const held = trackHeld(input);
    const onDown = (data: PointerPosition) => {
      if (!started || ended) return;
      game.press(data.pointerId, local(data));
      if (game.activePointer === data.pointerId) view.pointAt(local(data));
    };
    const offs = [
      input.on('pointerDown', onDown),
      input.on('pointerMove', (data) => {
        if (!started || ended) return;
        // Con el ratón, el calzoncillo sigue al puntero también sin pulsar.
        if (game.activePointer !== undefined && game.activePointer !== data.pointerId) return;
        game.drag(data.pointerId, local(data));
        view.pointAt(local(data));
        check();
      }),
      input.on('pointerUp', ({ pointerId }) => game.release(pointerId)),
    ];

    let botAtMs = -Infinity;

    return {
      start() {
        started = true;
        const finger = held.take();
        if (finger) onDown(finger);
      },
      update(dtMs) {
        if (ended) return;
        timeMs += dtMs;
        game.update(dtMs);
        check();
        if (!ended) view.draw(game, timeMs);
      },
      result,
      destroy() {
        held.take();
        for (const off of offs) off();
        view.destroy();
      },
      testHooks: {
        // El bot mira dónde está la nube y le pasa por debajo hacia la ventana, como el jugador.
        playToWin(bot) {
          if (game.elapsedMs - botAtMs < BOT_WAIT_MS) return;
          const [first, ...rest] = planSweep(game) ?? [];
          if (!first) return;
          botAtMs = game.elapsedMs;
          const send = (at: Point) => ({ x: area.x + at.x, y: area.y + at.y, pointerId: 1 });
          bot.pointerDown(send(first));
          for (const point of rest) bot.pointerMove(send(point));
          bot.pointerUp(send(rest.at(-1)!));
        },
      },
    };
  },
};
