import { describe, expect, it } from 'vitest';
import { MICROGAME } from '../../config';
import { createRng } from '../../core/rng';
import type { Difficulty } from '../types';
import { createFlock, MISS_LOCK_MS, VARIANTS, type Flock, type Pigeon } from './logic';

const STEP = 10;
const MARCH = 0;
const FAT = 1;
const MESSENGER = 2;

const durationFor = (difficulty: Difficulty, speed = 1) =>
  (6000 * MICROGAME.durationByDifficulty[difficulty]) / speed;

interface Setup {
  difficulty?: Difficulty;
  variant?: number;
  seed?: string;
  speed?: number;
  height?: number;
}

const flock = ({
  difficulty = 1,
  variant = MARCH,
  seed = 'a',
  speed = 1,
  height = 388,
}: Setup = {}) =>
  createFlock({
    difficulty,
    variant,
    durationMs: durationFor(difficulty, speed),
    rng: createRng(seed),
    width: 928,
    height,
  });

function advanceUntil(game: Flock, done: () => boolean): number {
  let elapsed = 0;
  while (!done()) {
    if (elapsed > 20_000) throw new Error('No llega nunca');
    game.update(STEP);
    elapsed += STEP;
  }
  return elapsed;
}

const active = (game: Flock) =>
  game.pigeons.filter((p) => p.state === 'walking' || p.state === 'aiming');
const attackers = (game: Flock) => game.pigeons.filter((p) => p.kind !== 'messenger');
const tap = (game: Flock, pigeon: Pigeon) => game.tap(pigeon.x, pigeon.y);

/** Un jugador con reflejos humanos: tarda en ver cada paloma y no toca más rápido de lo que puede. */
function playLikeAPerson(game: Flock, reactionMs = 250, gapMs = 220): void {
  const seen = new Map<number, number>();
  let now = 0;
  let last = -gapMs;
  while (!game.result) {
    for (const p of active(game)) if (!seen.has(p.id)) seen.set(p.id, now);
    const next = active(game)
      .filter((p) => p.kind !== 'messenger' && !p.dazed && now - seen.get(p.id)! >= reactionMs)
      .sort((a, b) => a.msToPeck - b.msToPeck)[0];
    if (next && now - last >= gapMs) {
      tap(game, next);
      last = now;
    }
    game.update(STEP);
    now += STEP;
  }
}

