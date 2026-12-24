import { describe, expect, it } from 'vitest';
import { createRng, type Rng } from '../../core/rng';
import type { Difficulty } from '../types';
import {
  BASE_DURATION_MS,
  createFanning,
  planSweep,
  TANGLE_MS,
  VARIANTS,
  type Cloud,
  type Fanning,
  type Point,
} from './logic';

const STEP = 16;
const NORMAL = { width: 928, height: 388 };
const RUSH = { width: 928, height: 348 };
const DIFFICULTIES = [1, 2, 3] as const;
/** La duración que le da el juego: en dificultad 3, el 90 %. */
const durationFor = (difficulty: Difficulty) => BASE_DURATION_MS * (difficulty === 3 ? 0.9 : 1);

interface Options {
  difficulty?: Difficulty;
  variant?: number;
  seed?: string;
  size?: { width: number; height: number };
  speed?: number;
}

const create = ({
  difficulty = 1,
  variant = 0,
  seed = 'a',
  size = NORMAL,
  speed = 1,
}: Options = {}) =>
  createFanning({
    difficulty,
    variant,
    durationMs: durationFor(difficulty) / speed,
    rng: createRng(seed),
    ...size,
  });

const advance = (game: Fanning, ms: number) => {
  for (let t = 0; t < ms; t += STEP) game.update(STEP);
};

/** Un trazo entero de golpe: apoyar, pasar por los puntos y soltar. */
function stroke(game: Fanning, points: readonly Point[]): void {
  game.press(1, points[0]!);
  for (const point of points.slice(1)) game.drag(1, point);
  game.release(1);
}

/** Barrido recto en la dirección dada, pasando por la nube. */
function sweep(game: Fanning, cloud: Cloud, dx: number, dy: number): void {
  const at = (d: number) => ({ x: cloud.x + dx * d, y: cloud.y + dy * d });
  stroke(game, [at(-60), at(-30), at(0), at(30)]);
}

/** Juega como el bot, con un barrido cada `everyMs`, hasta que se decide. */
function playWell(game: Fanning, everyMs = 320, reactionMs = 0): void {
  let wait = reactionMs;
  for (let t = 0; t < 20000 && !game.result; t += STEP) {
    if (wait <= 0) {
      const points = planSweep(game);
      if (points) {
        stroke(game, points);
        wait = everyMs;
      }
    }
    game.update(STEP);
    wait -= STEP;
  }
}

/** Frotar sin mirar: el dedo no se levanta y `finger` dice dónde está en cada fotograma. */
function scrub(game: Fanning, finger: (ms: number) => Point): boolean {
  game.press(1, finger(0));
  for (let t = STEP; t < 20000 && !game.result; t += STEP) {
    game.drag(1, finger(t));
    game.update(STEP);
  }
  return game.result!.success;
}

const zigzag = (from: number, to: number, ms: number, t: number) => {
  const phase = (t / ms) % 2;
  return from + (to - from) * (phase < 1 ? phase : 2 - phase);
};

const SCRUBS: Record<string, (rng: Rng, size: typeof NORMAL) => (t: number) => Point> = {
  'vaivén de arriba abajo cruzando': (rng, { width, height }) => {
    const ms = 80 + rng.next() * 90;
    const across = 500 + rng.next() * 900;
    return (t) => ({
      x: zigzag(60, width - 60, across, t),
      y: zigzag(height - 10, 20, ms, t),
    });
  },
  'vaivén de lado a lado subiendo y bajando': (rng, { width, height }) => {
    const ms = 90 + rng.next() * 150;
    const up = 300 + rng.next() * 600;
    return (t) => ({ x: zigzag(60, width - 60, ms, t), y: zigzag(height - 20, 60, up, t) });
  },
  'puntos al azar': (rng, { width, height }) => {
    return () => ({ x: rng.next() * width, y: rng.next() * height });
  },
  'círculos que se pasean': (rng, { width, height }) => {
    const ms = 180 + rng.next() * 220;
    const radius = 60 + rng.next() * 80;
    const across = 700 + rng.next() * 900;
    return (t) => {
      const angle = (t / ms) * Math.PI * 2;
      return {
        x: zigzag(120, width - 120, across, t) + Math.cos(angle) * radius,
        y: height * 0.62 + Math.sin(angle) * radius,
      };
    };
  },
};

