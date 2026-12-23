import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import type { Difficulty } from '../types';
import {
  BASE_DURATION_MS,
  createChange,
  SNEEZE_MS,
  VARIANTS,
  type Change,
  type Coin,
  type Point,
} from './logic';

const DIFFICULTIES = [1, 2, 3] as const;
const DURATIONS = { 1: 7500, 2: 6375, 3: 5250 };
const PAY = 0;
const TAKE_BACK = 1;

interface Options {
  difficulty?: Difficulty;
  variant?: number;
  seed?: string;
  speed?: number;
  height?: number;
}

const change = (options: Options = {}) => {
  const difficulty = options.difficulty ?? 1;
  return createChange({
    difficulty,
    variant: options.variant ?? PAY,
    durationMs: DURATIONS[difficulty] / (options.speed ?? 1),
    rng: createRng(options.seed ?? 'a'),
    width: 928,
    height: options.height ?? 388,
  });
};

const OUTSIDE: Point = { x: 30, y: 330 };

/** Arrastra una moneda hasta un punto. */
function move(game: Change, coin: Coin, to: Point, pointerId = 1) {
  game.press(pointerId, { x: coin.x, y: coin.y });
  game.drag(pointerId, to);
  game.release(pointerId, to);
}
const pile = (game: Change, value: number) => game.coins.find((coin) => coin.value === value)!;
const pay = (game: Change, value: number) => move(game, pile(game, value), game.hand);

/** Juega siguiendo la pista, como el bot, y devuelve cuántas monedas ha movido. */
function solve(game: Change): number {
  let moves = 0;
  while (!game.result) {
    const coin = game.hint()!;
    move(game, coin, game.variant === PAY ? game.hand : OUTSIDE);
    if (++moves > 10) throw new Error('No se resuelve');
  }
  return moves;
}

function everyCase(check: (options: Options) => void) {
  for (let i = 0; i < 100; i++) {
    for (const difficulty of DIFFICULTIES) {
      for (let variant = 0; variant < VARIANTS.length; variant++) {
        for (const speed of [1, 1.3, 1.8]) {
          check({ difficulty, variant, speed, seed: `semilla-${i}` });
        }
      }
    }
  }
}

describe('¡Cobra!, pagar el cambio', () => {
  it('empieza con la mano vacía y los montones de 1, 2 y 5', () => {
    const game = change();
    expect(game.total).toBe(0);
    expect(game.coins.map((coin) => coin.value)).toEqual([1, 2, 5]);
  });

  it('soltar una moneda en la mano la suma, y el montón no se gasta', () => {
    const game = change();
    pay(game, 2);
    pay(game, 2);
    expect(game.total).toBe(4);
    expect(game.placed).toEqual([2, 2]);
    expect(game.coins).toHaveLength(3);
  });

  it('soltarla fuera de la mano, o que el sistema la cancele, no suma', () => {
    const game = change();
    move(game, pile(game, 5), OUTSIDE);
    const coin = pile(game, 5);
    game.press(1, coin);
    game.release(1, game.hand, true);
    expect(game.total).toBe(0);
    expect(game.held).toBeUndefined();
  });

  it('tocar sin arrastrar no suma', () => {
    const game = change();
    const coin = pile(game, 1);
    move(game, coin, coin);
    expect(game.total).toBe(0);
  });

  it('la moneda sigue al dedo sin salirse de la zona', () => {
    const game = change();
    game.press(1, pile(game, 5));
    game.drag(1, { x: -100, y: 1000 });
    const { x, y, radius } = game.held!;
    expect(x).toBe(radius);
    expect(y).toBe(388 - radius);
  });

  it('un segundo dedo se ignora', () => {
    const game = change();
    game.press(1, pile(game, 1));
    game.press(2, pile(game, 5));
    game.release(2, game.hand);
    expect(game.held!.value).toBe(1);
    expect(game.activePointer).toBe(1);
  });

  it('clavar la cifra es un acierto, y después nada cambia', () => {
    const game = change();
    solve(game);
    expect(game.result).toMatchObject({ success: true });
    expect(game.total).toBe(game.target);
    const { result, total } = game;
    pay(game, 1);
    game.update(20000);
    expect(game.result).toBe(result);
    expect(game.total).toBe(total);
  });

  it('pasarse hace estornudar: se vuelve a cero y no se puede coger durante un momento', () => {
    const game = change();
    while (game.total + 5 <= game.target) pay(game, 5);
    if (game.total === game.target) throw new Error('Semilla sin margen');
    pay(game, 5);
    expect(game.result).toBeUndefined();
    expect(game.total).toBe(0);
    expect(game.placed).toEqual([]);
    expect(game.sneezes).toBe(1);
    game.press(1, pile(game, 1));
    expect(game.held).toBeUndefined();
    game.update(SNEEZE_MS);
    game.press(1, pile(game, 1));
    expect(game.held).toBeDefined();
  });
});

