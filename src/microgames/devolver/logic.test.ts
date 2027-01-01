import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import type { Difficulty } from '../types';
import { createVolley, LEVELS, LIVES, placeOf, progressOf, type Volley } from './logic';

const STEP_MS = 16;
const make = (difficulty: Difficulty = 1, variant = 1, seed = 'tropa') =>
  createVolley({ difficulty, speed: 1, variant, durationMs: 30_000, rng: createRng(seed) });

function until(volley: Volley, done: () => boolean, play: () => void = () => {}): number {
  let steps = 0;
  for (; steps < 3_000 && !done() && !volley.result; steps++) {
    play();
    volley.update(STEP_MS);
  }
  return steps * STEP_MS;
}
/** Le da a todo lo que ya se ha acercado. */
const swat = (volley: Volley) => () => {
  const shot = volley.shots.find((each) => !each.returned && progressOf(each) > 0.4);
  if (shot) volley.press(placeOf(shot));
};

describe('devolver los tiros', () => {
  it.each([1, 2, 3] as const)('devolviéndolos todos se gana sin perder vidas (%s)', (level) => {
    const volley = make(level);
    until(volley, () => false, swat(volley));
    expect(volley.returned).toBe(LEVELS[level].goal);
    expect(volley.lives).toBe(LIVES);
    expect(volley.result).toMatchObject({ success: true, score: 100 });
  });

  it.each([1, 2, 3] as const)('sin tocar nada, tres tiros y se pierde (%s)', (level) => {
    const volley = make(level);
    until(volley, () => false);
    expect(volley.lives).toBe(0);
    expect(volley.result).toMatchObject({ success: false, score: 0 });
  });

  it('dar al aire no devuelve nada ni castiga', () => {
    const volley = make();
    until(volley, () => volley.shots.some((shot) => progressOf(shot) > 0.5));
    const { x, y } = placeOf(volley.shots[0]!);
    volley.press({ x: x > 540 ? x - 400 : x + 400, y });
    expect(volley.shots[0]!.returned).toBe(false);
    expect(volley.lives).toBe(LIVES);
  });

  it('el devuelto le da a quien lo disparó, y mareado no dispara', () => {
    const volley = make(2);
    until(volley, () => volley.returned === 1, swat(volley));
    const dazed = volley.soldiers.findIndex(({ dazedMs }) => dazedMs > 0);
    expect(volley.drain()).toContainEqual(
      expect.objectContaining({ kind: 'clang', soldier: dazed }),
    );
    until(volley, () => volley.soldiers[dazed]!.dazedMs === 0);
    expect(volley.drain()).not.toContainEqual({ kind: 'fire', soldier: dazed });
  });

  it('en la lección todo se para hasta que se le da', () => {
    const volley = make(1, 0);
    until(volley, () => volley.lesson !== undefined);
    const before = placeOf(volley.lesson!);
    for (let i = 0; i < 60; i++) volley.update(STEP_MS);
    expect(placeOf(volley.lesson!)).toEqual(before);
    expect(volley.stepMs).toBe(0);
    volley.press(before);
    expect(volley.lesson).toBeUndefined();
    until(volley, () => volley.returned === 1);
    expect(volley.returned).toBe(1);
  });

  it('la lección no espera para siempre', () => {
    const volley = make(1, 0);
    until(volley, () => volley.lesson !== undefined);
    expect(until(volley, () => volley.lesson === undefined)).toBeLessThanOrEqual(5_016);
  });

  it('el sargento dispara algunos que se desvían solos, sin hacer daño', () => {
    const dodges = ['a', 'b', 'c'].flatMap((seed) => {
      const volley = make(3, 1, seed);
      // Se esperan al final: así da tiempo a que se desvíen.
      until(
        volley,
        () => false,
        () => {
          const late = volley.shots.find((each) => !each.returned && progressOf(each) > 0.8);
          if (late) volley.press(placeOf(late));
        },
      );
      expect(volley.lives).toBe(LIVES);
      return volley.drain().filter(({ kind }) => kind === 'dodge');
    });
    expect(dodges.length).toBeGreaterThan(0);
  });
});
