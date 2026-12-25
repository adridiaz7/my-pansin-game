import { describe, expect, it } from 'vitest';
import type { BossEvents, BossResult } from '../../core/boss';
import { createEventBus } from '../../core/events';
import { createRng } from '../../core/rng';
import { SHOW } from '../shared/show';
import { createSheep, SHEEP, type Flock, type Sheep } from './encore';
import { createNight } from './fight';

const flock = (seed = 'oveja', speed = 1) => createSheep({ rng: createRng(seed), speed });
const airborne = (sheep: Flock) => sheep.sheep.filter(({ air }) => air);
/** La que antes va a aterrizar. */
const next = (sheep: Flock): Sheep | undefined => airborne(sheep).sort((a, b) => a.x - b.x)[0];
const countOne = (sheep: Flock) => {
  const one = next(sheep);
  return !!one && sheep.tap(one.x, one.y);
};

describe('las ovejas', () => {
  it('empieza con alguna saltando y no para de soltar', () => {
    const sheep = flock();
    expect(airborne(sheep).length).toBeGreaterThan(0);
    const seen = new Set<number>();
    for (let ms = 0; ms < 10_000; ms += 20) {
      sheep.advance(20);
      for (const { id, x } of sheep.sheep) {
        seen.add(id);
        expect(x).toBeGreaterThanOrEqual(SHEEP.endX);
        expect(x).toBeLessThanOrEqual(SHEEP.startX);
      }
    }
    expect(seen.size).toBeGreaterThanOrEqual(Math.floor(10_000 / SHEEP.everyMs));
  });

  it('corren hacia él, saltan la valla y se van', () => {
    const sheep = flock();
    const { id, x } = sheep.sheep.at(-1)!;
    let highest = SHEEP.groundY;
    let last = x;
    for (let ms = 0; ms < 4_000; ms += 20) {
      sheep.advance(20);
      const one = sheep.sheep.find((other) => other.id === id);
      if (!one) break;
      expect(one.x).toBeLessThan(last);
      last = one.x;
      highest = Math.min(highest, one.y);
      if (Math.abs(one.x - SHEEP.fenceX) >= SHEEP.jumpHalf) expect(one.y).toBe(SHEEP.groundY);
    }
    expect(sheep.sheep.some((other) => other.id === id)).toBe(false);
    expect(highest).toBeLessThanOrEqual(SHEEP.groundY - SHEEP.minJump + 1);
  });

  it('nunca suben hasta el cartel del extra, y se tocan bien con el dedo', () => {
    // El cartel acaba en y = 216 (`../shared/ShowView.ts`).
    expect(SHEEP.groundY - SHEEP.maxJump - SHEEP.halfHeight).toBeGreaterThan(216);
    expect(SHEEP.reach * 2).toBeGreaterThanOrEqual(44);
  });

  it('solo se cuentan en el aire, una por toque, y la cuenta sube', () => {
    const sheep = flock();
    const grounded = sheep.sheep.find(({ air }) => !air);
    if (grounded) expect(sheep.tap(grounded.x, grounded.y)).toBe(false);
    expect(sheep.tap(0, 0)).toBe(false);
    expect(sheep.counted).toBe(0);
    const one = next(sheep)!;
    const before = sheep.sheep.length;
    expect(sheep.tap(one.x + SHEEP.reach - 5, one.y)).toBe(true);
    expect(sheep.counted).toBe(1);
    expect(sheep.sheep).toHaveLength(before - 1);
    expect(sheep.tap(one.x, one.y)).toBe(false);
    sheep.advance(1_000);
    expect(countOne(sheep)).toBe(true);
    expect(sheep.counted).toBe(2);
  });

  it('en el suelo no se puede', () => {
    const sheep = flock();
    for (let ms = 0; ms < 3_000; ms += 20) {
      sheep.advance(20);
      for (const one of sheep.sheep.filter(({ air }) => !air)) {
        const near = airborne(sheep).some(
          (other) => Math.hypot(other.x - one.x, other.y - one.y) <= SHEEP.reach,
        );
        if (!near) expect(sheep.tap(one.x, one.y)).toBe(false);
      }
    }
  });
});

