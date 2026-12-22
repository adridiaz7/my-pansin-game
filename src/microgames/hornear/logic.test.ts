import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import type { Difficulty } from '../types';
import { BASE_DURATION_MS, createOven, PROTEST_MS, VARIANTS, type Oven } from './logic';

const DURATION = BASE_DURATION_MS;
const STEP = 10;
const DIFFICULTIES = [1, 2, 3] as const;
/** Duraciones reales: la base por el factor de cada dificultad. */
const DURATIONS = { 1: DURATION, 2: DURATION * 0.85, 3: DURATION * 0.7 };

interface Options {
  difficulty?: Difficulty;
  variant?: number;
  seed?: string;
  durationMs?: number;
}

const oven = ({ difficulty = 1, variant = 0, seed = 'a', durationMs }: Options = {}) =>
  createOven({
    difficulty,
    variant,
    durationMs: durationMs ?? DURATIONS[difficulty],
    rng: createRng(seed),
  });

function advanceUntil(game: Oven, done: () => boolean): number {
  let elapsed = 0;
  while (!done()) {
    if (elapsed > DURATION * 2) throw new Error('No llega nunca');
    game.update(STEP);
    elapsed += STEP;
  }
  return elapsed;
}

/** Saca cada pieza en cuanto se dora. */
function playWell(game: Oven): void {
  advanceUntil(game, () => {
    game.pieces.forEach((piece, i) => {
      if (piece.state === 'golden') game.takeOut(i);
    });
    return game.result !== undefined;
  });
}

/** Cuándo empieza y acaba el dorado de cada pieza, jugando sin errores. */
function goldenWindows(options: Options): { from: number; to: number }[] {
  const count = oven(options).pieces.length;
  return Array.from({ length: count }, (_, target) => {
    const game = oven(options);
    let time = 0;
    let from: number | undefined;
    while (!game.result) {
      game.pieces.forEach((piece, i) => {
        if (i !== target && piece.state === 'golden') game.takeOut(i);
      });
      if (from === undefined && game.pieces[target]!.state === 'golden') from = time;
      game.update(1);
      time++;
    }
    return { from: from!, to: time };
  });
}

/**
 * Sigue una pieza milisegundo a milisegundo hasta que deja de estar cruda: cuándo pasa, qué fases de la
 * llamarada se le ven antes y cuál es su mayor salto de tueste.
 */
function watchUntilGolden(options: Options, target: number) {
  const game = oven(options);
  const flares = new Set<string>();
  let from = 0;
  let last = 0;
  let jump = 0;
  while (game.pieces[target]!.state === 'raw') {
    const piece = game.pieces[target]!;
    flares.add(piece.flare);
    jump = Math.max(jump, piece.progress - last);
    last = piece.progress;
    game.pieces.forEach((other, i) => {
      if (i !== target && other.state === 'golden') game.takeOut(i);
    });
    game.update(1);
    from++;
  }
  return { from, flares: [...flares], jump };
}

/** La primera pieza que se va a dorar. */
function firstPiece(options: Options): number {
  const windows = goldenWindows(options);
  return windows.indexOf(windows.reduce((a, b) => (a.from <= b.from ? a : b)));
}

