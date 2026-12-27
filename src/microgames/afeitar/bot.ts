import type { BotHand } from '../pointerGame';
import type { Shave } from './logic';

/** Va y viene sobre el mechón, sin acercarse a la boca. */
const RUB = 13;

/** Sigue la barba mechón a mechón, en orden: así rodea la boca. */
export function createShaveBot(shave: Shave) {
  let side = 1;
  return (hand: BotHand) => {
    const next = shave.tufts.find(({ shaved }) => !shaved);
    if (!next) return;
    const { x, y } = shave.face;
    const goal = { x: x + next.x, y: y + next.y };
    if (!hand.at) return hand.down(goal);
    side = -side;
    hand.move({ x: goal.x + side * RUB, y: goal.y });
  };
}
