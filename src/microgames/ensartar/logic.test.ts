import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import type { Difficulty } from '../types';
import {
  createAutopilot,
  createSkewer,
  LEVELS,
  NEEDED,
  SIZES,
  STICK,
  VARIANTS,
  type Item,
  type Skewer,
} from './logic';

const WIDTH = 928;
const HEIGHT = 388;
const RUSH_HEIGHT = 348;
const BASE_MS = 6000;
const STEP = 1000 / 60;
const DIFFICULTIES = [1, 2, 3] as const;
const DURATION = { 1: BASE_MS, 2: BASE_MS, 3: BASE_MS * 0.9 } as const;

interface Options {
  difficulty?: Difficulty;
  variant?: number;
  seed?: string;
  height?: number;
  durationMs?: number;
}

const skewer = (options: Options = {}) => {
  const difficulty = options.difficulty ?? 1;
  return createSkewer({
    difficulty,
    variant: options.variant ?? 0,
    durationMs: options.durationMs ?? DURATION[difficulty],
    rng: createRng(options.seed ?? 'a'),
    width: WIDTH,
    height: options.height ?? HEIGHT,
  });
};

const donuts = (game: Skewer) => game.items.filter(({ kind }) => kind === 'donut');
const duckOf = (game: Skewer) => game.items.find(({ kind }) => kind === 'duck')!;

/** Juega con una altura de puntero decidida en cada fotograma. */
function run(game: Skewer, pointer: (game: Skewer) => number | undefined, stepMs = STEP): void {
  for (let t = 0; t < BASE_MS * 2 && !game.result; t += stepMs) {
    const y = pointer(game);
    if (y !== undefined) game.point(y);
    game.update(stepMs);
  }
}

/** Lleva el palo a `offset` del agujero cuando toca `item`; los demás los resuelve el piloto. */
function withOffsets(game: Skewer, offsets: ReadonlyMap<Item, number>) {
  const pilot = createAutopilot(game);
  return () => {
    const next = game.items.find(({ state }) => state === 'waiting' || state === 'flying');
    const offset = next && offsets.get(next);
    if (offset === undefined) return pilot.target();
    // Siempre hacia el centro: así el borde de la zona no recorta la distancia.
    return next!.baseY + (next!.baseY > HEIGHT / 2 ? -offset : offset);
  };
}

/** Avanza con el piloto hasta que `item` cruza la punta. */
function playUntilCrossed(game: Skewer, item: Item, offset: number): void {
  const pointer = withOffsets(game, new Map([[item, offset]]));
  for (let t = 0; t < BASE_MS && (item.state === 'waiting' || item.state === 'flying'); t += STEP) {
    game.point(pointer());
    game.update(STEP);
  }
}

describe('¡Ensarta!: el reparto', () => {
  it('hay tres rosquillas buenas que ensartar y un solo pato', () => {
    expect(NEEDED).toBe(3);
    for (const difficulty of DIFFICULTIES) {
      const game = skewer({ difficulty });
      expect(donuts(game)).toHaveLength(LEVELS[difficulty].donuts);
      expect(game.items.filter(({ kind }) => kind === 'duck')).toHaveLength(1);
    }
  });

  it('el pato nunca va primero y siempre cruza antes de poder ganar', () => {
    for (let i = 0; i < 100; i++) {
      const game = skewer({ seed: `pato-${i}` });
      const at = game.items.indexOf(duckOf(game));
      expect(at).toBeGreaterThanOrEqual(1);
      expect(at).toBeLessThanOrEqual(NEEDED - 1);
    }
  });

  it('el pato vuela a la altura de la rosquilla anterior o de la siguiente', () => {
    const where = new Set<string>();
    for (let i = 0; i < 100; i++) {
      const game = skewer({ seed: `altura-${i}` });
      const at = game.items.indexOf(duckOf(game));
      const [before, duck, after] = game.items.slice(at - 1, at + 2);
      const near = (item: Item) => Math.abs(item.baseY - duck!.baseY) < 20;
      expect(near(before!) || near(after!)).toBe(true);
      where.add(near(before!) ? 'antes' : 'después');
    }
    expect(where.size).toBe(2);
  });

  it('las rosquillas alternan arriba y abajo', () => {
    const sides = donuts(skewer()).map(({ baseY }) => Math.sign(baseY - HEIGHT / 2));
    for (let i = 1; i < sides.length; i++) expect(sides[i]).toBe(-sides[i - 1]!);
  });

  it('misma semilla, mismo reparto; otra semilla, otro', () => {
    const deal = (seed: string) => skewer({ seed }).items.map(({ baseY, kind }) => [baseY, kind]);
    expect(deal('a')).toEqual(deal('a'));
    expect(deal('a')).not.toEqual(deal('b'));
  });

  it('en la variante 0 vuelan rectas y en la 1 ondulan y cruzan a la altura anunciada', () => {
    expect(VARIANTS).toHaveLength(2);
    for (const variant of [0, 1]) {
      const game = skewer({ variant });
      const item = game.items[0]!;
      const seen: number[] = [];
      while (item.state === 'waiting' || item.state === 'flying') {
        game.update(STEP);
        if (item.state === 'flying') seen.push(game.itemY(item));
      }
      const spread = Math.max(...seen) - Math.min(...seen);
      if (variant === 0) expect(spread).toBe(0);
      else expect(spread).toBeGreaterThan(20);
      expect(Math.abs(seen.at(-1)! - item.baseY)).toBeLessThan(8);
    }
  });
});

