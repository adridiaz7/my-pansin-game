import { describe, expect, it } from 'vitest';
import { RANSOM } from '../config';
import { endingFor, ransomPrice } from './ransom';

describe('el rescate', () => {
  it('la pista lo rebaja', () => {
    expect(ransomPrice(false)).toBe(RANSOM.total);
    expect(ransomPrice(true)).toBe(Math.round(RANSOM.total * (1 - RANSOM.clueDiscount)));
  });

  it.each([false, true])('el bote decide el final, con sus límites exactos (pista: %s)', (clue) => {
    const price = ransomPrice(clue);
    const partial = Math.ceil(price * RANSOM.partialFrom);
    expect(endingFor(price, clue)).toBe('full');
    expect(endingFor(price - 1, clue)).toBe('partial');
    expect(endingFor(partial, clue)).toBe('partial');
    expect(endingFor(partial - 1, clue)).toBe('failed');
    expect(endingFor(0, clue)).toBe('failed');
  });
});
