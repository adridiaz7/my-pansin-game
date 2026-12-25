import { describe, expect, it } from 'vitest';
import { MICROGAME_AREA } from '../../../config';
import { MARK_SPOTS, STATUE_PARTS } from '../../../core/sculpture';
import { isInside } from '../../coords';
import { handAt, markAt, markUnder, REACH, touchesHand } from './layout';

describe('dónde se toca la estatua', () => {
  const all = STATUE_PARTS.flatMap((part) => MARK_SPOTS.map((spot) => ({ part, spot })));

  it('todas las marcas caen en la mesa del jefe', () => {
    for (const mark of all) expect(isInside(markAt(mark), MICROGAME_AREA.boss.full)).toBe(true);
  });

  it('la marca buena y la falsa nunca se confunden: están lejos una de otra', () => {
    for (const a of all) {
      for (const b of all) {
        if (Math.abs(STATUE_PARTS.indexOf(a.part) - STATUE_PARTS.indexOf(b.part)) < 2) continue;
        const [p, q] = [markAt(a), markAt(b)];
        expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan(50);
      }
    }
  });

  it('el dedo coge la más cercana, y ninguna si cae lejos', () => {
    const marks = [
      { id: 1, part: 'quiff', spot: 2, trap: false },
      { id: 2, part: 'belly', spot: 2, trap: true },
    ] as const;
    const { x, y } = markAt(marks[0]);
    expect(markUnder({ x: x + 10, y }, marks)?.id).toBe(1);
    expect(markUnder({ x: x + REACH.mark + 1, y }, marks)).toBeUndefined();
  });

  it('la mano sale de su lado y llega a la parte que quiere', () => {
    const near = handAt({ part: 'face', reach: 0 });
    const far = handAt({ part: 'face', reach: 1 });
    expect(near.x).toBeLessThan(far.x);
    expect(touchesHand(far, { part: 'face', reach: 1 })).toBe(true);
    expect(touchesHand(far, { part: 'face', reach: 0 })).toBe(false);
    expect(touchesHand(far, null)).toBe(false);
  });
});
