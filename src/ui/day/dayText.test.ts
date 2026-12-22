import { describe, expect, it } from 'vitest';
import { es } from '../../i18n/es';
import { clockText, verdict } from './dayText';

const DURATION = 300_000;

describe('la hora de la panadería', () => {
  it('va de la apertura al cierre en saltos de diez minutos', () => {
    expect(clockText(0, DURATION)).toBe('9:00');
    expect(clockText(DURATION / 2, DURATION)).toBe('13:00');
    expect(clockText(DURATION - 1, DURATION)).toBe('16:50');
  });

  it('pasado el cierre se queda en la hora de cerrar', () => {
    expect(clockText(DURATION * 2, DURATION)).toBe('17:00');
  });
});

describe('la frase de Pansín', () => {
  it.each([
    [{ reason: 'goal', stars: 3 }, es.day.verdicts.three],
    [{ reason: 'goal', stars: 2 }, es.day.verdicts.two],
    [{ reason: 'goalMissed', stars: 1 }, es.day.verdicts.missed],
    [{ reason: 'reputation', stars: 1 }, es.day.verdicts.reputation],
  ] as const)('%o', (summary, phrase) => {
    expect(verdict(summary)).toBe(phrase);
  });
});
