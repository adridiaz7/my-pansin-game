import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import type { Difficulty } from '../types';
import { nextMove } from './bot';
import {
  createDescent,
  ENTER_MS,
  LIVES,
  SCENE,
  WON_MS,
  type Descent,
  type Obstacle,
} from './logic';

const STEP_MS = 16;
const DURATION_MS = 30_000;
const LEVELS = [1, 2, 3] as const;
const make = (difficulty: Difficulty = 1, { variant = 0, seed = 'gancho', speed = 1 } = {}) =>
  createDescent({ difficulty, speed, variant, durationMs: DURATION_MS, rng: createRng(seed) });

function run(descent: Descent, ms: number, play: () => void = () => {}): void {
  for (let spent = 0; spent < ms && !descent.result; spent += STEP_MS) {
    play();
    descent.update(STEP_MS);
  }
}
const playing = (...args: Parameters<typeof make>) => {
  const descent = make(...args);
  run(descent, ENTER_MS + STEP_MS);
  return descent;
};
const bot = (descent: Descent) => () => {
  const { x, hold } = nextMove(descent);
  descent.aim(x);
  descent.hold(hold);
};
const first = <K extends Obstacle['kind']>(descent: Descent, kind: K) =>
  descent.obstacles.find((each) => each.kind === kind) as Extract<Obstacle, { kind: K }>;

describe('colgar y bajar', () => {
  it('no baja hasta que acaba la entrada, aunque ya se mantenga pulsado', () => {
    const descent = make();
    const { y } = descent;
    descent.hold(true);
    run(descent, ENTER_MS / 2);
    expect(descent.y).toBe(y);
    run(descent, ENTER_MS);
    expect(descent.y).toBeGreaterThan(y);
  });

  it('va hasta el dedo sin pasarse ni volver', () => {
    const descent = playing();
    const to = descent.x + 300;
    descent.aim(to);
    let before = descent.x;
    run(descent, 1_500, () => {
      expect(descent.x).toBeGreaterThanOrEqual(before);
      expect(descent.x).toBeLessThanOrEqual(to);
      before = descent.x;
    });
    expect(descent.x).toBeCloseTo(to, 0);
  });

  it('llega en medio segundo, más o menos', () => {
    const descent = playing();
    const from = descent.x;
    descent.aim(from + 300);
    run(descent, 600);
    expect(descent.x - from).toBeGreaterThan(285);
  });

  it('al soltar frena casi en el sitio', () => {
    const descent = playing();
    descent.hold(true);
    run(descent, 400);
    const { y } = descent;
    descent.hold(false);
    run(descent, 600);
    expect(descent.y - y).toBeLessThan(20);
  });

  it('no se sale de la pared, por lejos que esté el dedo', () => {
    const descent = playing();
    descent.aim(9_999);
    run(descent, 2_000);
    expect(descent.x).toBeLessThan(SCENE.width);
  });

  it('a más velocidad, baja más deprisa', () => {
    const [slow, fast] = [playing(1), playing(1, { speed: 1.2 })];
    for (const descent of [slow, fast]) {
      descent.hold(true);
      run(descent, 500);
    }
    expect(fast.y).toBeGreaterThan(slow.y);
  });
});

