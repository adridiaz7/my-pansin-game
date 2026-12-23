import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import type { Difficulty } from '../types';
import { BASE_DURATION_MS, createSugaring, VARIANTS, type Point, type Sugaring } from './logic';

const WIDTH = 928;
const HEIGHT = 388;
const FINGER = 1;

interface Options {
  difficulty?: Difficulty;
  variant?: number;
  durationMs?: number;
  seed?: string;
  height?: number;
  started?: boolean;
}

function sugaring(options: Options = {}): Sugaring {
  const game = createSugaring({
    difficulty: options.difficulty ?? 1,
    variant: options.variant ?? 0,
    durationMs: options.durationMs ?? 60_000,
    rng: createRng(options.seed ?? 'a'),
    width: WIDTH,
    height: options.height ?? HEIGHT,
  });
  if (options.started !== false) game.start();
  return game;
}

/** Arrastra en línea recta, partido en `events` movimientos. */
function move(game: Sugaring, from: Point, to: Point, events = 1, pointerId = FINGER): void {
  for (let i = 1; i <= events; i++) {
    const t = i / events;
    game.drag(pointerId, { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t });
  }
}

/** Puntos de vuelta de un vaivén horizontal de `stroke` píxeles centrado en `center`. */
function zigzag(center: Point, strokes: number, stroke = 80): Point[] {
  return Array.from({ length: strokes + 1 }, (_, i) => ({
    x: center.x + (i % 2 ? stroke / 2 : -stroke / 2),
    y: center.y,
  }));
}

/** Pone el dedo y recorre los puntos. */
function gesture(game: Sugaring, points: Point[], events = 1): void {
  game.press(FINGER, points[0]!);
  for (let i = 1; i < points.length; i++) move(game, points[i - 1]!, points[i]!, events);
}

const above = (game: Sugaring, i: number): Point => ({
  x: game.donuts[i]!.x,
  y: game.donuts[i]!.y - 100,
});

/** Agita sobre una rosquilla, trazo a trazo, hasta que se cumpla la condición. */
function shakeUntil(game: Sugaring, i: number, done: () => boolean, events = 4): number {
  let at = { x: game.donuts[i]!.x - 40, y: above(game, i).y };
  game.press(FINGER, at);
  for (let strokes = 0; strokes < 200; strokes++) {
    if (done()) {
      game.release(FINGER);
      return strokes;
    }
    const to = { x: game.donuts[i]!.x + (strokes % 2 ? -40 : 40), y: at.y };
    move(game, at, to, events);
    at = to;
  }
  throw new Error('No llega nunca');
}

const coverages = (game: Sugaring) => game.donuts.map((donut) => donut.coverage);

