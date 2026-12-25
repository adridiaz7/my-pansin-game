/** El bis del pirata: suelta aros de humo a toda velocidad y se revientan tocándolos. Sin Phaser. */
import { pick, randomInt, type Rng } from '../../core/rng';

/** Distancias en píxeles de juego y tiempos en ms. La velocidad del día los acelera. */
export const RINGS = {
  /** Monedas por aro. */
  coins: 2,
  everyMs: 500,
  /** Píxeles por segundo. */
  minSpeed: 170,
  maxSpeed: 280,
  /** Salen de su lado y cruzan la mesa. */
  minX: 330,
  maxX: 940,
  lanes: [230, 300, 370, 450],
  wavePx: 18,
  radius: 34,
  /** A cuánto del centro vale el toque. */
  reach: 56,
};

export interface Ring {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly ageMs: number;
}

export interface Rings {
  readonly rings: readonly Ring[];
  advance(ms: number): void;
  /** `true` si ahí había un aro: reventado. */
  tap(x: number, y: number): boolean;
}

interface Puff {
  id: number;
  x: number;
  lane: number;
  speed: number;
  ageMs: number;
}

export function createRings({ rng, speed = 1 }: { rng: Rng; speed?: number }): Rings {
  const everyMs = RINGS.everyMs / speed;
  let puffs: Puff[] = [];
  let nextId = 1;
  let lane = 0;
  let waitMs = everyMs;

  /** `ahead`: cuánto lleva ya cruzado, para que al empezar haya a quién tocar. */
  const blow = (ahead = 0) => {
    lane = pick(
      rng,
      RINGS.lanes.filter((y) => y !== lane),
    );
    puffs.push({
      id: nextId++,
      x: RINGS.minX + ahead,
      lane,
      speed: (randomInt(rng, RINGS.minSpeed, RINGS.maxSpeed) * speed) / 1000,
      ageMs: 0,
    });
  };

  const ring = ({ id, x, lane: y, ageMs }: Puff): Ring => ({
    id,
    x,
    y: y + Math.sin(ageMs / 150 + id) * RINGS.wavePx,
    ageMs,
  });

  blow(240);
  blow(100);

  return {
    get rings() {
      return puffs.map(ring);
    },
    advance(ms) {
      if (!(ms > 0)) return;
      for (const puff of puffs) {
        puff.ageMs += ms;
        puff.x += puff.speed * ms;
      }
      puffs = puffs.filter(({ x }) => x <= RINGS.maxX);
      for (waitMs -= ms; waitMs <= 0; waitMs += everyMs) blow();
    },
    tap(x, y) {
      let best: Puff | undefined;
      let near = RINGS.reach;
      for (const puff of puffs) {
        const at = ring(puff);
        const distance = Math.hypot(at.x - x, at.y - y);
        if (distance <= near) [best, near] = [puff, distance];
      }
      if (!best) return false;
      puffs = puffs.filter((puff) => puff !== best);
      return true;
    },
  };
}
