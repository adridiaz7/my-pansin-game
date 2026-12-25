/** El bis del dormilón: ovejas de masa de pan saltan una valla y se cuentan tocándolas en el aire. Sin Phaser. */
import { randomInt, type Rng } from '../../core/rng';

/** Distancias en píxeles de juego y tiempos en ms. La velocidad del día los acelera. */
export const SHEEP = {
  /** Monedas por oveja. */
  coins: 2,
  everyMs: 550,
  /** Píxeles por segundo: van hacia la izquierda, hacia él. */
  minSpeed: 230,
  maxSpeed: 300,
  startX: 940,
  endX: 320,
  /** La valla, y desde qué distancia de ella se despegan. */
  fenceX: 628,
  jumpHalf: 210,
  /** La altura de su centro cuando corre, y lo que sube al saltar. */
  groundY: 468,
  minJump: 140,
  maxJump: 190,
  halfHeight: 34,
  /** A cuánto del centro vale el toque. */
  reach: 58,
};

export interface Sheep {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  /** En pleno salto: solo así se cuenta. */
  readonly air: boolean;
  /** Lo que lleva de salto, de 0 a 1; fuera de él, 0 o 1. */
  readonly jump: number;
  readonly ageMs: number;
}

export interface Flock {
  readonly sheep: readonly Sheep[];
  /** Las contadas. */
  readonly counted: number;
  advance(ms: number): void;
  /** `true` si ahí había una saltando: ya está contada. */
  tap(x: number, y: number): boolean;
}

interface Runner {
  id: number;
  x: number;
  speed: number;
  lift: number;
  ageMs: number;
}

const view = ({ id, x, lift, ageMs }: Runner): Sheep => {
  const { fenceX, jumpHalf, groundY } = SHEEP;
  const jump = Math.min(1, Math.max(0, (fenceX + jumpHalf - x) / (jumpHalf * 2)));
  const air = jump > 0 && jump < 1;
  return { id, x, y: groundY - 4 * lift * jump * (1 - jump), air, jump, ageMs };
};

export function createSheep({ rng, speed = 1 }: { rng: Rng; speed?: number }): Flock {
  const everyMs = SHEEP.everyMs / speed;
  let runners: Runner[] = [];
  let nextId = 1;
  let counted = 0;
  let waitMs = everyMs;

  /** `ahead`: cuánto lleva ya corrido, para que al empezar haya a quién contar. */
  const release = (ahead = 0) => {
    runners.push({
      id: nextId++,
      x: SHEEP.startX - ahead,
      speed: (randomInt(rng, SHEEP.minSpeed, SHEEP.maxSpeed) * speed) / 1000,
      lift: randomInt(rng, SHEEP.minJump, SHEEP.maxJump),
      ageMs: 0,
    });
  };

  release(270);
  release(120);

  return {
    get sheep() {
      return runners.map(view);
    },
    get counted() {
      return counted;
    },
    advance(ms) {
      if (!(ms > 0)) return;
      for (const runner of runners) {
        runner.ageMs += ms;
        runner.x -= runner.speed * ms;
      }
      runners = runners.filter(({ x }) => x >= SHEEP.endX);
      for (waitMs -= ms; waitMs <= 0; waitMs += everyMs) release();
    },
    tap(x, y) {
      let best: Runner | undefined;
      let near: number = SHEEP.reach;
      for (const runner of runners) {
        const at = view(runner);
        const distance = Math.hypot(at.x - x, at.y - y);
        if (at.air && distance <= near) [best, near] = [runner, distance];
      }
      if (!best) return false;
      runners = runners.filter((runner) => runner !== best);
      counted++;
      return true;
    },
  };
}
