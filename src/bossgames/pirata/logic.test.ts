import { describe, expect, it } from 'vitest';
import type { BossEvents } from '../../core/boss';
import { createEventBus } from '../../core/events';
import { createRng } from '../../core/rng';
import type { Point } from '../../ui/coords';
import { createSmoke, SMOKE, type Smoke, type SmokeEvents, type SmokeRules } from './logic';

const EVENTS = [
  'pieceAdded',
  'pieceEaten',
  'bossEnded',
  'signalSent',
  'coughWarn',
  'coughed',
  'cleared',
  'spoiled',
  'windWarn',
  'windBlew',
  'finaleStarted',
  'drowned',
] as const;

function setup({
  rules = {},
  seed = 'humo',
  speed = 1,
}: { rules?: Partial<SmokeRules>; seed?: string; speed?: number } = {}) {
  const bus = createEventBus<BossEvents & SmokeEvents>();
  const log: [string, unknown][] = [];
  for (const name of EVENTS) bus.on(name, (data) => log.push([name, data]));
  const game = createSmoke({ bus, rng: createRng(seed), speed, rules: { ...SMOKE, ...rules } });
  const names = () => log.map(([name]) => name);
  return { game, log, names };
}

/** Sin viento ni tos, para probar lo demás. */
const CALM = { windAfterMs: 1e9, coughFirstMs: 1e9 };

const until = (game: Smoke, done: () => boolean, stepMs = 10) => {
  for (let ms = 0; !done(); ms += stepMs) {
    if (ms > 120_000) throw new Error('No ha ocurrido');
    game.advance(stepMs);
  }
};
const ready = (game: Smoke) => until(game, () => game.signal !== null && game.step === 'draw');

/** Repasa los puntos, del principio al final o hasta `count`. */
function trace(game: Smoke, count = Infinity) {
  const { dots } = game.signal!;
  const id = game.signal!.id;
  let last: Point = dots[0]!;
  for (const dot of dots.slice(0, count)) {
    if (game.signal?.id !== id) return;
    game.drag(last, dot);
    last = dot;
  }
}
const draw = (game: Smoke) => {
  ready(game);
  trace(game);
};
const gain = (game: Smoke, pieces: number) => {
  while (game.pieces < pieces) draw(game);
};
/** Frota todos los borrones. */
const scrub = (game: Smoke) => {
  for (const { x, y } of [...game.blots]) {
    for (let i = 0; i < 6; i++) game.drag({ x: x - 20, y }, { x: x + 20, y });
  }
};

describe('repasar la silueta', () => {
  it('empieza en la fase 1 con una señal de puntos sin repasar', () => {
    const { game } = setup();
    expect(game.phase).toBe('learn');
    expect(game.signal!.dots.length).toBeGreaterThan(20);
    expect(game.signal!.head + game.signal!.tail).toBe(0);
    expect(game.pieces).toBe(0);
  });

  it('cada señal entera es un trozo y se manda al barco', () => {
    const { game, names } = setup();
    trace(game);
    expect(game.pieces).toBe(1);
    expect(names()).toEqual(['signalSent', 'pieceAdded']);
  });

  it('levantar el dedo no borra lo hecho', () => {
    const { game } = setup();
    trace(game, 10);
    const { head } = game.signal!;
    expect(head).toBeGreaterThanOrEqual(10);
    game.advance(3_000);
    expect(game.signal!.head).toBe(head);
  });

  it('perdona el pulso: vale pasar a 30 px de los puntos', () => {
    const { game } = setup();
    const { dots, id } = game.signal!;
    let last = { x: dots[0]!.x + 21, y: dots[0]!.y + 21 };
    for (const { x, y } of dots) {
      if (game.signal?.id !== id) break;
      const at = { x: x + 21, y: y + 21 };
      game.drag(last, at);
      last = at;
    }
    expect(game.pieces).toBe(1);
  });

  it('lejos de la silueta no avanza', () => {
    const { game } = setup();
    game.drag({ x: 0, y: 0 }, { x: 100, y: 0 });
    expect(game.signal!.head + game.signal!.tail).toBe(0);
  });

  it('no se salta un trozo grande de golpe', () => {
    const { game } = setup();
    const { dots } = game.signal!;
    const half = dots[Math.floor(dots.length / 2)]!;
    game.drag(half, half);
    expect(game.signal!.head + game.signal!.tail).toBe(0);
  });

  it('se puede empezar por el otro extremo', () => {
    const { game } = setup();
    const { dots, id } = game.signal!;
    let last = dots.at(-1)!;
    for (const dot of [...dots].reverse()) {
      if (game.signal?.id !== id) break;
      game.drag(last, dot);
      last = dot;
    }
    expect(game.pieces).toBe(1);
  });

  it('un movimiento largo y recto recorre todos los puntos que pisa', () => {
    const { game } = setup();
    const { dots } = game.signal!;
    game.drag(dots[0]!, dots[3]!);
    expect(game.signal!.head).toBeGreaterThanOrEqual(4);
  });

  it('en la fase 1 salen la tableta, la taza y el pan', () => {
    const { game } = setup({ rules: CALM });
    const seen = [];
    for (let i = 0; i < 3; i++) {
      ready(game);
      seen.push(game.signal!.name);
      trace(game);
    }
    expect(seen.sort()).toEqual(['pan', 'tableta', 'taza']);
  });

  it('en la fase 2 las siluetas son más largas y no se repiten seguidas', () => {
    const { game } = setup({ rules: CALM });
    const lengths = [];
    const names = [];
    for (let i = 0; i < 7; i++) {
      ready(game);
      lengths.push(game.signal!.dots.length);
      names.push(game.signal!.name);
      trace(game);
    }
    const mean = (a: number[]) => a.reduce((x, y) => x + y) / a.length;
    expect(mean(lengths.slice(3))).toBeGreaterThan(mean(lengths.slice(0, 3)));
    expect(new Set(names).size).toBe(7);
  });
});

