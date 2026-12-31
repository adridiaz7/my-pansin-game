import { describe, expect, it } from 'vitest';
import { INFINITE } from '../../config';
import { createRng } from '../rng';
import { CARD_IDS, CARDS, drawCards } from './cards';

describe('cartas del infinito', () => {
  it('son nueve: tres por camino, y una fuerte en cada uno', () => {
    expect(CARD_IDS).toHaveLength(9);
    for (const path of ['calma', 'dinero', 'chapuza'] as const) {
      const own = CARD_IDS.filter((id) => CARDS[id].path === path);
      expect(own).toHaveLength(3);
      expect(own.filter((id) => CARDS[id].kind === 'strong')).toHaveLength(1);
    }
  });

  it('reparte del tipo que toca, sin repetir ni ofrecer las que ya se tienen', () => {
    for (let i = 0; i < 50; i++) {
      const offer = drawCards(createRng(`${i}`), 'simple', ['mano']);
      expect(offer).toHaveLength(INFINITE.offer);
      expect(new Set(offer).size).toBe(offer.length);
      expect(offer).not.toContain('mano');
      for (const id of offer) expect(CARDS[id].kind).toBe('simple');
    }
  });

  it('si no quedan bastantes, ofrece las que haya', () => {
    const owned = CARD_IDS.filter((id) => CARDS[id].kind === 'strong');
    expect(drawCards(createRng('a'), 'strong', owned)).toEqual([]);
  });
});