describe('¡Cobra!, se te ha ido la mano', () => {
  const take = (game: Change, coin: Coin) => move(game, coin, OUTSIDE);
  /** La variante de sacar no sale en la dificultad 1. */
  const takeBack = () => change({ variant: TAKE_BACK, difficulty: 2 });

  it('empieza con monedas de más en la mano', () => {
    const game = takeBack();
    expect(game.coins.length).toBe(5);
    expect(game.total).toBeGreaterThan(game.target);
  });

  it('en la dificultad 1 nunca toca restar: siempre se paga', () => {
    for (let i = 0; i < 20; i++) {
      const game = change({ variant: TAKE_BACK, difficulty: 1, seed: `${i}` });
      expect(game.variant).toBe(PAY);
      expect(game.total).toBe(0);
      expect(change({ variant: TAKE_BACK, difficulty: 2, seed: `${i}` }).variant).toBe(TAKE_BACK);
    }
  });

  it('sacar una moneda de la mano la resta; soltarla dentro, no', () => {
    const game = takeBack();
    const coin = game.hint()!;
    const { total } = game;
    move(game, coin, game.hand);
    expect(game.total).toBe(total);
    take(game, coin);
    expect(game.total).toBe(total - coin.value);
    expect(game.removed).toEqual([coin.value]);
  });

  it('quitar de más hace estornudar y la mano lo recupera todo', () => {
    const game = takeBack();
    const { total, coins } = game;
    while (game.sneezes === 0) {
      if (game.result) throw new Error('Semilla sin margen');
      take(game, [...game.coins].sort((a, b) => b.value - a.value)[0]!);
      game.update(1);
    }
    expect(game.total).toBe(total);
    expect(game.coins).toHaveLength(coins.length);
    expect(game.removed).toEqual([]);
  });

  it('en la 3 hay un botón que no vale: moverlo hace estornudar, en las dos variantes', () => {
    const paying = change({ difficulty: 3 });
    pay(paying, 1);
    pay(paying, 0);
    expect(paying.sneezes).toBe(1);
    expect(paying.total).toBe(0);

    const taking = change({ difficulty: 3, variant: TAKE_BACK });
    const { total } = taking;
    take(taking, pile(taking, 0));
    expect(taking.sneezes).toBe(1);
    expect(taking.total).toBe(total);
  });

  it('antes de la 3 no hay botón', () => {
    for (const difficulty of [1, 2] as const) {
      for (let variant = 0; variant < 2; variant++) {
        expect(change({ difficulty, variant }).coins.map((coin) => coin.value)).not.toContain(0);
      }
    }
  });
});