/**
 * La noche entera: acierta a los 2,7 s (en la fase 2, a los 3 y 3,9), falla `misses` sueños, apaga cada
 * 700 ms y en el bis cuenta una oveja cada `tapMs`.
 */
function night(seed: string, misses = 0, tapMs = 600) {
  const bus = createEventBus<BossEvents>();
  const ended: BossResult[] = [];
  bus.on('bossEnded', (result) => ended.push(result));
  const { show, sleeper, sheep, fight } = createNight({ bus, rng: createRng(seed), speed: 1 });
  let dreams = 0;
  let id = 0;
  let waitMs = 0;
  let spare = 0;
  for (let ms = 0; !fight.result; ms += 10) {
    if (ms > 200_000) throw new Error('No acaba');
    const { dream, alarms } = sleeper;
    if (show.stage === 'encore') {
      waitMs += 10;
      if (waitMs >= tapMs && countOne(sheep)) {
        show.earn(SHEEP.coins);
        waitMs = 0;
      }
    } else if (show.stage === 'fight' && alarms) {
      waitMs += 10;
      if (waitMs >= 700) {
        spare = fight.leftMs;
        sleeper.silence(alarms.findIndex(({ ringing }) => ringing));
        waitMs = 0;
      }
    } else if (show.stage === 'fight' && dream && sleeper.outcome === null) {
      if (dream.id !== id) {
        id = dream.id;
        waitMs = 0;
        dreams++;
      }
      waitMs += 10;
      const miss = dreams > 2 && dreams <= 2 + misses;
      const right = dream.cards.findIndex(
        (card) => dream.answer.includes(card) && !dream.picked.includes(card),
      );
      const wrong = dream.cards.findIndex((card) => !dream.answer.includes(card));
      const [first, second] = dream.answer.length === 1 ? [2_700, 0] : [3_000, 3_900];
      if (waitMs === first) sleeper.choose(miss ? wrong : right);
      else if (waitMs === second) sleeper.choose(right);
    }
    fight.advance(10);
  }
  return { ended, extra: show.extra, spare };
}

const seeds = Array.from({ length: 20 }, (_, i) => `n${i}`);
const mean = (values: number[]) => values.reduce((a, b) => a + b) / values.length;
const extras = (misses: number, tapMs?: number) =>
  mean(seeds.map((seed) => night(seed, misses, tapMs).extra));

describe('la noche entera', () => {
  it('antes de los despertadores hay intermedio, con el ruido parado', () => {
    const bus = createEventBus<BossEvents>();
    const { show, sleeper, fight } = createNight({ bus, rng: createRng('pausa'), speed: 1 });
    for (let ms = 0; show.stage === 'fight'; ms += 10) {
      if (ms > 60_000) throw new Error('No llega');
      const { dream } = sleeper;
      if (dream && sleeper.outcome === null) {
        sleeper.choose(
          dream.cards.findIndex(
            (card) => dream.answer.includes(card) && !dream.picked.includes(card),
          ),
        );
      }
      fight.advance(10);
    }
    expect(fight.phase).toBe('intermission');
    const { noise } = sleeper;
    fight.advance(SHOW.intermission.durationMs - 10);
    expect(sleeper.noise).toBe(noise);
  });

  it('el extra se suma a lo que valgan los sueños, y se cobra una sola vez', () => {
    for (const seed of seeds) {
      const { ended, extra } = night(seed);
      expect(ended).toHaveLength(1);
      const { coins, ...result } = ended[0]!;
      expect(result).toEqual({ completed: true, pieces: 7, total: 7, eaten: 0, leftMs: 0 });
      // Sin bis eran entre 40 y 80, según lo pronto que se acierta.
      expect(coins - extra).toBeGreaterThan(40);
      expect(coins - extra).toBeLessThan(80);
    }
  });

  it('quien juega bien roza el extra máximo', () => {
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
