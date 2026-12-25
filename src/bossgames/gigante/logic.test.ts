import { describe, expect, it } from 'vitest';
import type { BossEvents } from '../../core/boss';
import { createEventBus } from '../../core/events';
import { createRng } from '../../core/rng';
import { createTable, kindOf, ROLE, type Table, type TableEvents, type TableRules } from './logic';

const EVENTS = [
  'pieceAdded',
  'pieceEaten',
  'bossEnded',
  'rolled',
  'proofStarted',
  'proofDone',
  'struck',
  'pigeonWarned',
  'pigeonThrown',
  'pigeonReturned',
  'pigeonArrived',
  'finaleStarted',
  'pushed',
  'stopped',
] as const;

function setup({
  rules = {},
  seed = 'dado',
  speed = 1,
}: { rules?: Partial<TableRules>; seed?: string; speed?: number } = {}) {
  const bus = createEventBus<BossEvents & TableEvents>();
  const log: [string, unknown][] = [];
  for (const name of EVENTS) bus.on(name, (data) => log.push([name, data]));
  const game = createTable({ bus, rng: createRng(seed), speed, rules: { ...ROLE, ...rules } });
  const names = () => log.map(([name]) => name);
  return { game, log, names };
}

/** Pasa el tiempo en fotogramas hasta que se cumpla, con un tope por si nunca ocurre. */
const until = (game: Table, done: () => boolean, stepMs = 10) => {
  for (let ms = 0; !done(); ms += stepMs) {
    if (ms > 120_000) throw new Error('No ha ocurrido');
    game.advance(stepMs);
  }
};
/** Lanza el dado y deja que salga la prueba. */
const toProof = (game: Table) => {
  until(game, () => game.step === 'ready');
  game.roll();
  until(game, () => game.step === 'proof');
  return game.proof!;
};
/** Supera la prueba en curso. */
const solve = (game: Table) => {
  const id = game.proof!.id;
  while (game.proof?.id === id && game.step === 'proof') {
    const { kind, progress } = game.proof;
    if (kind === 'attack' || kind === 'fumble') game.hit();
    else if (kind === 'open') game.pull(1);
    else if (kind === 'spell') game.touchRune(progress);
    else game.advance(10);
  }
};
/** Juega bien hasta tener tantos trozos. */
const earn = (game: Table, pieces: number) => {
  while (game.pieces < pieces) {
    toProof(game);
    solve(game);
  }
};
/** La siguiente prueba de esa clase, superando las demás. */
const seek = (game: Table, kind: string) => {
  for (;;) {
    const proof = toProof(game);
    if (proof.kind === kind) return proof;
    solve(game);
  }
};
/** Que salga la prueba y se agote. */
const fail = (game: Table) => {
  const { id } = game.proof!;
  until(game, () => game.proof?.id !== id || game.step !== 'proof');
};
const long = { durationMs: 1_000_000, total: 99 };
const noPigeons = { pigeonFirstMs: 10_000_000 };

