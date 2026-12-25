import { describe, expect, it } from 'vitest';
import type { BossEvents } from '../../core/boss';
import { createEventBus } from '../../core/events';
import { createRng } from '../../core/rng';
import { createChicken, FRIED, type Chicken, type ChickenEvents, type ChickenRules } from './logic';

const EVENTS = [
  'pieceAdded',
  'pieceEaten',
  'bossEnded',
  'thrown',
  'caught',
  'dropped',
  'bounced',
  'laughWarn',
  'laughed',
  'cleaned',
  'spoiled',
  'finaleStarted',
  'slipped',
  'missed',
  'pinned',
  'fled',
] as const;

function setup({
  rules = {},
  seed = 'muslo',
  speed = 1,
}: { rules?: Partial<ChickenRules>; seed?: string; speed?: number } = {}) {
  const bus = createEventBus<BossEvents & ChickenEvents>();
  const log: [string, unknown][] = [];
  for (const name of EVENTS) bus.on(name, (data) => log.push([name, data]));
  const game = createChicken({ bus, rng: createRng(seed), speed, rules: { ...FRIED, ...rules } });
  const names = () => log.map(([name]) => name);
  const count = (name: (typeof EVENTS)[number]) => names().filter((n) => n === name).length;
  return { game, bus, log, names, count };
}

const long = { durationMs: 1_000_000 };

/** Pasa el tiempo en fotogramas hasta que se cumpla, con un tope por si nunca ocurre. */
function until(game: Chicken, done: () => boolean, play?: () => void) {
  for (let ms = 0; !done(); ms += 10) {
    if (ms > 200_000) throw new Error('No ha ocurrido');
    play?.();
    game.advance(10);
  }
}
/** El cubo debajo del muslo que antes cae. */
const follow = (game: Chicken) => () => {
  const next = [...game.flying].sort((a, b) => a.landsInMs - b.landsInMs)[0];
  if (next) game.moveTo(next.toX);
};
/** Juega perfecto: sigue los muslos y barre los pelos al instante. */
const perfect = (game: Chicken) => () => {
  if (game.hairy) game.sweep(FRIED.sweepPx);
  follow(game)();
};
/** El cubo lo más lejos posible de donde va a caer. */
const dodge = (game: Chicken) => () => {
  const next = game.flying[0];
  if (next) game.moveTo(next.toX < 690 ? FRIED.maxX : FRIED.minX);
};
const earn = (game: Chicken, pieces: number) =>
  until(game, () => game.pieces >= pieces, perfect(game));

describe('fase 1: aprender', () => {
  it('saltan de uno en uno, y donde van a caer no está el cubo', () => {
    const { game } = setup({ rules: long });
    for (let i = 0; i < 40; i++) {
      until(game, () => game.flying.length > 0);
      expect(game.flying).toHaveLength(1);
      const [chick] = game.flying;
      expect(chick!.toX).toBeGreaterThanOrEqual(FRIED.minX);
      expect(chick!.toX).toBeLessThanOrEqual(FRIED.maxX);
      expect(Math.abs(chick!.toX - game.bucketX)).toBeGreaterThan(FRIED.catchReach);
      until(game, () => game.flying.length === 0);
    }
  });

  it('cada pocos muslos cazados se completa un trozo', () => {
    const { game, count } = setup();
    until(game, () => count('caught') === 1, follow(game));
    expect(game.pieces).toBe(0);
    expect(game.morsels).toBe(1);
    until(game, () => count('caught') === FRIED.learn.perPiece, follow(game));
    expect(game.pieces).toBe(1);
    expect(game.morsels).toBe(0);
    expect(count('pieceAdded')).toBe(1);
  });

  it('uno que cae al suelo solo hace perder tiempo: la sartén tarda más en soltar otro', () => {
    const { game, count } = setup();
    until(game, () => count('dropped') === 1, dodge(game));
    expect(count('pieceEaten')).toBe(0);
    game.advance(FRIED.learn.gapMs + FRIED.dropPauseMs - 50);
    expect(game.flying).toHaveLength(0);
    game.advance(100);
    expect(game.flying).toHaveLength(1);
  });

  it('el cubo va hacia el dedo sin teletransportarse ni salirse', () => {
    const { game } = setup();
    const start = game.bucketX;
    game.moveTo(5_000);
    game.advance(50);
    expect(game.bucketX).toBeCloseTo(Math.min(FRIED.maxX, start + 50 * FRIED.bucketSpeed));
    game.advance(2_000);
    expect(game.bucketX).toBe(FRIED.maxX);
  });
});

