import type { MicrogameContext, MicrogameInstance } from '../types';
import { runPointerGame, type Point } from '../pointerGame';
import { createFloaters, type Floaters, type Plan } from './logic';
import { FloatersView } from './view';

/** Monta una partida de bollos flotantes. La usan los esbirros y, con otro plan, el miniboss. */

export const SOUNDS = ['coger', 'aire', 'error'];
/** El bot toca cada tantos fotogramas, como una persona con reflejos. */
const BOT_FRAMES = 14;

/** `onChange` cuenta cómo va la partida tras cada cambio, con el último toque. */
export function runFloaters(
  context: MicrogameContext,
  plan: Plan,
  onChange?: (game: Floaters, last: Point) => void,
): MicrogameInstance {
  const { scene, area, variant, durationMs, rng, playSound } = context;
  const { width, height } = area;
  const game = createFloaters({ plan, variant, durationMs, rng, width, height });
  const view = new FloatersView(scene, area, game);
  let last: Point = { x: 0, y: 0 };
  let caught = 0;
  let mistakes = 0;
  let pushes = 0;
  let frames = 0;

  return runPointerGame({
    context,
    logic: {
      get result() {
        return game.result;
      },
      update: (dtMs) => game.update(dtMs),
      press(at) {
        last = at;
        game.press(at);
      },
      drag() {},
      release() {},
    },
    view,
    dragging: false,
    listen() {
      if (game.caught > caught) playSound('coger');
      if (game.mistakes > mistakes) playSound('error');
      if (game.pushes > pushes) {
        playSound('aire');
        view.ripple(last.x, last.y);
      }
      ({ caught, mistakes, pushes } = game);
      onChange?.(game, last);
    },
    bot(hand) {
      if (++frames % BOT_FRAMES !== 0) return;
      const clear = (at: Point) =>
        game.items.every(({ kind, x, y }) => kind === 'bun' || Math.hypot(x - at.x, y - at.y) > 20);
      const bun = game.items.find((item) => item.kind === 'bun' && clear(item));
      if (bun) hand.tap(bun);
    },
  });
}
