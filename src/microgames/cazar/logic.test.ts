import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import type { Difficulty } from '../types';
import { createFloaters, LEVELS, RADIUS, VARIANTS, type Floaters, type Plan } from './logic';

const DURATION = 9_000;
const SIZE = { width: 816, height: 388 };

const make = (
  options: { difficulty?: Difficulty; variant?: number; seed?: string; plan?: Plan } = {},
) =>
  createFloaters({
    plan: options.plan ?? LEVELS[options.difficulty ?? 1],
    variant: options.variant ?? 0,
    durationMs: DURATION,
    rng: createRng(options.seed ?? 'a'),
    ...SIZE,
  });

const buns = (game: Floaters) => game.items.filter(({ kind }) => kind === 'bun');
const toilet = (game: Floaters) => game.items.find(({ kind }) => kind === 'toilet')!;

describe('¡Cázalos!', () => {
  it('se gana al cazar todos los bollos', () => {
    const game = make();
    while (!game.result) game.press(buns(game)[0]!);
    expect(game.caught).toBe(LEVELS[1].buns);
    expect(game.result).toMatchObject({ success: true });
    expect(game.result!.score).toBeGreaterThan(0);
  });

  it('se pierde si se acaba el tiempo', () => {
    const game = make();
    for (let ms = 0; ms < DURATION; ms += 10) game.update(10);
    expect(game.result).toEqual({ success: false, score: 0, timeLeftMs: 0 });
  });

  it('tocar un váter suelta un bollo ya cazado, sin bajar de cero', () => {
    const game = make({ difficulty: 2 });
    game.press(toilet(game));
    expect(game.caught).toBe(0);
    game.press(buns(game)[0]!);
    const flying = buns(game).length;
    game.press(toilet(game));
    expect(game.caught).toBe(0);
    expect(buns(game)).toHaveLength(flying + 1);
    expect(game.mistakes).toBe(2);
  });

  it('un toque al vacío empuja lo que hay cerca hacia fuera', () => {
    const game = make();
    const [bun] = buns(game);
    const at = { x: bun!.x - RADIUS * 2, y: bun!.y };
    // Si otro cayera justo ahí, no sería un toque al vacío.
    if (game.items.some(({ x, y }) => Math.hypot(x - at.x, y - at.y) < RADIUS * 1.6)) return;
    game.press(at);
    expect(game.caught).toBe(0);
    expect(buns(game)[0]!.vx).toBeGreaterThan(0);
  });

  it('nada se sale nunca de la zona, en ninguna variante ni dificultad', () => {
    for (const difficulty of [1, 2, 3] as const) {
      for (const variant of VARIANTS.keys()) {
        const game = make({ difficulty, variant });
        for (let ms = 0; ms < DURATION - 50; ms += 16) {
          game.update(16);
          if (ms % 480 === 0) game.press({ x: 400, y: 200 });
          for (const { x, y } of game.items) {
            expect(x).toBeGreaterThanOrEqual(RADIUS);
            expect(x).toBeLessThanOrEqual(SIZE.width - RADIUS);
            expect(y).toBeGreaterThanOrEqual(RADIUS);
            expect(y).toBeLessThanOrEqual(SIZE.height - RADIUS);
          }
        }
      }
    }
  });

  it('cada nivel pide más', () => {
    expect(LEVELS[2].buns).toBeGreaterThan(LEVELS[1].buns);
    expect(LEVELS[3].buns).toBeGreaterThan(LEVELS[2].buns);
    expect(LEVELS[3].speed).toBeGreaterThan(LEVELS[1].speed);
  });

  it('si los lanzan, van saliendo poco a poco de los puños, y se ganan igual', () => {
    const plan: Plan = { buns: 6, toilets: 2, speed: 120, attack: { over: 0.6, slams: 0 } };
    const game = make({ plan });
    expect(game.items).toHaveLength(0);
    game.update(DURATION * 0.3);
    const early = game.items.length;
    expect(early).toBeGreaterThan(0);
    game.update(DURATION * 0.35);
    expect(game.items.length).toBeGreaterThan(early);
    expect(game.items).toHaveLength(8);
    while (!game.result) game.press(buns(game)[0]!);
    expect(game.result).toMatchObject({ success: true });
  });

  describe('cuando ataca el miniboss', () => {
    const plan: Plan = { buns: 6, toilets: 0, speed: 100, attack: { over: 0.6, slams: 2 } };

    it('avisa antes de cada lanzamiento, y sale del puño que ha avisado', () => {
      const game = make({ plan });
      const sides = new Set<number>();
      for (let ms = 0; ms < DURATION * 0.6; ms += 10) {
        const before = game.windUp;
        const { thrown } = game;
        game.update(10);
        if (game.thrown === thrown) continue;
        expect(before?.kind).toBe('throw');
        expect(before!.progress).toBeGreaterThan(0.8);
        const left = game.items.at(-1)!.x < SIZE.width / 2;
        expect(before!.side).toBe(left ? 0 : 1);
        sides.add(before!.side);
      }
      expect(game.thrown).toBe(6);
      expect(sides.size).toBe(2);
    });

    it('cada golpe, también avisado, dispersa de repente todo lo que flota', () => {
      const game = make({ plan });
      let seen = 0;
      for (let ms = 0; ms < DURATION * 0.7; ms += 10) {
        const before = game.windUp;
        const { slams } = game;
        game.update(10);
        if (game.slams === slams) continue;
        seen++;
        expect(before?.kind).toBe('slam');
        for (const { vx, vy } of game.items) {
          expect(Math.hypot(vx, vy)).toBeGreaterThan(plan.speed * 1.8);
        }
      }
      expect(seen).toBe(2);
    });

    it('al acabar deja de amenazar', () => {
      const game = make({ plan });
      game.update(DURATION);
      expect(game.result).toMatchObject({ success: false });
      expect(game.windUp).toBeUndefined();
    });
  });

  it('con la misma semilla se repite; con otra, no', () => {
    const start = (seed: string) => make({ seed }).items.map(({ x, y }) => [x, y]);
    expect(start('a')).toEqual(start('a'));
    expect(start('a')).not.toEqual(start('b'));
  });

  it('una vez resuelto, nada cambia', () => {
    const game = make();
    while (!game.result) game.press(buns(game)[0]!);
    const { result } = game;
    game.update(DURATION);
    expect(game.result).toBe(result);
  });
});
