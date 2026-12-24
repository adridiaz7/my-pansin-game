import { describe, expect, it } from 'vitest';
import { MICROGAME } from '../../config';
import { createRng } from '../../core/rng';
import type { Difficulty } from '../types';
import {
  BASE_DURATION_MS,
  botShouldTap,
  createRun,
  REST_MS,
  SPLAYED_MS,
  VARIANTS,
  type Run,
} from './logic';

const DIFFICULTIES = [1, 2, 3] as const;
const STEP = 10;

interface Options {
  difficulty?: Difficulty;
  variant?: number;
  speed?: number;
  seed?: string;
}

const durationOf = (difficulty: Difficulty, speed = 1) =>
  (BASE_DURATION_MS * MICROGAME.durationByDifficulty[difficulty]) / speed;

const run = ({ difficulty = 1, variant = 0, speed = 1, seed = 'a' }: Options = {}) =>
  createRun({
    difficulty,
    variant,
    durationMs: durationOf(difficulty, speed),
    rng: createRng(seed),
  });

const advanceTo = (game: Run, ms: number, step = STEP) => {
  while (game.elapsedMs < ms && !game.result) game.update(Math.min(step, ms - game.elapsedMs));
};

/** Juega tocando cuando diga `shouldTap`, hasta que se resuelva. */
function play(game: Run, shouldTap: (game: Run) => boolean, step = STEP): boolean {
  while (!game.result) {
    if (shouldTap(game)) game.jump();
    game.update(step);
  }
  return game.result.success;
}

/** El primer y el último instante en que un toque libra el primer charco. */
function windowOf(options: Options): { from: number; to: number; ideal: number } {
  const clears = (tapMs: number) => {
    const game = run(options);
    advanceTo(game, tapMs, 1);
    game.jump();
    advanceTo(game, game.puddles[0]!.atMs + game.puddles[0]!.lengthMs + 1, 1);
    return game.falls === 0;
  };
  const first = run(options).puddles[0]!;
  const good: number[] = [];
  for (let t = first.atMs - 800; t < first.atMs + 200; t++) if (clears(t)) good.push(t);
  const [from, to] = [good[0]!, good.at(-1)!];
  return { from, to, ideal: (from + to) / 2 };
}

