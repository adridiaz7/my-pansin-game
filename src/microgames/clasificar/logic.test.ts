import { describe, expect, it } from 'vitest';
import { createRng, randomInt } from '../../core/rng';
import type { Difficulty } from '../types';
import {
  binFor,
  createSorting,
  ENTER_MS,
  SWIPE_PX,
  VARIANTS,
  type Bin,
  type Sorting,
} from './logic';

const DURATION = 5500;
const STEP = 10;
const DIFFICULTIES = [1, 2, 3] as const;

const sorting = (
  options: { difficulty?: Difficulty; variant?: number; seed?: string; durationMs?: number } = {},
) =>
  createSorting({
    difficulty: options.difficulty ?? 1,
    variant: options.variant ?? 0,
    durationMs: options.durationMs ?? DURATION,
    rng: createRng(options.seed ?? 'a'),
  });

const DELTA: Record<Bin, [number, number]> = {
  left: [-90, 0],
  right: [90, 0],
  up: [0, -90],
};

/** Un arrastre completo desde un punto cualquiera. */
function swipe(game: Sorting, dx: number, dy: number, id = 1) {
  game.press(id, 400, 200);
  const event = game.move(id, 400 + dx, 200 + dy);
  game.release(id, 400 + dx, 200 + dy, false);
  return event;
}

const fling = (game: Sorting, bin: Bin) => swipe(game, ...DELTA[bin]);
const wrong = (bin: Bin): Bin => (bin === 'left' ? 'right' : 'left');

/** Clasifica bien todos los bollos, esperando a que llegue cada uno. */
function solve(game: Sorting, reactionMs = 0): void {
  while (!game.result) {
    game.update(ENTER_MS + reactionMs);
    if (game.current) fling(game, binFor(game.current.kind));
  }
}

