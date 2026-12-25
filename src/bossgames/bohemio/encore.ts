/** El bis del bohemio: una bandada de pollos enteros cruza la mesa y se atrapan tocándolos. Sin Phaser. */
import { pick, randomInt, type Rng } from '../../core/rng';

/** Distancias en píxeles de juego y tiempos en ms. La velocidad del día los acelera. */
export const FLOCK = {
  /** Monedas por pollo. */
  coins: 2,
  everyMs: 550,
  /** Píxeles por segundo. */
  minSpeed: 150,
  maxSpeed: 250,
  /** Por donde se les ve: de borde a borde de la mesa. */
  minX: 320,
  maxX: 940,
  /** Alturas por las que pasan, y lo que suben y bajan aleteando. */
  lanes: [240, 310, 380, 450],
  bobPx: 14,
  /** A cuánto del centro de un pollo vale el toque. */
  reach: 58,
};

export interface Bird {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  /** 1 hacia la derecha, -1 hacia la izquierda. */
  readonly dir: 1 | -1;
  readonly ageMs: number;
}

export interface Flock {
  readonly chickens: readonly Bird[];
  advance(ms: number): void;
  /** `true` si ahí había un pollo: ya es tuyo. */
  tap(x: number, y: number): boolean;
}

interface Flyer {
  id: number;
  x: number;
  lane: number;
  dir: 1 | -1;
  speed: number;
  ageMs: number;
}

export function createFlock({ rng, speed = 1 }: { rng: Rng; speed?: number }): Flock {
  const everyMs = FLOCK.everyMs / speed;
  let flyers: Flyer[] = [];
  let nextId = 1;
  let lane = 0;
  let waitMs = everyMs;

  /** `ahead`: cuánto lleva ya cruzado, para que al empezar haya a quién tocar. */
  const release = (ahead = 0) => {
    lane = pick(
      rng,
      FLOCK.lanes.filter((y) => y !== lane),
    );
    const dir = randomInt(rng, 0, 1) ? 1 : -1;
    flyers.push({
      id: nextId++,
      x: dir > 0 ? FLOCK.minX + ahead : FLOCK.maxX - ahead,
      lane,
      dir,
      speed: (randomInt(rng, FLOCK.minSpeed, FLOCK.maxSpeed) * speed) / 1000,
      ageMs: 0,
    });
  };

  const bird = ({ id, x, lane: y, dir, ageMs }: Flyer): Bird => ({
    id,
    x,
    y: y + Math.sin(ageMs / 130 + id) * FLOCK.bobPx,
    dir,
    ageMs,
  });

  release(220);
  release(90);

  return {
    get chickens() {
      return flyers.map(bird);
    },
    advance(ms) {
      if (!(ms > 0)) return;
      for (const flyer of flyers) {
        flyer.ageMs += ms;
        flyer.x += flyer.dir * flyer.speed * ms;
      }
      flyers = flyers.filter(({ x }) => x >= FLOCK.minX && x <= FLOCK.maxX);
      for (waitMs -= ms; waitMs <= 0; waitMs += everyMs) release();
    },
    tap(x, y) {
      let best: Flyer | undefined;
      let near: number = FLOCK.reach;
      for (const flyer of flyers) {
        const at = bird(flyer);
        const distance = Math.hypot(at.x - x, at.y - y);
        if (distance <= near) [best, near] = [flyer, distance];
      }
      if (!best) return false;
      flyers = flyers.filter((flyer) => flyer !== best);
      return true;
    },
  };
}
