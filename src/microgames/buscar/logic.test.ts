import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import type { Difficulty } from '../types';
import {
  createSearch,
  DRAG,
  LOST,
  LOST_HIT,
  SOUGHT,
  ITEM,
  LOCK_MS,
  VARIANTS,
  type Point,
  type Rect,
  type Search,
  type Sought,
} from './logic';

const DURATION = 7500;
const DIFFICULTIES = [1, 2, 3] as const;
const PEEK = 0;
const UNCOVER = 1;
const SIZES = [
  { width: 928, height: 388 },
  { width: 928, height: 348 },
];

const search = (
  options: {
    difficulty?: Difficulty;
    variant?: number;
    seed?: string;
    sought?: Sought;
    size?: (typeof SIZES)[number];
  } = {},
) =>
  createSearch({
    difficulty: options.difficulty ?? 1,
    variant: options.variant ?? PEEK,
    durationMs: DURATION,
    rng: createRng(options.seed ?? 'a'),
    ...(options.sought && { sought: options.sought }),
    ...(options.size ?? SIZES[0]!),
  });

const real = (game: Search) => game.lost.find((pair) => pair.kind === 'real')!;
const fake = (game: Search) => game.lost.find((pair) => pair.kind !== 'real')!;
const host = (game: Search, pair = real(game)) => game.items[pair.item]!;
/** Un trasto del que no asoma nada. */
const plain = (game: Search) =>
  game.items.find((item) => !game.lost.some((pair) => pair.item === item.id))!;

function tap(game: Search, { x, y }: Point, id = 1): void {
  game.press(id, { x, y });
  game.release(id, { x, y });
}

function pull(game: Search, from: Point, distance: number, cancelled = false): void {
  const to = { x: from.x, y: from.y + (from.y > 180 ? -distance : distance) };
  game.press(1, from);
  game.drag(1, to);
  game.release(1, to, cancelled);
}

const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

const box = (center: Point, size: { width: number; height: number }): Rect => ({
  x: center.x - size.width / 2,
  y: center.y - size.height / 2,
  ...size,
});

