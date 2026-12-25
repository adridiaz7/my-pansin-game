import { describe, expect, it } from 'vitest';
import { MICROGAME_AREA } from '../../config';
import { isInside, type Rect } from '../../ui/coords';
import { alarmAt, cardAt, cardRects, CLOUD, COIN, JAR, SLOTS } from './layout';
import { SLEEPER } from './logic';

const table = MICROGAME_AREA.boss.full;
/** Entero dentro: las dos esquinas opuestas. */
const fits = ({ x, y, width, height }: Rect) =>
  isInside({ x, y }, table) && isInside({ x: x + width, y: y + height }, table);

describe('la mesa del sueño', () => {
  it('las cartas caben seguidas, sin solaparse y con sitio para el dedo', () => {
    for (const count of [3, 4, 5]) {
      const rects = cardRects(count);
      for (const [i, rect] of rects.entries()) {
        expect(fits(rect)).toBe(true);
        expect(Math.min(rect.width, rect.height)).toBeGreaterThanOrEqual(44);
        if (i > 0) expect(rect.x).toBeGreaterThan(rects[i - 1]!.x + rects[i - 1]!.width);
        expect(cardAt(count, { x: rect.x + rect.width / 2, y: rect.y + 10 })).toBe(i);
      }
    }
    expect(cardAt(3, { x: 0, y: 0 })).toBe(-1);
  });

  it('la nube y el tarro no se pisan', () => {
    expect(fits(CLOUD)).toBe(true);
    expect(fits(JAR)).toBe(true);
    expect(CLOUD.x + CLOUD.width).toBeLessThan(JAR.x);
    expect(COIN.x + COIN.r).toBeLessThan(CLOUD.x);
    expect(CLOUD.y + CLOUD.height).toBeLessThan(cardRects(3)[0]!.y);
  });

  it('hay un sitio por despertador y ninguno se confunde con otro', () => {
    expect(SLOTS).toHaveLength(SLEEPER.slots);
    const alarms = SLOTS.map((_, slot) => ({ slot, ringing: true, jumps: 0 }));
    for (const [i, at] of SLOTS.entries()) {
      expect(fits({ x: at.x - 45, y: at.y - 45, width: 90, height: 90 })).toBe(true);
      expect(at.x + 50).toBeLessThan(JAR.x);
      expect(alarmAt(alarms, at)).toBe(i);
    }
    expect(alarmAt(alarms, { x: 0, y: 0 })).toBe(-1);
    expect(alarmAt([{ slot: 0, ringing: false, jumps: 0 }], SLOTS[0]!)).toBe(-1);
  });
});
