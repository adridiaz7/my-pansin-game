import type { BotHand } from '../pointerGame';
import type { Roll } from './logic';

const RADIUS = 90;
/** Va al 80 % de lo que aguanta el papel, a 60 fotogramas por segundo. */
const PACE = 0.8;

export function createRollBot(roll: Roll) {
  let angle = 0;
  return (hand: BotHand) => {
    const at = () => ({
      x: roll.center.x + Math.cos(angle) * RADIUS,
      y: roll.center.y + Math.sin(angle) * RADIUS,
    });
    if (!hand.at) return hand.down(at());
    angle += (roll.maxRate * PACE * Math.PI * 2) / 60;
    hand.move(at());
  };
}
