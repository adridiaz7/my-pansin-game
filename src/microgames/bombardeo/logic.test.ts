import { describe, expect, it } from 'vitest';
import { LEVELS } from '../cazar/logic';
import { WAVES } from './logic';

describe('la lluvia del miniboss', () => {
  it('siempre pide más que el peor de sus esbirros, y cada nivel más que el anterior', () => {
    expect(WAVES[1].buns).toBeGreaterThan(LEVELS[3].buns);
    expect(WAVES[2].buns).toBeGreaterThan(WAVES[1].buns);
    expect(WAVES[3].buns).toBeGreaterThan(WAVES[2].buns);
  });

  it('golpea el mostrador en todos los niveles, y cada vez más', () => {
    const [first, second, third] = ([1, 2, 3] as const).map((level) => WAVES[level].attack!.slams);
    expect(first).toBeGreaterThan(0);
    expect(second).toBeGreaterThan(first!);
    expect(third).toBeGreaterThan(second!);
  });
});
