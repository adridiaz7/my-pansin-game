import { describe, expect, it } from 'vitest';
import { gapAt, LIPS } from './mouths';

describe('las bocas', () => {
  it.each(Object.entries(LIPS))(
    '%s: se abre por en medio y las comisuras no se mueven',
    (_, lips) => {
      const left = lips.line[0].x;
      const right = lips.line[lips.line.length - 1]!.x;
      expect(gapAt(lips, left, 1)).toBeNull();
      expect(gapAt(lips, right, 1)).toBeNull();
      const middle = gapAt(lips, (left + right) / 2, 1)!;
      expect(middle.drop).toBeCloseTo(lips.open);
      expect(gapAt(lips, left + 2, 1)!.drop).toBeLessThan(middle.drop / 2);
    },
  );

  it.each(Object.entries(LIPS))('%s: ni abierta del todo se sale de la cara', (_, lips) => {
    for (let { x } = lips.line[0]; x < lips.line[lips.line.length - 1]!.x; x++) {
      const gap = gapAt(lips, x, 1);
      // A la barbilla le tiene que quedar sitio.
      if (gap) expect(gap.top + gap.drop).toBeLessThan(lips.chin - 2);
    }
  });

  it('callada, no cambia nada', () => {
    expect(gapAt(LIPS.eloise, 260, 0)!.drop).toBe(0);
  });
});