describe('el dado', () => {
  it('cada número da su prueba', () => {
    expect([1, 2, 7, 8, 13, 14, 19, 20].map(kindOf)).toEqual([
      'fumble',
      'attack',
      'attack',
      'open',
      'open',
      'spell',
      'spell',
      'crit',
    ]);
  });

  it('se lanza, rueda menos de un segundo, enseña el número y empieza la prueba', () => {
    const { game, names } = setup();
    expect(game.step).toBe('ready');
    expect(game.roll()).toBe(true);
    expect(game.roll()).toBe(false);
    expect(game.step).toBe('rolling');
    expect(ROLE.rollMs).toBeLessThan(1_000);
    game.advance(ROLE.rollMs);
    expect(game.step).toBe('shown');
    expect(kindOf(game.face)).toBe(game.proof!.kind);
    game.advance(ROLE.showMs);
    expect(game.step).toBe('proof');
    expect(names()).toEqual(['rolled', 'proofStarted']);
  });

  it('sin lanzar no pasa nada más que el tiempo', () => {
    const { game, names } = setup();
    game.advance(ROLE.durationMs);
    expect(game.result).toMatchObject({ completed: false, pieces: 0, leftMs: 0, coins: 0 });
    expect(names()).toEqual(['bossEnded']);
  });

  it('la fase 1 enseña las tres pruebas, sin 20 ni pifia', () => {
    for (const seed of ['a', 'b', 'c', 'd', 'e']) {
      const { game } = setup({ seed });
      const kinds = [];
      for (let i = 0; i < ROLE.learnPieces; i++) {
        kinds.push(toProof(game).kind);
        solve(game);
      }
      expect([...kinds].sort(), seed).toEqual(['attack', 'open', 'spell']);
    }
  });

  it('nunca sale la misma prueba tres veces seguidas', () => {
    for (let i = 0; i < 20; i++) {
      const { game } = setup({ seed: `s${i}`, rules: { ...long, ...noPigeons } });
      const kinds: string[] = [];
      for (let n = 0; n < 40; n++) {
        kinds.push(toProof(game).kind);
        solve(game);
      }
      for (let n = 2; n < kinds.length; n++)
        expect(new Set(kinds.slice(n - 2, n + 1)).size, kinds.join()).toBeGreaterThan(1);
      expect(new Set(kinds)).toContain('crit');
      expect(new Set(kinds)).toContain('fumble');
    }
  });

  it('la misma semilla tira lo mismo, y otra no', () => {
    const story = (seed: string) => {
      const { game } = setup({ seed });
      const faces = [];
      for (let i = 0; i < 6; i++) {
        toProof(game);
        faces.push(game.face);
        solve(game);
      }
      return faces.join();
    };
    expect(story('a')).toBe(story('a'));
    expect(story('a')).not.toBe(story('b'));
  });
});

describe('las pruebas', () => {
  it('¡ATACA!: hay que darle varias veces', () => {
    const { game } = setup({ rules: long });
    seek(game, 'attack');
    for (let i = 1; i < ROLE.attackHits; i++) expect(game.hit()).toBe(true);
    expect(game.pieces).toBeLessThan(ROLE.total);
    const before = game.pieces;
    game.hit();
    expect(game.pieces).toBe(before + 1);
    expect(game.hit()).toBe(false);
  });

  it('¡ABRE!: hay que correr los cerrojos hasta el final', () => {
    const { game } = setup({ rules: long });
    seek(game, 'open');
    const before = game.pieces;
    expect(game.pull(0.8)).toBe(false);
    for (let i = 0; i < ROLE.bolts; i++) expect(game.pull(1)).toBe(true);
    expect(game.pieces).toBe(before + 1);
  });

  it('¡HECHIZO!: las runas en orden; una fuera de orden vuelve a empezar', () => {
    const { game } = setup({ rules: long });
    const proof = seek(game, 'spell');
    expect([...proof.slots].sort()).toEqual([...Array(ROLE.runes).keys()]);
    const before = game.pieces;
    expect(game.touchRune(1)).toBe(false);
    expect(game.touchRune(0)).toBe(true);
    expect(game.touchRune(3)).toBe(false);
    expect(game.proof!.progress).toBe(0);
    for (let i = 0; i < ROLE.runes; i++) game.touchRune(i);
    expect(game.pieces).toBe(before + 1);
  });

  it('un gesto de otra prueba no cuenta', () => {
    const { game } = setup({ rules: long });
    seek(game, 'attack');
    expect(game.pull(1)).toBe(false);
    expect(game.touchRune(0)).toBe(false);
  });

  it('si se acaba su tiempo, se pierde un trozo y se vuelve a lanzar', () => {
    const { game, log } = setup();
    earn(game, 2);
    toProof(game);
    fail(game);
    expect(game.pieces).toBe(1);
    expect(log.at(-1)).toEqual(['pieceEaten', { pieces: 1, reason: 'failure' }]);
    until(game, () => game.step === 'ready');
  });

  it('sin trozos no hay nada que perder', () => {
    const { game, names } = setup();
    toProof(game);
    fail(game);
    expect(game.pieces).toBe(0);
    expect(names()).not.toContain('pieceEaten');
  });

  it('el 20 es un trozo gratis', () => {
    const { game } = setup({ rules: { ...long, ...noPigeons } });
    seek(game, 'crit');
    expect(game.face).toBe(20);
    const before = game.pieces;
    expect(game.hit()).toBe(false);
    game.advance(ROLE.critMs);
    expect(game.pieces).toBe(before + 1);
  });

  it('el 1 es una pifia: machacando se salva el trozo, y si no, se pierde otro', () => {
    const { game } = setup({ rules: { ...long, ...noPigeons } });
    seek(game, 'fumble');
    expect(game.face).toBe(1);
    const before = game.pieces;
    solve(game);
    expect(game.pieces).toBe(before + 1);
    seek(game, 'fumble');
    const held = game.pieces;
    fail(game);
    expect(game.pieces).toBe(held - 1);
  });

  it('en la fase 2 se va más deprisa, y con más velocidad aún más', () => {
    const { game } = setup({ rules: noPigeons });
    const learn = toProof(game).limitMs;
    solve(game);
    earn(game, ROLE.learnPieces);
    expect(game.phase).toBe('twist');
    const twist = seek(game, 'attack').limitMs;
    expect(twist).toBeLessThan(learn);
    const fast = setup({ speed: 2 }).game;
    expect(toProof(fast).limitMs).toBe(learn / 2);
  });
});

