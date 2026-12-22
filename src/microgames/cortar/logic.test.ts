import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import type { Difficulty } from '../types';
import { createLoaf, VARIANTS, type Loaf, type Mark, type Point } from './logic';

const DURATION = 4000;
const AREA = { width: 928, height: 388 };
const RUSH_AREA = { width: 928, height: 348 };
const DIFFICULTIES: readonly Difficulty[] = [1, 2, 3];
const [STRAIGHT, DIAGONAL, HOPPING] = [0, 1, 2];

const loaf = (
  options: { difficulty?: Difficulty; variant?: number; seed?: string; area?: typeof AREA } = {},
) =>
  createLoaf({
    difficulty: options.difficulty ?? 1,
    variant: options.variant ?? STRAIGHT,
    durationMs: DURATION,
    rng: createRng(options.seed ?? 'a'),
    ...(options.area ?? AREA),
  });

/** Punto de una marca: `t` de 0 (principio) a 1 (final), desplazado `off` px en perpendicular. */
function along({ from, to }: Mark, t: number, off = 0): Point {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const [dx, dy] = [(to.x - from.x) / length, (to.y - from.y) / length];
  return { x: from.x + dx * length * t - dy * off, y: from.y + dy * length * t + dx * off };
}

/** Un trazo completo por los puntos dados, con un solo dedo. */
function stroke(game: Loaf, points: readonly Point[], pointerId = 1): void {
  game.press(pointerId, points[0]!);
  for (const point of points.slice(1, -1)) game.drag(pointerId, point);
  game.release(pointerId, points.at(-1)!);
}

const cut = (game: Loaf, index: number, off = 0) => {
  const mark = game.marks[index]!;
  stroke(game, [along(mark, -0.05, off), along(mark, 1.05, off)]);
};

/** Un tajo horizontal por en medio del pan: nunca sigue una marca. */
const slash = (game: Loaf) => {
  const { x, y } = game.center;
  stroke(game, [
    { x: x - 150, y },
    { x: x + 150, y },
  ]);
};

