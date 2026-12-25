import { describe, expect, it } from 'vitest';
import type { BossEvents, BossResult } from '../../core/boss';
import { createEventBus } from '../../core/events';
import { createRng } from '../../core/rng';
import { SHOW } from '../shared/show';
import { HOARD } from './encore';
import { createGigante } from './fight';

/** Alguien que juega: falla `misses` pruebas, empuja el dado al verlo y caza un 20 cada `tapMs`. */
function human(seed: string, misses = 0, tapMs = 600) {
  const bus = createEventBus<BossEvents>();
  const ended: BossResult[] = [];
  bus.on('bossEnded', (result) => ended.push(result));
  const { show, table, hoard, fight } = createGigante({ bus, rng: createRng(seed), speed: 1 });
  let waitMs = 600;
  let proofId = 0;
  let proofs = 0;
  let missing = false;
  let pigeonMs = 0;
  let spareMs: number | null = null;
  for (let ms = 0; ms < 200_000 && show.stage !== 'done'; ms += 10) {
    if (show.stage === 'encore') {
      waitMs -= 10;
      if (waitMs <= 0) {
        const die = hoard.dice.find(({ face }) => face === 20);
        if (die && hoard.tap(die.x, die.y) === 'twenty') {
          show.earn(HOARD.coins);
          waitMs = tapMs;
        }
      }
    } else if (show.stage === 'fight') {
      const { proof, pigeon, finale, step } = table;
      if (finale) {
        spareMs ??= table.leftMs;
        if (finale.state === 'teeter' && finale.left < 0.5) table.push();
      } else if (pigeon && pigeon.flight !== null && (pigeonMs += 10) >= 600) {
        table.grabPigeon();
        if (pigeonMs >= 1_000) {
          table.dropPigeon(true);
          pigeonMs = 0;
        }
      } else if (step === 'ready') {
        waitMs -= 10;
        if (waitMs <= 0) {
          table.roll();
          waitMs = 600;
        }
      } else if (step === 'proof' && proof && proof.kind !== 'crit') {
        if (proof.id !== proofId) {
          proofId = proof.id;
          waitMs = 700;
          if (proof.kind !== 'fumble') proofs++;
          missing = proof.kind !== 'fumble' && proofs > 2 && proofs <= 2 + misses;
        }
        waitMs -= 10;
        if (!missing && waitMs <= 0) {
          if (proof.kind === 'open') {
            table.pull(1);
            waitMs = 800;
          } else if (proof.kind === 'spell') {
            table.touchRune(proof.progress);
            waitMs = 450;
          } else {
            table.hit();
            waitMs = proof.kind === 'attack' ? 350 : 220;
          }
          if (table.step !== 'proof') waitMs = 600;
        }
      }
    }
    fight.advance(10);
  }
  return { ended, spareMs, extra: show.extra };
}

describe('la pelea entera', () => {
  it('antes del final se para en el intermedio', () => {
    const bus = createEventBus<BossEvents>();
    const { show, table, fight } = createGigante({ bus, rng: createRng('uno'), speed: 1 });
    for (let ms = 0; show.stage === 'fight' && ms < 100_000; ms += 10) {
      if (table.step === 'ready') table.roll();
      const { proof } = table;
      if (table.step === 'proof' && proof) {
        if (proof.kind === 'open') table.pull(1);
        else if (proof.kind === 'spell') table.touchRune(proof.progress);
        else table.hit();
      }
      // Sin palomas que molesten: se cazan según salen.
      if (table.grabPigeon()) table.dropPigeon(true);
      fight.advance(10);
    }
    expect(show.stage).toBe('intermission');
    const left = fight.leftMs;
    fight.advance(SHOW.intermission.durationMs - 100);
    expect(fight.leftMs).toBe(left);
    expect(table.finale!.state).toBe('rolling');
  });

  it.each([0, 1])('con %i fallos gana, hay bis y bossEnded sale una sola vez', (misses) => {
    const { ended, spareMs, extra } = human('bis', misses);
    expect(spareMs).toBeGreaterThanOrEqual(SHOW.encore.minLeftMs);
    expect(extra).toBeGreaterThan(0);
    expect(ended).toHaveLength(1);
    expect(ended[0]).toMatchObject({ completed: true, coins: 80 + extra, leftMs: 0 });
  });

  it('quien no falla roza el máximo del extra', () => {
    const extras = Array.from({ length: 20 }, (_, i) => human(`extra-${i}`).extra);
    expect(extras.reduce((a, b) => a + b) / extras.length).toBeGreaterThan(34);
  });
});
