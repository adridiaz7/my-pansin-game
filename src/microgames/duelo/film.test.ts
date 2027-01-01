import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import { Film } from './film';
import { createDuel, pointOn } from './logic';
import { mouthOf, turn } from './stance';

const STEP_MS = 16;

/** Juega un duelo entero parándolo todo y mira cada fotograma. */
function play(seed: string, look: (film: Film, pending: boolean, sinceHitMs: number) => void) {
  const duel = createDuel({
    difficulty: 2,
    speed: 1,
    variant: 0,
    durationMs: 75_000,
    rng: createRng(seed),
  });
  const film = new Film(duel, () => undefined, { x: 0, y: 0 });
  for (let i = 0; i < 6_000 && duel.phase !== 'won' && duel.phase !== 'lost'; i++) {
    const cut = duel.cuts.find(({ hitMs, ms }) => hitMs === 0 && ms > 0);
    if (cut) duel.aim(pointOn(cut.line, 150));
    if (i % 9 === 0 && duel.phase === 'steal') duel.press(duel.stolen);
    if (i % 9 === 0 && duel.phase === 'clash') duel.press({ x: 560, y: 420 });
    duel.update(STEP_MS);
    for (const event of duel.drain()) film.react(event);
    film.advance(STEP_MS);
    const now = duel.cuts.find(({ hitMs, ms }) => hitMs === 0 && ms > 0);
    if (now && now.ms > now.warnMs - 180) continue;
    const landed = duel.cuts.filter(({ hitMs }) => hitMs > 0).map(({ hitMs }) => hitMs);
    look(film, now !== undefined, landed.length ? Math.min(...landed) : Infinity);
  }
  return duel;
}

describe('el sable del jefe', () => {
  it.each(['a', 'b', 'c'])('pasado el rebote, sale siempre recto de su mango (%s)', (seed) => {
    let worst = 0;
    const duel = play(seed, (film, pending, sinceHitMs) => {
      // Con otro corte en camino, el rebote es más corto.
      if (sinceHitMs < (pending ? 150 : 350)) return;
      worst = Math.max(worst, Math.abs(turn(mouthOf(film.body).angle, film.red.angle)));
    });
    expect(duel.phase).toBe('won');
    expect(worst).toBeLessThan(0.5);
  });
});
