import { describe, expect, it } from 'vitest';
import { LESSONS, pretended } from './lessons';

describe('las lecciones de Ventosín', () => {
  it('lo que se ilumina cabe en la pantalla y no lo tapa él', () => {
    for (const { focus, at } of Object.values(LESSONS)) {
      if (!focus) continue;
      expect(focus.x + focus.width).toBeLessThanOrEqual(960);
      expect(focus.y + focus.height).toBeLessThanOrEqual(540);
      if (at) expect(at.x + at.size * 0.4).toBeLessThan(focus.x);
    }
  });

  it('el váter se llena de mentira hasta cinco, y solo mientras lo cuenta', () => {
    expect(pretended('turned', 9_000, 1)).toBeNull();
    expect(pretended('ifFive', 0, 1)).toBe(1);
    expect(pretended('ifFive', 2_200, 1)).toBe(5);
    expect(pretended('overflow', 0, 1)).toBe(5);
    expect(pretended(undefined, 0, 1)).toBeNull();
  });
});