describe('¡Ensarta!: el palo', () => {
  it('sigue la altura del puntero sin saltar', () => {
    const game = skewer();
    const start = game.stickY;
    expect(start).toBe(HEIGHT / 2);
    game.point(0);
    game.update(100);
    expect(start - game.stickY).toBeCloseTo(STICK.maxSpeed * 0.1, 0);
    game.update(400);
    expect(game.stickY).toBe(STICK.margin);
  });

  it('no se sale de la zona por abajo', () => {
    const game = skewer();
    game.point(10_000);
    game.update(600);
    expect(game.stickY).toBe(HEIGHT - STICK.margin);
  });
});

describe('¡Ensarta!: al cruzar la punta', () => {
  const margin = LEVELS[1].margin;

  it('centrada en el agujero se ensarta', () => {
    const game = skewer();
    const [first] = donuts(game);
    playUntilCrossed(game, first!, margin - 3);
    expect(first!.state).toBe('skewered');
    expect(game.skewered).toBe(1);
  });

  it('si solo se roza la masa, rebota y se pierde', () => {
    const game = skewer();
    const [first] = donuts(game);
    playUntilCrossed(game, first!, margin + 8);
    expect(first!.state).toBe('bounced');
    expect(game.skewered).toBe(0);
    expect(game.lost).toBe(1);
  });

  it('lejos, pasa de largo', () => {
    const game = skewer();
    const [first] = donuts(game);
    playUntilCrossed(game, first!, SIZES.outer + 30);
    expect(first!.state).toBe('passed');
    expect(game.lost).toBe(1);
  });

  it('pinchar el pato pierde en el acto', () => {
    const game = skewer();
    playUntilCrossed(game, duckOf(game), 0);
    expect(duckOf(game).state).toBe('popped');
    expect(game.result).toMatchObject({ success: false, score: 0 });
    expect(game.result!.timeLeftMs).toBeGreaterThan(0);
  });

  it('esquivar el pato no cuesta nada', () => {
    const game = skewer();
    const duck = duckOf(game);
    playUntilCrossed(game, duck, SIZES.duckHead + 10);
    expect(duck.state).toBe('dodged');
    expect(game.lost).toBe(0);
    expect(game.result).toBeUndefined();
  });

  it('a la tercera ensartada se gana, tras un instante para verla entrar', () => {
    const game = skewer();
    const pilot = createAutopilot(game);
    run(game, () => (game.skewered < NEEDED ? pilot.target() : undefined));
    expect(game.skewered).toBe(NEEDED);
    expect(game.result).toMatchObject({ success: true });
    const third = donuts(game)[NEEDED - 1]!;
    expect(game.elapsedMs).toBeGreaterThan(third.landAt);
    expect(game.elapsedMs).toBeLessThan(third.landAt + 400);
  });

  it('cuando ya no quedan rosquillas para llegar a tres, se falla', () => {
    for (const difficulty of DIFFICULTIES) {
      const game = skewer({ difficulty });
      const { donuts: total } = LEVELS[difficulty];
      const spare = total - NEEDED;
      const offsets = new Map(donuts(game).map((item) => [item, SIZES.outer + 30]));
      run(game, withOffsets(game, offsets));
      expect(game.lost).toBe(spare + 1);
      expect(game.result).toMatchObject({ success: false });
    }
  });

  it('sin tocar nada no se gana', () => {
    for (let i = 0; i < 200; i++) {
      const game = skewer({ difficulty: ((i % 3) + 1) as Difficulty, seed: `quieto-${i}` });
      run(game, () => undefined);
      expect(game.result).toMatchObject({ success: false, score: 0 });
    }
  });

  it('si se agota el tiempo, se falla', () => {
    const game = skewer();
    game.update(DURATION[1] * 2);
    expect(game.result).toMatchObject({ success: false, score: 0 });
  });

  it('una vez resuelto, nada cambia', () => {
    const game = skewer();
    playUntilCrossed(game, duckOf(game), 0);
    const { result, stickY, elapsedMs } = game;
    game.point(0);
    game.update(1000);
    expect(game.result).toBe(result);
    expect(game.stickY).toBe(stickY);
    expect(game.elapsedMs).toBe(elapsedMs);
  });

  it('cuanto más centrado, más puntos', () => {
    const score = (offset: number) => {
      const game = skewer();
      run(game, withOffsets(game, new Map(donuts(game).map((item) => [item, offset]))));
      return game.result!.score;
    };
    expect(score(0)).toBeGreaterThan(score(margin - 4));
    expect(score(0)).toBeLessThanOrEqual(100);
    expect(score(margin - 4)).toBeGreaterThan(0);
  });
});

