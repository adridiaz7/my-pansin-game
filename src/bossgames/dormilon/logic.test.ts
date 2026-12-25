import { describe, expect, it } from 'vitest';
import type { BossEvents } from '../../core/boss';
import { createEventBus } from '../../core/events';
import { createRng } from '../../core/rng';
import {
  BODIES,
  createSleeper,
  isPart,
  KIN,
  PARTS,
  SLEEPER,
  type Sleeper,
  type SleeperEvents,
  type SleeperRules,
} from './logic';

function setup({
  rules = {},
  seed = 'nube',
  speed = 1,
}: { rules?: Partial<SleeperRules>; seed?: string; speed?: number } = {}) {
  const bus = createEventBus<BossEvents & SleeperEvents>();
  const log: [string, unknown][] = [];
  for (const name of [
    'pieceAdded',
    'pieceEaten',
    'bossEnded',
    'picked',
    'guessed',
    'wrong',
    'gone',
    'silenced',
    'jumped',
    'woke',
    'finaleStarted',
  ] as const)
    bus.on(name, (data) => log.push([name, data]));
  const game = createSleeper({
    bus,
    rng: createRng(seed),
    speed,
    rules: { ...SLEEPER, ...rules },
  });
  const names = () => log.map(([name]) => name);
  return { game, log, names };
}

/** Pasa el tiempo en fotogramas hasta que se cumpla, con un tope por si nunca ocurre. */
const until = (game: Sleeper, done: () => boolean, stepMs = 10) => {
  for (let ms = 0; !done(); ms += stepMs) {
    if (ms > 120_000) throw new Error('No ha ocurrido');
    game.advance(stepMs);
  }
};
const nextDream = (game: Sleeper) =>
  until(game, () => game.dream !== null && game.outcome === null);
const rightCard = (game: Sleeper) =>
  game.dream!.cards.findIndex(
    (card) => game.dream!.answer.includes(card) && !game.dream!.picked.includes(card),
  );
const wrongCard = (game: Sleeper) =>
  game.dream!.cards.findIndex((card) => !game.dream!.answer.includes(card));
const guess = (game: Sleeper) => {
  while (game.outcome === null) game.choose(rightCard(game));
};
/** Juega bien hasta tener tantos trozos. */
const earn = (game: Sleeper, pieces: number) => {
  while (game.pieces < pieces) {
    nextDream(game);
    guess(game);
  }
};
const long = { durationMs: 1_000_000 };

