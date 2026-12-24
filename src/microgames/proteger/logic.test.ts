import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import type { Difficulty } from '../types';
import {
  AIM,
  createShield,
  LEVELS,
  SPOUTS,
  TURN,
  VARIANTS,
  type Shield,
  type Splash,
} from './logic';

const STEP = 10;
const DURATIONS = { 1: 5500, 2: 5500, 3: 4950 };
const AREAS = { normal: { width: 928, height: 388 }, rush: { width: 928, height: 348 } };
const DIFFICULTIES = [1, 2, 3] as const;
const SEEDS = Array.from({ length: 150 }, (_, i) => `semilla-${i}`);

interface Options {
  difficulty?: Difficulty;
  variant?: number;
  seed?: string;
  speed?: number;
  rush?: boolean;
}

function shield({ difficulty = 1, variant = 0, seed = 'a', speed = 1, rush }: Options = {}) {
  return createShield({
    difficulty,
    variant,
    durationMs: DURATIONS[difficulty] / speed,
    rng: createRng(seed),
    ...AREAS[rush ? 'rush' : 'normal'],
  });
}

/** Pone el puntero a 100 px de la tarta, en ese ángulo. */
function aimAt(game: Shield, degrees: number, radius = 100) {
  const rad = (degrees * Math.PI) / 180;
  game.aim({
    x: game.cake.x + Math.cos(rad) * radius,
    y: game.cake.y - Math.sin(rad) * radius,
  });
}

const next = (game: Shield): Splash | undefined =>
  game.splashes.find(({ state }) => state === 'waiting' || state === 'flying');

/** Juega hasta que se decide, haciendo `act` antes de cada paso. */
function run(game: Shield, act: (game: Shield, ms: number) => void = () => {}) {
  for (let ms = 0; !game.result; ms += STEP) {
    if (ms > 20_000) throw new Error('No acaba nunca');
    act(game, ms);
    game.update(STEP);
  }
  return game.result;
}

/** El jugador atento: apunta al siguiente y, si el paraguas está del revés, toca. */
const follow = (game: Shield) => {
  const splash = next(game);
  if (splash) aimAt(game, splash.angle);
};
const attentive = (game: Shield) => {
  follow(game);
  if (game.inverted) game.tap();
};

function advanceUntil(game: Shield, done: () => boolean) {
  for (let ms = 0; !done(); ms += STEP) {
    if (ms > 20_000 || game.result) throw new Error('No llega nunca');
    game.update(STEP);
  }
}

describe('¡Protege!: el paraguas gira', () => {
  it('apunta hacia donde está el puntero respecto a la tarta', () => {
    const game = shield();
    aimAt(game, 40);
    for (let i = 0; i < 100; i++) game.update(STEP);
    expect(game.angle).toBeCloseTo(40);
  });

  it('empieza arriba y no gira más deprisa que su tope', () => {
    const game = shield();
    expect(game.angle).toBe(90);
    aimAt(game, 165);
    game.update(100);
    expect(game.angle).toBeCloseTo(90 + TURN.degPerSecond / 10);
  });

  it('por debajo de la tarta cuenta como en un espejo', () => {
    const game = shield();
    aimAt(game, -40);
    expect(game.target).toBeCloseTo(40);
    aimAt(game, -140);
    expect(game.target).toBeCloseTo(140);
  });

  it('con el puntero encima de la tarta se queda donde estaba', () => {
    const game = shield();
    aimAt(game, 40);
    aimAt(game, 160, AIM.deadRadius - 1);
    expect(game.target).toBeCloseTo(40);
  });

  it('no baja de los extremos', () => {
    const game = shield();
    aimAt(game, 2);
    expect(game.target).toBe(AIM.min);
    aimAt(game, 179);
    expect(game.target).toBe(AIM.max);
  });
});

