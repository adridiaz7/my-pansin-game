import { describe, expect, it } from 'vitest';
import { REPUTATION, STORY_DAYS, WEEK } from '../../config';
import { nextDayReputation } from '../../core/reputation';
import {
  canChooseCustomer,
  dayPlan,
  daySeed,
  isWeekOver,
  nextDay,
  repeatDay,
  restartCampaign,
  startCampaign,
} from './campaign';

const summary = { potEnd: 120, reputationEnd: 90, clue: false };

describe('la curva de la semana', () => {
  const plans = Array.from({ length: STORY_DAYS }, (_, i) => dayPlan(i + 1));
  const pairs = plans.slice(1).map((plan, i) => [plans[i]!, plan] as const);

  it('tiene un plan por día, y pasada la semana vale el último', () => {
    expect(WEEK).toHaveLength(STORY_DAYS);
    expect(dayPlan(STORY_DAYS + 1)).toEqual(dayPlan(STORY_DAYS));
  });

  it('cada día pide más monedas que el anterior', () => {
    for (const [before, after] of pairs) expect(after.goal).toBeGreaterThan(before.goal);
  });

  it('la dificultad no afloja de un día a otro', () => {
    for (const [before, after] of pairs) {
      expect(after.hardShare).toBeGreaterThanOrEqual(before.hardShare);
    }
  });
});

describe('los sucesos de la semana', () => {
  const EVENTS = ['quakes', 'papers', 'blackouts', 'dwarfs', 'rush'] as const;

  it('el que se estrena sigue saliendo todos los días siguientes, y el último salen todos', () => {
    for (const event of EVENTS) {
      const days = WEEK.map((plan) => Number(plan[event] ?? 0) > 0);
      expect(days.indexOf(true), event).toBeGreaterThan(0);
      expect(days.slice(days.indexOf(true)), event).not.toContain(false);
    }
  });

  it('se repiten el día que se estrenan', () => {
    for (const event of ['quakes', 'papers', 'blackouts', 'dwarfs'] as const) {
      expect(WEEK.find((plan) => plan[event])![event], event).toBeGreaterThan(1);
    }
  });
});

describe('la semana en memoria', () => {
  it('empieza el día 1, sin bote y con la reputación inicial', () => {
    expect(startCampaign('a')).toEqual({
      day: 1,
      pot: 0,
      clue: false,
      reputation: REPUTATION.start,
      seed: 'a',
      attempt: 1,
    });
  });

  it('el día siguiente suma el bote y arrastra parte de la reputación', () => {
    expect(nextDay(startCampaign('a'), summary)).toEqual({
      day: 2,
      pot: 120,
      clue: false,
      reputation: nextDayReputation(90),
      seed: 'a',
      attempt: 1,
    });
  });

  it('la pista de los enanos se conserva hasta el final de la semana', () => {
    const found = nextDay(startCampaign('a'), { ...summary, clue: true });
    expect(found.clue).toBe(true);
    expect(nextDay(found, summary).clue).toBe(true);
    expect(restartCampaign(found).clue).toBe(false);
  });

  it('repetir conserva el día, el bote y la reputación, pero trae otros clientes', () => {
    const today = nextDay(startCampaign('a'), summary);
    const again = repeatDay(today);
    expect(again).toEqual({ ...today, attempt: 2 });
    const seeds = [today, again, repeatDay(again)].map(daySeed);
    expect(new Set(seeds).size).toBe(3);
  });

  it('el día siguiente vuelve a contar los intentos desde el primero', () => {
    expect(nextDay(repeatDay(startCampaign('a')), summary).attempt).toBe(1);
  });

  it('empezar de nuevo es otra semana, con otros clientes', () => {
    const again = restartCampaign(nextDay(startCampaign('a'), summary));
    expect(again).toEqual(startCampaign(again.seed));
    expect(daySeed(again)).not.toBe(daySeed(startCampaign('a')));
  });

  it('con la misma semilla inicial, las repeticiones también son reproducibles', () => {
    const play = () => daySeed(repeatDay(restartCampaign(startCampaign('a'))));
    expect(play()).toBe(play());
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
