import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import type { Difficulty } from '../types';
import { createPiping, VARIANTS, type PipedProduct, type Piping, type Point } from './logic';

const DURATION = 4000;
const AREA = { width: 928, height: 388 };
const RUSH_AREA = { width: 928, height: 348 };
const DIFFICULTIES: readonly Difficulty[] = [1, 2, 3];
const PRODUCTS: readonly PipedProduct[] = ['magdalena', 'tarta', 'torre_profiteroles'];
const [STILL, WOBBLY] = [0, 1];

interface Options {
  difficulty?: Difficulty;
  variant?: number;
  product?: PipedProduct;
  seed?: string;
  area?: typeof AREA;
  durationMs?: number;
}

const piping = (options: Options = {}) =>
  createPiping({
    difficulty: options.difficulty ?? 1,
    variant: options.variant ?? STILL,
    product: options.product ?? 'magdalena',
    durationMs: options.durationMs ?? DURATION,
    rng: createRng(options.seed ?? 'a'),
    ...(options.area ?? AREA),
  });

/** Punto del trazo en pantalla, a `distance` píxeles de la salida. */
const at = (game: Piping, distance: number, offX = 0, offY = 0): Point => {
  const { x, y } = game.toScreen(game.pointAt(distance));
  return { x: x + offX, y: y + offY };
};

/** Sigue el trazo de `from` a `to`, un punto cada `step` píxeles. */
function follow(game: Piping, to: number, from = game.distance, step = 8, pointerId = 1) {
  for (let d = from + step; d < to + step; d += step) {
    game.drag(pointerId, at(game, Math.min(d, to)));
  }
}

const start = (game: Piping, pointerId = 1) => game.press(pointerId, at(game, game.distance));

const decorate = (game: Piping) => {
  start(game);
  follow(game, game.length);
};