describe('¡Cobra!, tiempo, puntos y azar', () => {
  it('la duración base es de 7,5 s', () => {
    expect(BASE_DURATION_MS).toBe(7500);
  });

  it('sin tocar nada se pierde justo al agotarse el tiempo', () => {
    for (let variant = 0; variant < 2; variant++) {
      const game = change({ variant });
      game.update(DURATIONS[1] - 1);
      expect(game.result).toBeUndefined();
      game.update(1);
      expect(game.result).toEqual({ success: false, score: 0, timeLeftMs: 0 });
    }
  });

  it('puntúa de 50 a 100 según el tiempo, y cada estornudo resta sin bajar de 40', () => {
    const fast = change();
    solve(fast);
    expect(fast.result!.score).toBe(100);

    const slow = change();
    slow.update(DURATIONS[1] - 1);
    solve(slow);
    expect(slow.result!.score).toBe(50);

    const sneezy = change({ difficulty: 3 });
    for (let i = 0; i < 3; i++) {
      pay(sneezy, 0);
      sneezy.update(SNEEZE_MS);
    }
    solve(sneezy);
    expect(sneezy.result!.score).toBeLessThan(fast.result!.score - 30);
    expect(sneezy.result!.score).toBeGreaterThanOrEqual(40);
  });

  it('toda cifra se puede juntar, nunca está ya cumplida y cabe en los límites', () => {
    everyCase((options) => {
      const game = change(options);
      expect(game.target).toBeGreaterThan(0);
      expect(game.total).not.toBe(game.target);
      const moves = solve(game);
      expect(game.result!.success).toBe(true);
      expect(game.sneezes).toBe(0);
      expect(moves).toBeLessThanOrEqual(game.variant === TAKE_BACK ? 2 : 3);
    });
  });

  it('con poco tiempo se piden menos monedas', () => {
    for (let i = 0; i < 50; i++) {
      expect(solve(change({ difficulty: 3, speed: 1.8, seed: `${i}` }))).toBeLessThanOrEqual(2);
    }
  });

  it('a más dificultad, cifras que piden más monedas y una mano que se mueve', () => {
    for (let i = 0; i < 50; i++) {
      expect(solve(change({ difficulty: 2, seed: `${i}` }))).toBe(3);
      expect(solve(change({ difficulty: 3, seed: `${i}` }))).toBe(3);
    }
    const travel = (difficulty: Difficulty) => {
      const game = change({ difficulty });
      const xs: number[] = [];
      for (let i = 0; i < 100; i++) {
        game.update(30);
        xs.push(game.hand.x);
      }
      return Math.max(...xs) - Math.min(...xs);
    };
    expect(travel(1)).toBe(0);
    expect(travel(2)).toBeGreaterThan(50);
    expect(travel(3)).toBeGreaterThan(travel(2));
  });

  it('la misma semilla reparte lo mismo, y distintas semillas cambian la cifra', () => {
    const deal = (seed: string, variant: number) => {
      const game = change({ seed, variant });
      return [game.target, game.coins.map((coin) => coin.value)];
    };
    for (let variant = 0; variant < 2; variant++) {
      expect(deal('a', variant)).toEqual(deal('a', variant));
      const targets = ['a', 'b', 'c', 'd', 'e'].map((seed) => deal(seed, variant)[0]);
      expect(new Set(targets).size).toBeGreaterThan(1);
    }
  });

  it('monedas y mano caben en la zona, también en hora punta', () => {
    for (const height of [388, 348]) {
      for (const difficulty of DIFFICULTIES) {
        for (let variant = 0; variant < 2; variant++) {
          const game = change({ difficulty, variant, height });
          for (let i = 0; i < 100; i++) {
            game.update(30);
            for (const { x, y, radius } of game.coins) {
              expect(x - radius).toBeGreaterThanOrEqual(0);
              expect(x + radius).toBeLessThanOrEqual(928);
              expect(y - radius).toBeGreaterThanOrEqual(0);
              expect(y + radius).toBeLessThanOrEqual(height);
            }
            const zone = game.zone;
            expect(zone.x).toBeGreaterThanOrEqual(0);
            expect(zone.x + zone.width).toBeLessThanOrEqual(928);
            // Los montones quedan fuera de la mano.
            if (variant === PAY) {
              for (const coin of game.coins) expect(coin.y).toBeGreaterThan(zone.y + zone.height);
            }
          }
        }
      }
    }
  });
});