/** Llega a la fase 2, con la primera paloma en camino. */
const toPigeon = (options: Parameters<typeof setup>[0] = {}) => {
  const all = setup({ rules: long, ...options });
  earn(all.game, ROLE.learnPieces);
  until(all.game, () => all.game.step === 'ready');
  until(all.game, () => all.game.pigeon !== null);
  return all;
};

describe('las palomas', () => {
  it('en la fase 1 no hay', () => {
    const { game, names } = setup({ rules: long });
    game.advance(30_000);
    expect(game.pigeon).toBeNull();
    expect(names()).toEqual([]);
  });

  it('avisa antes de salir, y mientras avisa no se puede cazar', () => {
    const { game, names } = toPigeon();
    expect(game.pigeon!.flight).toBeNull();
    expect(game.grabPigeon()).toBe(false);
    expect(names().at(-1)).toBe('pigeonWarned');
    game.advance(ROLE.pigeonWarnMs);
    expect(game.pigeon!.flight).toBeGreaterThanOrEqual(0);
    expect(names().at(-1)).toBe('pigeonThrown');
  });

  it('si llega, arranca un trozo', () => {
    const { game, log } = toPigeon();
    const before = game.pieces;
    game.advance(ROLE.pigeonWarnMs + ROLE.pigeonFlyMs);
    expect(game.pigeon).toBeNull();
    expect(game.pieces).toBe(before - 1);
    expect(log.slice(-2)).toEqual([
      ['pigeonArrived', undefined],
      ['pieceEaten', { pieces: before - 1, reason: 'hunger' }],
    ]);
  });

  it('cazada se queda quieta, y devuelta ya no llega', () => {
    const { game, names } = toPigeon();
    const before = game.pieces;
    game.advance(ROLE.pigeonWarnMs + 100);
    expect(game.grabPigeon()).toBe(true);
    const { flight } = game.pigeon!;
    game.advance(3_000);
    expect(game.pigeon!.flight).toBe(flight);
    expect(game.dropPigeon(true)).toBe(true);
    expect(game.pigeon).toBeNull();
    expect(game.pieces).toBe(before);
    expect(names()).toContain('pigeonReturned');
  });

  it('soltada sin devolverla, sigue volando', () => {
    const { game } = toPigeon();
    game.advance(ROLE.pigeonWarnMs + 100);
    game.grabPigeon();
    game.dropPigeon(false);
    const before = game.pieces;
    game.advance(ROLE.pigeonFlyMs);
    expect(game.pieces).toBe(before - 1);
  });

  it('una sola a la vez, y la siguiente tarda', () => {
    const { game } = toPigeon();
    game.advance(ROLE.pigeonWarnMs);
    game.grabPigeon();
    game.dropPigeon(true);
    game.advance(ROLE.pigeonEveryMs - 20);
    expect(game.pigeon).toBeNull();
    game.advance(20);
    expect(game.pigeon).not.toBeNull();
  });

  it('da tiempo de más a la prueba en la que sale, y a la que empieza con ella volando', () => {
    const later = setup({ rules: { ...long, pigeonFirstMs: 100 } }).game;
    earn(later, ROLE.learnPieces);
    until(later, () => later.pigeon !== null);
    const flying = toProof(later);
    expect(later.pigeon).not.toBeNull();
    expect(flying.kind).not.toBe('crit');
    const base = ROLE.twist[flying.kind as keyof typeof ROLE.twist];
    expect(flying.limitMs).toBe(base + ROLE.pigeonBonusMs);

    // Sale a mitad de una prueba que ya ha empezado.
    const mid = setup({ rules: { ...long, pigeonFirstMs: 3_000 } }).game;
    earn(mid, ROLE.learnPieces);
    const proof = toProof(mid);
    expect(mid.pigeon).toBeNull();
    until(mid, () => mid.pigeon !== null);
    expect(mid.proof!.limitMs).toBe(proof.limitMs + ROLE.pigeonBonusMs);
  });
});

