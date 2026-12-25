import { describe, expect, it } from 'vitest';
import { MICROGAME } from '../../config';
import { createRng } from '../../core/rng';
import type { Difficulty } from '../types';
import { BASE_DURATION_MS, createDoor, VARIANTS, WARN_MS, type Door } from './logic';

const DIFFICULTIES = [1, 2, 3] as const;
const STEADY = 0;
const LUNGES = 1;
/** Ritmo que basta en cada dificultad (pulsaciones por segundo). */
const ENOUGH = { 1: 4.5, 2: 5.5, 3: 6.5 };
const SEEDS = Array.from({ length: 60 }, (_, i) => `semilla-${i}`);
const FRAME = 1000 / 60;

const durationOf = (difficulty: Difficulty, speed = 1) =>
  (BASE_DURATION_MS * MICROGAME.durationByDifficulty[difficulty]) / speed;

const door = (difficulty: Difficulty = 1, variant = STEADY, seed = 'a', speed = 1) =>
  createDoor({
    difficulty,
    variant,
    durationMs: durationOf(difficulty, speed),
    rng: createRng(seed),
  });

/** Machaca a ritmo constante tras `firstMs` de reacción. Devuelve cuándo se resolvió. */
function playAt(game: Door, perSecond: number, firstMs = 300): number {
  game.update(firstMs);
  while (!game.result) {
    game.press();
    game.update(1000 / perSecond);
  }
  return game.elapsedMs;
}

/** Como una persona: ritmo irregular y pulsaciones repartidas en fotogramas. */
function playLikeAPerson(game: Door, perSecond: number, seed: string): boolean {
  const rng = createRng(`${seed}/dedo`);
  let nextMs = 300;
  while (!game.result) {
    if (game.elapsedMs >= nextMs) {
      game.press();
      nextMs += (1000 / perSecond) * (0.8 + rng.next() * 0.4);
    }
    game.update(FRAME);
  }
  return game.result.success;
}

