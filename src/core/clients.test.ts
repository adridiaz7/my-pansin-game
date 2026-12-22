import { describe, expect, it } from 'vitest';
import { CLIENT_TYPES } from './clients';

describe('fichas de cliente', () => {
  it('la abuela tiene más paciencia que la monja, y la monja más que el luchador', () => {
    const { abuela, monja, luchador } = CLIENT_TYPES;
    expect(abuela.patienceMs).toBeGreaterThan(monja.patienceMs);
    expect(monja.patienceMs).toBeGreaterThan(luchador.patienceMs);
  });
});
