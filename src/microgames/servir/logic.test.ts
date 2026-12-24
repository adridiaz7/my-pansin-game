import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import type { Difficulty } from '../types';
import { BASE_DURATION_MS, createCup, TAIL_MS, VARIANTS, type Cup } from './logic';

const STEP = 5;
const FINGER = 1;
const DIFFICULTIES = [1, 2, 3] as const;

interface Options {
  difficulty?: Difficulty;
  variant?: number;
  seed?: string;
  durationMs?: number;
}

const cup = (options: Options = {}) =>
  createCup({
    difficulty: options.difficulty ?? 1,
    variant: options.variant ?? 0,
    durationMs: options.durationMs ?? BASE_DURATION_MS,
    rng: createRng(options.seed ?? 'a'),
  });

function advance(game: Cup, ms: number, step = STEP): void {
  for (let left = ms; left > 0; left -= step) game.update(Math.min(step, left));
}

/** Mantiene el dedo puesto hasta que, soltando ya, el café acabaría en `level`. */
function pourTo(game: Cup, level: number, step = 1): number {
  game.press(FINGER);
  let held = 0;
  while (game.predictedLevel < level && !game.result) {
    game.update(step);
    held += step;
  }
  game.release(FINGER);
  return held;
}

const settle = (game: Cup) => advance(game, TAIL_MS);

describe('Servir café: la taza y la línea', () => {
  it('la taza empieza vacía y la línea se sortea entre el 55 y el 85 %', () => {
    const targets = new Set<number>();
    for (let i = 0; i < 200; i++) {
      const game = cup({ seed: `s${i}` });
      expect(game.level).toBe(0);
      expect(game.state).toBe('idle');
      expect(game.target).toBeGreaterThanOrEqual(0.55);
      expect(game.target).toBeLessThanOrEqual(0.85);
      targets.add(game.target);
    }
    expect(targets.size).toBeGreaterThan(100);
  });

  it('con la misma semilla la línea se repite', () => {
    expect(cup({ seed: 'b' }).target).toBe(cup({ seed: 'b' }).target);
  });

  it('la franja ocupa el 18, el 13 y el 9 % de la taza según la dificultad', () => {
    const widths = DIFFICULTIES.map((difficulty) => {
      const game = cup({ difficulty });
      expect((game.bandTop + game.bandBottom) / 2).toBeCloseTo(game.target);
      return game.bandTop - game.bandBottom;
    });
    expect(widths[0]).toBeCloseTo(0.18);
    expect(widths[1]).toBeCloseTo(0.13);
    expect(widths[2]).toBeCloseTo(0.09);
  });
});

