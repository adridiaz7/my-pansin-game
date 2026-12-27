import { describe, expect, it } from 'vitest';
import { DAY_UI } from '../../config';
import { isInside } from '../coords';
import { CHIP } from '../day/chip';
import { CHOICE_HAND, isTimeToTeach, waitingLight } from './choiceLesson';
import { TEACHER_BOX } from '../story/storyLayout';
import { slotRect } from './queueLayout';

const quiet = { day: DAY_UI.chooseFromDay, waiting: 1, serving: false, busyEvent: false };

describe('la explicación de la cola elegible', () => {
  it('sale el día que se desbloquea, con alguien esperando', () => {
    expect(isTimeToTeach(quiet)).toBe(true);
    expect(isTimeToTeach({ ...quiet, day: DAY_UI.chooseFromDay - 1 })).toBe(false);
    expect(isTimeToTeach({ ...quiet, day: DAY_UI.chooseFromDay + 1 })).toBe(false);
    expect(isTimeToTeach({ ...quiet, waiting: 0 })).toBe(false);
  });

  it('no interrumpe un pedido ni un suceso', () => {
    expect(isTimeToTeach({ ...quiet, serving: true })).toBe(false);
    expect(isTimeToTeach({ ...quiet, busyEvent: true })).toBe(false);
  });

  it('ilumina a los que esperan, ni al atendido ni al marcador, y nada tapa la cola', () => {
    for (const waiting of [1, 2, 3]) {
      const light = waitingLight(waiting);
      for (let slot = 1; slot <= waiting; slot++) {
        const { x, y, width, height } = slotRect(slot);
        expect(isInside({ x: x + width / 2, y: y + height / 2 }, light)).toBe(true);
      }
      const attended = slotRect(0);
      expect(light.x).toBeGreaterThan(attended.x + attended.width);
      expect(light.x + light.width).toBeLessThanOrEqual(CHIP.x);
      expect(isInside(CHOICE_HAND, light)).toBe(false);
      expect(TEACHER_BOX.y).toBeGreaterThan(light.y + light.height);
    }
  });
});
