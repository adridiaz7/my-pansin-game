import { describe, expect, it } from 'vitest';
import { MICROGAME } from '../../config';
import { createRng } from '../../core/rng';
import type { Difficulty } from '../types';
import {
  BASE_DURATION_MS,
  createDodge,
  createPilot,
  FACE,
  LEVELS,
  MARK_SPEED,
  VARIANTS,
  type Dodge,
  type DodgeOptions,
} from './logic';

const FRAME = 1000 / 60;
const DIFFICULTIES: readonly Difficulty[] = [1, 2, 3];
const VARIANT_IDS = VARIANTS.map((_, i) => i);
const durationOf = (difficulty: Difficulty) =>
  BASE_DURATION_MS * MICROGAME.durationByDifficulty[difficulty];

function make(options: Partial<DodgeOptions> & { seed?: string } = {}): Dodge {
  const difficulty = options.difficulty ?? 1;
  return createDodge({
    difficulty,
    variant: 0,
    durationMs: durationOf(difficulty),
    rng: createRng(options.seed ?? 'prueba'),
    width: 928,
    height: 388,
    ...options,
  });
}

/** Avanza hasta que se cumpla la condición o haya resultado. */
function until(dodge: Dodge, done: () => boolean, each?: () => void): void {
  for (let i = 0; i < 2000 && !done() && !dodge.result; i++) {
    each?.();
    dodge.update(FRAME);
  }
}
const run = (dodge: Dodge, each?: () => void) => {
  until(dodge, () => false, each);
  return dodge;
};
const wait = (dodge: Dodge, ms: number) => {
  for (let t = 0; t < ms; t += FRAME) dodge.update(FRAME);
};
/** El piloto, moviendo el puntero en cada fotograma. */
function autoplay(dodge: Dodge, reactionFrames = 0): () => void {
  const pilot = createPilot(dodge, { reactionFrames });
  return () => {
    const x = pilot();
    if (x !== undefined) dodge.point(1, x);
  };
}
/** Aparta la cara al lado con más sitio. */
const flee = (dodge: Dodge) =>
  dodge.point(1, dodge.aimX > dodge.width / 2 ? dodge.aimX - 230 : dodge.aimX + 230);

describe('la cara', () => {
  it('sigue al puntero sin pasar de su velocidad máxima', () => {
    const dodge = make();
    dodge.point(1, 900);
    wait(dodge, 100);
    expect(dodge.faceX - 464).toBeGreaterThan(0);
    expect(dodge.faceX - 464).toBeLessThanOrEqual(FACE.speed * 0.11);
  });

  it('no sale de los bordes', () => {
    const dodge = make();
    dodge.point(1, -500);
    wait(dodge, 1000);
    expect(dodge.faceX).toBe(FACE.margin);
  });

  it('con las flechas va hacia ese lado mientras se mantienen, y al soltar se queda ahí', () => {
    const dodge = make();
    dodge.steer(-1);
    wait(dodge, 200);
    const x = dodge.faceX;
    expect(x).toBeLessThan(464 - FACE.speed * 0.18);
    dodge.steer(0);
    wait(dodge, 200);
    expect(dodge.faceX).toBeCloseTo(x, 0);
    dodge.steer(1);
    wait(dodge, 100);
    expect(dodge.faceX).toBeGreaterThan(x);
  });

  it('con una flecha pulsada, que el ratón tiemble no molesta; al soltarla, vuelve a mandar', () => {
    const dodge = make();
    dodge.steer(1);
    dodge.point(1, 100);
    wait(dodge, 100);
    expect(dodge.faceX).toBeGreaterThan(464);
    dodge.steer(0);
    dodge.point(1, 300);
    wait(dodge, 700);
    expect(dodge.faceX).toBeCloseTo(300, 0);
  });

  it('con un dedo puesto, manda ese dedo hasta que se levanta', () => {
    const dodge = make();
    dodge.press(1, 600);
    dodge.press(2, 100);
    dodge.point(2, 100);
    wait(dodge, 600);
    expect(dodge.faceX).toBeCloseTo(600, 0);
    dodge.release(1);
    dodge.point(2, 500);
    wait(dodge, 400);
    expect(dodge.faceX).toBeCloseTo(500, 0);
  });
});

