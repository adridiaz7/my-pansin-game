import { describe, expect, it } from 'vitest';
import { createBoss, type BossEvents } from '../../core/boss';
import { createEventBus } from '../../core/events';
import { createRng } from '../../core/rng';
import type { StepRequest } from '../shop/orderRunner';
import { createBossRunner } from './bossRunner';

const rules = { pieces: 4, durationMs: 40_000, biteEveryMs: 10_000, graceMs: 2_000, reward: 80 };

function setup() {
  const bus = createEventBus<BossEvents>();
  const boss = createBoss({ bus, rng: createRng('j'), products: ['barra'], rules });
  const launched: StepRequest[] = [];
  const launcher = {
    busy: false,
    aborted: 0,
    launch(request: StepRequest) {
      launched.push(request);
      launcher.busy = true;
    },
    abort() {
      launcher.aborted++;
      launcher.busy = false;
    },
  };
  const runner = createBossRunner({ boss, launcher });
  const finish = (success: boolean) => {
    const outcome = launched.at(-1)!.settle(success);
    launcher.busy = false;
    runner.tick(16);
    return outcome;
  };
  return { boss, runner, launcher, launched, finish };
}

describe('la pelea con el jefe', () => {
  it('empieza sola y encadena un producto tras otro sin tocar nada', () => {
    const t = setup();
    t.runner.tick(16);
    expect([t.finish(true), t.finish(true), t.finish(true)]).toEqual(['next', 'next', 'next']);
    expect(t.launched.map(({ attempt, kind }) => [attempt.step, kind])).toEqual([
      ['amasar', 'first'],
      ['hornear', 'next'],
      ['amasar', 'first'],
      ['hornear', 'next'],
    ]);
  });

  it('al fallar repite el paso', () => {
    const t = setup();
    t.runner.tick(16);
    expect(t.finish(false)).toBe('retry');
    expect(t.launched[1]).toMatchObject({ kind: 'retry', attempt: { step: 'amasar' } });
  });

  it('el último trozo se celebra y no lanza nada más', () => {
    const t = setup();
    t.runner.tick(16);
    for (let i = 0; i < 3; i++) t.finish(true);
    expect(t.finish(true)).toBe('done');
    expect(t.boss.result).toMatchObject({ completed: true });
    expect(t.launched).toHaveLength(4);
  });

  it('si se acaba el tiempo, corta el microjuego y su resultado ya no cuenta', () => {
    const t = setup();
    t.runner.tick(16);
    t.runner.tick(rules.durationMs);
    expect(t.launcher.aborted).toBe(1);
    expect(t.launched[0]!.settle(true)).toBeUndefined();
    expect(t.boss.result).toMatchObject({ completed: false, pieces: 0 });
    t.runner.tick(16);
    expect(t.launched).toHaveLength(1);
  });
});
