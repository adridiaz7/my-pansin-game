import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import type { Difficulty } from '../types';
import {
  createPilot,
  createRocket,
  DOOR_FRAME,
  LEVELS,
  PANSIN,
  VARIANTS,
  type Rocket,
} from './logic';

const WIDTH = 928;
const HEIGHTS = [388, 348];
const DIFFICULTIES = [1, 2, 3] as const;
/** Duración real de cada dificultad (config: 1, 1 y 0,9). */
const DURATIONS = { 1: 7000, 2: 7000, 3: 6300 };
const STEP = 1000 / 60;

interface Options {
  difficulty?: Difficulty;
  variant?: number;
  seed?: string;
  height?: number;
  durationMs?: number;
}

const rocket = ({
  difficulty = 1,
  variant = 0,
  seed = 'a',
  height = 388,
  durationMs,
}: Options = {}) =>
  createRocket({
    difficulty,
    variant,
    durationMs: durationMs ?? DURATIONS[difficulty],
    rng: createRng(seed),
    width: WIDTH,
    height,
  });

/** Un juego largo, para mirar la física sin que se acabe el tiempo. */
const endless = (options: Options = {}) => rocket({ ...options, durationMs: 60_000 });

function advance(game: Rocket, ms: number, step = STEP): void {
  for (let t = 0; t < ms - 1e-6; t += step) game.update(Math.min(step, ms - t));
}

const speed = (game: Rocket) => Math.hypot(game.pansin.vx, game.pansin.vy);

const inside = (game: Rocket, height: number) => {
  const { x, y } = game.pansin;
  const { door, hole } = game;
  const half = hole.width / 2 + DOOR_FRAME;
  return (
    x >= PANSIN.radius &&
    x <= WIDTH - PANSIN.radius &&
    y >= PANSIN.radius &&
    y <= height - PANSIN.radius &&
    door.x - half >= 0 &&
    door.x + half <= WIDTH &&
    door.y - hole.height / 2 - DOOR_FRAME >= 0 &&
    door.y + hole.height / 2 <= height
  );
};

/** Juega con un piloto que apunta a la puerta; `lagMs` imita lo que tarda una persona en reaccionar. */
function fly(game: Rocket, lagMs = 0, onFrame?: () => void): number {
  const pilot = createPilot(game);
  const seen: { x: number; y: number }[] = [];
  const lag = Math.round(lagMs / STEP);
  let elapsed = 0;
  while (!game.result) {
    seen.push(lagMs === 0 ? pilot.aim() : { x: game.door.x, y: game.door.y });
    const aim = seen[Math.max(0, seen.length - 1 - lag)]!;
    if (elapsed === 0) game.press(1, aim.x, aim.y);
    else game.drag(1, aim.x, aim.y);
    game.update(STEP);
    onFrame?.();
    elapsed += STEP;
  }
  return elapsed;
}