describe('fase 1: aprender', () => {
  it('sueña un objeto entre 3 cartas que no se parecen entre sí', () => {
    for (let i = 0; i < 40; i++) {
      const { answer, cards } = setup({ seed: `a${i}` }).game.dream!;
      expect(answer).toHaveLength(1);
      expect(new Set(cards).size).toBe(3);
      expect(cards).toContain(answer[0]);
      for (const card of cards) {
        expect(isPart(card)).toBe(false);
        for (const other of cards) expect(KIN[card as 'pez']).not.toContain(other);
      }
    }
  });

  it('se va aclarando en unos 4 s, y más deprisa con más velocidad', () => {
    const slow = setup().game;
    const fast = setup({ speed: 2 }).game;
    expect(slow.clarity).toBe(0);
    slow.advance(SLEEPER.clearMs / 2);
    fast.advance(SLEEPER.clearMs / 2);
    expect(slow.clarity).toBeCloseTo(0.5);
    expect(fast.clarity).toBe(1);
  });

  it('acertar pronto paga el trozo entero', () => {
    const { game, names } = setup();
    game.advance(SLEEPER.quickMs);
    expect(game.value).toBe(1);
    expect(game.choose(rightCard(game))).toBe(true);
    expect(game.pieces).toBe(1);
    expect(game.values).toEqual([1]);
    expect(game.outcome).toBe('guessed');
    expect(names()).toEqual(['guessed', 'pieceAdded']);
    expect(game.choose(0)).toBe(false);
  });

  it('cuanto más se espera, menos paga, hasta la mitad', () => {
    const { game } = setup();
    game.advance((SLEEPER.quickMs + SLEEPER.clearMs) / 2);
    expect(game.value).toBeCloseTo(0.75);
    game.advance(SLEEPER.clearMs / 2);
    expect(game.value).toBe(0.5);
    guess(game);
    expect(game.values).toEqual([0.5]);
  });

  it('claro del todo y sin respuesta, el sueño se escapa sin dar ni quitar', () => {
    const { game, names } = setup();
    earn(game, 1);
    nextDream(game);
    game.advance(SLEEPER.clearMs + SLEEPER.lingerMs - 10);
    expect(game.outcome).toBeNull();
    game.advance(10);
    expect(game.outcome).toBe('gone');
    expect(game.pieces).toBe(1);
    expect(names().at(-1)).toBe('gone');
  });

  it('si se falla se revuelve: un trozo menos y otro sueño', () => {
    const { game, log } = setup();
    earn(game, 1);
    nextDream(game);
    const { id } = game.dream!;
    expect(game.choose(wrongCard(game))).toBe(true);
    expect(game.outcome).toBe('wrong');
    expect(game.pieces).toBe(0);
    expect(game.values).toEqual([]);
    expect(log.at(-1)).toEqual(['pieceEaten', { pieces: 0, reason: 'failure' }]);
    expect(game.choose(rightCard(game))).toBe(false);
    nextDream(game);
    expect(game.dream!.id).not.toBe(id);
  });

  it('sin trozos no hay nada que perder', () => {
    const { game, names } = setup();
    game.choose(wrongCard(game));
    expect(names()).toEqual(['wrong']);
  });

  it('una carta que no existe no cuenta', () => {
    const { game } = setup();
    expect(game.choose(7)).toBe(false);
  });
});

describe('fase 2: el sueño revuelto', () => {
  const twisted = (seed = 'nube') => {
    const all = setup({ rules: long, seed });
    earn(all.game, SLEEPER.learnPieces);
    nextDream(all.game);
    return all;
  };

  it('mezcla un objeto y un añadido, entre 4 o 5 cartas con parecidos', () => {
    const sizes = new Set<number>();
    for (let i = 0; i < 30; i++) {
      const { game } = twisted(`b${i}`);
      while (game.pieces < 6) {
        nextDream(game);
        const { answer, cards } = game.dream!;
        sizes.add(cards.length);
        expect(answer.map(isPart)).toEqual([false, true]);
        expect(new Set(cards).size).toBe(cards.length);
        for (const item of answer) expect(cards).toContain(item);
        const others = cards.filter((card) => !answer.includes(card));
        expect(others.some(isPart)).toBe(true);
        expect(others.some((card) => KIN[answer[0] as 'pez'].includes(card as 'pez'))).toBe(true);
        guess(game);
      }
    }
    expect(sizes).toEqual(new Set([4, 5]));
  });

  it('hacen falta las dos cartas', () => {
    const { game, log } = twisted();
    expect(game.phase).toBe('twist');
    game.choose(rightCard(game));
    expect(game.outcome).toBeNull();
    expect(game.pieces).toBe(3);
    expect(game.dream!.picked).toHaveLength(1);
    expect(log.at(-1)![0]).toBe('picked');
    // La misma otra vez no hace nada.
    expect(game.choose(game.dream!.cards.indexOf(game.dream!.picked[0]!))).toBe(false);
    game.choose(rightCard(game));
    expect(game.pieces).toBe(4);
  });

  it('fallar la segunda también quita un trozo, y no se vuelve a la fase 1', () => {
    const { game } = twisted();
    game.choose(rightCard(game));
    game.choose(wrongCard(game));
    expect(game.pieces).toBe(2);
    expect(game.phase).toBe('twist');
  });
});

