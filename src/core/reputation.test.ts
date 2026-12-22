import { describe, expect, it } from 'vitest';
import { REPUTATION } from '../config';
import { createReputation, nextDayReputation } from './reputation';

const { start, max, streakLength } = REPUTATION;

describe('reputación', () => {
  it('servir a un cliente sube la reputación', () => {
    const reputation = createReputation(start);
    const changes = reputation.serve(false);
    expect(reputation.value).toBeGreaterThan(start);
    expect(changes).toEqual([{ from: start, to: reputation.value, reason: 'served' }]);
  });

  it('perder un cliente baja la reputación', () => {
    const reputation = createReputation(start);
    const changes = reputation.lose(false);
    expect(reputation.value).toBeLessThan(start);
    expect(changes).toEqual([{ from: start, to: reputation.value, reason: 'lost' }]);
  });

  it('un paso fallado baja la reputación menos que perder un cliente', () => {
    const failed = createReputation(start);
    const lost = createReputation(start);
    failed.stepFailed(false);
    lost.lose(false);
    expect(failed.value).toBeLessThan(start);
    expect(failed.value).toBeGreaterThan(lost.value);
  });

  it('una racha de perfectos da un extra', () => {
    const reputation = createReputation(start);
    for (let i = 1; i < streakLength; i++) reputation.serve(true);
    const changes = reputation.serve(true);
    expect(changes.map((change) => change.reason)).toEqual(['served', 'streak']);
    expect(reputation.perfectStreak).toBe(streakLength);
  });

  it('un fallo, una pérdida o un pedido con fallos reinician la racha', () => {
    for (const cut of ['stepFailed', 'lose', 'serve'] as const) {
      const reputation = createReputation(start);
      reputation.serve(true);
      if (cut === 'serve') reputation.serve(false);
      else reputation[cut](false);
      expect(reputation.perfectStreak).toBe(0);
      expect(reputation.bestStreak).toBe(1);
    }
  });

  it('al principio de la jornada se castiga menos', () => {
    for (const punish of ['stepFailed', 'lose'] as const) {
      const early = createReputation(start);
      const late = createReputation(start);
      early[punish](true);
      late[punish](false);
      expect(early.value).toBeGreaterThan(late.value);
      expect(Number.isInteger(early.value)).toBe(true);
    }
  });

  it('la reputación no pasa del máximo ni baja de cero', () => {
    const top = createReputation(max);
    expect(top.serve(false)).toEqual([]);
    expect(top.value).toBe(max);
    const bottom = createReputation(1);
    bottom.lose(false);
    expect(bottom.value).toBe(0);
    expect(bottom.lose(false)).toEqual([]);
  });

  it('la reputación se arrastra solo en parte al día siguiente', () => {
    expect(nextDayReputation(start)).toBe(start);
    expect(nextDayReputation(max)).toBeGreaterThan(start);
    expect(nextDayReputation(max)).toBeLessThan(max);
    expect(nextDayReputation(0)).toBeGreaterThan(0);
    expect(nextDayReputation(0)).toBeLessThan(start);
  });
});
