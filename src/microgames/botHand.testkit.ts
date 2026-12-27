import type { BotHand, Point, PointerLogic } from './pointerGame';
import type { Difficulty } from './types';

/** Para los tests de reglas: la mano del bot, conectada a la lógica sin pasar por el navegador. */

export const AREA = { width: 928, height: 388 };
export const FRAME_MS = 1000 / 60;

export function handOn(logic: PointerLogic): BotHand {
  let at: Point | undefined;
  return {
    get at() {
      return at;
    },
    down(point) {
      at = point;
      logic.press(point);
    },
    move(point) {
      at = point;
      logic.drag(point);
    },
    up() {
      at = undefined;
      logic.release();
    },
    tap(point) {
      logic.press(point);
      logic.release();
    },
  };
}

/** Juega hasta el final; sin bot, no toca nada. */
export function playOut(logic: PointerLogic, bot?: (hand: BotHand) => void) {
  const hand = handOn(logic);
  for (let i = 0; i < 2000 && !logic.result; i++) {
    bot?.(hand);
    if (!logic.result) logic.update(FRAME_MS);
  }
  return logic.result!;
}

/** Los niveles 1 y 2 se juegan hasta a ×1,6; el 3 no se acelera, pero dura un 10 % menos. */
export const casesOf = (baseMs: number, variants: number, seeds = 40) =>
  ([1, 2, 3] as const).flatMap((difficulty: Difficulty) =>
    Array.from({ length: variants }, (_, variant) => variant).flatMap((variant) =>
      Array.from({ length: seeds }, (_, seed) => ({
        difficulty,
        variant,
        seed: `s${seed}`,
        durationMs: difficulty === 3 ? baseMs * 0.9 : seed % 2 ? baseMs / 1.6 : baseMs,
      })),
    ),
  );