describe('¡Espanta!', () => {
  it('sin tocar nada, una paloma pica el pan y se pierde antes de que acabe el tiempo', () => {
    for (const variant of [MARCH, FAT, MESSENGER]) {
      const game = flock({ variant });
      expect(advanceUntil(game, () => game.result !== undefined)).toBeLessThan(durationFor(1));
      expect(game.result).toMatchObject({ success: false, score: 0 });
      expect(game.loser).toMatchObject({ reason: 'peck' });
    }
  });

  it('antes de picar, la paloma avisa', () => {
    const game = flock();
    advanceUntil(game, () => game.pigeons[0]!.state === 'aiming');
    expect(game.result).toBeUndefined();
    expect(advanceUntil(game, () => game.result !== undefined)).toBeGreaterThanOrEqual(300);
  });

  it('durante el aviso todavía se la puede espantar', () => {
    const game = flock();
    const first = game.pigeons[0]!;
    advanceUntil(game, () => first.state === 'aiming');
    expect(tap(game, first).type).toBe('ko');
    expect(first.state).toBe('gone');
    expect(game.result).toBeUndefined();
  });

  it('las palomas entran por los dos lados y avanzan hacia el pan', () => {
    const game = flock();
    expect(new Set(game.pigeons.map((p) => p.side))).toEqual(new Set([-1, 1]));
    const first = game.pigeons[0]!;
    const before = Math.abs(first.x - game.bread.x);
    game.update(500);
    expect(Math.abs(first.x - game.bread.x)).toBeLessThan(before);
  });

  it('espantarlas todas es un acierto, con puntos y tiempo sobrante', () => {
    const game = flock();
    playLikeAPerson(game);
    expect(game.result).toMatchObject({ success: true });
    expect(game.result!.score).toBeGreaterThan(50);
    expect(game.result!.score).toBeLessThanOrEqual(100);
    expect(game.result!.timeLeftMs).toBeGreaterThan(0);
  });

  it('con dos solapadas, un toque solo se lleva a la que está más cerca de picar', () => {
    // Se busca, entre varias semillas, un momento en el que dos palomas compartan sitio bajo el dedo.
    const under = (game: Flock, x: number, y: number) =>
      active(game).filter((p) => Math.hypot(p.x - x, p.y - y) <= p.radius);
    let pair: Pigeon[] = [];
    let game = flock({ difficulty: 3 });
    for (let i = 0; pair.length < 2 && i < 50; i++) {
      game = flock({ difficulty: 3, seed: `s${i}` });
      advanceUntil(game, () => {
        for (const a of active(game)) {
          for (const b of active(game)) {
            if (a.msToPeck >= b.msToPeck) continue;
            const both = under(game, (a.x + b.x) / 2, (a.y + b.y) / 2);
            if (both.length === 2) pair = [a, b];
          }
        }
        return pair.length === 2 || game.result !== undefined;
      });
    }
    expect(pair).toHaveLength(2);
    const [urgent, other] = pair;
    game.tap((urgent!.x + other!.x) / 2, (urgent!.y + other!.y) / 2);
    expect(urgent!.state).toBe('gone');
    expect(other!.state).not.toBe('gone');
  });

  it('un manotazo al aire deja la mano ocupada un momento', () => {
    const game = flock();
    const first = game.pigeons[0]!;
    expect(game.tap(game.bread.x, 5).type).toBe('miss');
    expect(tap(game, first).type).toBe('locked');
    expect(first.state).not.toBe('gone');
    game.update(MISS_LOCK_MS);
    expect(tap(game, first).type).toBe('ko');
  });

  it('cada manotazo al aire resta puntos', () => {
    const clean = flock();
    playLikeAPerson(clean);
    const sloppy = flock();
    sloppy.tap(sloppy.bread.x, 5);
    sloppy.update(MISS_LOCK_MS);
    playLikeAPerson(sloppy);
    expect(sloppy.result!.score).toBeLessThan(clean.result!.score);
  });

  it('la gorda aguanta: cada toque la hace retroceder y la deja atontada', () => {
    const game = flock({ variant: FAT });
    const fat = game.pigeons.find((p) => p.kind === 'fat')!;
    advanceUntil(game, () => fat.progress > 0.4);
    const before = fat.progress;
    expect(tap(game, fat).type).toBe('knock');
    expect(fat.progress).toBeLessThan(before);
    expect(fat.dazed).toBe(true);
    expect(fat.radius).toBeGreaterThan(game.pigeons.find((p) => p.kind === 'small')!.radius);
  });

  it('atontada no cuenta otro toque, y cae al último', () => {
    const game = flock({ variant: FAT, difficulty: 3 });
    const fat = game.pigeons.find((p) => p.kind === 'fat')!;
    advanceUntil(game, () => fat.state === 'walking');
    const hits = fat.hitsLeft;
    expect(hits).toBeGreaterThan(1);
    tap(game, fat);
    tap(game, fat);
    expect(fat.hitsLeft).toBe(hits - 1);
    let last = '';
    while (fat.hitsLeft > 0) {
      advanceUntil(game, () => {
        // Las pequeñas se van espantando, para que no acaben antes la partida.
        for (const p of active(game)) if (p.kind === 'small') tap(game, p);
        return !fat.dazed;
      });
      last = tap(game, fat).type;
    }
    expect(last).toBe('ko');
    expect(fat.state).toBe('gone');
  });

  it('el primer toque a la mensajera solo avisa; el segundo hace perder', () => {
    const game = flock({ variant: MESSENGER });
    const messenger = game.pigeons.find((p) => p.kind === 'messenger')!;
    // Sin atacantes encima, para que el dedo solo la encuentre a ella.
    advanceUntil(game, () => {
      for (const p of active(game)) if (p.kind !== 'messenger') tap(game, p);
      return messenger.state === 'walking';
    });
    expect(tap(game, messenger).type).toBe('warning');
    expect(game.result).toBeUndefined();
    // Un doble toque sin querer no cuenta: está atontada un momento.
    expect(tap(game, messenger).type).toBe('ignored');
    advanceUntil(game, () => {
      for (const p of active(game)) if (p.kind !== 'messenger' && !p.dazed) tap(game, p);
      return !messenger.dazed;
    });
    expect(tap(game, messenger).type).toBe('messenger');
    expect(game.result).toMatchObject({ success: false, score: 0 });
    expect(game.loser).toMatchObject({ reason: 'messenger' });
  });

  it('tras el aviso todavía se puede ganar, con menos puntos', () => {
    const play = (touch: boolean) => {
      const game = flock({ variant: MESSENGER });
      const messenger = game.pigeons.find((p) => p.kind === 'messenger')!;
      advanceUntil(game, () => messenger.state === 'walking');
      if (touch) expect(tap(game, messenger).type).toBe('warning');
      playLikeAPerson(game);
      return game.result!;
    };
    expect(play(true)).toMatchObject({ success: true });
    expect(play(true).score).toBeLessThan(play(false).score);
  });

  it('a la mensajera basta con dejarla pasar, y solo sale en su variante', () => {
    const game = flock({ variant: MESSENGER });
    playLikeAPerson(game);
    expect(game.result).toMatchObject({ success: true });
    for (const variant of [MARCH, FAT]) {
      expect(flock({ variant }).pigeons.some((p) => p.kind === 'messenger')).toBe(false);
    }
  });

  it('a más dificultad, más palomas, más rápidas y más pequeñas', () => {
    const [easy, mid, hard] = ([1, 2, 3] as const).map((difficulty) => flock({ difficulty }));
    expect(attackers(mid!).length).toBeGreaterThan(attackers(easy!).length);
    expect(attackers(hard!).length).toBeGreaterThan(attackers(mid!).length);
    expect(hard!.pigeons[0]!.radius).toBeLessThan(easy!.pigeons[0]!.radius);
    expect(hard!.pigeons[0]!.msToPeck).toBeLessThan(mid!.pigeons[0]!.msToPeck);
    expect(mid!.pigeons[0]!.msToPeck).toBeLessThan(easy!.pigeons[0]!.msToPeck);
  });

  it('se puede ganar a ritmo humano con cualquier semilla, también deprisa y en hora punta', () => {
    for (let i = 0; i < 100; i++) {
      for (const difficulty of [1, 2, 3] as const) {
        for (let variant = 0; variant < VARIANTS.length; variant++) {
          const game = flock({ difficulty, variant, seed: `s${i}`, speed: 1.3, height: 348 });
          playLikeAPerson(game);
          expect(game.result?.success, `dif ${difficulty}, variante ${variant}, semilla ${i}`).toBe(
            true,
          );
        }
      }
    }
  });

  it('todas las palomas se quedan dentro de la zona', () => {
    for (const difficulty of [1, 2, 3] as const) {
      for (const variant of [MARCH, FAT, MESSENGER]) {
        const game = flock({ difficulty, variant, height: 348 });
        while (!game.result) {
          for (const p of active(game)) {
            expect(p.x - p.radius).toBeGreaterThanOrEqual(0);
            expect(p.x + p.radius).toBeLessThanOrEqual(928);
            expect(p.y - p.radius).toBeGreaterThanOrEqual(0);
            expect(p.y + p.radius).toBeLessThanOrEqual(348);
          }
          game.update(STEP);
        }
      }
    }
  });

  it('con la misma semilla, la misma partida; con otra, cambia', () => {
    const shape = (seed: string) =>
      flock({ seed })
        .pigeons.map((p) => `${p.side}:${p.y}`)
        .join();
    expect(shape('a')).toBe(shape('a'));
    expect(new Set(['a', 'b', 'c', 'd', 'e'].map(shape)).size).toBeGreaterThan(1);
  });

  it('una vez resuelto, nada cambia', () => {
    const game = flock();
    advanceUntil(game, () => game.result !== undefined);
    const { result } = game;
    const where = game.pigeons.map((p) => p.x);
    game.update(5000);
    for (const p of game.pigeons) tap(game, p);
    expect(game.result).toBe(result);
    expect(game.pigeons.map((p) => p.x)).toEqual(where);
  });
});