describe('las tartas', () => {
  it('sin tocar nada, la primera te da en toda la cara', () => {
    for (const difficulty of DIFFICULTIES) {
      const dodge = run(make({ difficulty }));
      expect(dodge.result).toMatchObject({ success: false, score: 0 });
      expect(dodge.thrown).toBe(1);
      expect(dodge.splatted).toBe(true);
    }
  });

  it('la marca te sigue mientras el payaso apunta, y al lanzar ya no se mueve nada', () => {
    const dodge = make();
    until(dodge, () => dodge.phase === 'warn');
    dodge.point(1, 320);
    until(dodge, () => dodge.phase === 'flight');
    expect(dodge.locked).toBe(true);
    expect(dodge.aimX).toBeCloseTo(320, 0);
    const aim = dodge.aimX;
    dodge.point(1, 700);
    until(
      dodge,
      () => dodge.phase !== 'flight',
      () => expect([dodge.aimX, dodge.markX]).toEqual([aim, aim]),
    );
    expect(dodge.splatted).toBe(false);
  });

  it('la marca va hacia ti deslizándose, sin aparecer de golpe', () => {
    const dodge = make({ difficulty: 2 });
    until(dodge, () => dodge.locked);
    flee(dodge);
    let last = dodge.markX;
    until(
      dodge,
      () => dodge.thrown === 2,
      () => {
        expect(Math.abs(dodge.markX - last)).toBeLessThanOrEqual((MARK_SPEED * FRAME) / 1000 + 11);
        last = dodge.markX;
      },
    );
    expect(dodge.aimX).toBeCloseTo(dodge.faceX, 0);
  });

  it('si te apartas cuando se fija, pasa de largo', () => {
    const dodge = make();
    until(dodge, () => dodge.locked);
    flee(dodge);
    until(dodge, () => dodge.phase !== 'flight');
    expect(dodge.splatted).toBe(false);
    expect(dodge.result).toBeUndefined();
    expect(dodge.dodged).toBe(1);
  });

  it('apartarse antes de tiempo no sirve: te sigue', () => {
    const dodge = make();
    until(dodge, () => dodge.phase === 'warn');
    dodge.point(1, 200);
    run(dodge);
    expect(dodge.result?.success).toBe(false);
  });

  it('por mucho que te muevas, la cara responde siempre igual', () => {
    const dodge = make();
    let ms = 0;
    until(
      dodge,
      () => ms > 1400,
      () => dodge.point(1, Math.floor((ms += FRAME) / 150) % 2 ? 100 : 828),
    );
    const from = dodge.faceX;
    dodge.point(1, from > 464 ? 0 : 928);
    wait(dodge, 100);
    expect(Math.abs(dodge.faceX - from)).toBeGreaterThan(FACE.speed * 0.09);
  });

  it('cada dificultad aprieta más', () => {
    for (const key of ['warnMs', 'flightMs', 'loopMs', 'backMs'] as const) {
      expect(LEVELS[2][key]).toBeLessThan(LEVELS[1][key]);
      expect(LEVELS[3][key]).toBeLessThan(LEVELS[2][key]);
    }
    expect(LEVELS[2].pies).toBeGreaterThan(LEVELS[1].pies);
    expect(LEVELS[3].hit).toBeGreaterThan(LEVELS[2].hit);
    expect(LEVELS[2].hit).toBeGreaterThan(LEVELS[1].hit);
  });
});

describe('la de vuelta', () => {
  /** Esquiva todo hasta que la última está dando la vuelta. */
  const toLoop = (variant: number) => {
    const dodge = make({ variant });
    let fled = 0;
    until(
      dodge,
      () => dodge.phase === 'loop',
      () => {
        if (dodge.phase === 'flight' && dodge.locked && dodge.thrown > fled) {
          fled = dodge.thrown;
          flee(dodge);
        }
      },
    );
    return dodge;
  };

  it('en las dos variantes, la última pasa, da la vuelta y apunta adonde estás ahora', () => {
    for (const variant of VARIANT_IDS) {
      const dodge = toLoop(variant);
      expect(dodge.thrown).toBe(dodge.pies);
      expect(dodge.dodged).toBe(dodge.pies - 1);
      const before = dodge.aimX;
      until(dodge, () => dodge.phase === 'back');
      expect(dodge.locked).toBe(true);
      expect(Math.abs(dodge.aimX - dodge.faceX)).toBeLessThan(1);
      expect(Math.abs(dodge.aimX - before)).toBeGreaterThan(100);
    }
  });

  it('gira en un punto fijo, te muevas o no', () => {
    const dodge = toLoop(0);
    const turn = dodge.turnX;
    dodge.point(1, 100);
    until(
      dodge,
      () => dodge.phase === 'revenge',
      () => expect(dodge.turnX).toBe(turn),
    );
  });

  it('si no te apartas de la vuelta, pierdes', () => {
    const dodge = run(toLoop(0));
    expect(dodge.result?.success).toBe(false);
    expect(dodge.splatted).toBe(true);
  });

  it('si la esquivas, se la come el payaso y ganas', () => {
    const dodge = toLoop(0);
    until(dodge, () => dodge.locked);
    flee(dodge);
    until(dodge, () => dodge.phase === 'revenge');
    expect(dodge.result).toBeUndefined();
    run(dodge);
    expect(dodge.phase).toBe('done');
    expect(dodge.result?.success).toBe(true);
    expect(dodge.result!.score).toBeGreaterThanOrEqual(50);
    expect(dodge.result!.score).toBeLessThanOrEqual(100);
    const result = dodge.result;
    wait(dodge, 500);
    expect(dodge.result).toBe(result);
  });
});

