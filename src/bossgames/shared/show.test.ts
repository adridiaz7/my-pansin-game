import { describe, expect, it } from 'vitest';
import type { BossEvents, BossResult } from '../../core/boss';
import { createEventBus } from '../../core/events';
import { createShow, SHOW, type ShowRules } from './show';

const WON: Omit<BossResult, 'leftMs'> = {
  completed: true,
  pieces: 7,
  total: 7,
  eaten: 0,
  coins: 80,
};
const { intermission, encore } = SHOW;

/** Una pelea de mentira: se acaba cuando se le dice, y avisa como las de verdad. */
function setup(rules: ShowRules = SHOW) {
  const bus = createEventBus<BossEvents>();
  const ended: BossResult[] = [];
  const pieces: number[] = [];
  bus.on('bossEnded', (result) => ended.push(result));
  bus.on('pieceAdded', (data) => pieces.push(data.pieces));
  bus.on('pieceEaten', (data) => pieces.push(data.pieces));
  const show = createShow({ bus, rules });
  let leftMs = 45_000;
  let result: BossResult | null = null;
  let bisMs = 0;
  const fight = show.fight(
    {
      pieces: 7,
      total: 7,
      phase: 'finale',
      get leftMs() {
        return leftMs;
      },
      get result() {
        return result;
      },
      advance(ms) {
        if (!result) leftMs = Math.max(0, leftMs - ms);
      },
    },
    { advance: (ms) => (bisMs += ms) },
  );
  const end = (over: Partial<BossResult> = {}) => {
    result = { ...WON, leftMs, ...over };
    show.bus.emit('bossEnded', result);
  };
  return { show, fight, end, ended, pieces, bisMs: () => bisMs };
}

/** Deja la pelea con ese tiempo en el reloj. */
const spare = (fight: { advance(ms: number): void }, ms: number) => fight.advance(45_000 - ms);

describe('el intermedio', () => {
  it('para el reloj y la pelea, y se quita solo', () => {
    const { show, fight } = setup();
    fight.advance(1_000);
    show.intermission();
    expect(fight.phase).toBe('intermission');
    fight.advance(intermission.durationMs - 100);
    expect(fight.leftMs).toBe(44_000);
    expect(show.stage).toBe('intermission');
    fight.advance(150);
    expect(show.stage).toBe('fight');
    expect(fight.phase).toBe('finale');
    // Lo que sobra del salto ya es de la pelea.
    expect(fight.leftMs).toBeCloseTo(43_950);
  });

  it('un toque dentro de la guarda no lo salta, y pasada sí', () => {
    const { show, fight } = setup();
    show.intermission();
    fight.advance(intermission.guardMs - 50);
    expect(show.skippable).toBe(false);
    expect(show.tap()).toBe(true);
    expect(show.stage).toBe('intermission');
    fight.advance(intermission.calmMs + 50);
    expect(show.skippable).toBe(true);
    expect(show.tap()).toBe(true);
    expect(show.stage).toBe('fight');
  });

  it('quien sigue machacando no se lo salta sin querer', () => {
    const { show, fight } = setup();
    show.tap();
    show.intermission();
    for (let ms = 0; ms < 3_000; ms += 150) {
      fight.advance(150);
      show.tap();
    }
    expect(show.stage).toBe('intermission');
    fight.advance(intermission.calmMs);
    show.tap();
    expect(show.stage).toBe('fight');
  });

  it('fuera de él, los toques son del juego', () => {
    const { show } = setup();
    expect(show.tap()).toBe(false);
  });

  it('apagado, no hay', () => {
    const { show } = setup({ ...SHOW, intermission: { ...intermission, enabled: false } });
    show.intermission();
    expect(show.stage).toBe('fight');
  });
});

