import { describe, expect, it } from 'vitest';
import { BOSS } from '../config';
import { createBoss, type BossEvents, type BossOptions } from './boss';
import { createEventBus } from './events';
import { RECIPES } from './recipes';
import { createRng } from './rng';

const RULES = { pieces: 4, durationMs: 40_000, biteEveryMs: 10_000, graceMs: 2_000, reward: 80 };

function setup(options: Partial<BossOptions> = {}) {
  const bus = createEventBus<BossEvents>();
  const boss = createBoss({
    bus,
    rng: createRng('jefe'),
    products: ['pan_rebanadas', 'barra', 'tarta'],
    rules: RULES,
    ...options,
  });
  const log: [keyof BossEvents, unknown][] = [];
  for (const name of ['pieceAdded', 'pieceEaten', 'bossEnded'] as const) {
    bus.on(name, (data) => log.push([name, data]));
  }
  const play = (success: boolean) => boss.resolveStep(boss.startStep()!.id, success);
  return { boss, log, play };
}

describe('el jefe: construir', () => {
  it('cada paso acertado añade un trozo, y con todos se acaba y paga entero', () => {
    const { boss, log, play } = setup();
    for (let i = 0; i < RULES.pieces; i++) play(true);
    expect(log.filter(([name]) => name === 'pieceAdded')).toHaveLength(4);
    expect(boss.result).toEqual({
      completed: true,
      pieces: 4,
      total: 4,
      eaten: 0,
      coins: 80,
      leftMs: 40_000,
    });
    expect(log.at(-1)).toEqual(['bossEnded', boss.result]);
    expect(boss.startStep()).toBeNull();
  });

  it('encadena productos enteros, paso a paso y sin repetir hasta que han salido todos', () => {
    const { boss } = setup({ rules: { ...RULES, pieces: 100 } });
    const products: string[] = [];
    for (let i = 0; i < 6; i++) {
      const steps = [];
      let product;
      do {
        const attempt = boss.startStep()!;
        product = attempt.product;
        steps.push(attempt.step);
        boss.resolveStep(attempt.id, true);
      } while (boss.stepIndex > 0);
      expect(steps).toEqual(RECIPES[product]);
      products.push(product);
    }
    expect(new Set(products.slice(0, 3)).size).toBe(3);
    expect(new Set(products.slice(3)).size).toBe(3);
  });

  it('un tique viejo o repetido no vale', () => {
    const { boss } = setup();
    const { id } = boss.startStep()!;
    expect(boss.startStep()).toBeNull();
    expect(boss.resolveStep(id + 1, true)).toBe(false);
    expect(boss.resolveStep(id, true)).toBe(true);
    expect(boss.resolveStep(id, true)).toBe(false);
    expect(boss.pieces).toBe(1);
  });
});

describe('el jefe: comerse lo construido', () => {
  it('pega un mordisco cada cierto tiempo', () => {
    const { boss, log, play } = setup();
    play(true);
    play(true);
    boss.advance(RULES.biteEveryMs - 1);
    expect(boss.pieces).toBe(2);
    boss.advance(1);
    expect(boss.pieces).toBe(1);
    expect(log.at(-1)).toEqual(['pieceEaten', { pieces: 1, reason: 'hunger' }]);
    boss.advance(RULES.biteEveryMs);
    expect(boss.pieces).toBe(0);
  });

  it('fallar le da otro mordisco, y hay que repetir el mismo paso', () => {
    const { boss, log, play } = setup();
    play(true);
    const failed = boss.startStep()!;
    boss.resolveStep(failed.id, false);
    expect(log.at(-1)).toEqual(['pieceEaten', { pieces: 0, reason: 'failure' }]);
    expect(boss.startStep()).toMatchObject({ product: failed.product, step: failed.step });
  });

  it('sin nada que comer, ni muerde ni avisa', () => {
    const { boss, log, play } = setup();
    play(false);
    boss.advance(RULES.biteEveryMs * 2);
    expect(boss.pieces).toBe(0);
    expect(log).toEqual([]);
  });

  it('nunca se come un trozo recién puesto: espera un momento', () => {
    const { boss, play } = setup();
    boss.advance(RULES.biteEveryMs - 100);
    play(true);
    boss.advance(RULES.graceMs - 1);
    expect(boss.pieces).toBe(1);
    boss.advance(1);
    expect(boss.pieces).toBe(0);
  });
});

describe('el jefe: el reloj', () => {
  it('al agotarse paga en proporción a los trozos que quedan', () => {
    const { boss, play } = setup({ rules: { ...RULES, biteEveryMs: 1_000_000 } });
    for (let i = 0; i < 3; i++) play(true);
    boss.advance(RULES.durationMs - 1);
    expect(boss.result).toBeNull();
    boss.advance(1);
    expect(boss.result).toMatchObject({ completed: false, pieces: 3, coins: 60, leftMs: 0 });
  });

  it('el paso que estaba en juego ya no vale', () => {
    const { boss } = setup();
    const { id } = boss.startStep()!;
    boss.advance(RULES.durationMs);
    expect(boss.attempt).toBeNull();
    expect(boss.resolveStep(id, true)).toBe(false);
    expect(boss.result).toMatchObject({ pieces: 0, coins: 0 });
  });

  it('un salto grande equivale a muchos fotogramas', () => {
    const run = (stepMs: number) => {
      const { boss, log, play } = setup();
      for (let i = 0; i < 3; i++) play(true);
      for (let ms = 0; ms < RULES.durationMs; ms += stepMs) boss.advance(stepMs);
      return { log, result: boss.result };
    };
    expect(run(RULES.durationMs)).toEqual(run(10));
  });

  it('la misma semilla pide lo mismo', () => {
    const first = () => setup().boss.startStep();
    expect(first()).toEqual(first());
  });

  it('con los valores del juego se puede perder y se puede ganar', () => {
    expect(BOSS.pieces).toBeGreaterThan(BOSS.durationMs / BOSS.biteEveryMs);
    expect(BOSS.graceMs).toBeLessThan(BOSS.biteEveryMs);
  });
});