describe('sin repetirse', () => {
  it('ni lo soñado ni las mismas cartas dos veces seguidas', () => {
    for (let i = 0; i < 20; i++) {
      const { game } = setup({ seed: `c${i}`, rules: { ...long, total: 40 } });
      let last: { answer: readonly string[]; cards: readonly string[] } | undefined;
      for (let n = 0; n < 30; n++) {
        nextDream(game);
        const { answer, cards } = game.dream!;
        if (last) {
          for (const item of answer) expect(last.answer).not.toContain(item);
          expect([...cards].sort()).not.toEqual([...last.cards].sort());
        }
        last = { answer, cards };
        guess(game);
      }
    }
  });

  it('salen todos los objetos y añadidos', () => {
    const { game } = setup({ rules: { ...long, total: 99 } });
    const seen = new Set<string>();
    for (let n = 0; n < 80; n++) {
      nextDream(game);
      for (const item of game.dream!.answer) seen.add(item);
      guess(game);
    }
    expect(seen).toEqual(new Set([...BODIES, ...PARTS]));
  });

  it('la misma semilla sueña lo mismo, y otra no', () => {
    const story = (seed: string) => {
      const { game } = setup({ seed });
      const dreams = [];
      while (game.pieces < 6) {
        nextDream(game);
        dreams.push(game.dream!.cards.join());
        guess(game);
      }
      return dreams.join(';');
    };
    expect(story('a')).toBe(story('a'));
    expect(story('a')).not.toBe(story('b'));
  });
});

/** Lleva la partida hasta que suenan los despertadores. */
const toFinale = (options: Parameters<typeof setup>[0] = {}) => {
  const all = setup(options);
  earn(all.game, SLEEPER.total);
  until(all.game, () => all.game.alarms !== null);
  return all;
};
const ringing = (game: Sleeper) => game.alarms!.findIndex((alarm) => alarm.ringing);
const silenceAll = (game: Sleeper) => {
  while (!game.result) game.silence(ringing(game));
};

describe('fase 3: los despertadores', () => {
  it('suenan con el reloj parado, cada uno en su sitio', () => {
    const { game } = toFinale();
    expect(game.phase).toBe('finale');
    expect(game.dream).toBeNull();
    expect(game.alarms).toHaveLength(SLEEPER.alarms);
    expect(new Set(game.alarms!.map(({ slot }) => slot)).size).toBe(SLEEPER.alarms);
    const { leftMs } = game;
    game.advance(2_000);
    expect(game.leftMs).toBe(leftMs);
    expect(game.noise).toBeGreaterThan(0.2);
  });

  it('avisa una sola vez, cuando ya suenan', () => {
    const { names } = setup();
    expect(names()).not.toContain('finaleStarted');
    const all = toFinale();
    all.game.advance(1_000);
    expect(all.names().filter((name) => name === 'finaleStarted')).toHaveLength(1);
    expect(all.names().at(-1)).toBe('finaleStarted');
  });

  it('uno solo se escapa, una o dos veces, a un sitio libre', () => {
    const jumps = new Set<number>();
    for (let i = 0; i < 20; i++) {
      const { game, names } = toFinale({ seed: `d${i}` });
      silenceAll(game);
      const count = names().filter((name) => name === 'jumped').length;
      jumps.add(count);
      expect(names().filter((name) => name === 'silenced')).toHaveLength(SLEEPER.alarms);
    }
    expect(jumps).toEqual(new Set([1, 2]));
  });

  it('al escaparse cambia de sitio y sigue sonando', () => {
    const { game } = toFinale();
    const i = game.alarms!.findIndex((alarm) => alarm.jumps > 0);
    const { slot } = game.alarms![i]!;
    expect(game.silence(i)).toBe(true);
    expect(game.alarms![i]!.ringing).toBe(true);
    expect(game.alarms![i]!.slot).not.toBe(slot);
    expect(new Set(game.alarms!.map((alarm) => alarm.slot)).size).toBe(SLEEPER.alarms);
  });

  it('apagados todos, la tarta de sueños entera paga 80', () => {
    const { game, log } = toFinale();
    silenceAll(game);
    expect(game.result).toMatchObject({
      completed: true,
      pieces: 7,
      coins: SLEEPER.reward,
    });
    expect(log.at(-1)).toEqual(['bossEnded', game.result]);
    expect(game.silence(0)).toBe(false);
  });

  it('si el ruido se llena, se despierta: un trozo menos y se acaba', () => {
    const { game, names } = toFinale();
    game.advance(SLEEPER.finaleMs - 10);
    expect(game.result).toBeNull();
    game.advance(10);
    expect(game.result).toMatchObject({ completed: false, pieces: 6, eaten: 1, coins: 69 });
    expect(names().slice(-3)).toEqual(['woke', 'pieceEaten', 'bossEnded']);
  });

  it('cada apagado frena el ruido', () => {
    const { game } = toFinale();
    const i = game.alarms!.findIndex((alarm) => alarm.jumps === 0);
    game.silence(i);
    game.advance(SLEEPER.finaleMs);
    expect(game.result).toBeNull();
  });

  it('da unos 6 segundos', () => {
    expect(SLEEPER.finaleMs).toBe(6_000);
  });
});

