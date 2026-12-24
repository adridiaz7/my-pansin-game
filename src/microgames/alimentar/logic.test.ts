import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import type { Difficulty } from '../types';
import { aimAt, createSling, PULL, VARIANTS, type Sling } from './logic';

const STEP = 10;
const DIFFICULTIES = [1, 2, 3] as const;
/** Zonas sin botón: normal y hora punta. */
const AREAS = [
  { width: 928, height: 388 },
  { width: 928, height: 348 },
];

interface Options {
  difficulty?: Difficulty;
  variant?: number;
  seed?: string;
  durationMs?: number;
  height?: number;
}

const sling = (options: Options = {}) =>
  createSling({
    difficulty: options.difficulty ?? 1,
    variant: options.variant ?? 0,
    durationMs: options.durationMs ?? 60_000,
    rng: createRng(options.seed ?? 'a'),
    width: 928,
    height: options.height ?? 388,
  });

function advance(game: Sling, ms: number): void {
  for (let t = 0; t < ms; t += STEP) game.update(STEP);
}

function advanceUntil(game: Sling, done: () => boolean): void {
  for (let t = 0; !done(); t += STEP) {
    if (t > 120_000) throw new Error('No llega nunca');
    game.update(STEP);
  }
}

/** Arrastra desde un punto cualquiera y suelta. `pull` apunta hacia donde sale: el arrastre es el contrario. */
function shoot(game: Sling, pull: { x: number; y: number }, cancelled = false): void {
  game.press(1, 100, 100);
  game.drag(1, 100 - pull.x, 100 - pull.y);
  game.release(1, cancelled);
}

const FLIGHT_MS = 600;
/** Tiro que llega a la altura que tendrá la boca, más un desvío. */
const perfect = (game: Sling, off = 0) =>
  aimAt(
    game.anchor,
    { x: game.mouthX, y: game.mouthYAt(game.elapsedMs + FLIGHT_MS) + off },
    FLIGHT_MS / 1000,
  );

/** Espera a tener croissant y a que la boca vaya a estar abierta (o cerrada) al llegar. */
function waitFor(game: Sling, open = true): void {
  advanceUntil(
    game,
    () => game.loaded !== null && game.mouthOpenAt(game.elapsedMs + FLIGHT_MS) === open,
  );
}

/** Dispara bien a la boca abierta y espera a que llegue. */
function feed(game: Sling): void {
  waitFor(game);
  const shots = game.shots.length;
  shoot(game, perfect(game));
  expect(game.shots.length).toBe(shots + 1);
  advance(game, FLIGHT_MS + 20);
}

const lastOutcome = (game: Sling) => game.shots.at(-1)!.outcome;

describe('¡Alimenta! · el tirachinas', () => {
  it('un tirón corto no dispara', () => {
    const game = sling();
    shoot(game, { x: PULL.min - 1, y: 0 });
    expect(game.shots).toHaveLength(0);
    expect(game.loaded).toBe('good');
  });

  it('un gesto cancelado no dispara', () => {
    const game = sling();
    shoot(game, { x: 80, y: -60 }, true);
    expect(game.shots).toHaveLength(0);
    expect(game.aim).toBeNull();
  });

  it('el tirón se limita al máximo', () => {
    const game = sling();
    game.press(1, 400, 100);
    game.drag(1, 100, 100);
    expect(Math.hypot(game.aim!.x, game.aim!.y)).toBeCloseTo(PULL.max);
  });

  it('sale en dirección contraria al arrastre, empiece donde empiece', () => {
    const game = sling();
    game.press(1, 700, 50);
    game.drag(1, 640, 90);
    game.release(1);
    const { velocity } = game.shots[0]!;
    expect(velocity.x).toBeGreaterThan(0);
    expect(velocity.y).toBeLessThan(0);
  });

  it('solo manda el primer dedo', () => {
    const game = sling();
    game.press(1, 300, 200);
    game.press(2, 300, 200);
    game.drag(2, 100, 200);
    game.release(2);
    expect(game.shots).toHaveLength(0);
    game.drag(1, 220, 260);
    game.release(1);
    expect(game.shots).toHaveLength(1);
  });

  it('no hay otro croissant hasta que el anterior llega', () => {
    const game = sling();
    shoot(game, perfect(game));
    expect(game.loaded).toBeNull();
    shoot(game, perfect(game));
    expect(game.shots).toHaveLength(1);
    advance(game, 1500);
    expect(game.loaded).toBe('good');
  });
});

