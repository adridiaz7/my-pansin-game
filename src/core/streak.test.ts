import { describe, expect, it } from 'vitest';
import { MONEY } from '../config';
import { createStreak } from './streak';

const { perOrder, max } = MONEY.streak;

describe('la racha', () => {
  it('cada pedido perfecto seguido paga más, hasta un tope', () => {
    const streak = createStreak();
    const bonuses = Array.from({ length: 7 }, () => streak.serve(true));
    expect(bonuses.slice(0, 3)).toEqual([perOrder, perOrder * 2, perOrder * 3]);
    expect(Math.max(...bonuses)).toBe(max);
    expect(bonuses.at(-1)).toBe(max);
    // El contador sigue subiendo aunque ya no pague más.
    expect(streak.count).toBe(7);
  });

  it('un pedido con algún fallo no paga y la rompe', () => {
    const streak = createStreak();
    streak.serve(true);
    streak.serve(true);
    expect(streak.serve(false)).toBe(0);
    expect(streak.count).toBe(0);
    expect(streak.serve(true)).toBe(perOrder);
  });

  it('al romperse no se pierde lo ganado ni la mejor marca', () => {
    const streak = createStreak();
    streak.serve(true);
    streak.serve(true);
    streak.break();
    expect(streak.count).toBe(0);
    expect(streak.best).toBe(2);
    expect(streak.earned).toBe(perOrder * 3);
  });
});