describe('¡Busca!', () => {
  it('cada partida sortea qué se busca y quién lo ha perdido', () => {
    const count = new Map<Sought, number>();
    for (let i = 0; i < 400; i++) {
      const { sought } = search({ seed: `partida-${i}` });
      count.set(sought, (count.get(sought) ?? 0) + 1);
    }
    expect([...count.keys()].sort()).toEqual(Object.keys(SOUGHT).sort());
    for (const times of count.values()) expect(times).toBeGreaterThan(60);
    expect(SOUGHT).toMatchObject({
      glasses: { owner: 'granny' },
      teeth: { owner: 'granny' },
      rosary: { owner: 'nun' },
      mask: { owner: 'wrestler' },
    });
  });

  it('entre los trastos nunca hay uno que se confunda con lo que se busca', () => {
    for (let i = 0; i < 30; i++) {
      const kinds = (sought: Sought) =>
        search({ sought, difficulty: 3, seed: `t${i}` }).items.map(({ kind }) => kind);
      expect(kinds('teeth')).not.toContain('teeth');
      expect(kinds('mask')).not.toContain('pants');
      expect(kinds('glasses')).toEqual(expect.arrayContaining(['teeth', 'pants']));
    }
  });

  it('tiene dos variantes', () => {
    expect(VARIANTS).toHaveLength(2);
  });

  it('tocar el objeto bueno es un acierto', () => {
    const game = search();
    game.update(1000);
    tap(game, real(game));
    expect(game.result).toEqual({ success: true, score: 100, timeLeftMs: DURATION - 1000 });
  });

  it('sin tocar nada se pierde justo al agotarse el tiempo', () => {
    const game = search();
    game.update(DURATION - 1);
    expect(game.result).toBeUndefined();
    game.update(1);
    expect(game.result).toEqual({ success: false, score: 0, timeLeftMs: 0 });
  });

  it('tocar una imitación, un trasto o el suelo es un error', () => {
    for (const target of [
      (game: Search) => fake(game),
      (game: Search) => plain(game),
      (game: Search) => ({ x: game.pile.x + 1, y: game.pile.y + 1 }),
    ]) {
      const game = search();
      tap(game, target(game));
      expect(game.errors).toBe(1);
      expect(game.result).toBeUndefined();
      expect(game.miss).toBeDefined();
    }
  });

  it('tocar al personaje no cuenta', () => {
    const game = search();
    const { x, y, width, height } = game.corner;
    tap(game, { x: x + width / 2, y: y + height / 2 });
    expect(game.errors).toBe(0);
  });

  it('se pierde al tercer error, y al segundo en la dificultad 3', () => {
    for (const [difficulty, limit] of [
      [1, 3],
      [2, 3],
      [3, 2],
    ] as const) {
      const game = search({ difficulty });
      for (let i = 1; i <= limit; i++) {
        expect(game.result).toBeUndefined();
        tap(game, plain(game));
        game.update(LOCK_MS);
      }
      expect(game.result).toMatchObject({ success: false, score: 0 });
    }
  });

  it('tras un error los toques se ignoran un momento', () => {
    const game = search();
    tap(game, plain(game));
    tap(game, plain(game));
    tap(game, real(game));
    expect(game.errors).toBe(1);
    expect(game.result).toBeUndefined();
    game.update(LOCK_MS);
    tap(game, real(game));
    expect(game.result).toMatchObject({ success: true });
  });

  it('cada error resta puntos', () => {
    const game = search();
    tap(game, plain(game));
    game.update(LOCK_MS);
    tap(game, real(game));
    expect(game.result!.score).toBe(75);
  });

  it('una vez resuelto, nada cambia', () => {
    const game = search();
    tap(game, real(game));
    const { result } = game;
    game.update(DURATION);
    tap(game, plain(game));
    expect(game.result).toBe(result);
    expect(game.errors).toBe(0);
  });

  it('con un dedo apoyado, los demás no cuentan', () => {
    const game = search();
    game.press(1, { x: game.corner.x + 5, y: game.corner.y + 5 });
    tap(game, real(game), 2);
    expect(game.result).toBeUndefined();
    game.release(1, { x: 0, y: 0 });
    tap(game, real(game), 2);
    expect(game.result).toMatchObject({ success: true });
  });

  it('la misma semilla monta el mismo desván, y otra lo cambia', () => {
    const layout = (seed: string) =>
      JSON.stringify([search({ seed }).items, search({ seed }).lost]);
    expect(layout('a')).toBe(layout('a'));
    expect(new Set(['a', 'b', 'c', 'd'].map(layout)).size).toBe(4);
  });

  it('el personaje sale a un lado o al otro', () => {
    const sides = new Set(
      Array.from({ length: 20 }, (_, i) => search({ seed: `${i}` }).corner.x > 400),
    );
    expect(sides.size).toBe(2);
  });

  it('hay más trastos cuanto más difícil, y nunca más de 32', () => {
    expect(DIFFICULTIES.map((difficulty) => search({ difficulty }).items.length)).toEqual([
      22, 29, 32,
    ]);
  });

  it('los trastos están amontonados: casi todos pisan a otro', () => {
    for (const difficulty of DIFFICULTIES) {
      const { items } = search({ difficulty });
      const piled = items.filter((item) =>
        items.some((other) => other !== item && overlaps(box(item, ITEM), box(other, ITEM))),
      );
      expect(piled.length / items.length).toBeGreaterThan(0.8);
    }
  });

  it('un trasto del fondo no esconde nada ni se coge si hay otro encima', () => {
    const game = search({ variant: UNCOVER, difficulty: 3 });
    for (const item of game.items.filter((other) => other.buried)) {
      expect(game.lost.some((pair) => pair.item === item.id)).toBe(false);
    }
    const top = game.items.find((item) => !item.buried)!;
    game.press(1, top);
    game.drag(1, { x: top.x + 30, y: top.y });
    expect(game.items[game.held!.item]!.buried).toBe(false);
  });

  it('en el revoltijo hay más imitaciones cuanto más difícil, y asoman menos', () => {
    const games = DIFFICULTIES.map((difficulty) => search({ difficulty }));
    expect(games.map((game) => game.lost.length - 1)).toEqual([2, 3, 4]);
    const [easy, medium, hard] = games.map((game) => game.visible);
    expect(medium).toBeLessThan(easy!);
    expect(hard).toBeLessThan(medium!);
  });

  it('del objeto asoma, como mucho, la mitad', () => {
    for (const difficulty of DIFFICULTIES) {
      expect(search({ difficulty }).visible).toBeLessThanOrEqual(0.5);
    }
  });

  it('siempre hay una imitación casi igual: hay que fijarse en el detalle', () => {
    for (let i = 0; i < 50; i++) {
      for (const difficulty of DIFFICULTIES) {
        for (const variant of [PEEK, UNCOVER]) {
          const { lost } = search({ difficulty, variant, seed: `s${i}` });
          expect(lost.filter((pair) => pair.kind === 'twin')).toHaveLength(1);
          expect(lost.filter((pair) => pair.kind === 'real')).toHaveLength(1);
        }
      }
    }
  });

  it('en Destapa hay más bultos sospechosos cuanto más difícil', () => {
    expect(
      DIFFICULTIES.map((difficulty) => search({ difficulty, variant: UNCOVER }).lost.length),
    ).toEqual([2, 3, 4]);
  });

  it('en el revoltijo, el trasto que las tapa deja ver justo la parte prevista', () => {
    for (const difficulty of DIFFICULTIES) {
      const game = search({ difficulty });
      for (const pair of game.lost) {
        const item = host(game, pair);
        const covered = ITEM.width / 2 + LOST.width / 2 - Math.abs(pair.x - item.x);
        expect(1 - covered / LOST.width).toBeCloseTo(game.visible);
        expect(Math.sign(pair.x - item.x)).toBe(pair.side);
      }
    }
  });

  it('con cualquier semilla todo cabe en su sitio y los objetos no se pisan', () => {
    for (let i = 0; i < 100; i++) {
      for (const size of SIZES) {
        for (const difficulty of DIFFICULTIES) {
          for (const variant of [PEEK, UNCOVER]) {
            const game = search({ difficulty, variant, size, seed: `s${i}` });
            const area = { x: 0, y: 0, ...size };
            const things = [
              ...game.items.map((item) => box(item, ITEM)),
              ...game.lost.map((pair) => box(pair, LOST)),
            ];
            for (const thing of things) {
              expect(thing.x).toBeGreaterThanOrEqual(area.x);
              expect(thing.y).toBeGreaterThanOrEqual(area.y);
              expect(thing.x + thing.width).toBeLessThanOrEqual(area.width);
              expect(thing.y + thing.height).toBeLessThanOrEqual(area.height);
              expect(overlaps(thing, game.corner)).toBe(false);
            }
            const hits = game.lost.map((pair) => box(pair, LOST_HIT));
            hits.forEach((hit, a) =>
              hits.slice(a + 1).forEach((other) => expect(overlaps(hit, other)).toBe(false)),
            );
          }
        }
      }
    }
  });

  it('tocar a lo loco casi nunca gana', () => {
    for (const difficulty of DIFFICULTIES) {
      for (const variant of [PEEK, UNCOVER]) {
        let wins = 0;
        for (let i = 0; i < 300; i++) {
          const game = search({ difficulty, variant, seed: `loco-${i}` });
          const rng = createRng(`dedo-${i}`);
          while (!game.result) {
            tap(game, {
              x: game.pile.x + rng.next() * game.pile.width,
              y: game.pile.y + rng.next() * game.pile.height,
            });
            game.update(LOCK_MS);
          }
          if (game.result.success) wins++;
        }
        expect(wins / 300).toBeLessThan(0.15);
      }
    }
  });

  describe('Destapa', () => {
    const uncover = () => search({ variant: UNCOVER, difficulty: 2 });

    it('tocar el bulto bueno sin arrastrarlo ni gana ni castiga: se menea para dar la pista', () => {
      const game = uncover();
      game.update(500);
      tap(game, real(game));
      expect(game.result).toBeUndefined();
      expect(game.errors).toBe(0);
      expect(host(game).gone).toBe(false);
      expect(game.nudge).toEqual({ item: host(game).id, atMs: 500 });
      // Tampoco bloquea los toques: se puede arrastrar enseguida.
      pull(game, host(game), DRAG.remove);
      expect(host(game).gone).toBe(true);
    });

    it('arrastrar el bulto lo aparta, y después se toca el objeto', () => {
      const game = uncover();
      pull(game, host(game), DRAG.remove);
      expect(host(game).gone).toBe(true);
      expect(game.errors).toBe(0);
      tap(game, real(game));
      expect(game.result).toMatchObject({ success: true });
    });

    it('el bulto también se puede coger por lo que asoma', () => {
      const game = uncover();
      const pair = real(game);
      pull(game, { x: pair.x + pair.side * (ITEM.width / 2 + 20), y: pair.y }, DRAG.remove);
      expect(host(game).gone).toBe(true);
    });

    it('mientras se arrastra, el bulto sigue al dedo', () => {
      const game = uncover();
      const item = host(game);
      game.press(1, item);
      game.drag(1, { x: item.x + 30, y: item.y });
      expect(game.held).toEqual({ item: item.id, dx: 30, dy: 0 });
    });

    it('un arrastre corto lo deja donde estaba, sin castigo', () => {
      const game = uncover();
      pull(game, host(game), DRAG.remove - 1);
      expect(host(game).gone).toBe(false);
      expect(game.held).toBeUndefined();
      expect(game.errors).toBe(0);
    });

    it('en los demás bultos, un toque sin arrastrar es un error', () => {
      for (const target of [plain, (game: Search) => host(game, fake(game))]) {
        const game = uncover();
        pull(game, target(game), DRAG.tap - 1);
        expect(game.errors).toBe(1);
        expect(game.nudge).toBeUndefined();
      }
    });

    it('un arrastre que corta el sistema no cuenta', () => {
      const game = uncover();
      pull(game, host(game), DRAG.remove, true);
      expect(host(game).gone).toBe(false);
      expect(game.errors).toBe(0);
    });

    it('bajo un bulto falso hay una imitación', () => {
      const game = uncover();
      const pair = fake(game);
      pull(game, host(game, pair), DRAG.remove);
      tap(game, pair);
      expect(game.errors).toBe(1);
      expect(game.result).toBeUndefined();
    });
  });
});