describe('Servir café: el chorro', () => {
  it('solo cae café mientras se mantiene pulsado', () => {
    const game = cup();
    advance(game, 500);
    expect(game.level).toBe(0);
    game.press(FINGER);
    expect(game.state).toBe('pouring');
    advance(game, 500);
    expect(game.level).toBeGreaterThan(0);
  });

  it('al soltar aún cae un poquito durante 120 ms y luego se corta', () => {
    expect(TAIL_MS).toBe(120);
    const game = cup();
    game.press(FINGER);
    advance(game, 500);
    game.release(FINGER);
    const atRelease = game.level;
    advance(game, TAIL_MS - STEP);
    expect(game.state).toBe('dripping');
    expect(game.level).toBeGreaterThan(atRelease);
    advance(game, STEP);
    expect(game.state).toBe('idle');
    const settled = game.level;
    advance(game, 500);
    expect(game.level).toBe(settled);
    expect(settled - atRelease).toBeLessThan(0.08);
  });

  it('predictedLevel dice dónde acabará el café si se suelta ya', () => {
    for (const variant of [0, 1]) {
      const game = cup({ variant });
      game.press(FINGER);
      advance(game, 730);
      const predicted = game.predictedLevel;
      game.release(FINGER);
      expect(game.predictedLevel).toBeCloseTo(predicted);
      settle(game);
      expect(game.level).toBeCloseTo(predicted);
    }
  });

  it('solo cuenta el primer dedo', () => {
    const game = cup();
    game.press(1);
    game.press(2);
    advance(game, 200);
    game.release(2);
    expect(game.state).toBe('pouring');
    game.release(1);
    expect(game.state).toBe('dripping');
    settle(game);
    expect(game.state).toBe('idle');
  });

  it('en la primera variante el caudal es constante', () => {
    const game = cup({ variant: 0 });
    const strengths = new Set<number>();
    for (let i = 0; i < 200; i++) {
      strengths.add(game.strength);
      game.update(STEP);
    }
    expect([...strengths]).toEqual([1]);
  });

  it('en la segunda, la cafetera tose: flojo y fuerte a intervalos iguales', () => {
    expect(VARIANTS).toHaveLength(2);
    const game = cup({ variant: 1 });
    const runs: { strength: number; ms: number }[] = [];
    for (let i = 0; i < 400; i++) {
      const last = runs.at(-1);
      if (last && last.strength === game.strength) last.ms += STEP;
      else runs.push({ strength: game.strength, ms: STEP });
      game.update(STEP);
    }
    const [weak, strong] = [...new Set(runs.map((run) => run.strength))].sort((a, b) => a - b);
    expect(weak!).toBeLessThan(1);
    expect(strong!).toBeGreaterThan(1);
    expect(new Set(runs.slice(0, -1).map((run) => run.ms)).size).toBe(1);
    expect(runs.length).toBeGreaterThan(5);
  });

  it('el café sube más deprisa cuando el chorro va fuerte', () => {
    const game = cup({ variant: 1 });
    game.press(FINGER);
    const gain = () => {
      const [before, strength] = [game.level, game.strength];
      game.update(STEP);
      return { strength, amount: game.level - before };
    };
    const first = gain();
    while (game.strength === first.strength) game.update(STEP);
    const second = gain();
    expect(second.amount > first.amount).toBe(second.strength > first.strength);
  });

  it('llegar al centro de la franja de un solo tirón cuesta entre 1,3 y 2,2 s', () => {
    for (let i = 0; i < 100; i++) {
      for (const variant of [0, 1]) {
        // Se empieza en distintos momentos de la tos.
        const game = cup({ variant, seed: `s${i}` });
        advance(game, (i % 10) * 50);
        const total = pourTo(game, game.target) + TAIL_MS;
        expect(total).toBeGreaterThanOrEqual(1298);
        expect(total).toBeLessThanOrEqual(2202);
      }
    }
  });
});

