import type { BotHand, Point } from '../pointerGame';
import { STROKE, type Plunger } from './logic';

const STEP = 16;

/** Agarra el mango y bombea sin parar. */
export function createPlungerBot(plunger: Plunger, top: Point) {
  let down = true;
  return (hand: BotHand) => {
    if (plunger.result) return;
    if (!hand.at) return hand.down(top);
    const y = hand.at.y + (down ? STEP : -STEP);
    hand.move({ x: top.x, y });
    if (down && y - top.y >= STROKE) down = false;
    else if (!down && y <= top.y) down = true;
  };
}
