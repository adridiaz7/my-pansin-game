import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import type { Difficulty } from '../types';
import {
  BASE_DURATION_MS,
  createHiding,
  LEVELS,
  VARIANTS,
  type Bug,
  type Hiding,
  type InspectorState,
  type Point,
} from './logic';

const STEP = 10;
const AREA = { width: 928, height: 348 };
const NORMAL = 0;
const FUGITIVE = 1;
const FAKE = 2;
const FINGER = 1;

interface Options {
  difficulty?: Difficulty;
  variant?: number;
  seed?: string;
  durationMs?: number;
}

function hiding(options: Options = {}): Hiding {
  const difficulty = options.difficulty ?? 1;
  const game = createHiding({
    difficulty,
    variant: options.variant ?? NORMAL,
    durationMs: options.durationMs ?? BASE_DURATION_MS,
    rng: createRng(options.seed ?? 'a'),
    ...AREA,
  });
  game.start();
  return game;
}

function advanceUntil(game: Hiding, done: () => boolean): number {
  let elapsed = 0;
  while (!done()) {
    if (elapsed > BASE_DURATION_MS * 2) throw new Error('No llega nunca');
    game.update(STEP);
    elapsed += STEP;
  }
  return elapsed;
}

const until = (game: Hiding, state: InspectorState) =>
  advanceUntil(game, () => game.inspector === state);
/** Hasta que mira y ya ha pasado la gracia: cualquier movimiento le delata. */
const untilWatching = (game: Hiding) => advanceUntil(game, () => game.watching);

const at = ({ x, y }: Point, dx = 0, dy = 0): Point => ({ x: x + dx, y: y + dy });
const loose = (game: Hiding): Bug => game.bugs.find((bug) => !bug.hidden)!;

/** Coge un bicho por su centro y devuelve el bicho. */
function grab(game: Hiding, bug: Bug = loose(game)): Bug {
  game.press(FINGER, at(bug));
  return bug;
}

/** Arrastra un bicho hasta el gorro y suelta el dedo. */
function hide(game: Hiding, bug: Bug = loose(game)): void {
  grab(game, bug);
  game.drag(FINGER, game.hat);
  game.release(FINGER, game.hat);
}

/** Juega como alguien atento: se queda quieto desde el aviso. Devuelve si gana. */
function playCarefully(game: Hiding, msPerBug: number): boolean {
  let busyMs = 0;
  while (!game.result) {
    game.update(STEP);
    if (game.result || game.inspector === 'warning' || game.inspector === 'looking') continue;
    busyMs += STEP;
    if (busyMs < msPerBug) continue;
    busyMs = 0;
    hide(game);
  }
  return game.result.success;
}

