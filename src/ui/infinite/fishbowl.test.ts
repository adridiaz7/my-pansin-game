import { describe, expect, it } from 'vitest';
import { CLIENT_SPRITE } from '../client/clientArt';
import { BOWLS } from './fishbowl';

describe('la pecera', () => {
  const worn = Object.entries(BOWLS).flatMap(([id, bowl]) => (bowl ? [{ id, ...bowl }] : []));

  it('la llevan todos menos quien ya trae casco', () => {
    const without = Object.entries(BOWLS).flatMap(([id, bowl]) => (bowl ? [] : [id]));
    expect(without.sort()).toEqual(['buzo', 'esbirro']);
  });

  it.each(worn)('la de $id se apoya en los hombros, dentro de su dibujo', ({ x, y, radius }) => {
    expect(x - radius).toBeGreaterThan(0);
    expect(x + radius).toBeLessThan(CLIENT_SPRITE.width * 2);
    // El aro, que va bajo la bola, no llega a meterse en el mostrador.
    expect(y + radius * 1.25).toBeLessThanOrEqual(CLIENT_SPRITE.height * 2);
  });
});