describe('Pansin cohete', () => {
  it('sin tocar, Pansin no se mueve y se pierde al agotarse el tiempo, no antes', () => {
    for (const difficulty of DIFFICULTIES) {
      const game = rocket({ difficulty });
      const start = { x: game.pansin.x, y: game.pansin.y };
      advance(game, DURATIONS[difficulty] - 10);
      expect(game.result).toBeUndefined();
      advance(game, 10);
      expect(game.result).toEqual({ success: false, score: 0, timeLeftMs: 0 });
      expect({ x: game.pansin.x, y: game.pansin.y }).toEqual(start);
    }
  });

  it('pulsando acelera hacia el puntero sin pasar de la velocidad máxima', () => {
    const game = endless();
    const { x, y } = game.pansin;
    game.press(1, WIDTH, 0);
    advance(game, 100);
    const early = speed(game);
    expect(game.pansin.x).toBeGreaterThan(x);
    expect(game.pansin.y).toBeLessThan(y);
    advance(game, 200);
    expect(speed(game)).toBeGreaterThan(early);
    advance(game, 3000);
    expect(speed(game)).toBeLessThanOrEqual(PANSIN.maxSpeed);
  });

  it('al soltar, o si se pierde el dedo, planea y frena', () => {
    const game = endless();
    game.press(1, WIDTH, game.pansin.y);
    advance(game, 500);
    const before = { x: game.pansin.x, speed: speed(game) };
    game.release(1);
    expect(game.thrusting).toBe(false);
    advance(game, 2000);
    expect(game.pansin.x).toBeGreaterThan(before.x + 80);
    expect(speed(game)).toBeLessThan(before.speed / 20);
  });

  it('un segundo dedo no cuenta', () => {
    const game = endless();
    game.press(1, WIDTH, game.pansin.y);
    game.press(2, 0, 0);
    game.drag(2, 0, 0);
    expect(game.aim).toEqual({ x: WIDTH, y: game.pansin.y });
    game.release(2);
    expect(game.thrusting).toBe(true);
  });

  it('cerca del dedo empuja menos', () => {
    const near = endless();
    near.press(1, near.pansin.x + 20, near.pansin.y);
    const far = endless();
    far.press(1, far.pansin.x + 400, far.pansin.y);
    advance(near, 50);
    advance(far, 50);
    expect(near.pansin.vx).toBeLessThan(far.pansin.vx / 2);
  });

  it('rebota en los bordes y ni él ni la puerta se salen nunca de la zona', () => {
    for (const height of HEIGHTS) {
      for (const variant of VARIANTS.keys()) {
        for (const difficulty of DIFFICULTIES) {
          const game = endless({ height, variant, difficulty });
          const rng = createRng(`dedo-${height}-${variant}-${difficulty}`);
          game.press(1, 0, 0);
          for (let i = 0; i < 1500 && !game.result; i++) {
            // Dedazos a cualquier sitio, también fuera de la zona.
            if (i % 20 === 0) game.drag(1, rng.next() * 2000 - 500, rng.next() * 1000 - 300);
            game.update(STEP);
            expect(inside(game, height), `fotograma ${i}`).toBe(true);
          }
        }
      }
    }
  });

  it('chocar contra una pared deja una mancha y no resta nada', () => {
    const game = endless();
    game.press(1, WIDTH, 0);
    advance(game, 2000);
    expect(game.bounces).toBeGreaterThan(0);
    expect(game.splats.length).toBeGreaterThan(0);
    expect(game.result).toBeUndefined();
  });

  it('entrar en el hueco es un acierto, y resuelto ya nada cambia', () => {
    const game = rocket();
    fly(game);
    const result = game.result!;
    expect(result.success).toBe(true);
    expect(result.score).toBeGreaterThanOrEqual(50);
    expect(result.score).toBeLessThanOrEqual(100);
    expect(result.timeLeftMs).toBeGreaterThan(0);
    expect(Math.abs(game.pansin.x - game.door.x)).toBeLessThanOrEqual(game.hole.width / 2);
    expect(Math.abs(game.pansin.y - game.door.y)).toBeLessThanOrEqual(game.hole.height / 2);
    const { x } = game.pansin;
    game.press(1, 0, 0);
    advance(game, 1000);
    expect(game.result).toBe(result);
    expect(game.pansin.x).toBe(x);
  });

  it('la puerta está quieta mientras Pansin está lejos y huye cuando se acerca', () => {
    const game = endless();
    const start = game.door.x;
    advance(game, 1000);
    expect(game.door).toMatchObject({ x: start, state: 'waiting' });
    game.press(1, start - 130, game.door.y);
    advance(game, 2000);
    expect(game.door.state).not.toBe('waiting');
    expect(game.door.x).not.toBe(start);
  });

  it('la puerta es más lenta que Pansin y se cansa: jadea sin moverse', () => {
    for (const difficulty of DIFFICULTIES) {
      expect(LEVELS[difficulty].doorSpeed).toBeLessThan(PANSIN.maxSpeed * 0.6);
      const game = endless({ difficulty });
      game.press(1, game.door.x - 130, game.door.y);
      let panted: number | undefined;
      for (let i = 0; i < 600 && panted === undefined; i++) {
        // El dedo la persigue por detrás.
        game.drag(1, game.door.x - 130, game.door.y);
        game.update(STEP);
        if (game.door.state === 'panting') panted = game.door.x;
      }
      expect(panted).toBeDefined();
      advance(game, LEVELS[difficulty].pantMs - 50);
      expect(game.door.x).toBe(panted);
    }
  });

  it('la saltarina, además del regate, vuelve a saltar cuando la arrinconan', () => {
    const game = endless({ variant: 1 });
    const jumps = (variant: number) => {
      const chased = variant === 1 ? game : endless({ variant });
      let count = 0;
      let state = chased.door.state;
      chased.press(1, WIDTH, chased.door.y);
      for (let i = 0; i < 900; i++) {
        // La persigue desde el centro de la sala, sin llegar a meterse.
        const side = chased.door.x > WIDTH / 2 ? -130 : 130;
        if (i > 60) chased.drag(1, chased.door.x + side, chased.door.y);
        chased.update(STEP);
        if (chased.door.state === 'crouching' && state !== 'crouching') count++;
        state = chased.door.state;
      }
      return count;
    };
    expect(jumps(0)).toBe(1);
    expect(jumps(1)).toBe(2);
  });

  it('la primera embestida la regatea: se cierra, le salta por encima y jadea en la otra punta', () => {
    for (const variant of VARIANTS.keys()) {
      const game = endless({ variant });
      const start = game.door.x;
      game.press(1, WIDTH, game.door.y);
      const states: string[] = [];
      while (game.door.state !== 'panting') {
        game.update(STEP);
        if (states.at(-1) !== game.door.state) states.push(game.door.state);
      }
      expect(states.slice(-3)).toEqual(['crouching', 'jumping', 'panting']);
      expect(game.door.x).toBeLessThan(start - 200);
      expect(game.pansin.x).toBeGreaterThan(game.door.x + 200);
    }
  });

  it('con la puerta cerrada, agachada o en el aire, no se puede entrar', () => {
    const game = endless();
    game.press(1, WIDTH, game.door.y);
    while (game.door.state !== 'crouching') game.update(STEP);
    expect(game.door.closed).toBe(true);
    game.drag(1, game.door.x, game.door.y);
    while (game.door.closed) {
      game.update(STEP);
      if (game.door.closed) expect(game.result).toBeUndefined();
    }
  });

  it('a más dificultad, hueco más pequeño y puerta más rápida', () => {
    const [one, two, three] = DIFFICULTIES.map((difficulty) => rocket({ difficulty }));
    expect(two!.hole.width).toBeLessThan(one!.hole.width);
    expect(three!.hole.height).toBeLessThan(two!.hole.height);
    expect(LEVELS[3].doorSpeed).toBeGreaterThan(LEVELS[1].doorSpeed);
  });

  it('da lo mismo avanzar a pasos de 10 que de 33 ms', () => {
    const play = (step: number) => {
      const game = endless({ variant: 1 });
      game.press(1, 700, 100);
      advance(game, 990, step);
      return [game.pansin.x, game.pansin.y, game.door.x];
    };
    expect(play(10)).toEqual(play(33));
  });

  it('el sitio de la puerta cambia con la semilla, y con la misma se repite', () => {
    const start = (seed: string) => rocket({ seed }).door.x;
    expect(start('a')).toBe(start('a'));
    expect(new Set(['a', 'b', 'c', 'd'].map(start)).size).toBeGreaterThan(1);
  });

  it('el piloto gana siempre y con margen; una persona lenta que apunta a la puerta, casi siempre', () => {
    for (const height of HEIGHTS) {
      for (const variant of VARIANTS.keys()) {
        for (const difficulty of DIFFICULTIES) {
          let slow = 0;
          for (let i = 0; i < 100; i++) {
            const options = { height, variant, difficulty, seed: `semilla-${i}` };
            const game = rocket(options);
            const elapsed = fly(game);
            const label = `${height}/${variant}/${difficulty}/${i}`;
            expect(game.result, label).toMatchObject({ success: true });
            expect(elapsed, label).toBeLessThan(DURATIONS[difficulty] * 0.75);
            // Con un cuarto de segundo de retraso y en hora punta (menos tiempo).
            const human = rocket({ ...options, durationMs: DURATIONS[difficulty] / 1.2 });
            fly(human, 250);
            if (human.result!.success) slow++;
          }
          expect(slow, `${height}/${variant}/${difficulty}`).toBeGreaterThanOrEqual(90);
        }
      }
    }
  });
});