describe('¡Alimenta! · la boca', () => {
  it('abierta y a su altura, se lo come', () => {
    const game = sling({ difficulty: 2 });
    feed(game);
    expect(lastOutcome(game)).toBe('eaten');
    expect(game.hits).toBe(1);
  });

  it('cerrada, rebota en los dientes', () => {
    const game = sling({ difficulty: 2 });
    waitFor(game, false);
    shoot(game, perfect(game));
    advance(game, FLIGHT_MS + 20);
    expect(lastOutcome(game)).toBe('teeth');
    expect(game.hits).toBe(0);
  });

  it('por encima o por debajo de la boca no entra', () => {
    for (const off of [-80, 80]) {
      const game = sling();
      waitFor(game);
      shoot(game, perfect(game, off));
      advance(game, FLIGHT_MS + 20);
      expect(lastOutcome(game)).not.toBe('eaten');
      expect(game.hits).toBe(0);
    }
  });

  it('un tiro flojo acaba en el suelo y uno alto pasa por encima', () => {
    const weak = sling();
    shoot(weak, { x: 30, y: 0 });
    advance(weak, 1500);
    expect(lastOutcome(weak)).toBe('floor');

    const high = sling();
    shoot(high, { x: 64, y: -102 });
    advance(high, 2000);
    expect(lastOutcome(high)).toBe('over');
  });

  it('en la dificultad 1 está abierta casi todo el rato, y menos en las siguientes', () => {
    const open = (difficulty: Difficulty) => {
      const game = sling({ difficulty });
      let ms = 0;
      for (let t = 0; t < 60_000; t += STEP) if (game.mouthOpenAt(t)) ms += STEP;
      return ms / 60_000;
    };
    expect(open(1)).toBeGreaterThan(0.8);
    expect(open(2)).toBeLessThan(0.6);
    expect(open(3)).toBeLessThan(open(2));
  });

  it('a más dificultad, boca más pequeña, y en la 3 la cabeza sube y baja', () => {
    expect(sling({ difficulty: 2 }).mouthHalf).toBeLessThan(sling().mouthHalf);
    expect(sling({ difficulty: 3 }).mouthHalf).toBeLessThan(sling({ difficulty: 2 }).mouthHalf);
    const heights = (difficulty: Difficulty) => {
      const game = sling({ difficulty });
      return new Set([0, 300, 600, 900].map((t) => Math.round(game.mouthYAt(t)))).size;
    };
    expect(heights(2)).toBe(1);
    expect(heights(3)).toBeGreaterThan(1);
  });
});

describe('¡Alimenta! · ganar y perder', () => {
  it('dos dentro ganan, y sobra tiempo', () => {
    const game = sling({ durationMs: 7000 });
    feed(game);
    expect(game.result).toBeUndefined();
    feed(game);
    expect(game.result).toMatchObject({ success: true, score: 100 });
    expect(game.result!.timeLeftMs).toBeGreaterThan(0);
  });

  it('fallar tiros resta puntos pero no impide ganar', () => {
    const game = sling();
    shoot(game, { x: 30, y: 0 });
    advance(game, 1500);
    feed(game);
    feed(game);
    expect(game.result).toMatchObject({ success: true });
    expect(game.result!.score).toBeLessThan(100);
  });

  it('solo se pierde al agotarse el tiempo, y no antes', () => {
    const game = sling({ durationMs: 3000 });
    advance(game, 3000 - STEP);
    expect(game.result).toBeUndefined();
    advance(game, STEP);
    expect(game.result).toEqual({ success: false, score: 0, timeLeftMs: 0 });
  });

  it('un tiro que llegaría tarde no cuenta', () => {
    const game = sling({ durationMs: 3000 });
    feed(game);
    advanceUntil(game, () => game.elapsedMs >= 2800);
    shoot(game, perfect(game));
    advance(game, 1000);
    expect(game.result).toMatchObject({ success: false });
    expect(game.hits).toBe(1);
  });

  it('una vez resuelto, nada cambia', () => {
    const game = sling({ durationMs: 500 });
    advance(game, 500);
    const { result } = game;
    shoot(game, { x: 80, y: -60 });
    advance(game, 2000);
    expect(game.result).toBe(result);
    expect(game.shots).toHaveLength(0);
  });
});