describe('¡Corta!', () => {
  it('a más dificultad, más cortes y menos tolerancia', () => {
    const games = DIFFICULTIES.map((difficulty) => loaf({ difficulty }));
    expect(games.map((game) => game.marks.length)).toEqual([3, 4, 5]);
    expect(games[1]!.tolerance).toBeLessThan(games[0]!.tolerance);
    expect(games[2]!.tolerance).toBeLessThan(games[1]!.tolerance);
  });

  it('las marcas caben en la zona, normal y de hora punta, sin pasillos solapados', () => {
    for (const area of [AREA, RUSH_AREA]) {
      for (const difficulty of DIFFICULTIES) {
        for (let variant = 0; variant < VARIANTS.length; variant++) {
          const game = loaf({ area, difficulty, variant });
          for (const { from, to } of game.marks) {
            for (const { x, y } of [from, to]) {
              expect(x).toBeGreaterThan(0);
              expect(x).toBeLessThan(area.width);
              expect(y).toBeGreaterThan(0);
              expect(y).toBeLessThan(area.height);
            }
          }
          for (let i = 1; i < game.marks.length; i++) {
            const [a, b] = [game.marks[i - 1]!, game.marks[i]!];
            const length = Math.hypot(a.to.x - a.from.x, a.to.y - a.from.y);
            // Distancia de una marca a la recta de la anterior.
            const gap = Math.abs(
              ((a.to.x - a.from.x) * (b.from.y - a.from.y) -
                (a.to.y - a.from.y) * (b.from.x - a.from.x)) /
                length,
            );
            expect(gap).toBeGreaterThanOrEqual(game.tolerance * 2);
          }
        }
      }
    }
  });

  it('un trazo sobre la marca la corta, en los dos sentidos', () => {
    const game = loaf();
    const mark = game.marks[0]!;
    stroke(game, [along(mark, 0), along(mark, 0.5), along(mark, 1)]);
    expect(game.marks[0]!.cut).toBe(true);
    stroke(game, [along(game.marks[1]!, 1), along(game.marks[1]!, 0)]);
    expect(game.marks[1]!.cut).toBe(true);
    expect(game.mistakes).toBe(0);
  });

  it('un trazo rápido, con solo el principio y el final, también corta', () => {
    const game = loaf();
    cut(game, 0);
    expect(game.marks[0]!.cut).toBe(true);
  });

  it('un dedo tembloroso, con muchos eventos pequeños, también corta', () => {
    const game = loaf();
    const mark = game.marks[0]!;
    const points = Array.from({ length: 61 }, (_, i) => along(mark, i / 60, i % 2 ? 3 : -3));
    stroke(game, points);
    expect(game.marks[0]!.cut).toBe(true);
  });

  it('vale un dedo algo desviado, pero no fuera de la tolerancia', () => {
    for (const difficulty of DIFFICULTIES) {
      const near = loaf({ difficulty });
      cut(near, 0, near.tolerance - 2);
      expect(near.marks[0]!.cut).toBe(true);

      const far = loaf({ difficulty });
      cut(far, 0, -far.tolerance - 2);
      expect(far.marks[0]!.cut).toBe(false);
    }
  });

  it('cruzar la marca en perpendicular o garabatear en horizontal no corta', () => {
    const game = loaf({ difficulty: 3 });
    const mark = game.marks[2]!;
    stroke(game, [along(mark, 0.5, -100), along(mark, 0.5, 100)]);
    const zigzag = Array.from({ length: 12 }, (_, i) =>
      along(mark, i / 11, i % 2 ? game.tolerance : -game.tolerance),
    );
    stroke(game, zigzag);
    expect(game.marks.some((item) => item.cut)).toBe(false);
  });

  it('dos medios trazos completan el corte y el surco se conserva', () => {
    const game = loaf();
    const mark = game.marks[0]!;
    stroke(game, [along(mark, 0), along(mark, 0.45)]);
    expect(game.marks[0]!.cut).toBe(false);
    expect(game.marks[0]!.covered.length).toBeGreaterThan(0);
    stroke(game, [along(game.marks[0]!, 0.4), along(game.marks[0]!, 1)]);
    expect(game.marks[0]!.cut).toBe(true);
    expect(game.mistakes).toBe(0);
  });

  it('cortar todas las marcas es un acierto, con puntos y tiempo sobrante', () => {
    for (const difficulty of DIFFICULTIES) {
      const game = loaf({ difficulty });
      game.update(500);
      game.marks.forEach((_, i) => cut(game, i));
      expect(game.result).toEqual({ success: true, score: 100, timeLeftMs: DURATION - 500 });
    }
  });

  it('cortar desviado da menos puntos', () => {
    const game = loaf();
    game.marks.forEach((_, i) => cut(game, i, game.tolerance * 0.8));
    expect(game.result!.success).toBe(true);
    expect(game.result!.score).toBeLessThan(100);
  });

  it('un corte malo suma un error, deja un tajo y resta puntos', () => {
    const game = loaf();
    slash(game);
    expect(game.mistakes).toBe(1);
    expect(game.gashes).toHaveLength(1);
    game.marks.forEach((_, i) => cut(game, i));
    expect(game.result).toMatchObject({ success: true, score: 80 });
  });

  it('al llegar al límite de errores se pierde: 3, 3 y 2', () => {
    const limits = DIFFICULTIES.map((difficulty) => {
      const game = loaf({ difficulty });
      let strokes = 0;
      while (!game.result && strokes < 10) {
        slash(game);
        strokes++;
      }
      expect(game.result).toMatchObject({ success: false, score: 0 });
      return strokes;
    });
    expect(limits).toEqual([3, 3, 2]);
  });

  it('un toque suelto, un trazo fuera del pan o repasar un corte no penalizan', () => {
    const game = loaf();
    const { x, y } = game.center;
    stroke(game, [
      { x, y },
      { x: x + 3, y },
    ]);
    stroke(game, [
      { x: 10, y: 10 },
      { x: 900, y: 10 },
    ]);
    cut(game, 0);
    cut(game, 0);
    expect(game.mistakes).toBe(0);
  });

  it('manda el primer dedo: los demás se ignoran hasta que se suelta', () => {
    const game = loaf();
    const [first, second] = [game.marks[0]!, game.marks[1]!];
    game.press(1, along(first, 0));
    game.press(2, along(second, 0));
    game.drag(2, along(second, 1));
    game.release(2, along(second, 1));
    expect(game.marks[1]!.cut).toBe(false);
    expect(game.activePointer).toBe(1);
    game.release(1, along(first, 1));
    expect(game.marks[0]!.cut).toBe(true);
    expect(game.activePointer).toBeUndefined();
  });

  it('un trazo cancelado no cuenta ni penaliza, pero lo ya cortado se queda', () => {
    const game = loaf();
    const mark = game.marks[0]!;
    game.press(1, along(mark, 0));
    game.drag(1, along(mark, 0.5));
    game.release(1, along(mark, 0.5), true);
    expect(game.marks[0]!.covered).toEqual([]);

    const { x, y } = game.center;
    game.press(1, { x: x - 150, y });
    game.drag(1, { x: x + 150, y });
    game.release(1, { x: x + 150, y }, true);
    expect(game.mistakes).toBe(0);

    game.press(1, along(mark, 0));
    game.drag(1, along(game.marks[0]!, 1));
    game.release(1, along(mark, 1), true);
    expect(game.marks[0]!.cut).toBe(true);
  });

  it('un trazo que se sale de la zona no rompe nada', () => {
    const game = loaf();
    const mark = game.marks[0]!;
    stroke(game, [along(mark, -3), along(mark, 4)]);
    expect(game.marks[0]!.cut).toBe(true);
  });

  it('sin cortar se falla justo al agotarse el tiempo, y nada lo cambia', () => {
    const game = loaf();
    game.update(DURATION - 1);
    expect(game.result).toBeUndefined();
    game.update(1);
    expect(game.result).toEqual({ success: false, score: 0, timeLeftMs: 0 });
    const { result } = game;
    game.marks.forEach((_, i) => cut(game, i));
    expect(game.result).toBe(result);
    expect(game.marks.some((item) => item.cut)).toBe(false);
  });

  it('en diagonal, las marcas se inclinan a un lado u otro según la semilla', () => {
    const lean = (seed: string) => {
      const [mark] = loaf({ variant: DIAGONAL, seed }).marks;
      return Math.sign(mark!.to.x - mark!.from.x);
    };
    expect(new Set(Array.from({ length: 20 }, (_, i) => lean(`s${i}`)))).toEqual(
      new Set([-1, 1]),
    );
  });

  it('el pan saltarín salta sin salirse de la zona y se lleva las marcas', () => {
    for (let i = 0; i < 30; i++) {
      const game = loaf({ variant: HOPPING, difficulty: 3, seed: `s${i}`, area: RUSH_AREA });
      const startX = game.marks[0]!.from.x;
      let moved = false;
      for (let t = 0; t < DURATION - 10; t += 10) {
        game.update(10);
        moved ||= Math.abs(game.marks[0]!.from.x - startX) > 40;
        expect(Math.abs(game.center.x - RUSH_AREA.width / 2)).toBeLessThanOrEqual(110);
        for (const { from, to } of game.marks) {
          expect(Math.min(from.y, to.y)).toBeGreaterThan(0);
          expect(Math.max(from.y, to.y)).toBeLessThan(RUSH_AREA.height);
        }
      }
      expect(moved).toBe(true);
    }
  });

  it('el pan quieto no salta y el saltarín avisa de cuándo lo hará', () => {
    expect(loaf().msToHop).toBe(Infinity);
    const game = loaf({ variant: HOPPING });
    const rest = game.msToHop;
    game.update(rest - 10);
    expect(game.hopping).toBe(false);
    game.update(20);
    expect(game.hopping).toBe(true);
    expect(game.msToHop).toBe(0);
  });

  it('un salto en mitad de un trazo no cuenta como error', () => {
    const game = loaf({ variant: HOPPING });
    const { x, y } = game.center;
    game.press(1, { x: x - 150, y });
    game.drag(1, { x: x + 150, y });
    game.update(game.msToHop + 500);
    game.release(1, { x: x + 150, y });
    expect(game.mistakes).toBe(0);
  });

  it('con la misma semilla se repite', () => {
    const run = () => {
      const game = loaf({ variant: HOPPING, seed: 'z' });
      game.update(2500);
      return game.marks;
    };
    expect(run()).toEqual(run());
  });

  it('con cualquier semilla, variante y dificultad se puede ganar', () => {
    for (let i = 0; i < 30; i++) {
      for (const difficulty of DIFFICULTIES) {
        for (let variant = 0; variant < VARIANTS.length; variant++) {
          const game = loaf({ difficulty, variant, seed: `s${i}` });
          game.marks.forEach((_, index) => {
            while (game.msToHop < 100) game.update(10);
            cut(game, index);
          });
          expect(game.result).toMatchObject({ success: true });
        }
      }
    }
  });
});
