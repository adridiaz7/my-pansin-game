import { describe, expect, it } from 'vitest';
import type { BossEvents, BossResult } from '../../core/boss';
import { createEventBus } from '../../core/events';
import { createRng } from '../../core/rng';
import { SHOW } from '../shared/show';
import { createFlock, FLOCK, type Flock } from './encore';
import { createBohemio } from './fight';
import { FRIED } from './logic';

const flock = (seed = 'pollo', speed = 1) => createFlock({ rng: createRng(seed), speed });

/** Toca al que antes se va a escapar, si hay alguno a la vista. */
function catchOne(birds: Flock): boolean {
  const next = [...birds.chickens].sort(
    (a, b) => (b.dir > 0 ? b.x : -b.x + 1_260) - (a.dir > 0 ? a.x : -a.x + 1_260),
  )[0];
  return !!next && birds.tap(next.x, next.y);
}

describe('la bandada', () => {
  it('empieza con pollos a la vista y no para de soltar', () => {
    const birds = flock();
    expect(birds.chickens.length).toBeGreaterThan(0);
    const seen = new Set<number>();
    for (let ms = 0; ms < 10_000; ms += 20) {
      birds.advance(20);
      for (const { id, x, y } of birds.chickens) {
        seen.add(id);
        expect(x).toBeGreaterThanOrEqual(FLOCK.minX);
        expect(x).toBeLessThanOrEqual(FLOCK.maxX);
        expect(y).toBeGreaterThan(200);
        expect(y).toBeLessThan(500);
      }
    }
    expect(seen.size).toBeGreaterThanOrEqual(Math.floor(10_000 / FLOCK.everyMs));
  });

  it('cruzan de un lado a otro y se escapan', () => {
    const birds = flock();
    const [first] = birds.chickens;
    birds.advance(500);
    const later = birds.chickens.find(({ id }) => id === first!.id)!;
    expect(Math.sign(later.x - first!.x)).toBe(first!.dir);
    birds.advance(6_000);
    expect(birds.chickens.some(({ id }) => id === first!.id)).toBe(false);
  });

  it('se atrapan tocándolos, uno por toque, y tocar en vacío no hace nada', () => {
    const birds = flock();
    const [first] = birds.chickens;
    const count = birds.chickens.length;
    expect(birds.tap(first!.x, first!.y - FLOCK.reach - 100)).toBe(false);
    expect(birds.tap(first!.x + FLOCK.reach - 5, first!.y)).toBe(true);
    expect(birds.chickens).toHaveLength(count - 1);
    expect(birds.tap(first!.x, first!.y)).toBe(false);
  });
});

/** Alguien que juega bien el cubo, con `ignored` carcajadas sin barrer, y atrapa cada `tapMs`. */
function human(seed: string, ignored = 0, tapMs = 600) {
  const bus = createEventBus<BossEvents>();
  const ended: BossResult[] = [];
  bus.on('bossEnded', (result) => ended.push(result));
  const { show, chicken, birds, fight } = createBohemio({ bus, rng: createRng(seed), speed: 1 });
  let target = 0;
  let targetMs = 0;
  let hairMs = 0;
  let slamMs = 0;
  let catchMs = 0;
  let laughs = 0;
  let wasHairy = false;
  for (let ms = 0; !fight.result; ms += 10) {
    if (ms > 200_000) throw new Error('No acaba');
    if (show.stage === 'encore') {
      catchMs += 10;
      if (catchMs >= tapMs && catchOne(birds)) {
        show.earn(FLOCK.coins);
        catchMs = 0;
      }
    } else if (chicken.phase === 'finale') {
      slamMs = chicken.runner?.state === 'run' ? slamMs + 10 : 0;
      if (slamMs >= 600) {
        chicken.slam(chicken.runner!.x);
        slamMs = 0;
      }
    } else if (chicken.hairy) {
      if (!wasHairy) laughs++;
      wasHairy = true;
      hairMs += 10;
      if (hairMs > 500 && !(laughs <= ignored && hairMs < FRIED.spoilMs + 100)) chicken.sweep(6);
    } else {
      wasHairy = false;
      hairMs = 0;
      const next = [...chicken.flying].sort((a, b) => a.landsInMs - b.landsInMs)[0];
      if (next && next.toX !== target && (targetMs += 10) >= 400) {
        target = next.toX;
        chicken.moveTo(target);
        targetMs = 0;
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
