import type { PointerPosition } from '../../core/input';
import { es } from '../../i18n/es';
import { trackHeld } from '../heldPointer';
import type { MicrogameDefinition, MicrogameResult } from '../types';
import { binFor, createSorting, VARIANTS, type SortEvent } from './logic';
import { SortingView } from './view';

/** Lo que tarda el bot en mirar un bollo, y cuánto arrastra. */
const BOT = { reactionMs: 220, swipePx: 90 };
const BOT_DELTA = { left: [-1, 0], right: [1, 0], up: [0, -1] } as const;

/** Une la lógica y la vista de "¡Clasifica!" y cumple el contrato. */
export const clasificar: MicrogameDefinition = {
  kind: 'incident',
  id: 'clasificar',
  ...es.microgames.clasificar,
  usesActionButton: false,
  variants: VARIANTS.length,
  sounds: ['coger', 'aire', 'encajar', 'chof', 'plaf', 'error', 'suspiro'],
  baseDurationMs: 5500,

  // Todo se dibuja por código: no hay assets que cargar.
  preload() {},

  create({ scene, difficulty, variant, durationMs, rng, input, area, playSound }) {
    const sorting = createSorting({ difficulty, variant, durationMs, rng });
    const view = new SortingView(scene, area, sorting, playSound);
    view.draw();

    let resolve!: (result: MicrogameResult) => void;
    const result = new Promise<MicrogameResult>((done) => (resolve = done));
    let started = false;
    let ended = false;

    const refresh = (event?: SortEvent) => {
      if (ended) return;
      if (event?.type === 'thrown') view.throwBun(event);
      if (event?.type === 'tap') view.hop();
      view.draw();
      if (!sorting.result) return;
      ended = true;
      view.finish(sorting.result.success);
      resolve(sorting.result);
    };

    const held = trackHeld(input);
    const onDown = ({ pointerId, x, y }: PointerPosition) => {
      if (!started || ended) return;
      sorting.press(pointerId, x, y);
      view.grab();
    };
    const offs = [
      input.on('pointerDown', onDown),
      input.on('pointerMove', ({ pointerId, x, y }) => {
        if (started && !ended) refresh(sorting.move(pointerId, x, y));
      }),
      input.on('pointerUp', ({ pointerId, x, y, cancelled }) => {
        if (started && !ended) refresh(sorting.release(pointerId, x, y, cancelled === true));
      }),
    ];

    return {
      start() {
        started = true;
        const finger = held.take();
        if (finger) onDown(finger);
      },
      update(dtMs) {
        sorting.update(dtMs);
        refresh();
      },
      result,
      destroy() {
        held.take();
        for (const off of offs) off();
        view.destroy();
      },
      testHooks: {
        // El bot mira el bollo y lo arrastra hacia su cubo, como el jugador.
        playToWin(bot) {
          const bun = sorting.current;
          if (!bun || sorting.readyMs < BOT.reactionMs) return;
          const [dx, dy] = BOT_DELTA[binFor(bun.kind)];
          const x = area.x + view.bunSpot.x;
          const y = area.y + view.bunSpot.y;
          const end = { x: x + dx * BOT.swipePx, y: y + dy * BOT.swipePx, pointerId: 1 };
          bot.pointerDown({ x, y, pointerId: 1 });
          bot.pointerMove(end);
          bot.pointerUp(end);
        },
      },
    };
  },
};
