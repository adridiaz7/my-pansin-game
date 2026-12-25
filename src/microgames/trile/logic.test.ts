import { describe, expect, test } from 'vitest';
import { createRng } from '../../core/rng';
import type { Difficulty } from '../types';
import { createShell, MIN_SWAP_MS, sequencesFor, SPACING, TOILET, VARIANTS } from './logic';

const AREA = { width: 928, height: 388 };
const RUSH_AREA = { width: 928, height: 348 };
const DIFFICULTIES = [1, 2, 3] as const;
/** Lo que dura de verdad cada nivel: sin prisa y en hora punta. */
const DURATIONS = { 1: [6000, 5000], 2: [6000, 5000], 3: [5400, 4500] } as const;
const SEEDS = Array.from({ length: 600 }, (_, i) => `semilla-${i}`);

const make = ({
  difficulty = 1 as Difficulty,
  variant = 0,
  durationMs = 6000,
  seed = 'a',
  area = AREA,
} = {}) => createShell({ difficulty, variant, durationMs, rng: createRng(seed), ...area });

type Shell = ReturnType<typeof make>;

/** Avanza hasta que los váteres se han parado. */
const stop = (shell: Shell) => {
  while (shell.phase === 'reveal' || shell.phase === 'shuffle') shell.update(10);
};

const tapToilet = (shell: Shell, toilet: number) => shell.tap(shell.pose(toilet));
const other = (shell: Shell) => (shell.pansin + 1) % 3;

