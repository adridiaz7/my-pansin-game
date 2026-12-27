import type { Point, BotHand } from '../pointerGame';
import type { Photo } from './logic';

/** Lo que tarda una persona en ver que salen bien y apretar. */
const REACTION_MS = 280;

export function createPhotoBot(photo: Photo, button: Point) {
  return (hand: BotHand) => {
    if (photo.good && photo.heldMs >= REACTION_MS) hand.tap(button);
  };
}