describe('¡Aguanta!', () => {
  it('dura 5 s de base y tiene 2 variantes', () => {
    expect(BASE_DURATION_MS).toBe(5000);
    expect(VARIANTS).toHaveLength(2);
  });

  it('empieza a medias, sin resultado, y Pansin la va abriendo', () => {
    const game = door();
    expect(game.aperture).toBe(0.5);
    expect(game.result).toBeUndefined();
    let before = game.aperture;
    for (let i = 0; i < 10; i++) {
      game.update(100);
      expect(game.aperture).toBeGreaterThan(before);
      before = game.aperture;
    }
  });

  it('cada pulsación la cierra un poco', () => {
    const game = door();
    expect(game.press()).toBe(true);
    expect(game.aperture).toBeLessThan(0.5);
    expect(game.presses).toBe(1);
  });

  it('al llegar a cerrada se echa el pestillo: acierto', () => {
    const game = door();
    playAt(game, 6);
    expect(game.result).toMatchObject({ success: true });
    expect(game.aperture).toBe(0);
    expect(game.result!.score).toBeGreaterThanOrEqual(50);
    expect(game.result!.score).toBeLessThanOrEqual(100);
    expect(game.result!.timeLeftMs).toBeGreaterThan(0);
  });

  it('cuanto antes se cierra, más puntos', () => {
    const fast = door();
    playAt(fast, 7);
    const slow = door();
    playAt(slow, 4.5);
    expect(fast.result!.score).toBeGreaterThan(slow.result!.score);
  });

  it('sin tocar nada se abre de golpe: fallo en el acto, antes de agotarse el tiempo', () => {
    for (const difficulty of DIFFICULTIES) {
      for (const variant of VARIANTS.keys()) {
        for (const seed of SEEDS) {
          const game = door(difficulty, variant, seed);
          game.update(durationOf(difficulty));
          expect(game.aperture).toBe(1);
          expect(game.result).toMatchObject({ success: false, score: 0 });
          expect(game.result!.timeLeftMs).toBeGreaterThan(0);
        }
      }
    }
  });

  it('si se acaba el tiempo sin cerrarla, fallo', () => {
    const game = door();
    playAt(game, 2.8);
    expect(game.result).toMatchObject({ success: false, score: 0, timeLeftMs: 0 });
    expect(game.aperture).toBeLessThan(1);
    expect(game.aperture).toBeGreaterThan(0);
  });

  it('una vez resuelto, nada cambia', () => {
    const game = door(2, LUNGES);
    playAt(game, 7);
    const { result, presses, elapsedMs } = game;
    expect(game.press()).toBe(false);
    game.update(5000);
    expect(game.result).toBe(result);
    expect(game.presses).toBe(presses);
    expect(game.elapsedMs).toBe(elapsedMs);
    expect(game.aperture).toBe(0);
  });

  it('una misma pulsación física no cuenta dos veces', () => {
    const game = door();
    game.press();
    const after = game.aperture;
    expect(game.press()).toBe(false);
    expect(game.aperture).toBe(after);
    expect(game.presses).toBe(1);
    game.update(FRAME);
    expect(game.press()).toBe(false);
  });

  it('machacar a lo bestia con dos dedos no la cierra en un segundo', () => {
    for (const difficulty of DIFFICULTIES) {
      for (const variant of VARIANTS.keys()) {
        for (const seed of SEEDS.slice(0, 10)) {
          const game = door(difficulty, variant, seed);
          while (!game.result) {
            game.press();
            game.press();
            game.update(FRAME);
          }
          expect(game.result.success).toBe(true);
          expect(game.elapsedMs).toBeGreaterThan(1000);
        }
      }
    }
  });

  it('con el ritmo que basta se gana siempre: 4,5, 5,5 y 6,5 por segundo', () => {
    for (const difficulty of DIFFICULTIES) {
      for (const variant of VARIANTS.keys()) {
        for (const seed of SEEDS) {
          const game = door(difficulty, variant, seed);
          playAt(game, ENOUGH[difficulty]);
          expect(game.result, `${difficulty}/${variant}/${seed}`).toMatchObject({ success: true });
        }
      }
    }
  });

  it('también con el ritmo irregular de una persona', () => {
    for (const difficulty of DIFFICULTIES) {
      for (const variant of VARIANTS.keys()) {
        for (const seed of SEEDS) {
          const game = door(difficulty, variant, seed);
          const won = playLikeAPerson(game, ENOUGH[difficulty] + 0.3, seed);
          expect(won, `${difficulty}/${variant}/${seed}`).toBe(true);
        }
      }
    }
  });

  it('con menos de 3 por segundo se pierde siempre', () => {
    for (const difficulty of DIFFICULTIES) {
      for (const variant of VARIANTS.keys()) {
        for (const seed of SEEDS) {
          for (const rate of [1, 2, 2.5, 2.95]) {
            for (const firstMs of [0, 300]) {
              const game = door(difficulty, variant, seed);
              playAt(game, rate, firstMs);
              expect(game.result, `${difficulty}/${variant}/${seed}/${rate}`).toMatchObject({
                success: false,
              });
            }
          }
        }
      }
    }
  });

  it('a más dificultad no vale el ritmo de la anterior', () => {
    for (const variant of VARIANTS.keys()) {
      for (const difficulty of [2, 3] as const) {
        const won = SEEDS.filter((seed) => {
          const game = door(difficulty, variant, seed);
          playAt(game, ENOUGH[difficulty] - 1.2);
          return game.result!.success;
        });
        expect(won.length, `${difficulty}/${variant}`).toBe(0);
      }
    }
  });

  it('al ritmo que basta se cierra en unos 3,5 s (1), 3,2 s (2) y 2,9 s (3)', () => {
    const expected = { 1: 3500, 2: 3200, 3: 2900 };
    for (const difficulty of DIFFICULTIES) {
      const mean = (variant: number) =>
        SEEDS.reduce(
          (sum, seed) => sum + playAt(door(difficulty, variant, seed), ENOUGH[difficulty]),
          0,
        ) / SEEDS.length;
      expect(Math.abs(mean(STEADY) - expected[difficulty])).toBeLessThan(300);
      // Las embestidas cuestan en conjunto lo mismo que el empuje constante.
      expect(Math.abs(mean(LUNGES) - mean(STEADY))).toBeLessThan(250);
    }
  });

  it('con más tempo va más deprisa, pero pide los mismos ritmos', () => {
    for (const difficulty of DIFFICULTIES) {
      for (const variant of VARIANTS.keys()) {
        for (const seed of SEEDS.slice(0, 20)) {
          const fast = door(difficulty, variant, seed, 1.3);
          const ms = playAt(fast, ENOUGH[difficulty], 200);
          expect(fast.result, `${difficulty}/${variant}/${seed}`).toMatchObject({ success: true });
          expect(ms).toBeLessThan(durationOf(difficulty, 1.3));
          const slow = door(difficulty, variant, seed, 1.3);
          playAt(slow, 2.9, 200);
          expect(slow.result).toMatchObject({ success: false });
        }
      }
    }
  });

  it('el empuje constante no avisa ni embiste', () => {
    const game = door(1, STEADY);
    const states = new Set<string>();
    while (!game.result) {
      states.add(game.mood);
      game.update(10);
    }
    expect([...states]).toEqual(['calm']);
  });

  it('cada embestida se anuncia unos 400 ms antes y empuja mucho más que la base', () => {
    for (const difficulty of DIFFICULTIES) {
      for (const seed of SEEDS.slice(0, 20)) {
        const game = door(difficulty, LUNGES, seed);
        const steady = door(difficulty, STEADY, seed);
        const history: { mood: string; speed: number }[] = [];
        game.update(0);
        while (!game.result) {
          game.press();
          const before = game.aperture;
          const { mood } = game;
          game.update(10);
          history.push({ mood, speed: (game.aperture - before) / 10 });
          // Se mantiene a la mitad para mirar varias sin que se cierre ni se abra.
          if (game.aperture < 0.45 || history.length > 250) break;
        }
        const calm = door(difficulty, LUNGES, seed);
        const timeline: string[] = [];
        const speeds: number[] = [];
        while (!calm.result) {
          const before = calm.aperture;
          timeline.push(calm.mood);
          calm.update(10);
          speeds.push(calm.aperture - before);
        }
        const first = timeline.indexOf('lunge');
        const warned = timeline.slice(0, first).filter((mood) => mood === 'warn').length * 10;
        expect(Math.abs(warned - WARN_MS)).toBeLessThanOrEqual(10);
        steady.update(10);
        const base = steady.aperture - 0.5;
        expect(speeds[0]!).toBeLessThan(base * 0.8);
        expect(speeds[first + 5]!).toBeGreaterThan(base * 1.8);
      }
    }
  });

  it('el momento de la embestida cambia con la semilla, y con la misma se repite', () => {
    const moment = (seed: string) => {
      const game = door(1, LUNGES, seed);
      while (game.mood !== 'lunge') game.update(5);
      return game.elapsedMs;
    };
    expect(moment('a')).toBe(moment('a'));
    expect(new Set(SEEDS.slice(0, 6).map(moment)).size).toBeGreaterThan(2);
  });

  it('un update grande da lo mismo que muchos pequeños', () => {
    for (const difficulty of DIFFICULTIES) {
      for (const variant of VARIANTS.keys()) {
        for (const seed of SEEDS.slice(0, 10)) {
          const one = door(difficulty, variant, seed);
          const many = door(difficulty, variant, seed);
          one.press();
          many.press();
          one.update(900);
          for (let i = 0; i < 90; i++) many.update(10);
          expect(many.aperture).toBeCloseTo(one.aperture, 9);
          expect(many.mood).toBe(one.mood);
          one.update(10_000);
          while (!many.result) many.update(7);
          expect(many.result).toEqual(one.result);
          expect(many.elapsedMs).toBeCloseTo(one.elapsedMs, 3);
        }
      }
    }
  });
});