describe('¡Protege!: salpicones', () => {
  it('para lo que da en la tela y deja pasar lo demás', () => {
    const game = shield();
    const first = game.splashes[0]!;
    aimAt(game, first.angle);
    advanceUntil(game, () => first.state === 'blocked');
    expect(game.stains).toBe(0);

    const second = game.splashes[1]!;
    aimAt(game, second.angle > 90 ? AIM.min : AIM.max);
    advanceUntil(game, () => second.state === 'missed');
    expect(game.stains).toBe(1);
  });

  it('la tela cubre justo su medio ángulo', () => {
    for (const [extra, state] of [
      [-1, 'blocked'],
      [1, 'missed'],
    ] as const) {
      const game = shield();
      const first = game.splashes.find(({ angle }) => angle !== 90) ?? game.splashes[0]!;
      const toMiddle = first.angle > 90 ? -1 : 1;
      aimAt(game, first.angle + toMiddle * (game.half + extra));
      advanceUntil(game, () => first.state !== 'waiting' && first.state !== 'flying');
      expect(first.state).toBe(state);
    }
  });

  it('la primera mancha se perdona y la segunda pierde', () => {
    const game = shield();
    const away = (g: Shield) => aimAt(g, next(g)!.angle > 90 ? AIM.min : AIM.max);
    advanceUntil(game, () => (away(game), game.stains === 1));
    expect(game.result).toBeUndefined();
    expect(run(game, away)).toMatchObject({ success: false, score: 0 });
    expect(game.stains).toBe(2);
  });

  it('con una mancha se gana igual, con menos puntos', () => {
    const clean = run(shield(), attentive);
    const game = shield();
    const first = game.splashes[0]!;
    const dirty = run(game, (g) => {
      if (first.state === 'blocked' || first.state === 'missed') return attentive(g);
      aimAt(g, first.angle > 90 ? AIM.min : AIM.max);
    });
    expect(clean).toMatchObject({ success: true, score: 100 });
    expect(dirty).toMatchObject({ success: true });
    expect(dirty.score).toBeLessThan(clean.score);
  });

  it('el resultado no cambia una vez dado', () => {
    const game = shield();
    const result = run(game, attentive);
    game.update(5000);
    game.tap();
    aimAt(game, 20);
    expect(game.result).toBe(result);
  });

  it('a más dificultad, más salpicones, menos tela, menos vuelo y menos tiempo de arreglo', () => {
    expect(DIFFICULTIES.map((d) => shield({ difficulty: d }).splashes.length)).toEqual([3, 5, 6]);
  });

  it('en fácil acaba pronto: no se estira para llenar el tiempo', () => {
    for (const variant of [0, 1]) {
      const { splashes } = shield({ difficulty: 1, variant });
      expect(splashes.at(-1)!.arriveAt).toBeLessThan(4000);
    }
    for (const key of ['half', 'flightMs', 'fixMs'] as const) {
      expect(LEVELS[1][key]).toBeGreaterThan(LEVELS[2][key]);
      expect(LEVELS[2][key]).toBeGreaterThan(LEVELS[3][key]);
    }
  });

  it('tres boquillas en dificultad 1 y las cinco desde la 2', () => {
    expect(SPOUTS[1]).toHaveLength(3);
    expect(SPOUTS[2]).toHaveLength(5);
    expect(SPOUTS[3]).toHaveLength(5);
    for (const d of DIFFICULTIES) {
      const used = new Set(
        SEEDS.flatMap((seed) => shield({ difficulty: d, seed }).splashes.map((s) => s.angle)),
      );
      expect([...used].sort((a, b) => a - b)).toEqual([...SPOUTS[d]]);
    }
  });

  it('nunca repite boquilla dos veces seguidas', () => {
    for (const difficulty of DIFFICULTIES) {
      for (const seed of SEEDS) {
        const { splashes } = shield({ difficulty, seed });
        for (let i = 1; i < splashes.length; i++) {
          expect(splashes[i]!.angle).not.toBe(splashes[i - 1]!.angle);
        }
      }
    }
  });

  it('la semilla manda: la misma da lo mismo', () => {
    const plan = (seed: string) => shield({ variant: 1, difficulty: 2, seed }).splashes;
    expect(plan('x')).toEqual(plan('x'));
    expect(new Set(SEEDS.map((s) => JSON.stringify(plan(s)))).size).toBeGreaterThan(20);
  });
});