describe('fase 2: se complica', () => {
  it('a partir de 3 trozos hay varios en el aire a la vez', () => {
    const { game } = setup({ rules: long });
    earn(game, 3);
    expect(game.phase).toBe('twist');
    until(game, () => game.flying.length >= 2, perfect(game));
  });

  it('la carcajada avisa antes, y luego llena el cubo de pelos y cambia los rumbos', () => {
    const { game, names, count, log } = setup({ rules: long });
    earn(game, 3);
    until(game, () => count('laughWarn') === 1, follow(game));
    expect(game.warning).not.toBeNull();
    expect(game.hairy).toBe(false);
    game.advance(FRIED.laugh.warnMs - 20);
    expect(count('laughed')).toBe(0);
    const before = new Map(game.flying.map((c) => [c.id, c.toX]));
    game.advance(30);
    expect(names()).toContain('laughed');
    expect(game.hairy).toBe(true);
    const { moved } = log.find(([name]) => name === 'laughed')![1] as { moved: number[] };
    for (const id of moved)
      expect(game.flying.find((c) => c.id === id)!.toX).not.toBe(before.get(id));
  });

  it('un muslo que cambia de rumbo no salta de sitio', () => {
    // Semillas hasta que la carcajada pille alguno en el aire.
    for (const seed of ['a', 'b', 'c', 'd', 'e', 'f']) {
      const { game, count } = setup({ rules: long, seed });
      earn(game, 3);
      until(game, () => count('laughWarn') === 1, follow(game));
      game.advance(FRIED.laugh.warnMs - 1);
      const before = new Map(game.flying.map((c) => [c.id, c]));
      game.advance(2);
      for (const chick of game.flying) {
        const old = before.get(chick.id);
        if (old) expect(Math.abs(chick.x - old.x)).toBeLessThan(5);
      }
    }
  });

  const hairy = () => {
    const ctx = setup({ rules: long });
    earn(ctx.game, 3);
    until(ctx.game, () => ctx.game.hairy, follow(ctx.game));
    return ctx;
  };

  it('con pelos el cubo se queda quieto y el pollo rebota', () => {
    const { game, count } = hairy();
    const at = game.bucketX;
    game.moveTo(at > 690 ? FRIED.minX : FRIED.maxX);
    game.advance(100);
    expect(game.bucketX).toBe(at);
    const caught = count('caught');
    // Se fuerza un aterrizaje en el cubo: se espera a uno que caiga cerca.
    until(game, () => count('bounced') > 0 || count('dropped') > 5);
    expect(count('caught')).toBe(caught);
  });

  it('se quitan barriendo lo bastante, y el cubo no salta después', () => {
    const { game, count } = hairy();
    const at = game.bucketX;
    game.sweep(FRIED.sweepPx / 2);
    expect(game.hairy).toBe(true);
    expect(game.hair).toBeCloseTo(0.5);
    game.sweep(FRIED.sweepPx / 2);
    expect(game.hairy).toBe(false);
    expect(count('cleaned')).toBe(1);
    game.advance(100);
    expect(game.bucketX).toBe(at);
  });

  it('si siguen ahí, se echa a perder un trozo, por la manía', () => {
    const { game, log, count } = hairy();
    const pieces = game.pieces;
    game.advance(FRIED.spoilMs - 20);
    expect(game.pieces).toBe(pieces);
    game.advance(40);
    expect(game.pieces).toBe(pieces - 1);
    expect(log.filter(([n]) => n === 'pieceEaten').at(-1)![1]).toMatchObject({ reason: 'hunger' });
    expect(count('spoiled')).toBe(1);
    game.advance(FRIED.spoilMs * 10);
    expect(game.pieces).toBe(0);
    expect(game.phase).toBe('twist');
  });
});

describe('fase 3: el pollo que se fuga', () => {
  const finale = () => {
    const ctx = setup();
    earn(ctx.game, FRIED.total);
    return ctx;
  };
  const running = (game: Chicken) => until(game, () => game.runner?.state === 'run');
  const slamIt = (game: Chicken) => game.slam(game.runner!.x);

  it('empieza con el cubo lleno, sin nada volando y con el reloj parado', () => {
    const { game, count } = finale();
    expect(game.phase).toBe('finale');
    expect(count('finaleStarted')).toBe(1);
    expect(game.flying).toHaveLength(0);
    expect(game.hairy).toBe(false);
    const left = game.leftMs;
    game.advance(1_000);
    expect(game.leftMs).toBe(left);
  });

  it('se zafa dos veces y cae a la tercera', () => {
    const { game, count } = finale();
    for (let hit = 1; hit < FRIED.finale.hits; hit++) {
      running(game);
      expect(slamIt(game)).toBe(true);
      expect(count('slipped')).toBe(hit);
      expect(slamIt(game)).toBe(false);
    }
    running(game);
    slamIt(game);
    expect(count('pinned')).toBe(1);
    expect(game.result).toMatchObject({ completed: true, pieces: 7, coins: 80 });
    expect(count('bossEnded')).toBe(1);
  });

  it('plantar el cubo donde no está no le hace nada y cuesta un momento', () => {
    const { game, count } = finale();
    running(game);
    const far = game.runner!.x + FRIED.finale.reach + 30;
    expect(game.slam(far)).toBe(false);
    expect(count('missed')).toBe(1);
    expect(slamIt(game)).toBe(false);
    game.advance(FRIED.finale.missMs + 10);
    expect(slamIt(game)).toBe(true);
  });

  it('si llega al borde se va con un trozo', () => {
    const { game, count, log } = finale();
    const started = game.leftMs;
    let ms = 0;
    for (; game.phase === 'finale'; ms += 10) game.advance(10);
    expect(ms).toBeGreaterThan(5_000);
    expect(ms).toBeLessThan(8_000);
    expect(count('fled')).toBe(1);
    expect(log.find(([n]) => n === 'pieceEaten')![1]).toMatchObject({ reason: 'failure' });
    expect(game.result).toMatchObject({ completed: false, pieces: 6, coins: 69, leftMs: started });
    game.advance(10_000);
    expect(count('bossEnded')).toBe(1);
  });
});