/** Juega dejando el dedo quieto en un punto. */
function hold(game: Rocket, x: number, y: number): boolean {
  game.press(1, x, y);
  while (!game.result) game.update(STEP);
  return game.result.success;
}

describe('dejar el dedo quieto no basta', () => {
  const SEEDS = Array.from({ length: 20 }, (_, i) => `quieto-${i}`);

  it('en ningún punto de la zona, ni en las esquinas ni más allá de ella', () => {
    for (const height of HEIGHTS) {
      for (const variant of VARIANTS.keys()) {
        for (const difficulty of DIFFICULTIES) {
          const wins: string[] = [];
          for (const seed of SEEDS.slice(0, 3)) {
            // Una rejilla que llega hasta los cuatro bordes.
            for (let i = 0; i <= 16; i++) {
              for (let j = 0; j <= 6; j++) {
                const [x, y] = [(WIDTH * i) / 16, (height * j) / 6];
                const game = rocket({ height, variant, difficulty, seed });
                if (hold(game, x, y)) wins.push(`${seed} en ${x},${y}`);
              }
            }
          }
          expect(wins, `${height}/${variant}/${difficulty}`).toEqual([]);
        }
      }
    }
  });

  it('sobre la puerta, donde está al empezar, no se gana nunca', () => {
    for (const height of HEIGHTS) {
      for (const variant of VARIANTS.keys()) {
        for (const difficulty of DIFFICULTIES) {
          for (const seed of SEEDS) {
            const game = rocket({ height, variant, difficulty, seed });
            const { x, y } = game.door;
            expect(hold(game, x, y), `${height}/${variant}/${difficulty}/${seed}`).toBe(false);
          }
        }
      }
    }
  });
});