describe('¡Protege!: la ráfaga', () => {
  it('solo sopla en la variante 1, una vez y con aviso', () => {
    expect(VARIANTS).toHaveLength(2);
    expect(shield().gustAtMs).toBeUndefined();
    const game = shield({ variant: 1 });
    advanceUntil(game, () => (follow(game), game.gusting));
    expect(game.inverted).toBe(false);
    advanceUntil(game, () => (follow(game), game.inverted));
  });

  it('del revés no para nada hasta que se toca', () => {
    const game = shield({ variant: 1 });
    advanceUntil(game, () => (follow(game), game.inverted));
    const after = next(game)!;
    advanceUntil(game, () => (follow(game), after.state !== 'waiting' && after.state !== 'flying'));
    expect(after.state).toBe('missed');
  });

  it('un toque lo arregla', () => {
    const game = shield({ variant: 1 });
    advanceUntil(game, () => (follow(game), game.inverted));
    game.tap();
    expect(game.inverted).toBe(false);
  });

  it('un toque antes de la ráfaga no la evita', () => {
    const game = shield({ variant: 1 });
    game.tap();
    advanceUntil(game, () => (follow(game), game.inverted));
  });

  it('deja siempre su tiempo para arreglarlo antes del siguiente', () => {
    for (const difficulty of DIFFICULTIES) {
      for (const speed of [1, 1.2, 1.5]) {
        for (const seed of SEEDS) {
          const game = shield({ difficulty, variant: 1, seed, speed });
          const after = game.splashes.find(({ arriveAt }) => arriveAt > game.gustAtMs!)!;
          expect(after.arriveAt - game.gustAtMs!).toBeGreaterThanOrEqual(
            LEVELS[difficulty].fixMs - 1,
          );
          expect(game.splashes[0]!.arriveAt).toBeLessThan(game.gustAtMs!);
        }
      }
    }
  });
});

describe('¡Protege!: justicia', () => {
  it('siempre da tiempo a girar de un salpicón al siguiente', () => {
    for (const difficulty of DIFFICULTIES) {
      for (const variant of [0, 1]) {
        for (const speed of [1, 1.2, 1.5, 2]) {
          for (const seed of SEEDS) {
            const { splashes } = shield({ difficulty, variant, seed, speed });
            for (let i = 1; i < splashes.length; i++) {
              const turn = Math.abs(splashes[i]!.angle - splashes[i - 1]!.angle);
              const gap = (splashes[i]!.arriveAt - splashes[i - 1]!.arriveAt) / 1000;
              expect(turn).toBeLessThanOrEqual(TURN.maxJump);
              expect(turn).toBeLessThanOrEqual(TURN.demandDegPerSecond * gap + 0.001);
            }
          }
        }
      }
    }
  });

  it('quien está atento gana siempre, también en hora punta y con prisas', () => {
    for (const difficulty of DIFFICULTIES) {
      for (const variant of [0, 1]) {
        for (const speed of [1, 1.2, 1.5]) {
          for (const seed of SEEDS.slice(0, 40)) {
            const game = shield({ difficulty, variant, seed, speed, rush: speed > 1 });
            expect(run(game, attentive), `${difficulty}/${variant}/${speed}/${seed}`).toMatchObject(
              {
                success: true,
                score: 100,
              },
            );
          }
        }
      }
    }
  });

  it('quieto se pierde siempre, lo deje en el ángulo que lo deje', () => {
    for (const difficulty of DIFFICULTIES) {
      for (const seed of SEEDS.slice(0, 40)) {
        expect(run(shield({ difficulty, seed }))).toMatchObject({ success: false });
        for (let angle = AIM.min; angle <= AIM.max; angle += 5) {
          const game = shield({ difficulty, seed });
          aimAt(game, angle);
          expect(run(game), `${difficulty}/${seed}/${angle}`).toMatchObject({ success: false });
        }
      }
    }
  });

  it('dar vueltas sin mirar casi nunca sirve', () => {
    for (const difficulty of DIFFICULTIES) {
      // El mejor ritmo de vaivén que se le ocurra, con cualquier punto de partida.
      for (const periodMs of [500, 700, 1000, 1400, 2000]) {
        let wins = 0;
        SEEDS.forEach((seed, i) => {
          const game = shield({ difficulty, seed });
          const phase = (i / SEEDS.length) * periodMs;
          const result = run(game, (g, ms) => {
            const t = ((ms + phase) % periodMs) / periodMs;
            const swing = 1 - Math.abs(t * 2 - 1);
            aimAt(g, AIM.min + swing * (AIM.max - AIM.min));
          });
          if (result.success) wins++;
        });
        expect(wins / SEEDS.length, `${difficulty}, ${periodMs} ms`).toBeLessThan(0.3);
      }
    }
  });
});
