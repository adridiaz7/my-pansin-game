import { describe, expect, it } from 'vitest';
import { INFINITE } from '../../config';
import { createRng } from '../rng';
import { CARD_IDS, CARDS, drawCards, effectsOf } from './cards';

describe('cartas del infinito', () => {
  it('reparte del tipo que toca, sin repetir ni ofrecer las que ya se tienen', () => {
    for (let i = 0; i < 50; i++) {
      const offer = drawCards(createRng(`${i}`), 'simple', ['cinturon']);
      expect(offer).toHaveLength(INFINITE.offer);
      expect(new Set(offer).size).toBe(offer.length);
      expect(offer).not.toContain('cinturon');
      for (const id of offer) expect(CARDS[id].kind).toBe('simple');
    }
  });

  it('si no quedan bastantes, ofrece las que haya', () => {
    const owned = CARD_IDS.filter((id) => CARDS[id].kind === 'strong');
    expect(drawCards(createRng('a'), 'strong', owned)).toEqual([]);
  });

  it('sin cartas no cambia nada, y sus efectos se suman', () => {
    expect(effectsOf([])).toEqual({
      patience: 1,
      money: 1,
      perfectMoney: 1,
      speed: 1,
      bocatas: INFINITE.bocatas,
      startFragments: 0,
      spare: false,
      applause: false,
    });
    const both = effectsOf(['cinturon', 'chorizo']);
    expect(both.patience).toBeGreaterThan(1);
    expect(both.bocatas).toBe(INFINITE.bocatas - 1);
  });
});
