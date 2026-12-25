import { describe, expect, it } from 'vitest';
import { SHOW } from '../../../bossgames/shared/show';
import { SCULPTURE } from '../../../config';
import type { BossEvents, BossResult } from '../../../core/boss';
import { createEventBus } from '../../../core/events';
import { createRng } from '../../../core/rng';
import { DOVES } from './encore';
import { createMayor } from './fight';

const { intermission, encore } = SHOW;

function setup(seed = 'alcalde') {
  const bus = createEventBus<BossEvents>();
  const ended: BossResult[] = [];
  bus.on('bossEnded', (result) => ended.push(result));
  const mayor = createMayor({ bus, rng: createRng(seed), speed: 1 });
  const { fight, show, doves } = mayor;
  const pass = (ms: number) => {
    for (let t = 0; t < ms; t += 16) fight.advance(16);
  };
  /** Talla la estatua entera, un golpe cada `hitMs`, dando manotazos salvo a las primeras `eats` manos. */
  const carve = (hitMs = 100, eats = 0) => {
    let eaten = 0;
    let hadHand = false;
    let letIt = false;
    while (fight.phase === 'sculpt') {
      pass(hitMs);
      if (fight.phase !== 'sculpt') break;
      if (fight.hand && !hadHand) letIt = eaten < eats && !!++eaten;
      hadHand = !!fight.hand;
      if (fight.hand && !letIt) fight.slap();
      else {
        const mark = fight.marks.find(({ trap }) => !trap)!;
        fight.hit(mark.id);
      }
    }
  };
  /** Espanta una paloma cada `everyMs` hasta que se acabe. */
  const shoo = (everyMs: number) => {
    let waitMs = everyMs;
    while (show.stage === 'encore') {
      fight.advance(16);
      waitMs -= 16;
      if (waitMs > 0) continue;
      const dove = doves.doves.find(({ perched }) => !perched);
      if (dove && doves.tap(dove.x, dove.y)) {
        show.earn(DOVES.coins);
        waitMs = everyMs;
      }
    }
  };
  return { ...mayor, pass, carve, shoo, ended };
}

describe('el intermedio del alcalde', () => {
  it('llega al terminar de tallar, antes de tirar de la sábana, y para todo', () => {
    const { fight, show, carve, pass } = setup();
    carve();
    expect(fight.phase).toBe('intermission');
    const { leftMs } = fight;
    pass(intermission.durationMs - 100);
    expect(fight.leftMs).toBe(leftMs);
    expect(show.stage).toBe('intermission');
    pass(200);
    expect(fight.phase).toBe('sheet');
  });

  it('la sábana no se cae sola mientras habla', () => {
    const { fight, carve, pass } = setup();
    carve();
    pass(intermission.durationMs + SCULPTURE.sheetMs - 200);
    expect(fight.phase).toBe('sheet');
  });
});

describe('el bis del alcalde', () => {
  const inaugurate = (game: ReturnType<typeof setup>, hitMs = 100, eats = 0) => {
    game.carve(hitMs, eats);
    game.pass(intermission.durationMs + 100);
    game.fight.pull(SCULPTURE.pullPx);
  };

  it('tras inaugurar con tiempo de sobra se anuncia y se juega lo que quedaba', () => {
    const game = setup();
    inaugurate(game);
    expect(game.fight.phase).toBe('announce');
    expect(game.ended).toEqual([]);
    game.pass(encore.introMs + 100);
    expect(game.fight.phase).toBe('encore');
    game.pass(SCULPTURE.durationMs);
    expect(game.ended).toEqual([
      expect.objectContaining({ completed: true, coins: SCULPTURE.reward, leftMs: 0 }),
    ]);
  });

  it('con el reloj apurado no hay bis', () => {
    const game = setup();
    // Talla al final: quedan unos 3 s.
    game.pass(SCULPTURE.durationMs - 3_000 - 28 * 112);
    inaugurate(game);
    expect(game.fight.leftMs).toBeLessThan(encore.minLeftMs);
    expect(game.ended).toHaveLength(1);
    expect(game.ended[0]).toMatchObject({ completed: true, coins: SCULPTURE.reward });
  });

  it('las palomas suman hasta el máximo y no se pierde nada de lo ganado', () => {
    const game = setup();
    inaugurate(game);
    game.pass(encore.introMs + 100);
    game.shoo(100);
    expect(game.ended).toHaveLength(1);
    expect(game.ended[0]!.coins).toBe(SCULPTURE.reward + encore.maxCoins);
  });

  it('un jugador bueno roza el máximo con 15 s', () => {
    const game = setup();
    // Se deja el reloj en 15 s: talla rápido y espera antes de tirar.
    game.pass(SCULPTURE.durationMs - 15_000 - 28 * 112);
    inaugurate(game);
    expect(game.fight.leftMs).toBeGreaterThan(12_000);
    expect(game.fight.leftMs).toBeLessThan(18_000);
    game.pass(encore.introMs + 100);
    game.shoo(600);
    expect(game.show.extra).toBeGreaterThanOrEqual(36);
  });
});
