import { describe, expect, it } from 'vitest';
import type { BossEvents, BossResult } from '../../core/boss';
import { createEventBus } from '../../core/events';
import { createRng } from '../../core/rng';
import type { Point } from '../../ui/coords';
import { SHOW } from '../shared/show';
import { createRings, RINGS, type Rings } from './encore';
import { createPirata } from './fight';

const rings = (seed = 'aro') => createRings({ rng: createRng(seed) });

/** Revienta el que antes se va a escapar. */
function popOne(all: Rings): boolean {
  const next = [...all.rings].sort((a, b) => b.x - a.x)[0];
  return !!next && all.tap(next.x, next.y);
}

describe('los aros de humo', () => {
  it('empiezan con alguno a la vista y no paran de salir', () => {
    const all = rings();
    expect(all.rings.length).toBeGreaterThan(0);
    const seen = new Set<number>();
    for (let ms = 0; ms < 10_000; ms += 20) {
      all.advance(20);
      for (const { id, x, y } of all.rings) {
        seen.add(id);
        expect(x).toBeGreaterThanOrEqual(RINGS.minX);
        expect(x).toBeLessThanOrEqual(RINGS.maxX);
        expect(y).toBeGreaterThan(180);
        expect(y).toBeLessThan(500);
      }
    }
    expect(seen.size).toBeGreaterThanOrEqual(Math.floor(10_000 / RINGS.everyMs));
  });

  it('se revientan tocándolos, uno por toque', () => {
    const all = rings();
    const [first] = all.rings;
    const count = all.rings.length;
    expect(all.tap(first!.x, first!.y - RINGS.reach - 100)).toBe(false);
    expect(all.tap(first!.x + RINGS.reach - 5, first!.y)).toBe(true);
    expect(all.rings).toHaveLength(count - 1);
    expect(all.tap(first!.x, first!.y)).toBe(false);
  });
});

/** Alguien que repasa a 230 px/s, deja sin limpiar `ignored` toses y revienta un aro cada `tapMs`. */
function human(seed: string, ignored = 0, tapMs = 600) {
  const bus = createEventBus<BossEvents>();
  const ended: BossResult[] = [];
  bus.on('bossEnded', (result) => ended.push(result));
  const { show, smoke, rings, fight } = createPirata({ bus, rng: createRng(seed), speed: 1 });
  let id = 0;
  let waitMs = 0;
  let popMs = 0;
  let at: Point = { x: 0, y: 0 };
  let coughs = 0;
  let blind = false;
  let hadBlots = false;
  for (let ms = 0; !fight.result; ms += 10) {
    if (ms > 200_000) throw new Error('No acaba');
    const { signal, blots } = smoke;
    if (blots.length > 0 && !hadBlots) {
      blind = coughs++ < ignored;
      waitMs = 450;
    }
    hadBlots = blots.length > 0;
    if (show.stage === 'encore') {
      popMs += 10;
      if (popMs >= tapMs && popOne(rings)) {
        show.earn(RINGS.coins);
        popMs = 0;
      }
    } else if (waitMs > 0) waitMs -= 10;
    else if (signal && smoke.step === 'draw' && show.stage === 'fight') {
      if (signal.id !== id) {
        id = signal.id;
        at = signal.dots[0]!;
        waitMs = 600;
      } else if (blots.length > 0 && !blind) {
        const { x, y } = blots[0]!;
        const side = Math.floor(ms / 100) % 2 ? 18 : -18;
        smoke.drag({ x: x + side, y }, { x: x + side + 4, y });
      } else {
        const goal = signal.dots[Math.min(signal.head, signal.dots.length - 1)]!;
        const far = Math.hypot(goal.x - at.x, goal.y - at.y);
        const move = Math.min(1, 2.3 / (far || 1));
        const next = { x: at.x + (goal.x - at.x) * move, y: at.y + (goal.y - at.y) * move };
        smoke.drag(at, next);
        at = next;
      }
    }
    fight.advance(10);
  }
  return { ended, extra: show.extra };
}

const seeds = Array.from({ length: 20 }, (_, i) => `s${i}`);
const mean = (values: number[]) => values.reduce((a, b) => a + b) / values.length;
const extras = (ignored: number, tapMs?: number) =>
  mean(seeds.map((seed) => human(seed, ignored, tapMs).extra));

describe('la pelea entera', () => {
  it('quien juega bien roza el extra máximo, y se cobra una sola vez', () => {
    for (const seed of seeds) {
      const { ended, extra } = human(seed);
      expect(ended).toEqual([
        { completed: true, pieces: 7, total: 7, eaten: 0, coins: 80 + extra, leftMs: 0 },
      ]);
    }
    expect(extras(0)).toBeGreaterThanOrEqual(SHOW.encore.maxCoins - 4);
  });

  it('con menos tiempo, menos extra', () => {
    const [none, one, two] = [extras(0), extras(1), extras(2)];
    expect(one).toBeLessThan(none);
    expect(one).toBeGreaterThan(10);
    expect(two).toBeLessThan(one);
  });

  it('el máximo no sale regalado a quien va despacio', () => {
    expect(extras(0, 1_200)).toBeLessThan(SHOW.encore.maxCoins - 8);
  });
});