describe('el reloj', () => {
  it('sin tocar nada se acaba por tiempo, sin trozos ni fallos', () => {
    for (const seed of ['a', 'b', 'c', 'quieto']) {
      const { game, count } = setup({ seed });
      game.advance(FRIED.durationMs);
      expect(game.result).toMatchObject({ completed: false, leftMs: 0, pieces: 0, coins: 0 });
      expect(count('pieceEaten')).toBe(0);
      expect(count('bossEnded')).toBe(1);
    }
  });

  it('paga en proporción a lo que quede', () => {
    const { game } = setup();
    earn(game, 2);
    game.advance(FRIED.durationMs);
    expect(game.result).toMatchObject({ pieces: 2, coins: 23 });
  });

  it('un salto grande da lo mismo que muchos fotogramas', () => {
    const big = setup();
    const small = setup();
    for (const { game } of [big, small]) game.moveTo(560);
    big.game.advance(20_000);
    for (let i = 0; i < 2_000; i++) small.game.advance(10);
    expect(big.names()).toEqual(small.names());
    expect(big.game.leftMs).toBeCloseTo(small.game.leftMs);
    expect(big.game.pieces).toBe(small.game.pieces);
  });

  it('ignora los tiempos que no son', () => {
    const { game } = setup();
    for (const dt of [0, -5, NaN, Infinity]) game.advance(dt);
    expect(game.leftMs).toBe(FRIED.durationMs);
  });

  it('la velocidad del día acorta los vuelos', () => {
    const { game } = setup({ speed: 2 });
    game.advance(FRIED.learn.gapMs / 2 + 1);
    expect(game.flying[0]!.landsInMs).toBeLessThanOrEqual(FRIED.learn.flightMs / 2);
  });
});

describe('el ritmo', () => {
  /** Alguien normal: tarda en reaccionar a cada muslo y en ponerse a barrer. */
  function human(seed: string, ignoredLaughs = 0) {
    const { game, count } = setup({ seed });
    let targetMs = 0;
    let target = 0;
    let hairMs = 0;
    let slamMs = 0;
    let ignored = 0;
    let wasHairy = false;
    for (let ms = 0; game.phase !== 'ended'; ms += 10) {
      if (ms > 200_000) throw new Error('No acaba');
      if (game.phase === 'finale') {
        const { runner } = game;
        slamMs = runner?.state === 'run' ? slamMs + 10 : 0;
        if (slamMs >= 600) {
          game.slam(runner!.x);
          slamMs = 0;
        }
      } else if (game.hairy) {
        if (!wasHairy) ignored++;
        wasHairy = true;
        hairMs += 10;
        const skip = ignored <= ignoredLaughs && hairMs < FRIED.spoilMs + 100;
        // Tras 0,5 s, barre a unos 600 px por segundo.
        if (!skip && hairMs > 500) game.sweep(6);
      } else {
        wasHairy = false;
        hairMs = 0;
        const next = [...game.flying].sort((a, b) => a.landsInMs - b.landsInMs)[0];
        if (next && next.toX !== target) {
          targetMs += 10;
          if (targetMs >= 400) {
            target = next.toX;
            game.moveTo(target);
            targetMs = 0;
          }
        }
      }
      game.advance(10);
    }
    return { game, count };
  }
  const seeds = Array.from({ length: 20 }, (_, i) => `s${i}`);

  it('quien no falla llega al final con unos 10-15 s de sobra', () => {
    const spare = seeds.map((seed) => {
      const { game } = human(seed);
      expect(game.result!.completed).toBe(true);
      return game.result!.leftMs / 1000;
    });
    const mean = spare.reduce((a, b) => a + b) / spare.length;
    expect(mean).toBeGreaterThan(10);
    expect(mean).toBeLessThan(16);
    expect(Math.min(...spare)).toBeGreaterThan(7);
  });

  it('tres trozos perdidos por los pelos ponen en peligro el final', () => {
    const spare = seeds.map((seed) => human(seed, 3).game.result!.leftMs / 1000);
    expect(spare.reduce((a, b) => a + b) / spare.length).toBeLessThan(5);
  });
});
