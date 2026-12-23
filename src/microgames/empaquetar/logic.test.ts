import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import type { Difficulty } from '../types';
import {
  BASE_DURATION_MS,
  CELL,
  createPacking,
  SHAPES,
  SNAP,
  VARIANTS,
  type Cell,
  type Packing,
  type Piece,
  type Point,
} from './logic';

const DURATION = BASE_DURATION_MS;
const DIFFICULTIES = [1, 2, 3] as const;
/** Zona normal y de hora punta. */
const AREAS = [
  { width: 928, height: 388 },
  { width: 928, height: 348 },
];

interface Options {
  difficulty?: Difficulty;
  variant?: number;
  seed?: string;
  height?: number;
  durationMs?: number;
}

const create = (options: Options = {}) =>
  createPacking({
    difficulty: options.difficulty ?? 1,
    variant: options.variant ?? 0,
    durationMs: options.durationMs ?? DURATION,
    rng: createRng(options.seed ?? 'a'),
    width: 928,
    height: options.height ?? 348,
  });

const started = (options: Options = {}) => {
  const game = create(options);
  game.start();
  return game;
};

const movable = (game: Packing) => game.pieces.filter((piece) => !piece.fixed);
const pieceOf = (game: Packing, id: number) => game.pieces.find((piece) => piece.id === id)!;
const size = (piece: Piece) => SHAPES[piece.kind].length;

/** Coge la pieza y deja el dedo donde haga falta para que su esquina quede en la casilla pedida. */
function carry(
  game: Packing,
  id: number,
  cell: { col: number; row: number },
  miss = { x: 0, y: 0 },
) {
  const from = game.grip(id);
  const rect = game.rectOf(id);
  const to: Point = {
    x: game.box.x + cell.col * CELL + ((from.x - rect.x) / rect.cell) * CELL + miss.x,
    y: game.box.y + cell.row * CELL + ((from.y - rect.y) / rect.cell) * CELL + miss.y,
  };
  game.press(1, from);
  game.drag(1, to);
  return to;
}

function drop(game: Packing, id: number, cell: { col: number; row: number }, miss?: Point) {
  game.release(1, carry(game, id, cell, miss));
}

/** Gana siguiendo la pista, como el bot. */
function solve(game: Packing) {
  for (let i = 0; i < 20 && !game.result; i++) {
    const move = game.hint()!;
    game.press(1, move.from);
    game.drag(1, move.to);
    game.release(1, move.to);
  }
}

/** Busca por fuerza bruta, sin mirar la pista, si las piezas dan para llenar la caja. */
function fillable(game: Packing): boolean {
  const taken = new Set<string>();
  for (const piece of game.pieces) {
    if (piece.fixed) taken.add(`${piece.at!.col},${piece.at!.row}`);
  }
  const pieces = movable(game);
  const used = new Set<number>();
  const search = (): boolean => {
    let free: Cell | undefined;
    for (let row = 0; row < game.rows && !free; row++) {
      for (let col = 0; col < game.cols && !free; col++) {
        if (!taken.has(`${col},${row}`)) free = [col, row];
      }
    }
    if (!free) return true;
    const [fx, fy] = free;
    for (const piece of pieces) {
      if (used.has(piece.id)) continue;
      // Alguna de sus casillas tiene que tapar el primer hueco.
      for (const [ax, ay] of SHAPES[piece.kind]) {
        const cells = SHAPES[piece.kind].map(([x, y]) => [fx - ax + x, fy - ay + y] as const);
        const fits = cells.every(
          ([x, y]) => x >= 0 && y >= 0 && x < game.cols && y < game.rows && !taken.has(`${x},${y}`),
        );
        if (!fits) continue;
        used.add(piece.id);
        for (const [x, y] of cells) taken.add(`${x},${y}`);
        if (search()) return true;
        used.delete(piece.id);
        for (const [x, y] of cells) taken.delete(`${x},${y}`);
      }
    }
    return false;
  };
  return search();
}