describe('el reloj', () => {
  it('si se acaba el tiempo, paga en proporción y avisa una sola vez', () => {
    const { game, names } = setup();
    earn(game, 2);
    game.advance(SLEEPER.durationMs);
    game.advance(SLEEPER.durationMs);
    expect(game.result).toMatchObject({
      completed: false,
      pieces: 2,
      leftMs: 0,
      coins: Math.round((SLEEPER.reward * 2) / 7),
    });
    expect(names().filter((name) => name === 'bossEnded')).toHaveLength(1);
    expect(game.dream).toBeNull();
    expect(game.choose(0)).toBe(false);
  });

  it('un salto grande de tiempo da lo mismo que muchos fotogramas', () => {
    const [jump, steps] = [setup().game, setup().game];
    for (const game of [jump, steps]) earn(game, SLEEPER.learnPieces);
    jump.advance(20_000);
    for (let i = 0; i < 2_000; i++) steps.advance(10);
    expect(jump.pieces).toBe(steps.pieces);
    expect(jump.dream).toEqual(steps.dream);
    expect(jump.outcome).toBe(steps.outcome);
    expect(jump.leftMs).toBeCloseTo(steps.leftMs);
  });
});

/**
 * Un jugador sin prisas: acierta a los 2,7 s (en la fase 2, toca a los 3 y a los 3,9) y falla los `misses`
 * primeros sueños a partir del tercero. Devuelve lo que sobra, o `null` si no llega al final.
 */
function ordinaryPlayer(seed: string, misses = 0): number | null {
  const { game } = setup({ seed });
  let dreams = 0;
  let id = 0;
  let seenMs = 0;
  while (game.phase === 'learn' || game.phase === 'twist') {
    const { dream } = game;
    if (dream && game.outcome === null) {
      if (dream.id !== id) {
        id = dream.id;
        seenMs = 0;
        dreams++;
      }
      seenMs += 10;
      const miss = dreams > 2 && dreams <= 2 + misses;
      const [first, second] = dream.answer.length === 1 ? [2_700, 0] : [3_000, 3_900];
      if (seenMs === first) game.choose(miss ? wrongCard(game) : rightCard(game));
      else if (seenMs === second) game.choose(rightCard(game));
    }
    game.advance(10);
  }
  return game.phase === 'finale' ? game.leftMs : null;
}

describe('el ritmo', () => {
  const seeds = Array.from({ length: 40 }, (_, i) => `ritmo-${i}`);
  const play = (misses: number) => seeds.map((seed) => ordinaryPlayer(seed, misses));
  const lost = (misses: number) =>
    play(misses).filter((spare) => spare === null).length / seeds.length;

  it('quien no falla llega al final con 10 a 16 s de sobra', () => {
    const spare = play(0).map((ms) => ms ?? 0);
    expect(Math.min(...spare)).toBeGreaterThan(10_000);
    expect(Math.max(...spare)).toBeLessThan(16_000);
  });

  it('dos fallos se perdonan, y tres ponen en peligro el final', () => {
    expect(lost(2)).toBe(0);
    expect(lost(3)).toBeGreaterThan(0.5);
  });
});
