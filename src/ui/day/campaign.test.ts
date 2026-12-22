import { describe, expect, it } from 'vitest';
import { REPUTATION, STORY_DAYS } from '../../config';
import { nextDayReputation } from '../../core/reputation';
import { canChooseCustomer, daySeed, isWeekOver, nextDay, startCampaign } from './campaign';

const summary = { potEnd: 120, reputationEnd: 90 };

describe('la semana en memoria', () => {
  it('empieza el día 1, sin bote y con la reputación inicial', () => {
    expect(startCampaign('a')).toEqual({ day: 1, pot: 0, reputation: REPUTATION.start, seed: 'a' });
  });

  it('el día siguiente suma el bote y arrastra parte de la reputación', () => {
    expect(nextDay(startCampaign('a'), summary)).toEqual({
      day: 2,
      pot: 120,
      reputation: nextDayReputation(90),
      seed: 'a',
    });
  });

  it('repetir es volver a usar el mismo estado: mismo bote, reputación y semilla', () => {
    const today = startCampaign('a');
    nextDay(today, summary);
    expect(today).toEqual(startCampaign('a'));
  });

  it('cada día tiene su semilla y el mismo día, la misma', () => {
    const first = startCampaign('a');
    expect(daySeed(first)).toBe(daySeed(startCampaign('a')));
    expect(daySeed(nextDay(first, summary))).not.toBe(daySeed(first));
  });

  it('tras el último día se acaba la semana', () => {
    let campaign = startCampaign('a');
    for (let day = 1; day <= STORY_DAYS; day++) {
      expect(isWeekOver(campaign)).toBe(false);
      campaign = nextDay(campaign, summary);
    }
    expect(isWeekOver(campaign)).toBe(true);
  });

  it('la cola es estricta hasta el día 3', () => {
    expect([1, 2, 3, 7].map(canChooseCustomer)).toEqual([false, false, true, true]);
  });
});
