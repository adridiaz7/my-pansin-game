import { describe, expect, it } from 'vitest';
import { DAY, RANSOM } from '../config';
import { es } from './es';
import { coins, money } from './money';

describe('el dinero en pantalla', () => {
  it('se ve inflado y con sus puntos', () => {
    expect(money(RANSOM.total)).toBe('26.000.000');
    expect(money(125)).toBe('1.250.000');
    expect(money(2)).toBe('20.000');
    expect(money(0)).toBe('0');
  });

  it('lo que cuenta Pansin es verdad: el rescate y el objetivo del primer día', () => {
    // En palabras, que lo dice en voz alta: si cambia la cifra, cambia la frase.
    expect(money(RANSOM.total)).toBe('26.000.000');
    expect(es.story.ransom).toContain('Veintiséis millones');
    expect(money(DAY.goal)).toBe('2.000.000');
    expect(es.story.goal).toContain('Dos millones');
  });

  it('en el infinito se cuenta por unidad: un pedido de 8 suma 8', () => {
    expect(coins(8)).toBe('8');
    expect(coins(0)).toBe('0');
    expect(coins(1234)).toBe('1.234');
  });

  it('ninguna frase con dinero enseña la cifra de dentro', () => {
    expect(es.day.robbed(40)).toContain('400.000');
    expect(es.finale.counted(2600, 2600)).toBe('26.000.000 de 26.000.000');
    const { sculpture, bohemio, pirata, gigante, informatico, dormilon } = es.boss;
    for (const { encore } of [sculpture, bohemio, pirata, gigante, informatico, dormilon]) {
      expect(encore.prize(16)).toContain('160.000');
      expect(encore.counter(4, 16)).toContain('40.000');
    }
  });
});