function winRate(kind: string, difficulty: Difficulty): number {
  let wins = 0;
  const games = 200;
  for (let i = 0; i < games; i++) {
    const game = create({ difficulty, variant: i % 2, seed: `frota-${i}` });
    if (scrub(game, SCRUBS[kind]!(createRng(`${kind}-${i}`), NORMAL))) wins++;
  }
  return wins / games;
}

describe('¡Abanica!', () => {
  it('empieza con una sola nube grande en el lado del baño', () => {
    const game = create();
    expect(game.clouds).toHaveLength(1);
    expect(game.clouds[0]!.big).toBe(true);
    const fromDoor = game.mirrored ? NORMAL.width - game.clouds[0]!.x : game.clouds[0]!.x;
    expect(fromDoor).toBeLessThan(NORMAL.width * 0.25);
  });

  it('el baño cae a un lado u otro según la semilla', () => {
    const sides = new Set(Array.from({ length: 20 }, (_, i) => create({ seed: `${i}` }).mirrored));
    expect(sides.size).toBe(2);
  });

  it('la nube avanza sola hacia los pasteles', () => {
    const game = create();
    const before = game.clouds[0]!.x;
    advance(game, 500);
    const moved = game.clouds[0]!.x - before;
    expect(game.mirrored ? -moved : moved).toBeGreaterThan(40);
  });

  it('si una nube toca los pasteles se pierde en el acto, antes de que acabe el tiempo', () => {
    for (const difficulty of DIFFICULTIES) {
      const game = create({ difficulty });
      let elapsed = 0;
      while (!game.result && elapsed < 20000) {
        game.update(STEP);
        elapsed += STEP;
      }
      expect(game.result).toMatchObject({ success: false, score: 0 });
      expect(game.spoiled).toBe(true);
      expect(elapsed).toBeLessThan(durationFor(difficulty));
    }
  });

  it('tocar o dejar el dedo quieto no la mueve', () => {
    const game = create();
    const { x, y } = game.clouds[0]!;
    stroke(game, [{ x, y }]);
    game.press(1, { x, y });
    game.drag(1, { x: x + 4, y: y - 3 });
    game.drag(1, { x, y });
    expect(game.pushes).toBe(0);
    expect(game.clouds).toHaveLength(1);
  });

  it('el barrido la empuja en su dirección', () => {
    for (const [dx, dy] of [
      [0, -1],
      [-1, 0],
    ] as const) {
      const game = create();
      sweep(game, game.clouds[0]!, dx, dy);
      const before = game.clouds.map((cloud) => ({ x: cloud.x, y: cloud.y }));
      advance(game, 100);
      game.clouds.forEach((cloud, i) => {
        if (dy < 0) expect(cloud.y).toBeLessThan(before[i]!.y);
        else expect(cloud.x).toBeLessThan(before[i]!.x);
      });
    }
  });

  it('el primer golpe la parte en 2, 3 y 3 nubecitas', () => {
    const pieces = DIFFICULTIES.map((difficulty) => {
      const game = create({ difficulty });
      sweep(game, game.clouds[0]!, 0, -1);
      expect(game.clouds.every((cloud) => !cloud.big)).toBe(true);
      return game.clouds.length;
    });
    expect(pieces).toEqual([2, 3, 3]);
  });

  it('un mismo barrido da un solo empujón a cada nube', () => {
    const game = create();
    const { x, y } = game.clouds[0]!;
    stroke(
      game,
      Array.from({ length: 30 }, (_, i) => ({ x: x - 90 + i * 8, y })),
    );
    expect(game.pushes).toBe(1);
  });

  it('para volver a empujarla hay que salir y volver a entrar', () => {
    const game = create();
    sweep(game, game.clouds[0]!, -1, 0);
    advance(game, 400);
    const pushes = game.pushes;
    sweep(game, game.clouds[0]!, -1, 0);
    expect(game.pushes).toBeGreaterThan(pushes);
  });

  it('solo cuenta el primer dedo', () => {
    const game = create();
    const { x, y } = game.clouds[0]!;
    game.press(1, { x: 20, y: 20 });
    game.press(2, { x, y: y + 60 });
    game.drag(2, { x, y: y - 40 });
    expect(game.pushes).toBe(0);
    expect(game.activePointer).toBe(1);
  });

  it('un barrido ancho empuja varias nubecitas a la vez', () => {
    const game = create({ difficulty: 2 });
    sweep(game, game.clouds[0]!, 0, -1);
    advance(game, 400);
    const xs = game.clouds.map((cloud) => cloud.x);
    const y = game.clouds.reduce((sum, cloud) => sum + cloud.y, 0) / game.clouds.length;
    const before = game.pushes;
    stroke(game, [
      { x: Math.min(...xs) - 100, y },
      { x: Math.max(...xs) + 100, y },
    ]);
    expect(game.pushes - before).toBeGreaterThan(1);
  });

  it('contra la pared rebota sin castigo y no sale de la zona', () => {
    const game = create();
    const door = game.mirrored ? 1 : -1;
    sweep(game, game.clouds[0]!, door, 0);
    advance(game, 600);
    expect(game.result).toBeUndefined();
    for (const { x, y, r } of game.clouds) {
      expect(x - r).toBeGreaterThanOrEqual(0);
      expect(x + r).toBeLessThanOrEqual(NORMAL.width);
      expect(y - r).toBeGreaterThanOrEqual(0);
      expect(y + r).toBeLessThanOrEqual(NORMAL.height);
    }
  });

  it('por la pared de arriba no sale: solo por el hueco de la ventana', () => {
    const game = create();
    sweep(game, game.clouds[0]!, 0, -1);
    advance(game, 500);
    expect(game.escaped).toBe(0);
    for (const cloud of game.clouds) expect(cloud.y).toBeGreaterThan(game.window.height);
  });

  it('la que entra en la ventana no vuelve', () => {
    const game = create();
    sweep(game, game.clouds[0]!, 0, -1);
    advance(game, 300);
    const inside = game.window.x + game.window.width / 2;
    const cloud = game.clouds[0]!;
    sweep(game, cloud, Math.sign(inside - cloud.x) * 0.3, -0.95);
    playWell(game);
    expect(game.clouds.filter((each) => each.id === cloud.id)).toHaveLength(0);
  });

  it('con todas fuera se gana, con más puntos cuanto antes', () => {
    const fast = create();
    playWell(fast, 250);
    const slow = create();
    playWell(slow, 250, 900);
    expect(fast.result!.success).toBe(true);
    expect(fast.clouds).toHaveLength(0);
    expect(fast.result!.score).toBeGreaterThan(slow.result!.score);
    expect(fast.result!.score).toBeLessThanOrEqual(100);
    expect(slow.result!.score).toBeGreaterThanOrEqual(50);
  });

  it('la variante 1 suelta una segunda bocanada, avisada antes, y sin ella no se gana', () => {
    expect(VARIANTS).toHaveLength(2);
    const game = create({ variant: 1 });
    let warned = false;
    let most = 0;
    let wait = 0;
    for (let t = 0; t < 6000 && !game.result; t += STEP) {
      warned ||= game.warning;
      if (game.puffs > 0) expect(warned).toBe(true);
      const points = wait <= 0 ? planSweep(game) : undefined;
      if (points) {
        stroke(game, points);
        wait = 320;
      }
      game.update(STEP);
      wait -= STEP;
      most = Math.max(most, game.puffs);
    }
    expect(most).toBe(1);
    expect(game.result!.success).toBe(true);
    expect(game.escaped).toBe(3);
  });

  it('si despejas pronto, la segunda bocanada se adelanta', () => {
    const game = create({ variant: 1 });
    playWell(game, 200);
    expect(game.puffs).toBe(1);
    expect(game.result!.success).toBe(true);
  });

  it('más dificultad: ventana más estrecha y menos margen antes de los pasteles', () => {
    const facts = DIFFICULTIES.map((difficulty) => {
      const game = create({ difficulty });
      let ms = 0;
      while (!game.result) {
        game.update(STEP);
        ms += STEP;
      }
      return { window: create({ difficulty }).window.width, ms };
    });
    expect(facts[1]!.window).toBeLessThan(facts[0]!.window);
    expect(facts[2]!.window).toBeLessThan(facts[1]!.window);
    expect(facts[1]!.ms).toBeLessThan(facts[0]!.ms);
    expect(facts[2]!.ms).toBeLessThan(facts[1]!.ms);
  });

  it('con 100 semillas lo gana quien tarda en reaccionar, también en hora punta y con prisa', () => {
    for (let i = 0; i < 100; i++) {
      for (const difficulty of DIFFICULTIES) {
        for (const variant of [0, 1]) {
          for (const size of [NORMAL, RUSH]) {
            const game = create({ difficulty, variant, size, seed: `s${i}` });
            playWell(game, 550, 600);
            expect(game.result, `${difficulty}/${variant}/${size.height}/${i}`).toMatchObject({
              success: true,
            });
          }
          const fast = create({ difficulty, variant, seed: `s${i}`, speed: 1.4 });
          playWell(fast, 350, 300);
          expect(fast.result!.success).toBe(true);
        }
      }
    }
  });

  it('frotar a lo loco no gana', () => {
    for (const kind of Object.keys(SCRUBS)) {
      for (const difficulty of DIFFICULTIES) {
        expect(winRate(kind, difficulty), `${kind}, dificultad ${difficulty}`).toBeLessThan(0.05);
      }
    }
  });

  it('al dejar de frotar, el abanico vuelve a funcionar', () => {
    const game = create();
    game.press(1, { x: 20, y: 20 });
    for (let i = 0; i < 10; i++) game.drag(1, { x: 20, y: i % 2 ? 20 : 200 });
    expect(game.rubbing).toBe(true);
    game.release(1);
    advance(game, TANGLE_MS + STEP);
    sweep(game, game.clouds[0]!, 0, -1);
    expect(game.rubbing).toBe(false);
    expect(game.pushes).toBe(1);
  });

  it('un barrido al aire enreda el calzoncillo un momento', () => {
    const game = create();
    const cloud = game.clouds[0]!;
    const far = game.mirrored ? 60 : 868;
    stroke(game, [
      { x: far, y: 380 },
      { x: far, y: 300 },
      { x: far, y: 200 },
    ]);
    expect(game.rubbing).toBe(true);
    sweep(game, cloud, 0, -1);
    expect(game.pushes).toBe(0);
    advance(game, TANGLE_MS + STEP);
    expect(game.rubbing).toBe(false);
    sweep(game, cloud, 0, -1);
    expect(game.pushes).toBe(1);
  });

  it('un toque sin barrer no enreda, ni un barrido que roza la nube', () => {
    const game = create();
    stroke(game, [
      { x: 464, y: 380 },
      { x: 464, y: 370 },
    ]);
    expect(game.rubbing).toBe(false);
    sweep(game, game.clouds[0]!, 0, -1);
    expect(game.rubbing).toBe(false);
  });

  it('barrer a ciegas por columnas, levantando el dedo, no gana', () => {
    for (const difficulty of DIFFICULTIES) {
      let wins = 0;
      for (let i = 0; i < 200; i++) {
        const game = create({ difficulty, variant: i % 2, seed: `ciego-${i}` });
        // Cinco columnas de abajo arriba, 90 ms por barrido y 60 para volver.
        for (let n = 0; !game.result; n++) {
          const x = 120 + (n % 5) * 172;
          game.press(1, { x, y: 380 });
          for (let y = 320; y >= 20; y -= 60) {
            game.drag(1, { x, y });
            game.update(STEP);
          }
          game.release(1);
          advance(game, 60);
        }
        if (game.result.success) wins++;
      }
      console.log(`columnas a ciegas, dificultad ${difficulty}: ${wins / 200}`);
      expect(wins / 200).toBeLessThan(0.15);
    }
  });

  it('con la misma semilla y los mismos gestos, el mismo resultado', () => {
    const run = () => {
      const game = create({ seed: 'igual', variant: 1, difficulty: 3 });
      playWell(game);
      return [game.result, game.mirrored];
    };
    expect(run()).toEqual(run());
  });

  it('una vez resuelto, nada cambia', () => {
    const game = create();
    advance(game, 7000);
    const { result, pushes } = game;
    const before = game.clouds.map((cloud) => ({ ...cloud }));
    sweep(game, game.clouds[0]!, 0, -1);
    advance(game, 500);
    expect(game.result).toBe(result);
    expect(game.pushes).toBe(pushes);
    expect(game.clouds).toEqual(before);
  });
});
