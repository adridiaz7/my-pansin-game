import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import {
  ENTRY,
  MAX_SPEED,
  CLOSE,
  createDuel,
  distance,
  LINES,
  LIVES,
  PARRIES,
  pointOn,
  type Duel,
  type DuelOptions,
} from './logic';

const STEP_MS = 16;
const make = (options: Partial<DuelOptions> = {}) =>
  createDuel({
    difficulty: 1,
    speed: 1,
    variant: 0,
    durationMs: 75_000,
    rng: createRng('duelo'),
    ...options,
  });

/** Avanza hasta que se cumpla algo, haciendo lo que diga `play` en cada paso. */
function until(duel: Duel, done: () => boolean, play: () => void = () => {}): void {
  for (let i = 0; i < 6_000 && !done(); i++) {
    play();
    duel.update(STEP_MS);
  }
  expect(done()).toBe(true);
}
/** Un jugador que lo hace todo bien. */
function good(duel: Duel): () => void {
  let steps = 0;
  return () => {
    const [cut] = duel.cuts.filter(({ hitMs, ms }) => hitMs === 0 && ms > 0);
    if (cut) duel.aim(pointOn(cut.line, 150));
    if (duel.phase === 'steal' && duel.phaseMs > 500) duel.press(duel.stolen);
    if (duel.phase === 'clash' && steps++ % 9 === 0) duel.press({ x: 560, y: 400 });
  };
}

describe('la entrada del duelo', () => {
  const MIDDLE = { x: 560, y: 400 };
  it('da tiempo a leer el nombre del jefe antes de pelear, vaya al ritmo que vaya', () => {
    for (const speed of [1, MAX_SPEED]) {
      const duel = make({ speed });
      let ms = 0;
      until(
        duel,
        () => duel.phase === 'single',
        () => (ms += STEP_MS),
      );
      expect(ENTRY.nameOut - ENTRY.name).toBeGreaterThan(1.5);
      expect(ms).toBeGreaterThanOrEqual(ENTRY.end * 1_000);
    }
  });

  it('un toque salta el nombre, pero no antes de que se haya visto', () => {
    const duel = make();
    until(duel, () => duel.phaseMs > ENTRY.red * 1_000);
    duel.press(MIDDLE);
    expect(duel.phaseMs).toBeLessThan(ENTRY.name * 1_000);
    until(duel, () => duel.phaseMs > ENTRY.skippable * 1_000);
    duel.press(MIDDLE);
    expect(duel.phaseMs).toBe(ENTRY.nameOut * 1_000);
    expect(duel.phase).toBe('enter');
  });
});

describe('el duelo a barrazos', () => {
  it('la distancia se mide a la línea, no a su principio', () => {
    const [line] = LINES;
    expect(distance(pointOn(line!, 200), line!)).toBeCloseTo(0);
    expect(distance({ x: line!.x + 50, y: line!.y + 200 }, line!)).toBeCloseTo(50);
  });

  it('parar un corte no quita vida y suma; no pararlo la quita', () => {
    const duel = make();
    until(duel, () => duel.parries === 1, good(duel));
    expect(duel.life).toBe(LIVES);
    until(duel, () => duel.life === LIVES - 1);
    expect(duel.parries).toBe(1);
  });

  it('nunca apunta a donde ya está tu barra: quedarse quieto es perder', () => {
    const duel = make({ rng: createRng('quieto') });
    until(
      duel,
      () => duel.result !== undefined,
      () => {
        for (const { ms, line } of duel.cuts) {
          if (ms <= STEP_MS) expect(distance(duel.bar, line)).toBeGreaterThan(CLOSE);
        }
      },
    );
    expect(duel.result).toMatchObject({ success: false });
    expect(duel.life).toBe(0);
    expect(duel.parries).toBe(0);
  });

  it('te quita la barra: se recupera tocándola, no en otro sitio', () => {
    const duel = make();
    until(duel, () => duel.phase === 'steal', good(duel));
    until(duel, () => duel.phaseMs > 500);
    duel.press({ x: 1_200, y: 40 });
    expect(duel.phase).toBe('steal');
    duel.press(duel.stolen);
    expect(duel.phase).toBe('pairs');
    expect(duel.life).toBe(LIVES);
  });

  it('si no la recuperas a tiempo, pierdes una vida y sigue', () => {
    const duel = make();
    until(duel, () => duel.phase === 'steal', good(duel));
    until(duel, () => duel.phase === 'pairs');
    expect(duel.life).toBe(LIVES - 1);
  });

  it('con todos los cortes parados llega el choque, y hay que machacar', () => {
    const duel = make();
    until(duel, () => duel.phase === 'clash', good(duel));
    expect(duel.parries).toBeGreaterThanOrEqual(PARRIES);
    const before = duel.push;
    duel.update(1_500);
    for (let i = 0; i < 20; i++) duel.update(STEP_MS);
    expect(duel.push).toBeLessThan(before);
    until(duel, () => duel.life === LIVES - 1);
    // Se recoloca: no se pierde todo de una vez.
    expect(duel.push).toBeCloseTo(0.5, 1);
  });

  it.each([1, 2, 3] as const)('jugando bien se gana en dificultad %i', (difficulty) => {
    for (const variant of [0, 1]) {
      for (const seed of ['a', 'b', 'c']) {
        const duel = make({ difficulty, variant, speed: 1.6, rng: createRng(seed) });
        until(duel, () => duel.result !== undefined, good(duel));
        expect(duel.result).toMatchObject({ success: true });
      }
    }
  });

  it('solo hay fintas en las rondas altas, y el corte acaba donde dice al final', () => {
    const feints = (difficulty: 1 | 3) => {
      let seen = 0;
      for (const seed of ['a', 'b', 'c', 'd']) {
        const duel = make({ difficulty, rng: createRng(seed) });
        until(
          duel,
          () => duel.result !== undefined,
          () => {
            good(duel)();
            seen += duel.cuts.filter(({ fake }) => fake).length;
          },
        );
      }
      return seen;
    };
    expect(feints(1)).toBe(0);
    expect(feints(3)).toBeGreaterThan(0);
  });

  it('si se acaba el tiempo, se pierde', () => {
    const duel = make({ durationMs: 3_000 });
    until(duel, () => duel.result !== undefined, good(duel));
    expect(duel.result).toEqual({ success: false, score: 0, timeLeftMs: 0 });
  });
});