describe('Servir café: acierto y fallo', () => {
  it('cortar dentro de la franja es acierto, pero no antes de que el chorro pare', () => {
    const game = cup();
    pourTo(game, game.target);
    advance(game, TAIL_MS - STEP);
    expect(game.result).toBeUndefined();
    advance(game, STEP);
    expect(game.state).toBe('filled');
    expect(game.result).toMatchObject({ success: true });
    expect(game.result!.timeLeftMs).toBeGreaterThan(0);
  });

  it('quedarse corto no es fallo: se puede volver a pulsar', () => {
    const game = cup();
    pourTo(game, game.bandBottom / 2);
    settle(game);
    expect(game.result).toBeUndefined();
    pourTo(game, game.target);
    settle(game);
    expect(game.result).toMatchObject({ success: true });
  });

  it('si el café pasa de la franja rebosa en el acto, aunque el dedo siga puesto', () => {
    const game = cup();
    game.press(FINGER);
    while (!game.result) game.update(STEP);
    expect(game.state).toBe('spilled');
    expect(game.level).toBeCloseTo(game.bandTop);
    expect(game.result).toMatchObject({ success: false, score: 0 });
    expect(game.result!.timeLeftMs).toBeGreaterThan(0);
  });

  it('el goteo también puede hacer que rebose', () => {
    const game = cup({ difficulty: 3 });
    game.press(FINGER);
    while (game.predictedLevel < game.bandTop + 0.01) game.update(1);
    expect(game.level).toBeLessThan(game.bandTop);
    expect(game.result).toBeUndefined();
    game.release(FINGER);
    settle(game);
    expect(game.state).toBe('spilled');
  });

  it('agotar el tiempo es fallo, y no antes', () => {
    const game = cup();
    advance(game, BASE_DURATION_MS - STEP);
    expect(game.result).toBeUndefined();
    advance(game, STEP);
    expect(game.state).toBe('timeout');
    expect(game.result).toEqual({ success: false, score: 0, timeLeftMs: 0 });
  });

  /** Suelta para quedar en `level` cuando solo queda tiempo para la mitad del goteo. */
  function releaseAtTheEnd(level: (game: Cup) => number): Cup {
    const measure = cup();
    const held = pourTo(measure, level(measure));
    const game = cup();
    advance(game, BASE_DURATION_MS - held - TAIL_MS / 2);
    pourTo(game, level(game));
    settle(game);
    return game;
  }

  it('si se soltó a tiempo y el café ya está en la franja, el goteo no lo estropea', () => {
    const game = releaseAtTheEnd(({ target }) => target);
    expect(game.state).toBe('filled');
    expect(game.result).toMatchObject({ success: true, timeLeftMs: 0 });
  });

  it('si el tiempo acaba goteando y aún no llega a la franja, es fallo', () => {
    const game = releaseAtTheEnd(({ bandBottom }) => bandBottom - 0.02);
    expect(game.state).toBe('timeout');
  });

  it('si el tiempo acaba sin soltar, es fallo aunque el café esté en la franja', () => {
    const measure = cup();
    const held = pourTo(measure, measure.target);
    const game = cup();
    advance(game, BASE_DURATION_MS - held - TAIL_MS);
    game.press(FINGER);
    advance(game, held + TAIL_MS);
    expect(game.level).toBeGreaterThan(game.bandBottom);
    expect(game.state).toBe('timeout');
  });

  it('cuanto más cerca del centro, más puntos', () => {
    const score = (offset: number) => {
      const game = cup();
      pourTo(game, game.target + offset);
      settle(game);
      return game.result!.score;
    };
    expect(score(0)).toBeGreaterThan(score(0.07));
    expect(score(0)).toBeGreaterThan(score(-0.07));
    expect(score(0)).toBeLessThanOrEqual(100);
    expect(score(0.089)).toBeGreaterThanOrEqual(50);
  });

  it('una vez resuelto, nada cambia', () => {
    const game = cup();
    advance(game, BASE_DURATION_MS);
    const { result } = game;
    game.press(FINGER);
    advance(game, 500);
    game.release(FINGER);
    expect(game.level).toBe(0);
    expect(game.result).toBe(result);
  });

  it('un update grande da lo mismo que muchos pequeños', () => {
    for (const variant of [0, 1]) {
      for (const [held, waited] of [
        [630, 0],
        [1500, 310],
        [4000, 0],
      ] as const) {
        const play = (step: number) => {
          const game = cup({ variant });
          advance(game, waited, step);
          game.press(FINGER);
          advance(game, held, step);
          game.release(FINGER);
          advance(game, 6000, step);
          return { level: game.level, state: game.state, ...game.result! };
        };
        const [big, small] = [play(100000), play(1)];
        expect(big.state).toBe(small.state);
        expect(big.level).toBeCloseTo(small.level);
        expect(big.score).toBe(small.score);
        expect(big.timeLeftMs).toBeCloseTo(small.timeLeftMs);
      }
    }
  });

  it('con cualquier semilla, dificultad y tempo se puede ganar de un tirón', () => {
    for (let i = 0; i < 40; i++) {
      for (const difficulty of DIFFICULTIES) {
        for (const durationMs of [BASE_DURATION_MS, 3150, 2100, 1500]) {
          const game = cup({ difficulty, durationMs, variant: i % 2, seed: `s${i}` });
          pourTo(game, game.target, 16);
          settle(game);
          expect(game.result, `${difficulty} ${durationMs} s${i}`).toMatchObject({
            success: true,
          });
        }
      }
    }
  });
});