/** Lleva la partida hasta el final del dado. */
const toFinale = (options: Parameters<typeof setup>[0] = {}) => {
  const all = setup({ rules: noPigeons, ...options });
  earn(all.game, ROLE.total);
  until(all.game, () => all.game.finale !== null);
  return all;
};
const teeter = (game: Table) => until(game, () => game.finale?.state === 'teeter', 5);

describe('fase 3: el final', () => {
  it('con los 7 trozos el reloj se para y no hay palomas', () => {
    const { game } = toFinale({ rules: {} });
    expect(game.phase).toBe('finale');
    expect(game.pigeon).toBeNull();
    const { leftMs } = game;
    teeter(game);
    expect(game.leftMs).toBe(leftMs);
    expect(game.roll()).toBe(false);
  });

  it('empujando cada vez que va a pararse, sale el 20 y paga 80', () => {
    const { game, log } = toFinale();
    expect(game.push()).toBe(false);
    for (let i = 0; i < ROLE.pushes.length; i++) {
      teeter(game);
      expect(game.push()).toBe(true);
    }
    expect(game.face).toBe(20);
    expect(game.result).toMatchObject({ completed: true, pieces: 7, coins: ROLE.reward });
    expect(log.at(-1)).toEqual(['bossEnded', game.result]);
    expect(game.push()).toBe(false);
  });

  it('si se para antes del 20, pifia: se pierde un trozo y acaba', () => {
    const { game, names } = toFinale();
    teeter(game);
    game.push();
    teeter(game);
    game.advance(ROLE.finale.stopMs);
    expect(game.face).toBeLessThan(20);
    expect(game.result).toMatchObject({ completed: false, pieces: 6, eaten: 1, coins: 69 });
    expect(names().slice(-3)).toEqual(['stopped', 'pieceEaten', 'bossEnded']);
  });

  it('dura unos 6 segundos', () => {
    const { rollMs, stopMs, pushMs } = ROLE.finale;
    const human = rollMs + ROLE.pushes.length * (pushMs + stopMs / 2);
    expect(human).toBeGreaterThan(5_000);
    expect(human).toBeLessThan(7_500);
  });
});