describe('Inspector de sanidad', () => {
  it('empieza de espaldas, con los bichos fuera del gorro y dentro de la zona', () => {
    const game = hiding();
    expect(game.inspector).toBe('back');
    expect(game.bugs).toHaveLength(LEVELS[1].bugs);
    for (const bug of game.bugs) {
      expect(bug.hidden).toBe(false);
      expect(bug.x).toBeGreaterThanOrEqual(48);
      expect(bug.x).toBeLessThanOrEqual(AREA.width - 48);
      expect(bug.y).toBeGreaterThanOrEqual(48);
      expect(bug.y).toBeLessThanOrEqual(AREA.height - 48);
    }
  });

  it('meter todos en el gorro es un acierto', () => {
    const game = hiding();
    while (!game.result) hide(game);
    expect(game.result).toMatchObject({ success: true });
    expect(game.result!.score).toBeGreaterThan(50);
    expect(game.result!.score).toBeLessThanOrEqual(100);
  });

  it('el gorro se traga el bicho al entrar, sin soltar', () => {
    const game = hiding();
    const bug = grab(game);
    game.drag(FINGER, game.hat);
    expect(bug.hidden).toBe(true);
    expect(game.held).toBeUndefined();
  });

  it('mover un bicho mientras mira es un fallo', () => {
    const game = hiding();
    const bug = grab(game);
    untilWatching(game);
    game.drag(FINGER, at(bug, 0, -60));
    expect(game.result).toMatchObject({ success: false, score: 0 });
    expect(game.caught).toBe(bug.id);
  });

  it('quedarse quieto, soltar o pulsar no delatan', () => {
    const game = hiding();
    const bug = grab(game);
    untilWatching(game);
    game.drag(FINGER, at(bug));
    game.release(FINGER, at(bug));
    grab(game, bug);
    until(game, 'back');
    expect(game.result).toBeUndefined();
  });

  it('el temblor de la mano dentro de la tolerancia no delata', () => {
    for (const difficulty of [1, 2, 3] as const) {
      const game = hiding({ difficulty });
      const bug = grab(game);
      const rest = at(bug);
      untilWatching(game);
      const shake = LEVELS[difficulty].tolerance - 1;
      for (let i = 0; i < 40; i++) game.drag(FINGER, at(rest, i % 2 ? shake : -shake));
      expect(game.result).toBeUndefined();
    }
  });

  it('arrastrar muy despacio o a trocitos acaba delatando', () => {
    const slow = hiding();
    const bug = grab(slow);
    const rest = at(bug);
    untilWatching(slow);
    for (let i = 1; i <= 30; i++) slow.drag(FINGER, at(rest, 0, -i));
    expect(slow.result).toMatchObject({ success: false });

    // Soltar y volver a pulsar no pone el contador a cero.
    const hops = hiding();
    const hopper = grab(hops);
    untilWatching(hops);
    for (let i = 0; i < 3; i++) {
      grab(hops, hopper);
      hops.drag(FINGER, at(hopper, 0, -10));
      hops.release(FINGER, at(hopper));
    }
    expect(hops.result).toMatchObject({ success: false });
  });

  it('la gracia perdona el movimiento que aún va frenando', () => {
    const game = hiding();
    const bug = grab(game);
    until(game, 'looking');
    expect(game.watching).toBe(false);
    game.drag(FINGER, at(bug, 0, -80));
    expect(game.result).toBeUndefined();
    untilWatching(game);
    game.drag(FINGER, at(bug));
    expect(game.result).toBeUndefined();
  });

  it('nunca mira sin avisar antes', () => {
    for (let i = 0; i < 100; i++) {
      for (const difficulty of [1, 2, 3] as const) {
        const game = hiding({ difficulty, variant: i % VARIANTS.length, seed: `s${i}` });
        let previous = game.inspector;
        let warnedMs = 0;
        while (!game.result) {
          game.update(STEP);
          const now = game.inspector;
          if (now === 'warning') warnedMs += STEP;
          if (now !== previous && (now === 'looking' || now === 'sneezing')) {
            expect(previous).toBe('warning');
            expect(warnedMs).toBeGreaterThanOrEqual(350 - STEP);
          }
          if (now !== 'warning') warnedMs = 0;
          previous = now;
        }
      }
    }
  });

  it('ni yendo deprisa se acaba sin haber visto un aviso y una mirada', () => {
    const msPerBug = 600;
    for (let i = 0; i < 100; i++) {
      for (const difficulty of [1, 2, 3] as const) {
        for (let variant = 0; variant < VARIANTS.length; variant++) {
          for (const speed of [1, 1.5]) {
            const durationMs = (BASE_DURATION_MS * (difficulty === 3 ? 0.9 : 1)) / speed;
            const game = hiding({ difficulty, variant, durationMs, seed: `s${i}` });
            const seen = new Set<InspectorState>();
            // El peor caso: esconde una cada 600 ms sin pararse a mirar al inspector.
            for (let ms = STEP; !game.result; ms += STEP) {
              game.update(STEP);
              seen.add(game.inspector);
              if (ms % msPerBug === 0 && !game.result) hide(game);
            }
            const where = `${difficulty}/${variant}/${speed}/s${i}`;
            expect(seen.has('warning'), where).toBe(true);
            expect(seen.has('looking'), where).toBe(true);
          }
        }
      }
    }
  });

  it('el primer aviso llega enseguida', () => {
    for (let i = 0; i < 50; i++) {
      const game = hiding({ seed: `s${i}` });
      const ms = until(game, 'warning');
      expect(ms).toBeGreaterThanOrEqual(400);
      expect(ms).toBeLessThanOrEqual(550 + STEP);
    }
  });

  it('el amago estornuda en vez de mirar: se puede seguir moviendo', () => {
    for (let i = 0; i < 30; i++) {
      const game = hiding({ variant: FAKE, seed: `s${i}` });
      const bug = grab(game);
      until(game, 'sneezing');
      expect(game.watching).toBe(false);
      game.drag(FINGER, at(bug, 0, -60));
      expect(game.result).toBeUndefined();
    }
  });

  it('el amago nunca es lo primero, y con dos miradas queda otra detrás', () => {
    for (let i = 0; i < 30; i++) {
      for (const difficulty of [1, 2, 3] as const) {
        const game = hiding({ difficulty, variant: FAKE, seed: `s${i}` });
        advanceUntil(game, () => game.inspector === 'looking' || game.inspector === 'sneezing');
        expect(game.inspector).toBe('looking');
        until(game, 'sneezing');
        if (difficulty > 1) until(game, 'looking');
      }
    }
  });

  it('la fugitiva sale del gorro una sola vez, y nunca cuando mira', () => {
    for (let i = 0; i < 30; i++) {
      const game = hiding({ difficulty: 2, variant: FUGITIVE, seed: `s${i}` });
      hide(game);
      let escapes = 0;
      let hidden = 1;
      while (!game.result) {
        game.update(STEP);
        const now = game.bugs.filter((bug) => bug.hidden).length;
        if (now < hidden) {
          escapes++;
          expect(game.inspector).toBe('back');
          expect(game.escaped).toBeDefined();
        }
        hidden = now;
      }
      expect(escapes).toBe(1);
    }
  });

  it('en las otras variantes ningún bicho se escapa', () => {
    for (const variant of [NORMAL, FAKE]) {
      const game = hiding({ variant });
      hide(game);
      until(game, 'looking');
      until(game, 'back');
      expect(game.bugs.filter((bug) => bug.hidden)).toHaveLength(1);
    }
  });

  it('sin tocar nada se falla al agotarse el tiempo y no antes', () => {
    const game = hiding();
    expect(advanceUntil(game, () => game.result !== undefined)).toBe(BASE_DURATION_MS);
    expect(game.result).toEqual({ success: false, score: 0, timeLeftMs: 0 });
    expect(game.caught).toBeUndefined();
  });

  it('antes de empezar no se puede coger nada', () => {
    const game = createHiding({
      difficulty: 1,
      variant: NORMAL,
      durationMs: BASE_DURATION_MS,
      rng: createRng('a'),
      ...AREA,
    });
    grab(game);
    expect(game.held).toBeUndefined();
  });

  it('solo manda un dedo, y un toque cancelado suelta sin castigo', () => {
    const game = hiding();
    const [first, second] = game.bugs;
    grab(game, first!);
    game.press(2, at(second!));
    game.drag(2, game.hat);
    expect(game.held).toBe(first);
    expect(second!.hidden).toBe(false);
    untilWatching(game);
    game.release(FINGER, game.hat, true);
    expect(game.held).toBeUndefined();
    expect(game.result).toBeUndefined();
  });

  it('el bicho no sale de la zona aunque el dedo se salga', () => {
    const game = hiding();
    const bug = grab(game);
    game.drag(FINGER, { x: -200, y: -200 });
    expect(bug.x).toBeGreaterThanOrEqual(48);
    expect(bug.y).toBeGreaterThanOrEqual(48);
  });

  it('a más dificultad, más bichos y menos margen', () => {
    expect(LEVELS[2].bugs).toBeGreaterThan(LEVELS[1].bugs);
    expect(LEVELS[3].bugs).toBeGreaterThanOrEqual(LEVELS[2].bugs);
    for (const key of ['warnMs', 'lookMs', 'graceMs', 'tolerance'] as const) {
      expect(LEVELS[2][key]).toBeLessThan(LEVELS[1][key]);
      expect(LEVELS[3][key]).toBeLessThanOrEqual(LEVELS[2][key]);
    }
    expect(LEVELS[3].warnMs).toBeLessThan(LEVELS[2].warnMs);
  });

  it('con cualquier semilla, variante y velocidad da tiempo a ganar', () => {
    for (let i = 0; i < 40; i++) {
      for (const difficulty of [1, 2, 3] as const) {
        for (let variant = 0; variant < VARIANTS.length; variant++) {
          for (const speed of [1, 1.25, 1.5]) {
            const durationMs = (BASE_DURATION_MS * (difficulty === 3 ? 0.9 : 1)) / speed;
            const game = hiding({ difficulty, variant, durationMs, seed: `s${i}` });
            expect(playCarefully(game, 600), `${difficulty}/${variant}/${speed}/s${i}`).toBe(true);
          }
        }
      }
    }
  });

  it('el horario cambia con la semilla, y con la misma se repite', () => {
    const moment = (seed: string) => until(hiding({ seed }), 'warning');
    expect(moment('a')).toBe(moment('a'));
    expect(new Set(['a', 'b', 'c', 'd'].map(moment)).size).toBeGreaterThan(1);
    expect(hiding({ seed: 'z' }).bugs).toEqual(hiding({ seed: 'z' }).bugs);
  });

  it('una vez resuelto, nada cambia el resultado', () => {
    const game = hiding();
    while (!game.result) hide(game);
    const { result } = game;
    game.update(BASE_DURATION_MS);
    grab(game, game.bugs[0]!);
    expect(game.result).toBe(result);
    expect(game.held).toBeUndefined();
  });
});