describe('¡Ensarta!: dificultad y tamaños', () => {
  it('a más dificultad, menos margen, vuelos más cortos y más onda', () => {
    for (const [easy, hard] of [
      [1, 2],
      [2, 3],
    ] as const) {
      expect(LEVELS[hard].margin).toBeLessThan(LEVELS[easy].margin);
      expect(LEVELS[hard].flightMs).toBeLessThan(LEVELS[easy].flightMs);
      expect(LEVELS[hard].wave).toBeGreaterThan(LEVELS[easy].wave);
    }
  });

  it('toda rosquilla se ve venir: entra por la derecha con tiempo de sobra', () => {
    for (const difficulty of DIFFICULTIES) {
      const game = skewer({ difficulty });
      for (const item of game.items) expect(item.flightMs).toBeGreaterThanOrEqual(1000);
      const last = game.items.at(-1)!;
      expect(last.landAt).toBeLessThan(DURATION[difficulty] - 300);
    }
  });

  it('en hora punta todo se encoge y nada se sale', () => {
    const game = skewer({ height: RUSH_HEIGHT, variant: 1, difficulty: 3 });
    expect(game.scale).toBeCloseTo(RUSH_HEIGHT / HEIGHT, 3);
    while (!game.result) {
      game.update(STEP);
      for (const item of game.items) {
        if (item.state !== 'flying') continue;
        const y = game.itemY(item);
        expect(y - SIZES.outer * game.scale).toBeGreaterThanOrEqual(0);
        expect(y + SIZES.outer * game.scale).toBeLessThanOrEqual(RUSH_HEIGHT);
      }
    }
  });

  it('con cualquier semilla se puede ganar, también en hora punta, deprisa y a 30 fotogramas', () => {
    for (let i = 0; i < 150; i++) {
      for (const difficulty of DIFFICULTIES) {
        for (const variant of [0, 1]) {
          const game = skewer({
            difficulty,
            variant,
            seed: `gana-${i}`,
            height: i % 2 ? RUSH_HEIGHT : HEIGHT,
            durationMs: DURATION[difficulty] / (i % 3 === 0 ? 1.3 : 1),
          });
          const pilot = createAutopilot(game);
          run(game, () => pilot.target(), i % 4 === 0 ? 1000 / 30 : STEP);
          expect(game.result, `semilla ${i}, ${difficulty}, ${variant}`).toMatchObject({
            success: true,
          });
        }
      }
    }
  });
});

describe('¡Ensarta!: sin mirar no se gana', () => {
  const SEEDS = 400;
  /** Parte de las partidas que gana quien mueve el palo sin mirar la pantalla. */
  function winRate(difficulty: Difficulty, strategy: (seed: number) => (ms: number) => number) {
    let wins = 0;
    for (let i = 0; i < SEEDS; i++) {
      const game = skewer({ difficulty, variant: i % 2, seed: `ciego-${i}` });
      const move = strategy(i);
      run(game, () => move(game.elapsedMs));
      if (game.result!.success) wins++;
    }
    return wins / SEEDS;
  }

  /** Arriba y abajo a ritmo fijo. */
  const sweep = (periodMs: number) => (seed: number) => {
    const phase = createRng(`fase-${seed}`).next();
    return (ms: number) => {
      const t = (ms / periodMs + phase) % 1;
      return STICK.margin + Math.abs(t * 2 - 1) * (HEIGHT - STICK.margin * 2);
    };
  };

  /** Saltos a una altura cualquiera cada cierto tiempo. */
  const jumps = (everyMs: number) => (seed: number) => (ms: number) =>
    createRng(`salto-${seed}-${Math.floor(ms / everyMs)}`).next() * HEIGHT;

  it('ni con vaivenes ni a saltos se gana más de una de cada ocho', () => {
    for (const difficulty of DIFFICULTIES) {
      for (const period of [300, 500, 800, 1100, 1600, 2200]) {
        expect(winRate(difficulty, sweep(period)), `vaivén ${period}`).toBeLessThan(0.125);
      }
      for (const every of [150, 300, 600, 1000]) {
        expect(winRate(difficulty, jumps(every)), `saltos ${every}`).toBeLessThan(0.125);
      }
    }
  });

  it('ir solo arriba y abajo al compás de las rosquillas también lo castiga el pato', () => {
    // Sabe el ritmo (una arriba, otra abajo) pero no mira: no sabe cuándo viene el pato.
    for (const difficulty of DIFFICULTIES) {
      let wins = 0;
      for (let i = 0; i < SEEDS; i++) {
        const game = skewer({ difficulty, seed: `ritmo-${i}` });
        const landings = game.items.map(({ landAt }) => landAt);
        let side = i % 2 ? 1 : -1;
        let index = 0;
        run(game, () => {
          if (game.elapsedMs > landings[index]!) {
            index++;
            side = -side;
          }
          return HEIGHT / 2 + side * 90;
        });
        if (game.result!.success) wins++;
      }
      expect(wins / SEEDS).toBeLessThan(0.3);
    }
  });
});