describe('¡Decora!', () => {
  it('seguir el trazo entero es acierto', () => {
    for (const product of PRODUCTS) {
      const game = piping({ product });
      decorate(game);
      expect(game.result).toMatchObject({ success: true, score: 100, timeLeftMs: DURATION });
    }
  });

  it('sin tocar, se falla al agotarse el tiempo y no antes', () => {
    const game = piping();
    game.update(DURATION - 1);
    expect(game.result).toBeUndefined();
    game.update(1);
    expect(game.result).toEqual({ success: false, score: 0, timeLeftMs: 0 });
  });

  it('solo se empieza desde la punta, y pulsar lejos no deja pegote', () => {
    const game = piping();
    game.press(1, at(game, game.length / 2));
    follow(game, game.length, game.length / 2);
    expect(game.distance).toBe(0);
    expect(game.blobs).toHaveLength(0);
    expect(game.activePointer).toBeUndefined();
  });

  it('pulsar cerca de la punta, sin atinar del todo, no deja pegote', () => {
    const game = piping({ difficulty: 3 });
    game.press(1, at(game, 0, -55, 0));
    expect(game.activePointer).toBe(1);
    game.drag(1, at(game, 0, -45, 0));
    expect(game.blobs).toHaveLength(0);
    game.drag(1, at(game, 0));
    follow(game, game.length);
    expect(game.result).toMatchObject({ success: true });
  });

  it('no se puede atajar saltando a una curva posterior', () => {
    const game = piping();
    start(game);
    game.drag(1, at(game, game.length * 0.9));
    expect(game.distance).toBeLessThan(game.length * 0.3);
    expect(game.result).toBeUndefined();
  });

  it('un trazo recto por en medio no vale', () => {
    for (const product of PRODUCTS) {
      for (const difficulty of DIFFICULTIES) {
        const game = piping({ product, difficulty });
        const [from, to] = [at(game, 0), at(game, game.length)];
        start(game);
        for (let i = 1; i <= 100; i++) {
          game.drag(1, {
            x: from.x + ((to.x - from.x) * i) / 100,
            y: from.y + ((to.y - from.y) * i) / 100,
          });
        }
        game.release(1, to);
        expect(game.result, `${product} ${difficulty}`).toBeUndefined();
        expect(game.progress).toBeLessThan(0.5);
      }
    }
  });

  it('salirse deja un solo pegote y no avanza; al volver a la punta se continúa', () => {
    const game = piping();
    start(game);
    follow(game, 100);
    for (let i = 0; i < 5; i++) game.drag(1, { x: at(game, 100).x + i * 10, y: 380 });
    expect(game.blobs).toHaveLength(1);
    const reached = game.distance;
    // Volver al trazo por otro sitio, lejos de la punta, no sirve.
    game.drag(1, { x: at(game, 400).x, y: 380 });
    game.drag(1, at(game, 400));
    expect(game.distance).toBe(reached);
    expect(game.piping).toBe(false);
    game.drag(1, at(game, reached));
    expect(game.piping).toBe(true);
    follow(game, game.length);
    expect(game.result).toMatchObject({ success: true });
  });

  it('soltar y retomar conserva el avance', () => {
    const game = piping();
    start(game);
    follow(game, 200);
    const reached = game.distance;
    game.release(1, at(game, reached));
    expect(game.activePointer).toBeUndefined();
    expect(game.distance).toBe(reached);
    start(game, 2);
    follow(game, game.length, reached, 8, 2);
    expect(game.result).toMatchObject({ success: true, score: 100 });
  });

  it('un movimiento rápido a lo largo del trazo cuenta entero', () => {
    const game = piping();
    start(game);
    game.drag(1, at(game, 30));
    expect(game.distance).toBeGreaterThan(20);
  });

  it('se ignora un segundo dedo', () => {
    const game = piping();
    start(game);
    game.press(2, at(game, 0));
    follow(game, 200, 0, 8, 2);
    game.release(2, at(game, 0));
    expect(game.distance).toBe(0);
    expect(game.activePointer).toBe(1);
  });

  it('un arrastre cancelado por el sistema conserva la crema y no penaliza', () => {
    const game = piping();
    start(game);
    follow(game, 100);
    game.drag(1, at(game, 100, 0, 150));
    expect(game.blobs).toHaveLength(1);
    const reached = game.distance;
    game.release(1, at(game, 100, 0, 150), true);
    expect(game.blobs).toHaveLength(0);
    expect(game.distance).toBe(reached);
    decorate(game);
    expect(game.result).toMatchObject({ success: true });
    expect(game.blobs).toHaveLength(0);
    expect(game.result!.score).toBeGreaterThan(95);
  });

  it('a más dificultad, menos tolerancia y el trazo igual o más largo', () => {
    for (const product of PRODUCTS) {
      const games = DIFFICULTIES.map((difficulty) => piping({ product, difficulty }));
      expect(games[1]!.tolerance).toBeLessThan(games[0]!.tolerance);
      expect(games[2]!.tolerance).toBeLessThan(games[1]!.tolerance);
      expect(games[1]!.length).toBeGreaterThanOrEqual(games[0]!.length);
      expect(games[2]!.length).toBeGreaterThanOrEqual(games[1]!.length);
    }
  });

  it('el trazo de la tarta es más largo que el de la magdalena', () => {
    for (const difficulty of DIFFICULTIES) {
      expect(piping({ product: 'tarta', difficulty }).length).toBeGreaterThan(
        piping({ difficulty }).length * 1.2,
      );
    }
  });

  it('el pastel quieto no se mueve y el tambaleante sí', () => {
    const [still, wobbly] = VARIANTS.map((_, variant) => piping({ variant }));
    const spread = (game: Piping) => {
      const xs: number[] = [];
      for (let i = 0; i < 20; i++) {
        xs.push(at(game, 0).x);
        game.update(100);
      }
      return Math.max(...xs) - Math.min(...xs);
    };
    expect(spread(still!)).toBe(0);
    expect(spread(wobbly!)).toBeGreaterThan(10);
  });

  it('con el dedo quieto no se avanza, aunque el pastel se mueva por debajo', () => {
    const game = piping({ variant: WOBBLY, difficulty: 3 });
    const finger = at(game, 0);
    game.press(1, finger);
    for (let i = 0; i < 100; i++) {
      game.update(30);
      // El temblor del dedo tampoco cuenta.
      game.drag(1, { x: finger.x + (i % 2) * 3, y: finger.y });
    }
    expect(game.distance).toBe(0);
  });

  it('más pegotes o más desviación dan menos puntos, sin bajar de 40', () => {
    const score = (blobs: number, off = 0) => {
      const game = piping();
      start(game);
      follow(game, 40);
      for (let i = 0; i < blobs; i++) {
        game.drag(1, at(game, game.distance, 0, 150));
        game.drag(1, at(game, game.distance));
      }
      for (let d = game.distance + 8; d < game.length + 8; d += 8) {
        game.drag(1, at(game, Math.min(d, game.length), off, 0));
      }
      return game.result!.score;
    };
    expect(score(1)).toBe(90);
    expect(score(0, 20)).toBeLessThan(100);
    expect(score(3)).toBeLessThan(score(1));
    expect(score(20)).toBe(40);
  });

  it('el trazo cabe en la zona, normal y de hora punta, también tambaleándose', () => {
    for (const area of [AREA, RUSH_AREA]) {
      for (const product of PRODUCTS) {
        const game = piping({ area, product, variant: WOBBLY, difficulty: 3 });
        for (let i = 0; i < 40; i++) {
          for (let d = 0; d <= game.length; d += 20) {
            const { x, y } = at(game, d);
            expect(x).toBeGreaterThan(40);
            expect(x).toBeLessThan(area.width - 40);
            // Arriba queda libre la franja del rótulo de resultado.
            expect(y).toBeGreaterThan(80);
            expect(y).toBeLessThan(area.height - 80);
          }
          game.update(90);
        }
      }
    }
  });

  it('el trazo de la magdalena cae sobre el bizcocho, no sobre el papel', () => {
    // Franja de diseño que ocupa el bizcocho de la imagen, entre la cúpula y el borde del papel.
    for (const difficulty of DIFFICULTIES) {
      for (const seed of ['a', 'b', 'c', 'd', 'e', 'f']) {
        const ys = piping({ difficulty, seed }).path.map((point) => point.y);
        expect(Math.min(...ys)).toBeGreaterThan(93);
        expect(Math.max(...ys)).toBeLessThan(213);
      }
    }
  });

  it('con cualquier semilla se puede ganar, y la misma semilla repite', () => {
    for (let i = 0; i < 30; i++) {
      const game = piping({ seed: `s${i}`, variant: WOBBLY, difficulty: 3, product: 'tarta' });
      decorate(game);
      expect(game.result).toMatchObject({ success: true });
    }
    const shape = (seed: string) => {
      const game = piping({ seed, variant: WOBBLY });
      game.update(500);
      return [at(game, 0), at(game, game.length)];
    };
    expect(shape('a')).toEqual(shape('a'));
    expect(new Set(['a', 'b', 'c', 'd', 'e'].map((s) => JSON.stringify(shape(s)))).size).toBe(5);
  });

  it('el trazo de la torre baja en zigzag, abriéndose hacia la base', () => {
    for (const difficulty of DIFFICULTIES) {
      const path = piping({ product: 'torre_profiteroles', difficulty }).path;
      for (let i = 1; i < path.length; i++) expect(path[i]!.y).toBeGreaterThan(path[i - 1]!.y);
      const reach = (from: number, to: number) =>
        Math.max(
          ...path.slice(path.length * from, path.length * to).map((point) => Math.abs(point.x)),
        );
      expect(reach(0.6, 1)).toBeGreaterThan(reach(0, 0.3) * 1.4);
    }
  });

  it('el sentido del trazo se sortea', () => {
    const leftwards = ['a', 'b', 'c', 'd', 'e', 'f'].map((seed) => {
      const game = piping({ seed });
      return at(game, 0).x > at(game, game.length).x;
    });
    expect(new Set(leftwards).size).toBe(2);
  });

  it('con mucha velocidad el trazo se acorta: nunca exige más de 500 px por segundo', () => {
    for (const durationMs of [2800, 2000, 1500]) {
      for (const product of PRODUCTS) {
        const game = piping({ product, difficulty: 3, durationMs });
        expect(game.length * 0.95).toBeLessThanOrEqual(500 * ((durationMs - 500) / 1000));
        decorate(game);
        expect(game.result).toMatchObject({ success: true });
      }
    }
  });

  it('una vez resuelto, nada cambia el resultado', () => {
    const game = piping({ variant: WOBBLY });
    decorate(game);
    const { result, distance } = game;
    const tip = at(game, distance);
    game.update(DURATION);
    game.drag(1, at(game, 0, 0, 150));
    game.release(1, at(game, 0));
    expect(game.result).toBe(result);
    expect(game.distance).toBe(distance);
    expect(game.blobs).toHaveLength(0);
    expect(at(game, distance)).toEqual(tip);
  });
});
