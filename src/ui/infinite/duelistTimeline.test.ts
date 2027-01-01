import { describe, expect, it } from 'vitest';
import { DUELIST_MS, duelistFrame, LANDING } from './duelistTimeline';

describe('la llegada del jefe', () => {
  it('cae desde fuera de la pantalla y se queda de pie', () => {
    expect(duelistFrame('flee', 0).height).toBe(1);
    expect(duelistFrame('enter', 0).height).toBe(1);
    expect(duelistFrame('enter', DUELIST_MS.enter * LANDING).height).toBeCloseTo(0);
    expect(duelistFrame('enter', DUELIST_MS.enter)).toMatchObject({ height: 0, blade: 0 });
  });

  it('cada momento empieza donde acabó el anterior', () => {
    const order = ['flee', 'enter', 'lean', 'ready'] as const;
    for (let i = 1; i < order.length; i++) {
      const end = duelistFrame(order[i - 1]!, DUELIST_MS[order[i - 1]!]);
      const start = duelistFrame(order[i]!, 0);
      for (const key of ['height', 'squash', 'blade', 'lowered'] as const) {
        expect(start[key], `${order[i]}: ${key}`).toBeCloseTo(end[key]);
      }
    }
  });

  it('al acabar, el mostrador vuelve a su sitio', () => {
    expect(duelistFrame('fall', 0).lowered).toBe(1);
    expect(duelistFrame('fall', DUELIST_MS.fall).lowered).toBe(0);
  });
});
