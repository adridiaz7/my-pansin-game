import { describe, expect, it } from 'vitest';
import { BOSS_UI } from '../../config';
import type { Actor } from '../shop/queueModel';
import { fleeing } from './flee';

const actor = (id: number, x: number): Actor => ({
  id,
  type: 'abuela',
  mood: 'calm',
  x,
  drop: 0,
  swayX: 0,
  leaving: null,
});

describe('la huida', () => {
  const queue = [actor(1, 150), actor(2, 350), actor(3, 600), actor(4, 1_100)];

  it('antes de empezar están quietos donde estaban', () => {
    expect(fleeing(queue, 0)).toEqual(queue);
  });

  it('cada uno sale corriendo por el lado que le pilla más cerca, a saltos', () => {
    const [left, , right] = fleeing(queue, 300);
    expect(left!.x).toBeLessThan(150);
    expect(right!.x).toBeGreaterThan(600);
    expect(left!.drop + Math.abs(left!.swayX)).toBeGreaterThan(0);
  });

  it('cuando cae la persiana ya no queda nadie en pantalla, ni en las más anchas', () => {
    for (const { x } of fleeing(queue, BOSS_UI.intro.fleeMs + BOSS_UI.intro.dropMs)) {
      expect(x < -120 || x > 1_080).toBe(true);
    }
  });
});