describe('el viento', () => {
  const windy = () => {
    const made = setup({ rules: { coughFirstMs: 1e9 } });
    gain(made.game, 3);
    ready(made.game);
    trace(made.game, 20);
    return made;
  };

  it('avisa antes y luego deshace lo dibujado', () => {
    const { game, names } = windy();
    const drawn = game.signal!.head;
    until(game, () => game.wind !== null);
    expect(names()).toContain('windWarn');
    expect(game.wind).toMatchObject({ blowing: false });
    expect(game.signal!.head).toBe(drawn);
    until(game, () => game.wind?.blowing === true);
    game.advance(1_000);
    expect(game.signal!.head).toBeLessThan(drawn);
    expect(names()).toContain('windBlew');
    expect(game.pieces).toBe(3);
  });

  it('no sopla en la fase 1', () => {
    const { game, names } = setup();
    game.advance(20_000);
    expect(names()).not.toContain('windWarn');
  });
});

describe('la tos', () => {
  const coughing = (rules: Partial<SmokeRules> = {}) => {
    const made = setup({ rules: { windAfterMs: 1e9, ...rules } });
    gain(made.game, 3);
    ready(made.game);
    return made;
  };
  const coughs = (game: Smoke) => until(game, () => game.blots.length > 0);

  it('avisa antes de echar los borrones', () => {
    const { game, names } = coughing();
    until(game, () => game.coughWarning !== null);
    expect(game.blots).toEqual([]);
    expect(names()).toContain('coughWarn');
    coughs(game);
    expect(names()).toContain('coughed');
    expect(game.blots).toHaveLength(SMOKE.blots);
  });

  it('un borrón tapa sus puntos: no se repasa por debajo', () => {
    const { game } = coughing();
    coughs(game);
    trace(game);
    expect(game.pieces).toBe(3);
  });

  it('se limpian frotando y se puede acabar', () => {
    const { game, names } = coughing();
    coughs(game);
    scrub(game);
    expect(game.blots).toEqual([]);
    expect(names().filter((name) => name === 'cleared')).toHaveLength(SMOKE.blots);
    trace(game);
    expect(game.pieces).toBe(4);
  });

  it('el trozo perdido se repone con una silueta corta', () => {
    const { game } = coughing();
    coughs(game);
    game.advance(SMOKE.spoilMs + 10);
    trace(game);
    ready(game);
    expect(['tableta', 'taza', 'pan']).toContain(game.signal!.name);
  });

  it('un borrón sin limpiar cuesta un trozo y se van todos', () => {
    const { game, log } = coughing();
    coughs(game);
    game.advance(SMOKE.spoilMs + 10);
    expect(game.pieces).toBe(2);
    expect(game.blots).toEqual([]);
    expect(log.filter(([name]) => name === 'pieceEaten')).toEqual([
      ['pieceEaten', { pieces: 2, reason: 'hunger' }],
    ]);
  });
});

/** Juega bien hasta el final. */
const toFinale = (game: Smoke) => {
  gain(game, 7);
  ready(game);
};