describe('Hornear', () => {
  it('cada pieza pasa de cruda a dorada y a quemada', () => {
    const windows = goldenWindows({});
    windows.forEach(({ from }, target) => {
      const game = oven();
      expect(game.pieces[target]!.state).toBe('raw');
      advanceUntil(game, () => {
        game.pieces.forEach((piece, i) => {
          if (i !== target && piece.state === 'golden') game.takeOut(i);
        });
        return game.pieces[target]!.state !== 'raw';
      });
      expect(game.pieces[target]!.state).toBe('golden');
      advanceUntil(game, () => game.pieces[target]!.state !== 'golden');
      expect(game.pieces[target]!.state).toBe('burnt');
      expect(from).toBeGreaterThan(0);
    });
  });

  it('sacar todas doradas es un acierto, y no antes de la última', () => {
    const game = oven({ difficulty: 2 });
    let out = 0;
    advanceUntil(game, () => {
      game.pieces.forEach((piece, i) => {
        if (piece.state !== 'golden') return;
        expect(game.result).toBeUndefined();
        game.takeOut(i);
        expect(game.pieces[i]!.state).toBe('out');
        out++;
      });
      return out === game.pieces.length;
    });
    expect(game.result).toMatchObject({ success: true });
    expect(game.result!.timeLeftMs).toBeGreaterThan(0);
  });

  it('una pieza quemada pierde al momento', () => {
    const windows = goldenWindows({});
    const firstBurn = Math.min(...windows.map(({ to }) => to));
    const game = oven();
    game.update(firstBurn - 1);
    expect(game.result).toBeUndefined();
    game.update(1);
    expect(game.result).toMatchObject({ success: false, score: 0 });
    expect(game.result!.timeLeftMs).toBeGreaterThan(0);
    expect(game.pieces.filter((piece) => piece.state === 'burnt')).toHaveLength(1);
  });

  it('un fotograma largo que se salta el dorado cuenta como quemado', () => {
    const game = oven();
    game.update(DURATION * 2);
    expect(game.result).toEqual({ success: false, score: 0, timeLeftMs: 0 });
    expect(game.pieces.every((piece) => piece.state === 'burnt')).toBe(true);
  });

  it('el dorado incluye su primer instante', () => {
    const { from } = goldenWindows({})[0]!;
    const game = oven();
    game.update(from);
    expect(game.pieces[0]!.state).toBe('golden');
  });

  it('en dificultad 1 y 2 se perdona un toque en crudo, y el segundo pierde', () => {
    for (const difficulty of [1, 2] as const) {
      const game = oven({ difficulty });
      game.takeOut(0);
      expect(game.mistakes).toBe(1);
      expect(game.pieces[0]!.state).toBe('raw');
      expect(game.pieces[0]!.complaintMs).toBe(0);
      expect(game.result).toBeUndefined();
      game.takeOut(1);
      expect(game.result).toMatchObject({ success: false, score: 0 });
    }
  });

  it('un doble toque en la misma pieza cruda cuenta un solo error', () => {
    const game = oven();
    game.takeOut(0);
    game.update(PROTEST_MS - 1);
    game.takeOut(0);
    expect(game.mistakes).toBe(1);
    expect(game.result).toBeUndefined();
    // El toque ignorado no alarga la protesta: pasado el rato, vuelve a contar.
    game.update(1);
    game.takeOut(0);
    expect(game.mistakes).toBe(2);
    expect(game.result).toMatchObject({ success: false });
  });

  it('si se dora mientras protesta, el toque la saca', () => {
    const first = firstPiece({});
    const { from } = goldenWindows({})[first]!;
    const game = oven();
    game.update(from - 1);
    game.takeOut(first);
    game.update(1);
    game.takeOut(first);
    expect(game.pieces[first]!.state).toBe('out');
    expect(game.mistakes).toBe(1);
  });

  it('en dificultad 3 el primer toque en crudo pierde', () => {
    const game = oven({ difficulty: 3 });
    game.takeOut(0);
    expect(game.result).toMatchObject({ success: false });
  });

  it('una pieza ya sacada o una boca que no existe no hacen nada', () => {
    const game = oven();
    const first = firstPiece({});
    advanceUntil(game, () => game.pieces[first]!.state === 'golden');
    game.takeOut(first);
    game.takeOut(first);
    game.takeOut(-1);
    game.takeOut(9);
    expect(game.mistakes).toBe(0);
    expect(game.result).toBeUndefined();
  });

  it('tocar a lo loco desde el principio pierde', () => {
    for (const difficulty of DIFFICULTIES) {
      const game = oven({ difficulty });
      advanceUntil(game, () => {
        game.pieces.forEach((_, i) => game.takeOut(i));
        return game.result !== undefined;
      });
      expect(game.result).toMatchObject({ success: false });
    }
  });

  it('sin tocar nada se pierde antes de que acabe el tiempo', () => {
    for (const difficulty of DIFFICULTIES) {
      const game = oven({ difficulty });
      const elapsed = advanceUntil(game, () => game.result !== undefined);
      expect(elapsed).toBeLessThanOrEqual(DURATIONS[difficulty]);
      expect(game.result).toMatchObject({ success: false });
    }
  });

  it('a speed muy alta, si falta una pieza, se falla al agotarse el tiempo y no después', () => {
    for (const speed of [3, 4, 8]) {
      for (const difficulty of DIFFICULTIES) {
        const durationMs = DURATIONS[difficulty] / speed;
        for (let seed = 0; seed < 10; seed++) {
          const game = oven({ difficulty, durationMs, seed: `s${seed}` });
          // Saca las demás y deja sin tocar la última que se dora.
          const out = new Set<number>();
          for (let time = 0; time < durationMs; time += STEP) {
            game.update(STEP);
            game.pieces.forEach((piece, i) => {
              if (piece.state !== 'golden' || out.size === game.pieces.length - 1) return;
              game.takeOut(i);
              out.add(i);
            });
          }
          expect(
            game.result,
            `speed ${speed}, dificultad ${difficulty}, semilla ${seed}`,
          ).toMatchObject({ success: false });
          expect(game.elapsedMs).toBeLessThanOrEqual(durationMs);
        }
      }
    }
  });

  it('una vez resuelto, nada cambia', () => {
    const game = oven({ difficulty: 3 });
    game.takeOut(0);
    const { result, elapsedMs, mistakes } = game;
    game.update(DURATION);
    game.takeOut(1);
    expect(game.result).toBe(result);
    expect(game.elapsedMs).toBe(elapsedMs);
    expect(game.mistakes).toBe(mistakes);
  });

  it('puntúa más el centro del dorado, y un toque en crudo resta', () => {
    const windows = goldenWindows({});
    const scoreAt = (where: number, rawTap = false) => {
      const game = oven();
      if (rawTap) game.takeOut(0);
      const order = windows.map((w, i) => ({ ...w, i })).sort((a, b) => a.from - b.from);
      let time = 0;
      for (const { from, to, i } of order) {
        const at = Math.round(from + (to - from - 1) * where);
        game.update(at - time);
        time = at;
        game.takeOut(i);
      }
      expect(game.result).toMatchObject({ success: true });
      return game.result!.score;
    };
    expect(scoreAt(0.5)).toBeGreaterThan(scoreAt(0));
    expect(scoreAt(0.5)).toBeLessThanOrEqual(100);
    expect(scoreAt(0)).toBeGreaterThanOrEqual(50);
    expect(scoreAt(0.5, true)).toBeLessThan(scoreAt(0.5));
  });

  it('a más dificultad, más piezas o menos margen', () => {
    const [easy, medium, hard] = DIFFICULTIES.map((difficulty) => {
      const windows = goldenWindows({ difficulty });
      return { pieces: windows.length, margin: windows[0]!.to - windows[0]!.from };
    });
    expect(easy!.pieces).toBe(2);
    expect(medium!.pieces).toBe(3);
    expect(hard!.pieces).toBe(3);
    expect(medium!.margin).toBeLessThan(easy!.margin);
    expect(hard!.margin).toBeLessThan(medium!.margin);
  });

  it('con cualquier semilla, dificultad y variante se puede ganar', () => {
    for (let seed = 0; seed < 100; seed++) {
      for (const difficulty of DIFFICULTIES) {
        for (let variant = 0; variant < VARIANTS.length; variant++) {
          const game = oven({ difficulty, variant, seed: `s${seed}` });
          playWell(game);
          expect(game.result, `${seed}/${difficulty}/${variant}`).toMatchObject({ success: true });
        }
      }
    }
  });

  it('con cualquier semilla, las piezas no se queman después del final', () => {
    for (let seed = 0; seed < 30; seed++) {
      for (const difficulty of DIFFICULTIES) {
        for (const { to } of goldenWindows({ difficulty, seed: `s${seed}` })) {
          expect(to).toBeLessThanOrEqual(DURATIONS[difficulty]);
        }
      }
    }
  });

  it('la misma semilla repite la partida y otra la cambia', () => {
    const plan = (seed: string) => JSON.stringify(goldenWindows({ difficulty: 2, seed }));
    expect(plan('a')).toBe(plan('a'));
    expect(new Set(['a', 'b', 'c', 'd'].map(plan)).size).toBeGreaterThan(1);
  });

  it('el orden en que se doran las bocas se sortea', () => {
    const firsts = Array.from({ length: 20 }, (_, i) => firstPiece({ seed: `s${i}` }));
    expect(new Set(firsts).size).toBeGreaterThan(1);
  });

  it('el tiempo dorado no baja del mínimo aunque la jornada vaya muy deprisa', () => {
    for (const { from, to } of goldenWindows({ difficulty: 3, durationMs: 1600 })) {
      expect(to - from).toBeGreaterThanOrEqual(350);
      expect(to).toBeLessThanOrEqual(1600);
    }
  });

  it('el humo tapa cada pieza una vez y deja ver al menos la mitad de su dorado', () => {
    for (let seed = 0; seed < 30; seed++) {
      for (const difficulty of DIFFICULTIES) {
        const options = { difficulty, variant: 1, seed: `s${seed}` };
        goldenWindows(options).forEach(({ from, to }, target) => {
          const game = oven(options);
          let smoked = 0;
          let visible = 0;
          for (let time = 0; !game.result; time++) {
            const piece = game.pieces[target]!;
            if (piece.smoked) smoked++;
            else if (time >= from) visible++;
            game.pieces.forEach((other, i) => {
              if (i !== target && other.state === 'golden') game.takeOut(i);
            });
            game.update(1);
          }
          expect(smoked).toBeGreaterThan(0);
          expect(visible).toBeGreaterThanOrEqual((to - from) / 2 - 1);
        });
      }
    }
  });

  it('solo la variante de humo tiene humo, y solo la de llamarada tiene fogonazos', () => {
    for (const variant of [0, 1, 2]) {
      const game = oven({ variant });
      let smoke = false;
      let flare = false;
      advanceUntil(game, () => {
        smoke ||= game.pieces.some((piece) => piece.smoked);
        flare ||= game.pieces.some((piece) => piece.flare !== 'none');
        game.pieces.forEach((piece, i) => {
          if (piece.state === 'golden') game.takeOut(i);
        });
        return game.result !== undefined;
      });
      expect(smoke).toBe(variant === 1);
      expect(flare).toBe(variant === 2);
    }
  });

  it('la llamarada adelanta una pieza, dos en dificultad 3, y el resto no cambia', () => {
    for (let seed = 0; seed < 30; seed++) {
      for (const difficulty of DIFFICULTIES) {
        const calm = goldenWindows({ difficulty, seed: `s${seed}` });
        const flared = goldenWindows({ difficulty, variant: 2, seed: `s${seed}` });
        const moved = calm.filter((window, i) => flared[i]!.from !== window.from);
        expect(moved).toHaveLength(difficulty === 3 ? 2 : 1);
        calm.forEach((window, i) => expect(flared[i]!.from).toBeLessThanOrEqual(window.from));
      }
    }
  });

  it('a speed 1, 2 y 3, la llamarada avisa antes del dorado y sin saltos de tueste', () => {
    for (const speed of [1, 2, 3]) {
      for (const difficulty of DIFFICULTIES) {
        for (let seed = 0; seed < 30; seed++) {
          const options = {
            difficulty,
            seed: `s${seed}`,
            durationMs: DURATIONS[difficulty] / speed,
          };
          const count = oven(options).pieces.length;
          let flared = 0;
          for (let target = 0; target < count; target++) {
            const calm = watchUntilGolden(options, target);
            const fire = watchUntilGolden({ ...options, variant: 2 }, target);
            const label = `speed ${speed}, dificultad ${difficulty}, semilla ${seed}`;
            expect(fire.jump, label).toBeLessThan(0.03);
            if (fire.from === calm.from) continue;
            flared++;
            expect(fire.flares, label).toEqual(['none', 'warning', 'burning']);
          }
          expect(flared).toBe(difficulty === 3 ? 2 : 1);
        }
      }
    }
  });
});