describe('¡Clasifica!', () => {
  it('el bueno va al cesto (izquierda), el quemado a la basura y el raro al váter (arriba)', () => {
    expect(binFor('good')).toBe('left');
    expect(binFor('burnt')).toBe('right');
    expect(binFor('odd')).toBe('up');
  });

  it('acertar pasa al siguiente bollo, que tarda un momento en llegar', () => {
    const game = sorting();
    const first = game.current!;
    expect(fling(game, binFor(first.kind))).toMatchObject({ type: 'thrown', correct: true });
    expect(game.current).toBeUndefined();
    game.update(ENTER_MS);
    expect(game.current!.id).not.toBe(first.id);
  });

  it('un arrastre mientras llega el siguiente no lo lanza a ciegas', () => {
    const game = sorting();
    fling(game, binFor(game.current!.kind));
    expect(fling(game, 'left')).toBeUndefined();
    game.update(ENTER_MS);
    expect(game.thrown).toBe(1);
    expect(game.result).toBeUndefined();
  });

  it('un solo error y se pierde', () => {
    const game = sorting();
    const event = fling(game, wrong(binFor(game.current!.kind)));
    expect(event).toMatchObject({ type: 'thrown', correct: false });
    expect(game.result).toMatchObject({ success: false, score: 0 });
  });

  it('clasificarlos todos es un acierto, y cuanto antes, más puntos', () => {
    const fast = sorting();
    solve(fast);
    const slow = sorting();
    solve(slow, 600);
    expect(fast.result).toMatchObject({ success: true });
    expect(fast.result!.timeLeftMs).toBeGreaterThan(slow.result!.timeLeftMs);
    expect(fast.result!.score).toBeGreaterThan(slow.result!.score);
    expect(fast.result!.score).toBeLessThanOrEqual(100);
    expect(slow.result!.score).toBeGreaterThanOrEqual(50);
  });

  it('sin tocar nada se pierde al acabarse el tiempo, y no antes', () => {
    const game = sorting();
    game.update(DURATION - STEP);
    expect(game.result).toBeUndefined();
    game.update(STEP);
    expect(game.result).toEqual({ success: false, score: 0, timeLeftMs: 0 });
  });

  it('el bollo sale al pasar del umbral, sin esperar a soltar', () => {
    const game = sorting();
    const side = binFor(game.current!.kind) === 'left' ? -1 : 1;
    game.press(1, 400, 200);
    expect(game.move(1, 400 + side * (SWIPE_PX - 1), 200)).toBeUndefined();
    expect(game.move(1, 400 + side * SWIPE_PX, 200)).toMatchObject({ correct: true });
  });

  it('un golpe de dedo sin movimientos intermedios cuenta al soltar', () => {
    const game = sorting();
    const [dx] = DELTA[binFor(game.current!.kind)];
    game.press(1, 400, 200);
    expect(game.release(1, 400 + dx, 200, false)).toMatchObject({ correct: true });
  });

  it('un arrastre corto, hacia abajo o una soltada cancelada no lanzan nada', () => {
    const game = sorting();
    swipe(game, SWIPE_PX - 1, 0);
    swipe(game, 0, 120);
    game.press(1, 400, 200);
    game.release(1, 600, 200, true);
    expect(game.thrown).toBe(0);
    expect(game.result).toBeUndefined();
  });

  it('en diagonal hacia arriba, con váter, no se adivina: no pasa nada', () => {
    const game = sorting({ variant: 1 });
    swipe(game, 60, -60);
    swipe(game, -60, -60);
    expect(game.thrown).toBe(0);
  });

  it('sin váter, arriba no vale y una diagonal cuenta como su lado', () => {
    const game = sorting({ variant: 0 });
    expect(fling(game, 'up')).toBeUndefined();
    const side = binFor(game.current!.kind) === 'left' ? -1 : 1;
    expect(swipe(game, side * 70, -70)).toMatchObject({ correct: true });
  });

  it('tocar sin arrastrar solo da un aviso', () => {
    const game = sorting();
    game.press(1, 400, 200);
    expect(game.release(1, 402, 201, false)).toEqual({ type: 'tap' });
    expect(game.thrown).toBe(0);
  });

  it('cada pulsación lanza como mucho un bollo', () => {
    const game = sorting();
    const side = binFor(game.current!.kind) === 'left' ? -1 : 1;
    game.press(1, 400, 200);
    game.move(1, 400 + side * 90, 200);
    game.update(ENTER_MS);
    expect(game.move(1, 400 - side * 90, 200)).toBeUndefined();
    expect(game.release(1, 400 - side * 90, 200, false)).toBeUndefined();
    expect(game.thrown).toBe(1);
  });

  it('a más dificultad, más bollos', () => {
    const counts = DIFFICULTIES.map((difficulty) => sorting({ difficulty }).buns.length);
    expect(counts[1]).toBeGreaterThan(counts[0]!);
    expect(counts[2]).toBeGreaterThan(counts[1]!);
  });

  it('las trampas entran con la dificultad: muy tostados desde la 2 y azucarados en la 3', () => {
    const looks = (difficulty: Difficulty) => {
      const all = Array.from({ length: 60 }, (_, i) =>
        sorting({ difficulty, seed: `s${i}` }).buns.map(({ look }) => look),
      );
      return new Set(all.flat());
    };
    expect(looks(1)).toEqual(new Set(['plain']));
    expect(looks(2)).toEqual(new Set(['plain', 'toasted']));
    expect(looks(3)).toEqual(new Set(['plain', 'toasted', 'sugared']));
  });

  it('siempre hay buenos y quemados; el que parpadea solo sale en su variante y nunca primero', () => {
    for (let i = 0; i < 200; i++) {
      for (const difficulty of DIFFICULTIES) {
        for (let variant = 0; variant < VARIANTS.length; variant++) {
          const { buns } = sorting({ difficulty, variant, seed: `s${i}` });
          const kinds = buns.map(({ kind }) => kind);
          expect(kinds).toContain('good');
          expect(kinds).toContain('burnt');
          const odd = kinds.filter((kind) => kind === 'odd').length;
          expect(odd).toBe(variant === 0 ? 0 : difficulty === 3 ? 2 : 1);
          expect(kinds[0]).not.toBe('odd');
        }
      }
    }
  });

  it('con la misma semilla salen los mismos bollos, y con otra cambian', () => {
    const kinds = (seed: string) => sorting({ difficulty: 3, seed }).buns.map(({ kind }) => kind);
    expect(kinds('a')).toEqual(kinds('a'));
    expect(new Set(['a', 'b', 'c', 'd', 'e'].map((s) => kinds(s).join())).size).toBeGreaterThan(1);
  });

  it('con prisa (menos duración) se sigue pudiendo ganar a ritmo humano', () => {
    for (const difficulty of DIFFICULTIES) {
      const durationMs = (DURATION * (difficulty === 3 ? 0.9 : 1)) / 1.2;
      const game = sorting({ difficulty, variant: 1, durationMs });
      solve(game, 350);
      expect(game.result).toMatchObject({ success: true });
    }
  });

  it('lanzar al azar casi nunca gana', () => {
    const tries = 4000;
    const bins: Bin[] = ['left', 'right', 'up'];
    const rate = (difficulty: Difficulty, variant: number) => {
      const hand = createRng(`mano-${difficulty}-${variant}`);
      let wins = 0;
      for (let i = 0; i < tries; i++) {
        const game = sorting({ difficulty, variant, seed: `azar-${i}` });
        // Sin váter, "arriba" no hace nada: lanza otra vez.
        while (!game.result) {
          game.update(ENTER_MS);
          fling(game, bins[randomInt(hand, 0, 2)]!);
        }
        if (game.result.success) wins++;
      }
      return wins / tries;
    };
    const limits = { 1: 0.09, 2: 0.05, 3: 0.03 };
    for (const difficulty of DIFFICULTIES) {
      expect(rate(difficulty, 0)).toBeLessThan(limits[difficulty]);
      expect(rate(difficulty, 1)).toBeLessThan(limits[difficulty] / 3);
    }
  });

  it('una vez resuelto, nada cambia el resultado', () => {
    const game = sorting();
    fling(game, wrong(binFor(game.current!.kind)));
    const { result } = game;
    game.update(DURATION);
    expect(fling(game, 'left')).toBeUndefined();
    expect(game.result).toBe(result);
  });
});
