/**
 * El bis del alcalde: recién inaugurada, las palomas quieren posarse en la estatua. Se espantan tocándolas
 * antes de que lleguen; la que se posa deja su recuerdo blanco, que no resta nada. Sin Phaser.
 */
import { pick, randomInt, type Rng } from '../../../core/rng';
import type { Point } from '../../coords';
import { PERCHES } from './layout';

/** Distancias en píxeles de juego y tiempos en ms. La velocidad del día los acelera. */
export const DOVES = {
  /** Monedas por paloma espantada. */
  coins: 2,
  everyMs: 600,
  /** Lo que tarda en llegar a la estatua y lo que se queda si llega. */
  flightMs: [1_800, 2_400],
  perchMs: 700,
  /** Entran por los lados de la mesa. */
  minX: 340,
  maxX: 920,
  minY: 260,
  maxY: 490,
  /** Lo que suben y bajan aleteando. */
  bobPx: 12,
  /** El centro de una paloma posada queda así de por encima de donde pisa. */
  height: 18,
  /** A cuánto de su centro vale el toque. */
  reach: 52,
} as const;

export interface Dove {
  readonly id: number;
  /** Su centro. */
  readonly x: number;
  readonly y: number;
  /** Hacia dónde mira: 1 a la derecha. */
  readonly dir: 1 | -1;
  readonly perched: boolean;
  readonly perch: number;
  readonly ageMs: number;
}

export interface Doves {
  readonly doves: readonly Dove[];
  /** Donde ha quedado recuerdo: como mucho uno por sitio. */
  readonly blots: readonly Point[];
  /** Cuántas han llegado a posarse. */
  readonly landed: number;
  advance(ms: number): void;
  /** La que ahí estaba en vuelo, ya espantada. */
  tap(x: number, y: number): Dove | undefined;
}

interface Flyer {
  id: number;
  from: Point;
  perch: number;
  flightMs: number;
  ageMs: number;
}

export function createDoves({ rng, speed = 1 }: { rng: Rng; speed?: number }): Doves {
  const everyMs = DOVES.everyMs / speed;
  let flyers: Flyer[] = [];
  const blots = new Set<number>();
  let landed = 0;
  let nextId = 1;
  let waitMs = everyMs;

  const perched = ({ ageMs, flightMs }: Flyer) => ageMs >= flightMs;

  /** `ahead`: cuánto lleva ya volado, para que al empezar haya a quién tocar. */
  const release = (ahead = 0) => {
    const free = PERCHES.map((_, i) => i).filter((i) => !flyers.some(({ perch }) => perch === i));
    if (free.length === 0) return;
    const perch = pick(rng, free);
    const [min, max] = DOVES.flightMs;
    flyers.push({
      id: nextId++,
      from: {
        x: randomInt(rng, 0, 1) ? DOVES.minX : DOVES.maxX,
        y: randomInt(rng, DOVES.minY, DOVES.maxY),
      },
      perch,
      flightMs: randomInt(rng, min, max) / speed,
      ageMs: ahead,
    });
  };

  const dove = (flyer: Flyer): Dove => {
    const { id, from, perch, flightMs, ageMs } = flyer;
    const to = PERCHES[perch]!;
    const t = Math.min(1, ageMs / flightMs);
    // El aleteo se apaga al llegar, para que se pose sin saltos.
    const bob = Math.sin(ageMs / 110 + id) * DOVES.bobPx * Math.min(1, (1 - t) * 3);
    return {
      id,
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - DOVES.height - from.y) * t + bob,
      dir: to.x >= from.x ? 1 : -1,
      perched: perched(flyer),
      perch,
      ageMs,
    };
  };

  release(700);
  release(200);

  return {
    get doves() {
      return flyers.map(dove);
    },
    get blots() {
      return [...blots].map((i) => PERCHES[i]!);
    },
    get landed() {
      return landed;
    },
    advance(ms) {
      if (!(ms > 0)) return;
      for (const flyer of flyers) {
        const before = perched(flyer);
        flyer.ageMs += ms;
        if (before || !perched(flyer)) continue;
        landed++;
        blots.add(flyer.perch);
      }
      flyers = flyers.filter(({ ageMs, flightMs }) => ageMs < flightMs + DOVES.perchMs);
      for (waitMs -= ms; waitMs <= 0; waitMs += everyMs) release();
    },
    tap(x, y) {
      let best: Flyer | undefined;
      let near: number = DOVES.reach;
      for (const flyer of flyers) {
        if (perched(flyer)) continue;
        const at = dove(flyer);
        const distance = Math.hypot(at.x - x, at.y - y);
        if (distance <= near) [best, near] = [flyer, distance];
      }
      if (!best) return undefined;
      flyers = flyers.filter((flyer) => flyer !== best);
      return dove(best);
    },
  };
}
