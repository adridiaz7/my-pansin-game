import { describe, expect, it } from 'vitest';
import type { DaySummary } from '../../core/day';
import { resultButtons } from './panelLayout';
import { resultRows, SHEET, VERDICT } from './resultsLayout';

const summary = {
  outcome: 'passed',
  served: 9,
  perfect: 7,
  lostByPatience: 1,
  lostByRetries: 2,
  streakBest: 6,
  streakEarned: 40,
  stolen: 0,
  clue: false,
  boss: { pieces: 5, total: 7, coins: 80 },
} as DaySummary;

describe('el resumen del día', () => {
  it('cuenta lo del día, con los perdidos sumados', () => {
    expect(resultRows(summary, 'Pirata').map(({ value }) => value)).toEqual([
      '9',
      '7',
      '3',
      '+400.000',
      '+800.000',
    ]);
    expect(resultRows(summary, 'Pirata').at(-1)!.label).toBe('Pirata 5/7');
  });

  it('lo que no ha pasado no sale: ni racha sin objetivo, ni jefe, ni robo', () => {
    const failed = { ...summary, outcome: 'failed', boss: null } as unknown as DaySummary;
    expect(resultRows(failed, 'Pirata')).toHaveLength(3);
    expect(resultRows({ ...summary, stolen: 30, clue: true } as DaySummary, 'x')).toHaveLength(7);
  });

  it('ni los botones ni el bocadillo pisan el papel', () => {
    for (const copy of [true, false]) {
      for (const button of Object.values(resultButtons(copy))) {
        expect(button.y).toBeGreaterThan(SHEET.y + SHEET.height + 11);
        expect(button.y + button.height).toBeLessThanOrEqual(540);
      }
    }
    expect(VERDICT.rect.x).toBeGreaterThan(SHEET.x + SHEET.width + 22);
  });
});
