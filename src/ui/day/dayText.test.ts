import { describe, expect, it } from 'vitest';
import { es } from '../../i18n/es';
import { remainingText, verdict } from './dayText';

const DURATION = 180_000;

describe('el tiempo que queda', () => {
  it('va en minutos y segundos, sin llegar a cero antes de tiempo', () => {
    expect(remainingText(0, DURATION)).toBe('3:00');
    expect(remainingText(1, DURATION)).toBe('3:00');
    expect(remainingText(DURATION - 65_000, DURATION)).toBe('1:05');
    expect(remainingText(DURATION - 1, DURATION)).toBe('0:01');
  });

  it('pasado el cierre se queda en cero', () => {
    expect(remainingText(DURATION, DURATION)).toBe('0:00');
    expect(remainingText(DURATION * 2, DURATION)).toBe('0:00');
  });
});

describe('la frase de Pansin', () => {
  it.each([
    [{ reason: 'goal', stars: 3 }, es.day.verdicts.three],
    [{ reason: 'goal', stars: 2 }, es.day.verdicts.two],
    [{ reason: 'goalMissed', stars: 1 }, es.day.verdicts.missed],
    [{ reason: 'reputation', stars: 1 }, es.day.verdicts.reputation],
  ] as const)('%o', (summary, phrase) => {
    expect(verdict(summary)).toBe(phrase);
  });
});
