import { describe, expect, it } from 'vitest';
import { commanderFrame, STAGE_MS } from './commanderTimeline';

describe('el comandante en pantalla', () => {
  it('entra entero, por delante del mostrador, y se asoma por detrás', () => {
    const entering = commanderFrame('enter', STAGE_MS.enter);
    expect(entering).toMatchObject({ scale: 1, behind: false, lowered: 1 });
    const leaning = commanderFrame('lean', STAGE_MS.lean);
    expect(leaning.behind).toBe(true);
    expect(leaning.scale).toBeGreaterThan(1);
    expect(leaning.fists).toBe(1);
  });

  it('no da saltos al pasar de una fase a otra', () => {
    const pairs = [
      ['enter', 'lean'],
      ['lean', 'ready'],
      ['ready', 'fall'],
    ] as const;
    for (const [from, to] of pairs) {
      const [end, start] = [commanderFrame(from, STAGE_MS[from]), commanderFrame(to, 0)];
      expect(start.y, `${from} → ${to}`).toBeCloseTo(end.y);
      expect(start.scale, `${from} → ${to}`).toBeCloseTo(end.scale);
    }
  });

  it('al caer se va de la pantalla y el mostrador vuelve a su sitio', () => {
    const gone = commanderFrame('fall', STAGE_MS.fall);
    expect(gone.y).toBeLessThan(-500);
    expect(gone.lowered).toBe(0);
    expect(gone.fists).toBe(0);
  });
});