describe('trile', () => {
  test('con la misma semilla hace los mismos cambios', () => {
    expect(make({ seed: 'x' }).swaps).toEqual(make({ seed: 'x' }).swaps);
    expect(make({ seed: 'x' }).pansin).toBe(make({ seed: 'x' }).pansin);
  });

  test('al pararse, cada váter está en un sitio distinto', () => {
    for (const seed of SEEDS.slice(0, 50)) {
      const shell = make({ seed });
      stop(shell);
      expect([0, 1, 2].map((id) => shell.slotOf(id)).sort()).toEqual([0, 1, 2]);
    }
  });

  test('el de Pansin se mueve al menos dos veces', () => {
    for (const seed of SEEDS) {
      const { swaps, pansin } = make({ seed });
      const moves = swaps.filter(({ jumper, slider }) => jumper === pansin || slider === pansin);
      expect(moves.length).toBeGreaterThanOrEqual(2);
    }
  });

  test('nunca se repite la misma pareja de sitios seguida', () => {
    for (const seed of SEEDS) {
      const pairs = make({ seed, difficulty: 3 }).swaps.map(({ slots }) => slots.join(''));
      pairs.slice(1).forEach((pair, i) => expect(pair).not.toBe(pairs[i]));
    }
  });

  test('desde cualquier sitio puede acabar en cualquiera, con amagos o sin ellos', () => {
    for (const start of [0, 1, 2]) {
      for (const count of [3, 4, 5]) {
        for (const feints of [0, 1, 2]) {
          for (const group of sequencesFor(start, count, feints)) {
            expect(group.length, `${start}/${count}/${feints}`).toBeGreaterThan(0);
          }
        }
      }
    }
  });

  test('elegir siempre el mismo sitio, o el del principio, gana cerca de 1 de cada 3', () => {
    for (const difficulty of DIFFICULTIES) {
      for (const durationMs of DURATIONS[difficulty]) {
        for (const variant of [0, 1]) {
          const wins = [0, 0, 0];
          let atStart = 0;
          for (const seed of SEEDS) {
            const shell = make({ difficulty, variant, durationMs, seed });
            const start = shell.slotOf(shell.pansin);
            stop(shell);
            const end = shell.slotOf(shell.pansin);
            wins[end]!++;
            if (end === start) atStart++;
          }
          for (const total of [...wins, atStart]) {
            expect(total / SEEDS.length).toBeGreaterThan(0.27);
            expect(total / SEEDS.length).toBeLessThan(0.4);
          }
        }
      }
    }
  });

  test('ningún cambio es más rápido de lo que la vista puede seguir, ni en hora punta', () => {
    for (const difficulty of DIFFICULTIES) {
      for (const durationMs of [...DURATIONS[difficulty], 3600]) {
        const shell = make({ difficulty, durationMs });
        expect(shell.swapMs).toBeGreaterThanOrEqual(MIN_SWAP_MS);
        expect(shell.swaps.length).toBeGreaterThanOrEqual(3);
        // Siempre queda tiempo de sobra para elegir.
        expect(durationMs - shell.stopMs).toBeGreaterThanOrEqual(1200);
      }
    }
  });

  test('más dificultad pide más cambios y más rápidos', () => {
    const [one, two, three] = DIFFICULTIES.map((difficulty) => make({ difficulty }));
    expect(two!.swaps.length).toBeGreaterThan(one!.swaps.length);
    expect(three!.swaps.length).toBeGreaterThan(two!.swaps.length);
    expect(three!.swapMs).toBeLessThan(one!.swapMs);
  });

  test('si no caben, hace menos cambios en vez de acelerarlos', () => {
    const calm = make({ difficulty: 3, durationMs: 5400 });
    const rushed = make({ difficulty: 3, durationMs: 4500 });
    expect(rushed.swaps.length).toBeLessThan(calm.swaps.length);
  });

  test('sin amago no salta nadie en su sitio; con amago, el que no cambia', () => {
    expect(make({ variant: 0 }).swaps.every(({ feint }) => feint === undefined)).toBe(true);
    for (const seed of SEEDS.slice(0, 100)) {
      for (const difficulty of DIFFICULTIES) {
        const shell = make({ seed, difficulty, variant: 1 });
        const feints = shell.swaps.filter(({ feint }) => feint !== undefined);
        expect(feints).toHaveLength(VARIANTS[1].feints[difficulty]);
        for (const { feint, jumper, slider, slots } of feints) {
          expect([jumper, slider]).not.toContain(feint);
          // Solo entre vecinos: un salto de punta a punta chocaría con el del centro.
          expect(slots[1] - slots[0]).toBe(1);
        }
      }
    }
  });

  test('el amago salta y cae donde estaba', () => {
    const shell = make({ variant: 1 });
    const index = shell.swaps.findIndex(({ feint }) => feint !== undefined);
    const { feint } = shell.swaps[index]!;
    shell.update(shell.revealMs + index * shell.swapMs);
    const before = shell.pose(feint!).x;
    shell.update(shell.swapMs * 0.4);
    expect(shell.pose(feint!).x).toBe(before);
    expect(shell.pose(feint!).lift).toBeGreaterThan(TOILET.height / 2);
    shell.update(shell.swapMs * 0.55);
    expect(shell.pose(feint!)).toMatchObject({ x: before, lift: 0 });
  });

  test('pasa por mirar, cambiar y elegir', () => {
    const shell = make();
    expect(shell.phase).toBe('reveal');
    expect(shell.lidOpen).toBe(1);
    shell.update(shell.revealMs);
    expect(shell.phase).toBe('shuffle');
    expect(shell.lidOpen).toBe(0);
    stop(shell);
    expect(shell.phase).toBe('choose');
  });

  test('cuenta un aterrizaje por cambio', () => {
    const shell = make();
    expect(shell.landed).toBe(0);
    stop(shell);
    expect(shell.landed).toBe(shell.swaps.length);
  });

  test('tocar antes de que paren no hace nada', () => {
    const shell = make();
    tapToilet(shell, shell.pansin);
    shell.update(shell.revealMs + 100);
    tapToilet(shell, other(shell));
    expect(shell.result).toBeUndefined();
    expect(shell.choice).toBeUndefined();
  });

  test('tocar el de Pansin gana, y antes da más puntos', () => {
    const [fast, slow] = [make(), make()];
    stop(fast);
    stop(slow);
    slow.update(1000);
    tapToilet(fast, fast.pansin);
    tapToilet(slow, slow.pansin);
    expect(fast.result).toMatchObject({ success: true });
    expect(fast.choice).toBe(fast.pansin);
    expect(fast.result!.score).toBeGreaterThan(slow.result!.score);
    expect(slow.result!.score).toBeGreaterThanOrEqual(50);
  });

  test('tocar otro váter pierde', () => {
    const shell = make();
    stop(shell);
    tapToilet(shell, other(shell));
    expect(shell.result).toMatchObject({ success: false, score: 0 });
    expect(shell.choice).toBe(other(shell));
  });

  test('tocar fuera de los váteres no hace nada', () => {
    const shell = make();
    stop(shell);
    shell.tap({ x: 20, y: AREA.height / 2 });
    shell.tap({ x: AREA.width / 2, y: 5 });
    expect(shell.result).toBeUndefined();
  });

  test('cada columna llega hasta la de al lado, con holgura para el temblor', () => {
    const shell = make();
    stop(shell);
    const pose = shell.pose(shell.pansin);
    shell.tap({ x: pose.x + SPACING / 2 - 2, y: pose.y - TOILET.height / 2 - 10 });
    expect(shell.result).toMatchObject({ success: true });
  });

  test('sin tocar se pierde al acabar el tiempo', () => {
    const shell = make();
    shell.update(5999);
    expect(shell.result).toBeUndefined();
    shell.update(1);
    expect(shell.result).toEqual({ success: false, score: 0, timeLeftMs: 0 });
    expect(shell.choice).toBeUndefined();
  });

  test('se resuelve una sola vez', () => {
    const shell = make();
    stop(shell);
    tapToilet(shell, other(shell));
    const first = shell.result;
    tapToilet(shell, shell.pansin);
    shell.update(9000);
    expect(shell.result).toBe(first);
  });

  test('cabe en la zona también en hora punta, saltando y agachándose', () => {
    for (const area of [AREA, RUSH_AREA]) {
      const shell = make({ area, difficulty: 3, variant: 1, durationMs: 5400 });
      while (!shell.result) {
        for (const id of [0, 1, 2]) {
          const { x, y } = shell.pose(id);
          expect(x - TOILET.width / 2).toBeGreaterThan(0);
          expect(x + TOILET.width / 2).toBeLessThan(area.width);
          expect(y - TOILET.height / 2).toBeGreaterThan(0);
          expect(y + TOILET.height / 2).toBeLessThan(area.height);
        }
        shell.update(20);
      }
    }
  });

  test('el que salta nunca atraviesa a otro', () => {
    for (const seed of SEEDS.slice(0, 40)) {
      const shell = make({ seed, difficulty: 3, variant: 1 });
      shell.update(shell.revealMs);
      while (shell.phase !== 'choose') {
        const { jumper } =
          shell.swaps[Math.floor((shell.elapsedMs - shell.revealMs) / shell.swapMs)]!;
        const a = shell.pose(jumper);
        for (const id of [0, 1, 2].filter((id) => id !== jumper)) {
          const b = shell.pose(id);
          const apart =
            Math.abs(a.x - b.x) >= TOILET.width * 0.9 || Math.abs(a.y - b.y) >= TOILET.height;
          expect(apart, `${seed} ${shell.elapsedMs}`).toBe(true);
        }
        shell.update(10);
      }
    }
  });
});