describe('chocar', () => {
  /** Baja por donde está la balda, lejos del hueco. */
  const crash = (descent: Descent) => {
    const { from, to } = first(descent, 'shelf');
    descent.aim(from > SCENE.width - to ? 0 : SCENE.width);
    run(descent, 1_000);
    descent.hold(true);
    while (descent.lives === LIVES && !descent.result) descent.update(STEP_MS);
  };

  it('darse con una balda quita una vida y lo aparta un poco, sin empujarlo de lado', () => {
    const descent = playing();
    crash(descent);
    const { x, y } = descent;
    expect(descent.lives).toBe(LIVES - 1);
    expect(descent.drain()).toContainEqual(expect.objectContaining({ kind: 'hit', by: 'shelf' }));
    descent.hold(false);
    run(descent, 1_500);
    expect(descent.x).toBeCloseTo(x, 0);
    expect(y - descent.y).toBeGreaterThan(20);
    expect(y - descent.y).toBeLessThan(60);
    expect(descent.lives).toBe(LIVES - 1);
  });

  it('a la tercera salta la alarma y se pierde', () => {
    const descent = playing();
    crash(descent);
    run(descent, 10_000);
    expect(descent.lives).toBe(0);
    expect(descent.cause).toBe('alarm');
    expect(descent.result).toMatchObject({ success: false, score: 0 });
  });

  it('el láser solo quema encendido, y avisa antes', () => {
    const descent = playing(2);
    const laser = first(descent, 'laser');
    const seen = new Set<string>();
    run(descent, 6_000, () => {
      const state = descent.laserState(laser);
      seen.add(state);
      expect(descent.touches(laser, { x: 500, y: laser.y })).toBe(state === 'on');
    });
    expect([...seen].sort()).toEqual(['off', 'on', 'warn']);
  });

  it('la paloma cruza, sale por un lado y vuelve por el otro', () => {
    const descent = playing(3);
    const pigeon = first(descent, 'pigeon');
    let turns = 0;
    let before = descent.pigeonX(pigeon);
    run(descent, 12_000, () => {
      const x = descent.pigeonX(pigeon);
      if (Math.sign(x - before) === -pigeon.direction) turns++;
      before = x;
    });
    expect(turns).toBeGreaterThan(0);
  });
});

describe('cada bocata', () => {
  it.each([
    [1, ['shelf']],
    [2, ['laser', 'shelf']],
    [3, ['laser', 'pigeon', 'shelf']],
  ] as const)('el %s trae su regla nueva y conserva las de antes', (level, kinds) => {
    const found = new Set(make(level).obstacles.map(({ kind }) => kind));
    expect([...found].sort()).toEqual(kinds);
  });

  it('la otra variante es el mismo camino, en espejo', () => {
    const [left, right] = [make(3), make(3, { variant: 1 })];
    expect(right.sandwich.x).toBe(SCENE.width - left.sandwich.x);
    const [a, b] = [first(left, 'shelf'), first(right, 'shelf')];
    expect([b.from, b.to]).toEqual([SCENE.width - a.to, SCENE.width - a.from]);
    expect(first(right, 'pigeon').direction).toBe(-first(left, 'pigeon').direction);
  });
});

describe('acabar', () => {
  it.each(LEVELS)('se llega al bocata con cualquier azar y ritmo (%s)', (level) => {
    for (const variant of [0, 1]) {
      for (const speed of [1, 1.2]) {
        for (let i = 0; i < 100; i++) {
          const descent = make(level, { variant, speed, seed: `azar-${i}` });
          run(descent, DURATION_MS, bot(descent));
          const label = `variante ${variant}, ritmo ${speed}, azar ${i}`;
          expect(descent.result, label).toMatchObject({ success: true });
          // Con dos palomas a la vez, al bot se le escapa algún roce.
          expect(descent.lives, label).toBeGreaterThanOrEqual(LIVES - 1);
        }
      }
    }
  });

  it('sin ningún golpe, la nota es la máxima', () => {
    const descent = make();
    run(descent, DURATION_MS, bot(descent));
    expect(descent.lives).toBe(LIVES);
    expect(descent.result!.score).toBe(100);
  });

  it('al cogerlo se ve el final entero antes de dar el resultado', () => {
    const descent = make();
    while (descent.phase !== 'won') {
      bot(descent)();
      descent.update(STEP_MS);
    }
    run(descent, WON_MS - 100);
    expect(descent.result).toBeUndefined();
    run(descent, 200);
    expect(descent.result).toMatchObject({ success: true });
  });

  it('sin tocar nada se acaba el tiempo y la monja se despierta', () => {
    const descent = make();
    run(descent, DURATION_MS + 100);
    expect(descent.cause).toBe('time');
    expect(descent.result).toEqual({ success: false, score: 0, timeLeftMs: 0 });
  });

  it('con el bocata ya en la boca, quedarse sin tiempo no lo estropea', () => {
    const descent = make();
    run(descent, DURATION_MS - 2_000, () => {
      // Espera arriba hasta que ya no cabe el final.
      if (descent.y < 200 && descent.leftMs > 11_000) return;
      bot(descent)();
    });
    expect(descent.phase).toBe('won');
    run(descent, 3_000);
    expect(descent.result).toMatchObject({ success: true, timeLeftMs: 0 });
  });
});