describe('Empaquetar: el reparto', () => {
  it.each([
    [1, 3, 3],
    [2, 4, 4],
    [3, 4, 5],
  ] as const)('dificultad %i: caja de %ix2 con %i piezas que mover', (difficulty, cols, count) => {
    for (const variant of [0, 1]) {
      const game = create({ difficulty, variant });
      expect([game.cols, game.rows]).toEqual([cols, 2]);
      expect(movable(game)).toHaveLength(count);
    }
  });

  it('la variante 1 trae una rosquilla pegada dentro y la 0 la caja vacía', () => {
    expect(VARIANTS).toHaveLength(2);
    expect(create({ variant: 0 }).pieces.some((piece) => piece.fixed)).toBe(false);
    const fixed = create({ variant: 1 }).pieces.filter((piece) => piece.fixed);
    expect(fixed).toHaveLength(1);
    expect(fixed[0]).toMatchObject({ kind: 'donut' });
    expect(fixed[0]!.at).toBeDefined();
  });

  it('siempre hay solución, y sobra justo una pieza solo en la dificultad 3', () => {
    for (let i = 0; i < 400; i++) {
      for (const difficulty of DIFFICULTIES) {
        for (const variant of [0, 1]) {
          const game = create({ difficulty, variant, seed: `s${i}` });
          expect(fillable(game), `semilla s${i}, ${difficulty}/${variant}`).toBe(true);
          const cells = movable(game).reduce((total, piece) => total + size(piece), 0);
          const free = game.cols * game.rows - variant;
          if (difficulty === 3) expect(cells).toBeGreaterThan(free);
          else expect(cells).toBe(free);
          // Nunca un reparto trivial de solo rosquillas ni de piezas todas iguales.
          expect(new Set(movable(game).map((piece) => piece.kind)).size).toBeGreaterThan(1);
          expect(movable(game).some((piece) => size(piece) > 1)).toBe(true);
        }
      }
    }
  });

  it('salen todos los tipos de pieza, y el reparto se repite con la misma semilla', () => {
    const kinds = new Set<string>();
    for (let i = 0; i < 200; i++) {
      for (const piece of create({ difficulty: 2, seed: `s${i}` }).pieces) kinds.add(piece.kind);
    }
    expect(kinds.size).toBe(Object.keys(SHAPES).length);
    expect(create({ seed: 'x' }).pieces).toEqual(create({ seed: 'x' }).pieces);
  });

  it('las zonas tocables de fuera no se pisan entre sí ni con la caja, y caben en la zona', () => {
    for (const { width, height } of AREAS) {
      for (const difficulty of DIFFICULTIES) {
        for (let i = 0; i < 40; i++) {
          const game = create({ difficulty, height, seed: `s${i}` });
          const zones = movable(game).map((piece) => piece.slot!);
          const all = [...zones, game.box];
          for (const [a, first] of all.entries()) {
            expect(first.x).toBeGreaterThanOrEqual(0);
            expect(first.y).toBeGreaterThanOrEqual(0);
            expect(first.x + first.width).toBeLessThanOrEqual(width);
            expect(first.y + first.height).toBeLessThanOrEqual(height);
            for (const second of all.slice(a + 1)) {
              const apart =
                first.x + first.width <= second.x ||
                second.x + second.width <= first.x ||
                first.y + first.height <= second.y ||
                second.y + second.height <= first.y;
              expect(apart).toBe(true);
            }
          }
          // El dibujo cabe dentro de su zona tocable.
          for (const piece of movable(game)) {
            const rect = game.rectOf(piece.id);
            const slot = piece.slot!;
            expect(rect.x).toBeGreaterThanOrEqual(slot.x);
            expect(rect.y).toBeGreaterThanOrEqual(slot.y);
            expect(rect.x + rect.width).toBeLessThanOrEqual(slot.x + slot.width);
            expect(rect.y + rect.height).toBeLessThanOrEqual(slot.y + slot.height);
          }
        }
      }
    }
  });
});