describe('el reloj', () => {
  it('si se acaba el tiempo, paga en proporción y avisa una sola vez', () => {
    const { game, names } = setup();
    earn(game, 2);
    game.advance(ROLE.durationMs * 2);
    game.advance(ROLE.durationMs);
    expect(game.result).toMatchObject({ completed: false, leftMs: 0 });
    expect(game.result!.coins).toBe(Math.round((ROLE.reward * game.result!.pieces) / 7));
    expect(names().filter((name) => name === 'bossEnded')).toHaveLength(1);
    expect(game.proof).toBeNull();
    expect(game.roll()).toBe(false);
  });

  it('un salto grande de tiempo da lo mismo que muchos fotogramas', () => {
    const [jump, steps] = [setup().game, setup().game];
    for (const game of [jump, steps]) {
      earn(game, ROLE.learnPieces);
      until(game, () => game.step === 'ready');
    }
    jump.advance(20_000);
    for (let i = 0; i < 2_000; i++) steps.advance(10);
    expect(jump.pieces).toBe(steps.pieces);
    expect(jump.pigeon).toEqual(steps.pigeon);
    expect(jump.leftMs).toBeCloseTo(steps.leftMs);
  });
});

/**
 * Un jugador sin prisas: tarda 0,6 s en lanzar, lee la prueba y reacciona en 0,7 s y luego va a un gesto
 * cada tanto; a la paloma la devuelve 0,9 s después de que salga. Falla las `misses` primeras pruebas a
 * partir de la tercera (la pifia y el 20 no cuentan). Devuelve lo que sobra, o `null`.
 */
function ordinaryPlayer(seed: string, misses = 0): number | null {
  const { game } = setup({ seed });
  let proofs = 0;
  let proofId = 0;
  let missing = false;
  let waitMs = 600;
  let pigeonMs = 0;
  while (game.phase === 'learn' || game.phase === 'twist') {
    const { pigeon, proof } = game;
    // Un solo dedo: mientras va a por la paloma, deja lo demás.
    if (pigeon && pigeon.flight !== null && (pigeonMs += 10) >= 600) {
      game.grabPigeon();
      if (pigeonMs >= 1_000) {
        game.dropPigeon(true);
        pigeonMs = 0;
      }
    } else if (game.step === 'ready') {
      waitMs -= 10;
      if (waitMs <= 0) {
        game.roll();
        waitMs = 600;
      }
    } else if (game.step === 'proof' && proof && proof.kind !== 'crit') {
      if (proof.id !== proofId) {
        proofId = proof.id;
        waitMs = 700;
        if (proof.kind !== 'fumble') proofs++;
        missing = proof.kind !== 'fumble' && proofs > 2 && proofs <= 2 + misses;
      }
      waitMs -= 10;
      if (!missing && waitMs <= 0) {
        if (proof.kind === 'open') {
          game.pull(1);
          waitMs = 800;
        } else if (proof.kind === 'spell') {
          game.touchRune(proof.progress);
          waitMs = 450;
        } else {
          game.hit();
          waitMs = proof.kind === 'attack' ? 350 : 220;
        }
        if (game.step !== 'proof') waitMs = 600;
      }
    }
    game.advance(10);
  }
  return game.phase === 'finale' ? game.leftMs : null;
}

describe('el ritmo', () => {
  const seeds = Array.from({ length: 80 }, (_, i) => `ritmo-${i}`);
  const play = (misses: number) => seeds.map((seed) => ordinaryPlayer(seed, misses));
  const lost = (misses: number) =>
    play(misses).filter((spare) => spare === null).length / seeds.length;

  it('quien no falla llega al final con tiempo de sobra, pero sin relajarse', () => {
    const spare = play(0).map((ms) => ms ?? 0);
    const mean = spare.reduce((a, b) => a + b) / spare.length;
    expect(Math.min(...spare)).toBeGreaterThan(8_000);
    expect(mean).toBeGreaterThan(11_000);
    expect(mean).toBeLessThan(20_000);
  });

  it('un fallo se perdona, y tres ponen en peligro el final', () => {
    expect(lost(1)).toBe(0);
    expect(lost(2)).toBeLessThan(0.4);
    expect(lost(3)).toBeGreaterThan(0.5);
  });
});