describe('¡Alimenta! · los quemados (variante 1)', () => {
  it('en la variante 0 ninguno está quemado', () => {
    const game = sling();
    for (let i = 0; i < 6; i++) {
      advanceUntil(game, () => game.loaded !== null);
      expect(game.loaded).toBe('good');
      shoot(game, { x: 30, y: 0 });
    }
  });

  it('el primero es bueno, el segundo quemado y nunca salen dos quemados seguidos', () => {
    for (let seed = 0; seed < 20; seed++) {
      const game = sling({ variant: 1, seed: `s${seed}` });
      const served: string[] = [];
      for (let i = 0; i < 8; i++) {
        advanceUntil(game, () => game.loaded !== null);
        served.push(game.loaded!);
        shoot(game, { x: 30, y: 0 });
      }
      expect(served.slice(0, 2)).toEqual(['good', 'burnt']);
      expect(served.join()).not.toContain('burnt,burnt');
    }
  });

  it('tragarse uno quemado resta un acierto y la deja con asco, sin abrir la boca', () => {
    const game = sling({ variant: 1 });
    feed(game);
    feed(game);
    expect(lastOutcome(game)).toBe('spit');
    expect(game.hits).toBe(0);
    expect(game.stunned).toBe(true);
    expect(game.mouthOpenAt(game.elapsedMs)).toBe(false);
    advance(game, 800);
    expect(game.stunned).toBe(false);
  });

  it('tirarlo a otro lado no penaliza', () => {
    const game = sling({ variant: 1 });
    feed(game);
    advanceUntil(game, () => game.loaded === 'burnt');
    shoot(game, { x: 30, y: 0 });
    advance(game, 1500);
    expect(game.hits).toBe(1);
    expect(game.stunned).toBe(false);
  });

  /** Pulsa y suelta sin arrastrar, a `dx` píxeles del croissant. */
  const tap = (game: Sling, dx = 0) => {
    game.press(1, game.anchor.x + dx, game.anchor.y);
    game.release(1);
  };
  const untilBurnt = () => {
    const game = sling({ variant: 1 });
    shoot(game, { x: 30, y: 0 });
    advanceUntil(game, () => game.loaded === 'burnt');
    return game;
  };

  it('tocar el quemado lo deja caer al suelo sin penalizar, y sale otro', () => {
    const game = untilBurnt();
    tap(game, 20);
    expect(game.loaded).toBeNull();
    advanceUntil(game, () => game.loaded !== null);
    expect(game.shots.at(-1)).toMatchObject({ croissant: 'burnt', outcome: 'floor' });
    expect(game.loaded).toBe('good');
  });

  it('tocar lejos, un toque cancelado o tocar uno bueno no hace nada', () => {
    const game = untilBurnt();
    tap(game, 200);
    game.press(1, game.anchor.x, game.anchor.y);
    game.release(1, true);
    expect(game.loaded).toBe('burnt');
    const good = sling({ variant: 1 });
    tap(good);
    expect(good.loaded).toBe('good');
  });

  it('los aciertos no bajan de cero', () => {
    const game = sling({ variant: 1 });
    advanceUntil(game, () => game.loaded === 'good');
    shoot(game, { x: 30, y: 0 });
    feed(game);
    expect(lastOutcome(game)).toBe('spit');
    expect(game.hits).toBe(0);
  });
});

describe('¡Alimenta! · justicia y azar', () => {
  it('la guía de puntos se acorta con la dificultad y sigue la trayectoria', () => {
    const reach = DIFFICULTIES.map((difficulty) => {
      const game = sling({ difficulty });
      game.press(1, 300, 200);
      expect(game.preview()).toEqual([]);
      game.drag(1, 224, 267);
      return game.preview().at(-1)!.x;
    });
    expect(reach[1]!).toBeLessThan(reach[0]!);
    expect(reach[2]!).toBeLessThan(reach[1]!);
  });

  it('con cualquier semilla, variante, zona y velocidad se puede ganar', () => {
    const duration = { 1: 7000, 2: 7000, 3: 6300 };
    for (const difficulty of DIFFICULTIES) {
      for (const { height } of AREAS) {
        for (const speed of [1, 1.3]) {
          for (let seed = 0; seed < 40; seed++) {
            const variant = seed % VARIANTS.length;
            const durationMs = duration[difficulty] / speed;
            const game = sling({ difficulty, height, variant, seed: `s${seed}`, durationMs });
            while (!game.result) {
              if (game.loaded === 'burnt') shoot(game, { x: 30, y: 0 });
              else if (game.loaded && game.mouthOpenAt(game.elapsedMs + FLIGHT_MS))
                shoot(game, perfect(game));
              game.update(STEP);
            }
            expect(game.result.success, `${difficulty}/${height}/${speed}/${seed}`).toBe(true);
          }
        }
      }
    }
  });

  it('con la misma semilla y los mismos gestos, el mismo resultado', () => {
    const play = () => {
      const game = sling({ difficulty: 3, variant: 1, durationMs: 6300 });
      while (!game.result) {
        shoot(game, { x: 76, y: -66 });
        game.update(STEP);
      }
      return { result: game.result, outcomes: game.shots.map((shot) => shot.outcome) };
    };
    expect(play()).toEqual(play());
  });

  it('disparar al azar casi nunca gana', () => {
    /** Alguien que entiende el gesto pero no apunta: tira hacia atrás y abajo, sin mirar el blanco. */
    const rate = (difficulty: Difficulty, variant: number) => {
      const rng = createRng(`azar/${difficulty}/${variant}`);
      const rounds = 1000;
      let wins = 0;
      for (let i = 0; i < rounds; i++) {
        const durationMs = difficulty === 3 ? 6300 : 7000;
        const game = sling({ difficulty, variant, seed: `azar-${i}`, durationMs });
        let waitMs = 0;
        while (!game.result) {
          if (game.loaded && (waitMs += STEP) >= 300) {
            waitMs = 0;
            const angle = rng.next() * (Math.PI / 2);
            const length = PULL.min + rng.next() * (PULL.max - PULL.min);
            shoot(game, { x: Math.cos(angle) * length, y: -Math.sin(angle) * length });
          }
          game.update(STEP);
        }
        if (game.result.success) wins++;
      }
      return wins / rounds;
    };
    const rates = DIFFICULTIES.map((d) => VARIANTS.map((_, v) => rate(d, v)));
    console.log('Gana disparando al azar [dificultad][variante]:', JSON.stringify(rates));
    expect(Math.max(...rates[0]!)).toBeLessThan(0.25);
    expect(Math.max(...rates[1]!, ...rates[2]!)).toBeLessThan(0.1);
  });
});
