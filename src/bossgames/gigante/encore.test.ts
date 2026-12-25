import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import { createHoard, HOARD, type Hoard } from './encore';

const hoard = (seed = 'botin', speed = 1) => createHoard({ rng: createRng(seed), speed });
const twenty = (dice: Hoard) => dice.dice.find(({ face }) => face === 20);

/** Deja pasar el tiempo hasta que haya a la vista un dado de la clase pedida. */
function waitFor(dice: Hoard, wanted: (face: number) => boolean) {
  for (let ms = 0; ms < 10_000; ms += 20) {
    dice.advance(20);
    const found = dice.dice.find(({ face }) => wanted(face));
    if (found) return found;
  }
  throw new Error('No sale');
}

describe('la lluvia de dados', () => {
  it('nada más empezar ya hay un 20 que tocar', () => {
    const dice = hoard();
    dice.advance(1);
    expect(twenty(dice)).toBeDefined();
  });

  it('caen por debajo del cartel del extra, dentro de la mesa y sin pisarse', () => {
    const dice = hoard();
    for (let ms = 0; ms < 15_000; ms += 20) {
      dice.advance(20);
      const now = dice.dice;
      for (const [i, { x, y, face }] of now.entries()) {
        expect(face).toBeGreaterThanOrEqual(1);
        expect(face).toBeLessThanOrEqual(20);
        expect(x - HOARD.radius).toBeGreaterThanOrEqual(312);
        expect(x + HOARD.radius).toBeLessThanOrEqual(944);
        // El cartel acaba en y = 216.
        expect(y - HOARD.radius).toBeGreaterThan(216);
        expect(y + HOARD.radius).toBeLessThanOrEqual(524);
        for (const other of now.slice(i + 1)) {
          expect(Math.hypot(other.x - x, other.y - y)).toBeGreaterThan(HOARD.radius * 2);
        }
      }
    }
  });

  it('se tocan bien con el dedo', () => {
    expect(HOARD.reach * 2).toBeGreaterThanOrEqual(44);
    expect(HOARD.reach).toBeGreaterThanOrEqual(HOARD.radius);
  });

  it('salen bastantes 20 para llegar al máximo en unos 15 s', () => {
    const seen = new Set<number>();
    const dice = hoard();
    for (let ms = 0; ms < 15_000; ms += 20) {
      dice.advance(20);
      for (const die of dice.dice) if (die.face === 20) seen.add(die.id);
    }
    expect(seen.size).toBeGreaterThanOrEqual(20);
  });

  it('un 20 tocado es tuyo, una sola vez', () => {
    const dice = hoard();
    const die = waitFor(dice, (face) => face === 20);
    expect(dice.tap(die.x, die.y)).toBe('twenty');
    expect(dice.dice.some(({ id }) => id === die.id)).toBe(false);
    expect(dice.tap(die.x, die.y)).toBeNull();
  });

  it('otro número solo dice «bah», y tocar en vacío nada', () => {
    const dice = hoard();
    const die = waitFor(dice, (face) => face !== 20);
    expect(dice.tap(die.x, die.y - 200)).toBeNull();
    expect(dice.tap(die.x, die.y)).toBe('bah');
  });
});