describe('el bis', () => {
  it('ganando con tiempo de sobra, no se cobra hasta que se acaba el reloj', () => {
    const { show, fight, end, ended, bisMs } = setup();
    spare(fight, 12_000);
    end();
    expect(show.stage).toBe('announce');
    expect(fight.result).toBeNull();
    fight.advance(encore.introMs);
    expect(show.stage).toBe('encore');
    // Anunciarlo no gasta reloj.
    expect(fight.leftMs).toBe(12_000);
    show.earn(2);
    fight.advance(11_999);
    expect(ended).toEqual([]);
    fight.advance(5_000);
    expect(show.stage).toBe('done');
    expect(bisMs()).toBeCloseTo(12_000);
    expect(ended).toEqual([{ ...WON, coins: 82, leftMs: 0 }]);
    expect(fight.result).toEqual(ended[0]);
    fight.advance(60_000);
    expect(ended).toHaveLength(1);
  });

  it('da tiempo a leer qué toca, y quien ya lo sabe lo salta con un toque', () => {
    expect(encore.introMs).toBeGreaterThanOrEqual(5_000);
    const { show, fight, end } = setup();
    spare(fight, 12_000);
    end();
    fight.advance(encore.guardMs - 50);
    expect(show.skippable).toBe(false);
    expect(show.tap()).toBe(true);
    expect(show.stage).toBe('announce');
    fight.advance(encore.calmMs + 50);
    expect(show.skippable).toBe(true);
    expect(show.tap()).toBe(true);
    expect(show.stage).toBe('encore');
    expect(fight.leftMs).toBe(12_000);
  });

  it('quien llega machacando no se salta el anuncio', () => {
    const { show, fight, end } = setup();
    spare(fight, 12_000);
    end();
    for (let ms = 0; ms < encore.introMs - 500; ms += 150) {
      fight.advance(150);
      show.tap();
    }
    expect(show.stage).toBe('announce');
  });

  it('paga como mucho el extra máximo, y nada fuera del bis', () => {
    const { show, fight, end, ended } = setup();
    show.earn(10);
    expect(show.extra).toBe(0);
    spare(fight, 12_000);
    end();
    fight.advance(encore.introMs);
    for (let i = 0; i < 100; i++) show.earn(3);
    expect(show.extra).toBe(encore.maxCoins);
    fight.advance(12_000);
    expect(ended[0]!.coins).toBe(80 + encore.maxCoins);
    show.earn(3);
    expect(show.extra).toBe(encore.maxCoins);
  });

  it('sin tocar nada se cobra lo ganado', () => {
    const { fight, end, ended } = setup();
    spare(fight, 8_000);
    end();
    fight.advance(60_000);
    expect(ended).toEqual([{ ...WON, leftMs: 0 }]);
  });

  it.each([
    ['con menos de lo mínimo', encore.minLeftMs - 1, {}],
    ['si se falla el final', 20_000, { completed: false, pieces: 6, coins: 69 }],
  ])('%s no hay, y acaba como siempre', (_, left, over) => {
    const { show, fight, end, ended } = setup();
    spare(fight, left);
    end(over);
    expect(show.stage).toBe('done');
    expect(ended).toEqual([{ ...WON, ...over, leftMs: left }]);
    expect(fight.result).toEqual(ended[0]);
    expect(fight.leftMs).toBe(left);
  });

  it('con justo lo mínimo, sí', () => {
    const { show, fight, end } = setup();
    spare(fight, encore.minLeftMs);
    end();
    expect(show.stage).toBe('announce');
  });

  it('apagado, se cobra en el acto', () => {
    const { fight, end, ended } = setup({ ...SHOW, encore: { ...encore, enabled: false } });
    spare(fight, 20_000);
    end();
    expect(ended).toEqual([{ ...WON, leftMs: 20_000 }]);
  });
});

it('los trozos que se ponen y se comen llegan a la tienda', () => {
  const { show, pieces } = setup();
  show.bus.emit('pieceAdded', { pieces: 1 });
  show.bus.emit('pieceEaten', { pieces: 0, reason: 'hunger' });
  expect(pieces).toEqual([1, 0]);
});