describe('¡Espolvorea!', () => {
  it('hay 2, 3 y 3 rosquillas según la dificultad', () => {
    expect(
      ([1, 2, 3] as const).map((difficulty) => sugaring({ difficulty }).donuts.length),
    ).toEqual([2, 3, 3]);
  });

  it('solo en la dificultad 3 baja el margen antes de enterrarla', () => {
    expect(sugaring({ difficulty: 1 }).limit).toBe(2);
    expect(sugaring({ difficulty: 2 }).limit).toBe(2);
    expect(sugaring({ difficulty: 3 }).limit).toBe(1.6);
  });

  it('tener el azucarero quieto no echa nada', () => {
    const game = sugaring();
    game.press(FINGER, above(game, 0));
    for (let i = 0; i < 100; i++) {
      game.drag(FINGER, above(game, 0));
      game.update(16);
    }
    expect(game.poured).toBe(0);
    expect(coverages(game)).toEqual([0, 0]);
  });

  it('un temblor pequeño tampoco echa nada', () => {
    const game = sugaring();
    gesture(game, zigzag(above(game, 0), 40, 8));
    expect(game.poured).toBe(0);
  });

  it('ir de una rosquilla a otra en línea recta no echa nada', () => {
    const game = sugaring();
    gesture(game, [above(game, 0), above(game, 1)], 30);
    expect(game.poured).toBe(0);
  });

  it('después de agitar, cruzar en línea recta casi no echa nada', () => {
    const game = sugaring();
    const points = zigzag(above(game, 0), 2);
    gesture(game, points);
    const before = coverages(game).reduce((a, b) => a + b);
    move(game, points.at(-1)!, above(game, 1), 30);
    expect(coverages(game).reduce((a, b) => a + b) - before).toBeLessThan(0.25);
  });

  it('agitar cubre solo la rosquilla que hay debajo', () => {
    const game = sugaring();
    gesture(game, zigzag(above(game, 0), 4));
    expect(game.donuts[0]!.coverage).toBeGreaterThan(0);
    expect(game.donuts[1]!.coverage).toBe(0);
    expect(game.shakes).toBe(3);
  });

  it('también vale agitar arriba y abajo, o encima de la propia rosquilla', () => {
    const vertical = sugaring();
    const { x, y } = vertical.donuts[0]!;
    gesture(
      vertical,
      [0, 1, 2, 3, 4].map((i) => ({ x, y: y - (i % 2 ? 100 : 20) })),
    );
    expect(vertical.donuts[0]!.coverage).toBeGreaterThan(0);
  });

  it('agitar entre rosquillas o por debajo de ellas no las cubre', () => {
    const game = sugaring();
    const [first, second] = game.donuts;
    gesture(game, zigzag({ x: (first!.x + second!.x) / 2, y: first!.y }, 6, 40));
    game.release(FINGER);
    gesture(game, zigzag({ x: first!.x, y: first!.y + first!.ry + 30 }, 6));
    expect(coverages(game)).toEqual([0, 0]);
    expect(game.poured).toBeGreaterThan(0);
  });

  it('el mismo gesto en pocos o en muchos eventos da lo mismo', () => {
    const run = (events: number) => {
      const game = sugaring();
      const { x, y } = above(game, 0);
      // Vaivén en diagonal que se sale de la rosquilla por un lado.
      const points = [0, 1, 2, 3, 4, 5].map((i) => ({
        x: x + (i % 2 ? 130 : 20),
        y: y + (i % 2 ? 30 : -30),
      }));
      gesture(game, points, events);
      return { donuts: coverages(game), poured: game.poured };
    };
    const once = run(1);
    expect(once.donuts[0]).toBeGreaterThan(0);
    for (const events of [3, 17, 120]) {
      const split = run(events);
      expect(split.donuts[0]).toBeCloseTo(once.donuts[0]!, 6);
      expect(split.poured).toBeCloseTo(once.poured, 6);
    }
  });

  it('un vaivén cómodo cubre una rosquilla en 0,8 a 1,1 s, con gesto corto o amplio', () => {
    // Píxeles por segundo de un gesto cómodo: trazos de 60 px a 7 por segundo o de 100 px a 5.
    for (const [stroke, perSecond] of [
      [60, 7],
      [80, 6],
      [100, 5],
    ] as const) {
      const game = sugaring();
      const points = zigzag(above(game, 0), 40, stroke);
      game.press(FINGER, points[0]!);
      let strokes = 0;
      while (!game.donuts[0]!.ready) {
        move(game, points[strokes]!, points[strokes + 1]!, 8);
        strokes++;
      }
      // El primer trazo aún no tiene cambio de sentido: no echa azúcar.
      const seconds = (strokes - 1) / perSecond;
      expect(seconds, `trazos de ${stroke}`).toBeGreaterThanOrEqual(0.8);
      expect(seconds, `trazos de ${stroke}`).toBeLessThanOrEqual(1.1);
    }
  });

  it('está lista a partir del 100 % y sigue valiendo hasta enterrarla', () => {
    const game = sugaring();
    shakeUntil(game, 0, () => game.donuts[0]!.ready);
    expect(game.donuts[0]!.coverage).toBeGreaterThanOrEqual(1);
    shakeUntil(game, 0, () => game.donuts[0]!.coverage >= 1.7);
    expect(game.result).toBeUndefined();
  });

  it('enterrarla es fallo en el acto', () => {
    for (const difficulty of [1, 3] as const) {
      const game = sugaring({ difficulty });
      shakeUntil(game, 0, () => game.result !== undefined);
      expect(game.result).toMatchObject({ success: false, score: 0 });
      expect(game.buried).toBe(0);
      expect(game.donuts[0]!.coverage).toBeGreaterThanOrEqual(game.limit);
    }
  });

  it('cuando todas están listas, es un acierto al instante', () => {
    const game = sugaring({ difficulty: 2 });
    for (const i of [0, 1, 2]) {
      expect(game.result).toBeUndefined();
      shakeUntil(game, i, () => game.donuts[i]!.ready);
    }
    expect(game.result).toMatchObject({ success: true });
    expect(game.result!.score).toBeGreaterThan(50);
    expect(game.result!.score).toBeLessThanOrEqual(100);
    expect(game.result!.timeLeftMs).toBeGreaterThan(0);
  });

  it('agotar el tiempo es fallo, y no antes', () => {
    const game = sugaring({ durationMs: 1000 });
    game.update(999);
    expect(game.result).toBeUndefined();
    game.update(1);
    expect(game.result).toEqual({ success: false, score: 0, timeLeftMs: 0 });
    expect(game.buried).toBeUndefined();
  });

  it('una vez resuelto, nada lo cambia', () => {
    const game = sugaring({ durationMs: 1000 });
    game.update(1000);
    const { result } = game;
    gesture(game, zigzag(above(game, 0), 40));
    game.update(1000);
    expect(game.result).toBe(result);
    expect(coverages(game)).toEqual([0, 0]);
  });

  it('solo cuenta el primer dedo', () => {
    const game = sugaring();
    game.press(1, above(game, 0));
    game.press(2, above(game, 1));
    expect(game.activePointer).toBe(1);
    const points = zigzag(above(game, 1), 6);
    for (const point of points) game.drag(2, point);
    game.release(2);
    expect(game.poured).toBe(0);
    expect(game.activePointer).toBe(1);
  });

  it('al soltar (o cancelarse el puntero) deja de contar', () => {
    const game = sugaring();
    const points = zigzag(above(game, 0), 2);
    gesture(game, points);
    const { poured } = game;
    game.release(FINGER);
    expect(game.activePointer).toBeUndefined();
    move(game, points[0]!, points[1]!, 4);
    expect(game.poured).toBe(poured);
  });

  it('al volver a pulsar no se arrastra el trazo anterior', () => {
    const game = sugaring();
    gesture(game, zigzag(above(game, 0), 2));
    game.release(FINGER);
    const { poured } = game;
    const { x, y } = above(game, 1);
    gesture(game, [
      { x, y },
      { x: x - 60, y },
    ]);
    expect(game.poured).toBe(poured);
  });

  it('antes de empezar no cuenta nada', () => {
    const game = sugaring({ started: false, durationMs: 1000 });
    gesture(game, zigzag(above(game, 0), 20));
    game.update(5000);
    expect(game.activePointer).toBeUndefined();
    expect(game.poured).toBe(0);
    expect(game.result).toBeUndefined();
  });

  it('en la primera variante las rosquillas no se mueven', () => {
    const game = sugaring({ variant: 0 });
    const before = game.donuts.map((donut) => donut.x);
    game.update(1500);
    expect(game.donuts.map((donut) => donut.x)).toEqual(before);
  });

  it('en la segunda van en una cinta, despacio y sin salirse de la zona', () => {
    expect(VARIANTS.length).toBe(2);
    for (const difficulty of [1, 2, 3] as const) {
      for (const seed of ['a', 'b', 'c']) {
        const game = sugaring({ variant: 1, difficulty, seed });
        const xs: number[] = [];
        for (let ms = 0; ms < 10_000; ms += 100) {
          game.update(100);
          xs.push(game.donuts[0]!.x);
          for (const { x, rx } of game.donuts) {
            expect(x - rx).toBeGreaterThanOrEqual(0);
            expect(x + rx).toBeLessThanOrEqual(WIDTH);
          }
        }
        expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(60);
        const steps = xs.slice(1).map((x, i) => Math.abs(x - xs[i]!));
        expect(Math.max(...steps)).toBeLessThan(16);
      }
    }
  });

  it('las rosquillas caben en la zona normal y en la de hora punta, sin pisarse', () => {
    for (const height of [HEIGHT, 348]) {
      const { donuts } = sugaring({ difficulty: 3, height });
      for (const { y, ry } of donuts) {
        expect(y - ry).toBeGreaterThan(100);
        expect(y + ry).toBeLessThan(height - 30);
      }
      expect(donuts[1]!.x - donuts[0]!.x).toBeGreaterThan(donuts[0]!.rx * 2);
    }
  });

  it('un jugador normal llega a tiempo en las 3 dificultades', () => {
    const durations = { 1: 1, 2: 0.85, 3: 0.7 };
    for (const difficulty of [1, 2, 3] as const) {
      const game = sugaring({ difficulty, durationMs: BASE_DURATION_MS * durations[difficulty] });
      // 300 ms de reacción, trazos de 80 px a 6 por segundo y 200 ms para pasar a la siguiente.
      game.update(300);
      let at = above(game, 0);
      game.press(FINGER, at);
      for (let i = 0; i < game.donuts.length; i++) {
        move(game, at, above(game, i), 6);
        game.update(200);
        at = above(game, i);
        for (let s = 0; !game.donuts[i]!.ready; s++) {
          const to = { x: game.donuts[i]!.x + (s % 2 ? -40 : 40), y: at.y };
          move(game, at, to, 5);
          game.update(1000 / 6);
          at = to;
        }
      }
      expect(game.result, `dificultad ${difficulty}`).toMatchObject({ success: true });
    }
  });
});
