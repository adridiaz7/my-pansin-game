import type { BotHand } from '../pointerGame';
import { SINGERS, type Choir } from './logic';

/** Fotogramas entre un toque y el siguiente. */
const REST = 12;

export function createChoirBot(choir: Choir, width: number, height: number) {
  let wait = 0;
  return (hand: BotHand) => {
    if (choir.phase !== 'answer' || wait-- > 0) return;
    wait = REST;
    const place = choir.placeOf(choir.song[choir.sung]!);
    hand.tap({ x: ((place + 0.5) * width) / SINGERS, y: height / 2 });
  };
}
