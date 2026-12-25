/** El bis del gigante, el reparto del tesoro: llueven dados de 20 y se cazan los que sacan un 20. Sin Phaser. */
import { pick, randomInt, type Rng } from '../../core/rng';

/** Distancias en píxeles de juego y tiempos en ms. La velocidad del día los acelera. */
export const HOARD = {
  /** Monedas por cada 20. */
  coins: 2,
  everyMs: 330,
  /** De cada tanda de dados, cuántos sacan un 20. */
  batch: 4,
  twenties: 2,
  /** Píxeles por segundo. */
  minSpeed: 140,
  maxSpeed: 160,
  /** Por dónde caen. Aparecen bajo el cartel del extra, nunca por detrás. */
  columns: [360, 450, 540, 630, 720, 810, 896],
  topY: 256,
  bottomY: 486,
  radius: 34,
  /** A cuánto del centro de un dado vale el toque. */
  reach: 48,
};

export interface FallingDie {
  readonly id: number;
  readonly face: number;
  readonly x: number;
  readonly y: number;
  readonly ageMs: number;
}

export interface Hoard {
  readonly dice: readonly FallingDie[];
  advance(ms: number): void;
  /** `twenty`: ya es tuyo. `bah`: había otro número. `null`: nada. */
  tap(x: number, y: number): 'twenty' | 'bah' | null;
}

interface Faller {
  id: number;
  face: number;
  x: number;
  y: number;
  speed: number;
  ageMs: number;
}

export function createHoard({ rng, speed = 1 }: { rng: Rng; speed?: number }): Hoard {
  const everyMs = HOARD.everyMs / speed;
  let fallers: Faller[] = [];
  let nextId = 1;
  /** Las columnas de los dos últimos: en ellas no sale el siguiente, para que no se pisen. */
  let recent: number[] = [];
  let bag: boolean[] = [];
  let waitMs = everyMs;
  let started = false;

  const release = (ahead = 0, lucky?: boolean) => {
    if (bag.length === 0) {
      bag = Array.from({ length: HOARD.batch }, (_, i) => i < HOARD.twenties);
    }
    const good = lucky ?? pick(rng, bag);
    bag.splice(bag.indexOf(good), 1);
    const x = pick(
      rng,
      HOARD.columns.filter((column) => !recent.includes(column)),
    );
    recent = [x, ...recent].slice(0, 2);
    fallers.push({
      id: nextId++,
      face: good ? 20 : randomInt(rng, 1, 19),
      x,
      y: HOARD.topY + ahead,
      speed: (randomInt(rng, HOARD.minSpeed, HOARD.maxSpeed) * speed) / 1000,
      ageMs: 0,
    });
  };

  return {
    get dice() {
      return fallers.map(({ id, face, x, y, ageMs }) => ({ id, face, x, y, ageMs }));
    },
    advance(ms) {
      if (!(ms > 0)) return;
      // Los primeros salen al empezar el bis, no antes: así no tocan el azar de la pelea.
      if (!started) {
        started = true;
        release(100, true);
        release(40, false);
      }
      for (const die of fallers) {
        die.ageMs += ms;
        die.y += die.speed * ms;
      }
      fallers = fallers.filter(({ y }) => y <= HOARD.bottomY);
      for (waitMs -= ms; waitMs <= 0; waitMs += everyMs) release();
    },
    tap(x, y) {
      let best: Faller | undefined;
      let near: number = HOARD.reach;
      for (const die of fallers) {
        const distance = Math.hypot(die.x - x, die.y - y);
        if (distance <= near) [best, near] = [die, distance];
      }
      if (!best) return null;
      fallers = fallers.filter((die) => die !== best);
      return best.face === 20 ? 'twenty' : 'bah';
    },
  };
}
