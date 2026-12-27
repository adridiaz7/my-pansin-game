import type { BotHand } from '../pointerGame';
import { fits, type Plumbing } from './logic';

/** Fotogramas entre un toque y el siguiente. */
const REST = 10;

/** De izquierda a derecha: lo marrón llega antes a la primera. */
export function createPlumbingBot(plumbing: Plumbing) {
  let wait = REST;
  return (hand: BotHand) => {
    if (wait-- > 0) return;
    const wrong = plumbing.pipes.find((pipe) => !fits(pipe));
    if (!wrong) return;
    wait = REST;
    hand.tap(plumbing.centerOf(wrong));
  };
}