describe('el final', () => {
  it('avisa una vez y para el reloj', () => {
    const { game, names } = setup({ rules: CALM });
    gain(game, 7);
    expect(game.phase).toBe('finale');
    expect(names().filter((name) => name === 'finaleStarted')).toHaveLength(1);
    const { leftMs } = game;
    game.advance(2_000);
    expect(game.leftMs).toBe(leftMs);
  });

  it('primero contesta el otro barco y luego se devuelve la peineta', () => {
    const { game } = setup({ rules: CALM });
    gain(game, 7);
    until(game, () => game.step === 'reply');
    const { dots } = game.signal!;
    game.drag(dots[0]!, dots[1]!);
    expect(game.signal!.head).toBe(0);
    ready(game);
    expect(game.signal!.name).toBe('peineta');
    expect(game.finale).toBeGreaterThan(0.9);
  });

  it('devuelta a tiempo, completa el pedido', () => {
    const { game, log } = setup({ rules: CALM });
    toFinale(game);
    trace(game);
    expect(game.phase).toBe('ended');
    expect(game.result).toMatchObject({ completed: true, pieces: 7, eaten: 0, coins: 80 });
    expect(log.filter(([name]) => name === 'bossEnded')).toHaveLength(1);
  });

  it('si no llega, pierde un trozo y acaba', () => {
    const { game, names } = setup({ rules: CALM });
    toFinale(game);
    game.advance(SMOKE.finaleMs + 10);
    expect(names()).toContain('drowned');
    expect(game.result).toMatchObject({ completed: false, pieces: 6, eaten: 1, coins: 69 });
  });
});

describe('el reloj', () => {
  it('sin tocar nada se acaba por tiempo y cobra en proporción', () => {
    const { game, log } = setup();
    game.advance(100_000);
    expect(game.result).toEqual({
      completed: false,
      pieces: 0,
      total: 7,
      eaten: 0,
      coins: 0,
      leftMs: 0,
    });
    expect(log.filter(([name]) => name === 'bossEnded')).toHaveLength(1);
  });

  it('un salto grande da lo mismo que muchos fotogramas', () => {
    const play = (stepMs: number) => {
      const { game, log } = setup();
      gain(game, 4);
      ready(game);
      for (let ms = 0; ms < 16_000; ms += stepMs) game.advance(stepMs);
      return [log.map(([name]) => name), game.pieces, game.leftMs, game.signal?.head];
    };
    expect(play(16_000)).toEqual(play(10));
  });

  it('la velocidad del día acorta los plazos', () => {
    const { game } = setup({ speed: 2 });
    gain(game, 3);
    ready(game);
    const before = game.leftMs;
    until(game, () => game.blots.length > 0);
    expect(before - game.leftMs).toBeLessThan(SMOKE.coughFirstMs);
  });
});

describe('el ritmo', () => {
  /**
   * Alguien normal: tarda en ponerse, repasa a 230 px/s y frota los borrones. `ignored` toses no las
   * limpia: sigue dibujando lo que puede y pierde el trozo.
   */
  function human(seed: string, ignored = 0) {
    const { game } = setup({ seed });
    const step = 10;
    let id = 0;
    let waitMs = 0;
    let at: Point = { x: 0, y: 0 };
    let coughs = 0;
    let blind = false;
    let hadBlots = false;
    for (let ms = 0; !game.result; ms += step) {
      if (ms > 200_000) throw new Error('No acaba');
      const signal = game.signal;
      const blots = game.blots;
      if (blots.length > 0 && !hadBlots) {
        blind = coughs++ < ignored;
        waitMs = 450;
      }
      hadBlots = blots.length > 0;
      if (waitMs > 0) waitMs -= step;
      else if (signal && game.step === 'draw') {
        if (signal.id !== id) {
          id = signal.id;
          at = signal.dots[0]!;
          waitMs = 600;
        } else if (blots.length > 0 && !blind) {
          const { x, y } = blots[0]!;
          const side = Math.floor(ms / 100) % 2 ? 18 : -18;
          // Frota a unos 400 px/s.
          game.drag({ x: x + side, y }, { x: x + side + 4, y });
        } else {
          const goal = signal.dots[Math.min(signal.head, signal.dots.length - 1)]!;
          const far = Math.hypot(goal.x - at.x, goal.y - at.y);
          const move = Math.min(1, 2.3 / (far || 1));
          const next = { x: at.x + (goal.x - at.x) * move, y: at.y + (goal.y - at.y) * move };
          game.drag(at, next);
          at = next;
        }
      }
      game.advance(step);
    }
    return game.result;
  }
  const seeds = Array.from({ length: 30 }, (_, i) => `s${i}`);
  const results = (ignored: number) => seeds.map((seed) => human(seed, ignored));
  const mean = (values: number[]) => values.reduce((a, b) => a + b) / values.length;

  it('sin fallos sobran unos 15 s', () => {
    const all = results(0);
    for (const result of all) expect(result).toMatchObject({ completed: true, eaten: 0 });
    const left = all.map(({ leftMs }) => leftMs);
    expect(mean(left)).toBeGreaterThan(13_000);
    expect(mean(left)).toBeLessThan(19_000);
    expect(Math.min(...left)).toBeGreaterThan(10_000);
  });

  it('con 3 fallos se llega justo al final', () => {
    const all = results(3);
    for (const result of all) expect(result).toMatchObject({ completed: true, eaten: 3 });
    expect(mean(all.map(({ leftMs }) => leftMs))).toBeLessThan(6_000);
  });
});
