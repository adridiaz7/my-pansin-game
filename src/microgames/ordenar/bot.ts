import { towards, type BotHand } from '../pointerGame';
import type { Laundry } from './logic';

const STEP = 40;

/** Lleva a su sitio el primero que no lo está; espera si alguno está a punto de mancharse. */
export function createLaundryBot(laundry: Laundry, y: number) {
  let target: { id: number; slot: number } | undefined;
  return (hand: BotHand) => {
    const { line, slotX } = laundry;
    if (hand.at && target) {
      const goal = { x: slotX(target.slot), y };
      if (Math.abs(hand.at.x - goal.x) < 1) {
        target = undefined;
        return hand.up();
      }
      return hand.move(towards(hand.at, goal, STEP));
    }
    const sorted = [...line].sort((a, b) => a.dirt - b.dirt);
    const slot = sorted.findIndex((item, i) => item !== line[i]);
    if (slot < 0) return;
    target = { id: sorted[slot]!.id, slot };
    hand.down({ x: slotX(line.indexOf(sorted[slot]!)), y });
  };
}