describe('el amago', () => {
  it('solo en la variante 1, una vez, sin lanzar nada ni hacer daño', () => {
    for (const variant of VARIANT_IDS) {
      const dodge = make({ variant });
      let feints = 0;
      let last = '';
      const pilot = autoplay(dodge);
      run(dodge, () => {
        if (dodge.phase === 'feint' && last !== 'feint') feints++;
        last = dodge.phase;
        pilot();
      });
      expect(feints).toBe(variant);
      expect(dodge.result?.success).toBe(true);
    }
  });
});

describe('justicia y trampas', () => {
  const seeds = Array.from({ length: 12 }, (_, i) => `s${i}`);

  it('mirando y tardando 0,4 s se gana siempre, también en hora punta y deprisa', () => {
    for (const difficulty of DIFFICULTIES)
      for (const variant of VARIANT_IDS)
        for (const height of [388, 348])
          for (const speed of [1, 1.2])
            for (const seed of seeds) {
              const durationMs = durationOf(difficulty) / speed;
              const dodge = make({ difficulty, variant, height, durationMs, seed });
              run(dodge, autoplay(dodge, 24));
              expect(dodge.result, `${difficulty}/${variant}/${speed}/${seed}`).toMatchObject({
                success: true,
              });
              expect(dodge.result!.timeLeftMs).toBeGreaterThanOrEqual(0);
            }
  });

  it('el piloto del bot gana en todas las combinaciones', () => {
    for (const difficulty of DIFFICULTIES)
      for (const variant of VARIANT_IDS)
        for (const seed of seeds) {
          const dodge = make({ difficulty, variant, seed });
          run(dodge, autoplay(dodge));
          expect(dodge.result?.success).toBe(true);
        }
  });

  it('misma semilla y mismas órdenes, misma partida', () => {
    const play = () => {
      const dodge = make({ variant: 1, seed: 'igual' });
      return run(dodge, autoplay(dodge)).result;
    };
    expect(play()).toEqual(play());
  });

  /** Gana sin mirar: cada estrategia mueve el puntero solo según el reloj. */
  function winRate(target: (ms: number) => number, difficulties = DIFFICULTIES): number {
    let wins = 0;
    let games = 0;
    for (const difficulty of difficulties)
      for (const variant of VARIANT_IDS)
        for (const seed of seeds) {
          const dodge = make({ difficulty, variant, seed });
          let ms = 0;
          run(dodge, () => {
            dodge.point(1, target(ms));
            ms += FRAME;
          });
          games++;
          if (dodge.result!.success) wins++;
        }
    return wins / games;
  }

  it('pegado a una esquina o quieto no se gana nunca', () => {
    for (const x of [0, 200, 464, 700, 928]) expect(winRate(() => x)).toBe(0);
  });

  // Por dificultad: mezclarlas escondía ritmos que en una ganaban siempre.
  it.each(DIFFICULTIES)(
    'meneando de lado a lado sin mirar se gana pocas veces (%i)',
    (difficulty) => {
      const rates: number[] = [];
      for (const period of [200, 350, 500, 700, 900, 1100, 1300, 1600, 2000, 2400, 3000, 4000])
        for (const amplitude of [60, 130, 200, 300, 500])
          for (const phase of [0, 0.25, 0.5, 0.75]) {
            const triangle = (ms: number) => 1 - 4 * Math.abs(((ms / period + phase) % 1) - 0.5);
            const sine = (ms: number) => Math.sin((ms / period + phase) * Math.PI * 2);
            // Cuadrada: tocar a un lado y a otro.
            const square = (ms: number) => Math.sign(sine(ms)) || 1;
            for (const wave of [triangle, sine, square]) {
              rates.push(winRate((ms) => 464 + amplitude * wave(ms), [difficulty]));
            }
          }
      const mean = rates.reduce((a, b) => a + b, 0) / rates.length;
      const worst = Math.max(...rates);
      console.log(`vaivén ${difficulty}: media ${mean.toFixed(3)}, peor ${worst.toFixed(2)}`);
      // Un vaivén amplio y con el ritmo justo gana: se probó a apuntar por delante y por detrás de la cara, y
      // no lo evita. Lo que se vigila es que, de media, menearse no salga a cuenta.
      expect(mean).toBeLessThan(0.4);
    },
  );
});