describe('¡Salta!', () => {
  it('sin tocar nada se pierde a la segunda caída', () => {
    for (const difficulty of DIFFICULTIES) {
      for (const variant of VARIANTS.keys()) {
        const game = run({ difficulty, variant });
        expect(play(game, () => false)).toBe(false);
        expect(game.falls).toBe(2);
        expect(game.result!.score).toBe(0);
      }
    }
  });

  it('una caída no elimina', () => {
    const game = run();
    advanceTo(game, game.puddles[0]!.atMs + game.puddles[0]!.lengthMs);
    expect(game.falls).toBe(1);
    expect(game.puddles[0]!.state).toBe('fallen');
    expect(game.result).toBeUndefined();
    expect(play(game, botShouldTap)).toBe(true);
  });

  it('saltando a tiempo se libran todos y se gana al pasar el último', () => {
    const game = run();
    expect(play(game, botShouldTap)).toBe(true);
    expect(game.falls).toBe(0);
    expect(game.puddles.every((puddle) => puddle.state === 'cleared')).toBe(true);
    expect(game.result!.timeLeftMs).toBeGreaterThan(0);
    expect(game.result!.score).toBe(100);
  });

  it('ganar con una caída da menos puntos', () => {
    const game = run();
    advanceTo(game, game.puddles[0]!.atMs + game.puddles[0]!.lengthMs);
    play(game, botShouldTap);
    expect(game.result!.score).toBeLessThan(100);
    expect(game.result!.score).toBeGreaterThan(0);
  });

  it('vale tocar un poco antes o después: el margen baja con la dificultad', () => {
    const widths = DIFFICULTIES.map((difficulty) => {
      const { from, to } = windowOf({ difficulty });
      return to - from;
    });
    expect(Math.abs(widths[0]! - 450)).toBeLessThanOrEqual(3);
    expect(Math.abs(widths[1]! - 360)).toBeLessThanOrEqual(3);
    expect(Math.abs(widths[2]! - 280)).toBeLessThanOrEqual(3);
  });

  it('demasiado pronto o demasiado tarde es una caída', () => {
    const { from, to } = windowOf({});
    for (const tapMs of [from - 30, to + 30]) {
      const game = run();
      advanceTo(game, tapMs, 1);
      game.jump();
      advanceTo(game, game.puddles[0]!.atMs + game.puddles[0]!.lengthMs + 1, 1);
      expect(game.falls).toBe(1);
    }
  });

  it('en el aire no hay doble salto', () => {
    const game = run();
    advanceTo(game, 500);
    expect(game.jump()).toBe(true);
    advanceTo(game, 700);
    const height = game.height;
    expect(game.jump()).toBe(false);
    expect(game.height).toBe(height);
    expect(game.jumps).toBe(1);
  });

  it('un toque de más en el aire se perdona; con dos aterriza despatarrada', () => {
    for (const [extra, splayed] of [
      [1, false],
      [2, true],
    ] as const) {
      const game = run();
      advanceTo(game, windowOf({}).ideal);
      game.jump();
      for (let i = 0; i < extra; i++) game.jump();
      while (game.airborne) game.update(STEP);
      expect(game.splayed).toBe(splayed);
      advanceTo(game, game.elapsedMs + REST_MS);
      expect(game.jump()).toBe(!splayed);
    }
  });

  it('justo al aterrizar no salta, pero tampoco castiga', () => {
    const game = run();
    advanceTo(game, windowOf({}).ideal);
    game.jump();
    while (game.airborne) game.update(STEP);
    expect(game.jump()).toBe(false);
    expect(game.splayed).toBe(false);
    advanceTo(game, game.elapsedMs + REST_MS);
    expect(game.jump()).toBe(true);
  });

  it('saltar sin charco es un culetazo que se pasa enseguida', () => {
    const game = run();
    game.jump();
    while (game.airborne) game.update(STEP);
    expect(game.splayed).toBe(true);
    expect(game.jump()).toBe(false);
    advanceTo(game, game.elapsedMs + SPLAYED_MS + 50);
    expect(game.splayed).toBe(false);
  });

  it('un toque de prueba al empezar no condena el primer charco', () => {
    for (const difficulty of DIFFICULTIES) {
      const game = run({ difficulty });
      game.jump();
      advanceTo(game, 50);
      play(game, botShouldTap);
      expect(game.falls).toBe(0);
    }
  });

  it('aporreando en el suelo no se levanta', () => {
    const game = run();
    game.jump();
    while (game.airborne) game.update(STEP);
    for (let i = 0; i < 20; i++) {
      advanceTo(game, game.elapsedMs + 100);
      expect(game.jump()).toBe(false);
    }
    advanceTo(game, game.elapsedMs + SPLAYED_MS + 50);
    expect(game.jump()).toBe(true);
  });

  it('con un pulso humano, fallando hasta 120 ms arriba o abajo, se gana siempre', () => {
    for (const difficulty of DIFFICULTIES) {
      for (const variant of VARIANTS.keys()) {
        for (let i = 0; i < 100; i++) {
          const game = run({ difficulty, variant, seed: `pulso-${i}` });
          const hand = createRng(`mano-${i}`);
          let error = hand.next() * 240 - 120;
          const won = play(game, ({ elapsedMs, airMs, airborne, puddles }) => {
            if (airborne) return false;
            const next = puddles.find((puddle) => puddle.state === 'ahead')!;
            const ideal = next.atMs - (airMs - next.lengthMs) / 2;
            if (elapsedMs < ideal + error) return false;
            error = hand.next() * 240 - 120;
            return true;
          });
          expect(won && game.falls === 0, `dif ${difficulty}, var ${variant}, semilla ${i}`).toBe(
            true,
          );
        }
      }
    }
  });

  it('machacando o tocando a ritmo fijo sin mirar se gana menos de la mitad de las veces', () => {
    const seeds = 120;
    for (const difficulty of DIFFICULTIES) {
      for (const variant of VARIANTS.keys()) {
        for (let period = 80; period <= 1600; period += 40) {
          let wins = 0;
          for (let i = 0; i < seeds; i++) {
            const game = run({ difficulty, variant, seed: `ritmo-${i}` });
            let next = createRng(`fase-${i}`).next() * period;
            const won = play(game, ({ elapsedMs }) => {
              if (elapsedMs < next) return false;
              next += period;
              return true;
            });
            if (won) wins++;
          }
          expect(wins / seeds, `dif ${difficulty}, var ${variant}, ${period} ms`).toBeLessThan(0.5);
        }
      }
    }
  });

  it('ningún charco es imposible, con cualquier semilla, dificultad y velocidad', () => {
    for (let i = 0; i < 100; i++) {
      for (const difficulty of DIFFICULTIES) {
        for (const variant of VARIANTS.keys()) {
          for (const speed of [1, 1.2, 1.5, 2]) {
            const game = run({ difficulty, variant, speed, seed: `semilla-${i}` });
            const { puddles } = game;
            expect(puddles.length).toBeGreaterThanOrEqual(2);
            expect(puddles[0]!.atMs).toBeGreaterThanOrEqual(700);
            const last = puddles.at(-1)!;
            expect(last.atMs + last.lengthMs).toBeLessThan(durationOf(difficulty, speed));
            expect(play(game, botShouldTap)).toBe(true);
            expect(game.falls).toBe(0);
          }
        }
      }
    }
  });

  it('a velocidad normal hay 3, 3 y 4 charcos', () => {
    expect(DIFFICULTIES.map((difficulty) => run({ difficulty }).puddles.length)).toEqual([3, 3, 4]);
  });

  it('en la variante de retortijones vienen dos charcos casi pegados', () => {
    const gaps = (variant: number, seed: string) => {
      const { puddles } = run({ variant, seed });
      return puddles.slice(1).map((puddle, i) => puddle.atMs - puddles[i]!.atMs);
    };
    for (let i = 0; i < 30; i++) {
      expect(Math.min(...gaps(1, `${i}`))).toBeLessThan(1050);
      expect(Math.min(...gaps(0, `${i}`))).toBeGreaterThanOrEqual(1100);
    }
  });

  it('se sube al monociclo a mitad de partida, entre dos charcos, en las dos variantes', () => {
    for (let i = 0; i < 50; i++) {
      for (const variant of VARIANTS.keys()) {
        const game = run({ variant, seed: `${i}` });
        const duration = durationOf(1);
        expect(game.mountMs).toBeGreaterThan(duration * 0.25);
        expect(game.mountMs).toBeLessThan(duration * 0.75);
        for (const { atMs, lengthMs } of game.puddles) {
          expect(game.mountMs > atMs && game.mountMs < atMs + lengthMs).toBe(false);
        }
        expect(game.riding).toBe(false);
        while (game.elapsedMs < game.mountMs) {
          if (botShouldTap(game)) game.jump();
          game.update(STEP);
        }
        expect(game.riding).toBe(true);
      }
    }
  });

  it('en monociclo el suelo corre más, pero el salto dura lo mismo', () => {
    const game = run();
    const { mountMs } = game;
    const before = game.distanceAt(100) - game.distanceAt(0);
    const after = game.distanceAt(mountMs + 100) - game.distanceAt(mountMs);
    expect(after).toBeGreaterThan(before);
    const airTime = (fromMs: number) => {
      const other = run();
      while (other.elapsedMs < fromMs) {
        if (botShouldTap(other)) other.jump();
        other.update(1);
      }
      while (other.airborne) other.update(1);
      while (other.splayed) other.update(1);
      const start = other.elapsedMs;
      other.jump();
      while (other.airborne) other.update(1);
      return other.elapsedMs - start;
    };
    expect(airTime(mountMs)).toBe(airTime(0));
  });

  it('el resultado no depende de cómo se repartan los fotogramas', () => {
    const outcome = (step: number) => {
      const game = run({ difficulty: 2 });
      advanceTo(game, 800, step);
      game.jump();
      advanceTo(game, 6000, step);
      return [game.falls, game.puddles.map((puddle) => puddle.state), game.result?.success];
    };
    expect(outcome(100)).toEqual(outcome(1));
    expect(outcome(33)).toEqual(outcome(1));
  });

  it('una vez resuelto, nada cambia', () => {
    const game = run();
    play(game, () => false);
    const { result, elapsedMs, jumps } = game;
    expect(game.jump()).toBe(false);
    game.update(1000);
    expect(game.result).toBe(result);
    expect(game.elapsedMs).toBe(elapsedMs);
    expect(game.jumps).toBe(jumps);
  });

  it('con la misma semilla, los mismos charcos; con otra, cambian', () => {
    const times = (seed: string) => run({ seed }).puddles.map((puddle) => puddle.atMs);
    expect(times('a')).toEqual(times('a'));
    expect(times('a')).not.toEqual(times('b'));
  });
});