describe('Empaquetar: coger y soltar', () => {
  /** Partida y primera pieza de la pista, con la casilla en la que va. */
  const first = (options?: Options) => {
    const game = started(options);
    const move = game.hint()!;
    return { game, id: move.id, cell: move.cell! };
  };

  it('antes de start() no se puede coger nada', () => {
    const game = create();
    game.press(1, game.grip(movable(game)[0]!.id));
    expect(game.held).toBeUndefined();
  });

  it('se coge tocando su zona, aunque sea fuera del dibujo', () => {
    const game = started();
    const piece = movable(game)[0]!;
    game.press(1, { x: piece.slot!.x + 2, y: piece.slot!.y + 2 });
    expect(game.held?.id).toBe(piece.id);
    expect(game.activePointer).toBe(1);
  });

  it('cogida, crece al tamaño de la caja y no se sale de la zona', () => {
    const game = started({ difficulty: 3 });
    for (const { id } of movable(game)) {
      game.press(1, game.grip(id));
      for (const corner of [
        { x: -500, y: -500 },
        { x: 2000, y: 2000 },
      ]) {
        game.drag(1, corner);
        const rect = game.rectOf(id);
        expect(rect.cell).toBe(CELL);
        expect(rect.x).toBeGreaterThanOrEqual(0);
        expect(rect.y).toBeGreaterThanOrEqual(0);
        expect(rect.x + rect.width).toBeLessThanOrEqual(928);
        expect(rect.y + rect.height).toBeLessThanOrEqual(348);
      }
      game.release(1, { x: 0, y: 0 }, true);
    }
  });

  it('encaja sola aunque se suelte a más de media casilla', () => {
    expect(SNAP).toBeGreaterThan(CELL / 2);
    const { game, id, cell } = first();
    // Hacia fuera de la caja, para que ninguna otra fila quede más cerca.
    const away = cell.row === 0 ? -1 : 1;
    drop(game, id, cell, { x: 0, y: away * CELL * 0.55 });
    expect(pieceOf(game, id).at).toEqual(cell);
  });

  it('mientras se lleva, se sabe dónde encajaría', () => {
    const { game, id, cell } = first();
    carry(game, id, cell, { x: 20, y: 15 });
    expect(game.snap).toEqual(cell);
    game.drag(1, { x: 0, y: 0 });
    expect(game.snap).toBeUndefined();
  });

  it('soltada lejos de la caja vuelve a su sitio sin castigo', () => {
    const game = started();
    const { id } = movable(game)[0]!;
    const before = game.rectOf(id);
    game.press(1, game.grip(id));
    game.release(1, { x: 20, y: 20 });
    expect(pieceOf(game, id).at).toBeUndefined();
    expect(game.rectOf(id)).toEqual(before);
    expect(game.result).toBeUndefined();
  });

  it('no encaja encima de otra pieza', () => {
    const { game, id, cell } = first({ variant: 1 });
    const fixed = game.pieces.find((piece) => piece.fixed)!;
    drop(game, id, cell);
    const other = game.hint()!.id;
    drop(game, other, fixed.at!);
    const taken = game.pieces.flatMap((piece) =>
      piece.at
        ? SHAPES[piece.kind].map(([x, y]) => `${piece.at!.col + x},${piece.at!.row + y}`)
        : [],
    );
    expect(new Set(taken).size).toBe(taken.length);
  });

  it('un puntero cancelado devuelve la pieza a donde estaba', () => {
    const { game, id, cell } = first();
    const to = carry(game, id, cell);
    game.release(1, to, true);
    expect(pieceOf(game, id).at).toBeUndefined();

    drop(game, id, cell);
    game.press(2, game.grip(id));
    game.release(2, { x: 0, y: 0 }, true);
    expect(pieceOf(game, id).at).toEqual(cell);
  });

  it('una pieza colocada se vuelve a coger y se puede sacar', () => {
    const { game, id, cell } = first();
    drop(game, id, cell);
    expect(pieceOf(game, id).at).toEqual(cell);
    game.press(1, game.grip(id));
    expect(game.held?.id).toBe(id);
    game.release(1, { x: 20, y: 20 });
    expect(pieceOf(game, id).at).toBeUndefined();
  });

  it('una pieza colocada que se suelta mal junto a la caja se queda donde estaba', () => {
    for (let i = 0; i < 20; i++) {
      const { game, id, cell } = first({ seed: `s${i}` });
      drop(game, id, cell);
      // Asomando por la derecha: dentro del margen de la caja, pero sin hueco al alcance del imán.
      const wide = Math.max(...SHAPES[pieceOf(game, id).kind].map(([x]) => x)) + 1;
      drop(game, id, { col: game.cols - wide / 2, row: cell.row }, { x: 25, y: 0 });
      expect(pieceOf(game, id).at, `semilla s${i}`).toEqual(cell);
    }
  });

  it('la rosquilla pegada no se puede coger', () => {
    const game = started({ variant: 1 });
    const fixed = game.pieces.find((piece) => piece.fixed)!;
    game.press(1, game.grip(fixed.id));
    expect(game.held).toBeUndefined();
  });

  it('solo cuenta el primer dedo', () => {
    const game = started();
    const [a, b] = movable(game);
    game.press(1, game.grip(a!.id));
    game.press(2, game.grip(b!.id));
    game.drag(2, { x: 1, y: 1 });
    game.release(2, { x: 1, y: 1 });
    expect(game.held?.id).toBe(a!.id);
    expect(game.activePointer).toBe(1);
  });
});

describe('Empaquetar: resultado', () => {
  it('siguiendo la pista se llena la caja en todas las dificultades y variantes', () => {
    for (let i = 0; i < 50; i++) {
      for (const difficulty of DIFFICULTIES) {
        for (const variant of [0, 1]) {
          for (const { height } of AREAS) {
            const game = started({ difficulty, variant, height, seed: `s${i}` });
            solve(game);
            expect(game.result).toMatchObject({ success: true, timeLeftMs: DURATION });
            expect(game.filled).toBe(game.cols * game.rows);
          }
        }
      }
    }
  });

  it('agotar el tiempo es el único fallo, y no antes', () => {
    const game = started();
    game.update(DURATION - 1);
    expect(game.result).toBeUndefined();
    game.update(1);
    expect(game.result).toEqual({ success: false, score: 0, timeLeftMs: 0 });
  });

  it('al agotarse el tiempo se suelta lo que se llevaba y ya no se mueve nada', () => {
    const game = started();
    const { id } = movable(game)[0]!;
    game.press(1, game.grip(id));
    game.update(DURATION);
    expect(game.held).toBeUndefined();
    game.press(1, game.grip(id));
    expect(game.held).toBeUndefined();
    expect(game.hint()).toBeUndefined();
  });

  it('cuanto más tiempo sobra, más puntos, entre 50 y 100', () => {
    const score = (waitMs: number) => {
      const game = started();
      game.update(waitMs);
      solve(game);
      expect(game.result!.timeLeftMs).toBe(DURATION - waitMs);
      return game.result!.score;
    };
    expect(score(0)).toBe(100);
    expect(score(3000)).toBeLessThan(score(1000));
    expect(score(DURATION - 1)).toBe(50);
  });

  it('una vez resuelto, nada cambia el resultado', () => {
    const game = started();
    solve(game);
    const { result } = game;
    game.update(DURATION);
    expect(game.result).toBe(result);
  });
});
