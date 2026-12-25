import { describe, expect, it } from 'vitest';
import type { BossEvents } from '../../core/boss';
import { createEventBus } from '../../core/events';
import { createRng } from '../../core/rng';
import { es } from '../../i18n/es';
import {
  createWriter,
  wordsOf,
  WRITER,
  type Writer,
  type WriterEvents,
  type WriterPhrases,
  type WriterRules,
} from './logic';

const PHRASES: WriterPhrases = es.boss.escritor;

function setup({
  rules = {},
  seed = 'tinta',
  speed = 1,
}: { rules?: Partial<WriterRules>; seed?: string; speed?: number } = {}) {
  const bus = createEventBus<BossEvents & WriterEvents>();
  const log: [string, unknown][] = [];
  for (const name of [
    'pieceAdded',
    'pieceEaten',
    'bossEnded',
    'saved',
    'wrong',
    'fell',
    'thiefOut',
    'caught',
    'slammed',
  ] as const)
    bus.on(name, (data) => log.push([name, data]));
  const game = createWriter({
    bus,
    rng: createRng(seed),
    speed,
    phrases: PHRASES,
    rules: { ...WRITER, ...rules },
  });
  const names = () => log.map(([name]) => name);
  return { game, log, names };
}

/** Pasa el tiempo en fotogramas hasta que se cumpla, con un tope por si nunca ocurre. */
const until = (game: Writer, done: () => boolean, stepMs = 10) => {
  for (let ms = 0; !done(); ms += stepMs) {
    if (ms > 120_000) throw new Error('No ha ocurrido');
    game.advance(stepMs);
  }
};
/** La siguiente frase ya entera, con la pluma a punto de poner el punto. */
const nextLine = (game: Writer) =>
  until(game, () => game.line !== null && game.outcome === null && game.fullyWritten);
const strikeTarget = (game: Writer) => game.strike([game.line!.target!], false);
const otherWord = (game: Writer) => (game.line!.target === 0 ? 1 : 0);
/** Juega bien hasta tener tantos trozos. */
const earn = (game: Writer, pieces: number) => {
  while (game.pieces < pieces) {
    nextLine(game);
    if (game.line!.target !== null) strikeTarget(game);
    else until(game, () => game.outcome !== null);
  }
};
/** La siguiente frase de esa clase, dejando pasar bien las demás. */
const seek = (game: Writer, kind: 'threat' | 'thief' | 'harmless') => {
  for (;;) {
    nextLine(game);
    if (game.line!.kind === kind) return;
    if (game.line!.target !== null) strikeTarget(game);
    else until(game, () => game.outcome !== null);
  }
};
const long = { durationMs: 1_000_000 };

describe('las frases', () => {
  const marked = [...PHRASES.threats, ...PHRASES.thieves];
  const all = [...marked.map(({ text }) => text), ...PHRASES.harmless];

  it('hay unas 24, sin repetidas', () => {
    expect(all.length).toBeGreaterThanOrEqual(24);
    expect(new Set(all).size).toBe(all.length);
  });

  it('la palabra marcada está en su frase, y solo una vez', () => {
    for (const { text, word } of marked) {
      expect(
        wordsOf(text).filter((item) => item.clean === word),
        text,
      ).toHaveLength(1);
    }
  });

  it('son cortas: 5 palabras y 26 letras como mucho', () => {
    for (const text of all) {
      const words = wordsOf(text);
      expect(words.length, text).toBeLessThanOrEqual(5);
      expect(words.map(({ clean }) => clean).join('').length, text).toBeLessThanOrEqual(26);
      // Lo que cabe en una línea de la página.
      expect(words.map((item) => item.text).join(' ').length, text).toBeLessThanOrEqual(27);
    }
  });

  it('no repite ninguna hasta gastarlas', () => {
    const { game } = setup({ rules: { ...long, learnPieces: 99, total: 99 } });
    const seen: string[] = [];
    for (let i = 0; i < PHRASES.threats.length; i++) {
      nextLine(game);
      seen.push(game.line!.text);
      strikeTarget(game);
    }
    expect(new Set(seen).size).toBe(PHRASES.threats.length);
  });

  it('la misma semilla escribe lo mismo, y otra semilla no', () => {
    const story = (seed: string) => {
      const { game } = setup({ seed });
      const texts = [];
      while (game.pieces < 6) {
        nextLine(game);
        texts.push(game.line!.text);
        if (game.line!.target !== null) strikeTarget(game);
        else until(game, () => game.outcome !== null);
      }
      return texts.join();
    };
    expect(story('a')).toBe(story('a'));
    expect(story('a')).not.toBe(story('b'));
  });
});

describe('fase 1: aprender', () => {
  it('escribe letra a letra, y más deprisa con más velocidad', () => {
    const slow = setup().game;
    const fast = setup({ speed: 2 }).game;
    expect(slow.written).toBe(0);
    slow.advance(WRITER.learn.letterMs * 4);
    fast.advance(WRITER.learn.letterMs * 4);
    expect(slow.written).toBe(4);
    expect(fast.written).toBe(8);
    expect(slow.line!.kind).toBe('threat');
  });

  it('no se puede tachar lo que aún no está escrito', () => {
    const { game, names } = setup();
    expect(strikeTarget(game)).toBe(false);
    expect(names()).toEqual([]);
  });

  it('tachada antes del punto, se queda sin efecto y da un trozo', () => {
    const { game, names } = setup();
    nextLine(game);
    expect(strikeTarget(game)).toBe(true);
    expect(game.outcome).toBe('saved');
    expect(game.pieces).toBe(1);
    expect(names()).toEqual(['saved', 'pieceAdded']);
    expect(strikeTarget(game)).toBe(false);
  });

  it('vale cruzando de paso la palabra de al lado, pero no tachándolo todo', () => {
    const { game } = setup();
    nextLine(game);
    const target = game.line!.target!;
    expect(game.strike([target - 1, target], false)).toBe(true);
    nextLine(game);
    game.strike([0, 1, 2], false);
    expect(game.doomed).toBe(true);
  });

  it('si llega el punto, se cumple: cae sobre la bellota y se pierde un trozo', () => {
    const { game, log } = setup();
    earn(game, 1);
    nextLine(game);
    until(game, () => game.outcome !== null);
    expect(game.outcome).toBe('hit');
    expect(game.pieces).toBe(0);
    expect(log.at(-1)).toEqual(['pieceEaten', { pieces: 0, reason: 'failure' }]);
  });

  it('sin trozos no hay nada que perder', () => {
    const { game, names } = setup();
    nextLine(game);
    until(game, () => game.outcome !== null);
    expect(names()).toEqual(['fell']);
    expect(game.pieces).toBe(0);
  });

  it('el punto tarda lo suyo tras la última letra', () => {
    const { game } = setup();
    nextLine(game);
    game.advance(WRITER.learn.dotMs - 20);
    expect(game.outcome).toBeNull();
    expect(game.dot).toBeGreaterThan(0.9);
    game.advance(20);
    expect(game.outcome).toBe('hit');
  });
});

describe('tachar la que no era', () => {
  it('no cuenta hasta que se levanta el dedo, por si aún llega a la buena', () => {
    const { game } = setup();
    nextLine(game);
    expect(game.strike([otherWord(game)], false)).toBe(false);
    expect(game.doomed).toBe(false);
  });

  it('aturde un momento y la frase ya no se puede salvar', () => {
    const { game, names } = setup();
    nextLine(game);
    expect(game.strike([otherWord(game)], true)).toBe(true);
    expect(game.stunned).toBe(true);
    expect(game.doomed).toBe(true);
    expect(strikeTarget(game)).toBe(false);
    game.advance(WRITER.stunMs);
    expect(game.stunned).toBe(false);
    expect(strikeTarget(game)).toBe(false);
    until(game, () => game.outcome !== null);
    expect(game.outcome).toBe('hit');
    expect(names()).toContain('wrong');
  });
});

describe('fase 2: se complica', () => {
  it('empieza con 3 trozos, mezcla las tres clases y no retrocede', () => {
    const { game } = setup({ rules: { ...long, total: 99 } });
    earn(game, WRITER.learnPieces);
    expect(game.phase).toBe('twist');
    const kinds = new Set<string>();
    for (let i = 0; i < 6; i++) {
      nextLine(game);
      kinds.add(game.line!.kind);
      until(game, () => game.outcome !== null);
    }
    expect(kinds).toEqual(new Set(['threat', 'thief', 'harmless']));
    expect(game.phase).toBe('twist');
  });

  it('una frase inofensiva se deja acabar: ni quita ni da', () => {
    const { game } = setup({ rules: long });
    earn(game, WRITER.learnPieces);
    seek(game, 'harmless');
    const before = game.pieces;
    expect(game.line!.target).toBeNull();
    until(game, () => game.outcome !== null);
    expect(game.outcome).toBe('harmless');
    expect(game.pieces).toBe(before);
  });

  it('tachar en una inofensiva solo aturde', () => {
    const { game } = setup({ rules: long });
    earn(game, WRITER.learnPieces);
    seek(game, 'harmless');
    const before = game.pieces;
    game.strike([0], true);
    expect(game.stunned).toBe(true);
    until(game, () => game.outcome !== null);
    expect(game.pieces).toBe(before);
  });

  it('un ladrón tachado a tiempo da un trozo', () => {
    const { game } = setup({ rules: long });
    earn(game, WRITER.learnPieces);
    seek(game, 'thief');
    const before = game.pieces;
    strikeTarget(game);
    expect(game.pieces).toBe(before + 1);
    expect(game.thief).toBeNull();
  });

  it('si no, sale de la página, corre y roba un trozo', () => {
    const { game, log } = setup({ rules: long });
    earn(game, WRITER.learnPieces);
    seek(game, 'thief');
    const before = game.pieces;
    until(game, () => game.thief !== null);
    expect(game.pieces).toBe(before);
    game.advance(WRITER.thiefMs - 20);
    expect(game.thief!.progress).toBeGreaterThan(0.9);
    game.advance(20);
    expect(game.outcome).toBe('stolen');
    expect(game.pieces).toBe(before - 1);
    expect(log.at(-1)).toEqual(['pieceEaten', { pieces: before - 1, reason: 'hunger' }]);
  });

  it('tachado por el camino, no roba nada', () => {
    const { game, names } = setup({ rules: long });
    earn(game, WRITER.learnPieces);
    seek(game, 'thief');
    const before = game.pieces;
    expect(game.catchThief()).toBe(false);
    until(game, () => game.thief !== null);
    expect(game.catchThief()).toBe(true);
    expect(game.thief).toBeNull();
    expect(game.outcome).toBe('caught');
    expect(game.pieces).toBe(before);
    expect(names().at(-1)).toBe('caught');
  });
});

/** Lleva la partida hasta el «Fin». */
const toFinale = (options: Parameters<typeof setup>[0] = {}) => {
  const all = setup(options);
  earn(all.game, WRITER.total);
  return all;
};

describe('fase 3: el final', () => {
  it('con los 7 trozos el reloj se para', () => {
    const { game } = toFinale();
    expect(game.phase).toBe('finale');
    const { leftMs } = game;
    game.advance(3_000);
    expect(game.leftMs).toBe(leftMs);
    expect(game.result).toBeNull();
  });

  it('con «…al» antes del punto, la bellota entera paga 80', () => {
    const { game, log } = toFinale();
    until(game, () => game.finale !== null);
    game.advance(2_000);
    expect(game.addEnding()).toBe(true);
    expect(game.phase).toBe('ended');
    expect(game.result).toMatchObject({ completed: true, pieces: 7, coins: WRITER.reward });
    expect(log.at(-1)).toEqual(['bossEnded', game.result]);
    expect(game.addEnding()).toBe(false);
  });

  it('si llega el punto, cierra el libro y se pierde un trozo', () => {
    const { game, names } = toFinale();
    until(game, () => game.finale !== null);
    const { leftMs } = game;
    game.advance(WRITER.finale.letterMs * 3 + WRITER.finale.dotMs);
    expect(game.result).toMatchObject({ completed: false, pieces: 6, eaten: 1, coins: 69, leftMs });
    expect(names().slice(-3)).toEqual(['slammed', 'pieceEaten', 'bossEnded']);
  });

  it('da unos 6 segundos', () => {
    expect(WRITER.finale.letterMs * 3 + WRITER.finale.dotMs).toBe(6_000);
  });
});

describe('el reloj', () => {
  it('si se acaba el tiempo, paga en proporción y avisa una sola vez', () => {
    const { game, names } = setup();
    earn(game, 2);
    game.advance(WRITER.durationMs);
    game.advance(WRITER.durationMs);
    expect(game.result).toMatchObject({ completed: false, leftMs: 0 });
    expect(game.result!.coins).toBe(Math.round((WRITER.reward * game.result!.pieces) / 7));
    expect(names().filter((name) => name === 'bossEnded')).toHaveLength(1);
    expect(game.line).toBeNull();
    expect(game.strike([0], true)).toBe(false);
  });

  it('un salto grande de tiempo da lo mismo que muchos fotogramas', () => {
    const [jump, steps] = [setup().game, setup().game];
    for (const game of [jump, steps]) earn(game, WRITER.learnPieces);
    jump.advance(20_000);
    for (let i = 0; i < 2_000; i++) steps.advance(10);
    expect(jump.pieces).toBe(steps.pieces);
    expect(jump.line).toEqual(steps.line);
    expect(jump.outcome).toBe(steps.outcome);
    expect(jump.leftMs).toBeCloseTo(steps.leftMs);
  });
});

/**
 * Un jugador sin prisas: tacha 1,3 s después de ver la palabra (leyendo, 1,5 s en la fase 2) y falla las
 * `misses` primeras frases peligrosas a partir de la tercera. Devuelve lo que sobra, o `null`.
 */
function ordinaryPlayer(seed: string, misses = 0): number | null {
  const { game } = setup({ seed });
  let dangerous = 0;
  let seenMs = 0;
  while (game.phase === 'learn' || game.phase === 'twist') {
    const { line } = game;
    if (line && line.target !== null && game.outcome === null && game.wordWritten(line.target)) {
      seenMs += 10;
      if (seenMs >= (game.phase === 'learn' ? 1_300 : 1_500)) {
        dangerous++;
        const miss = dangerous > 2 && dangerous <= 2 + misses;
        if (miss) {
          until(game, () => game.outcome !== null || game.thief !== null);
          // El ladrón que se escapa, tampoco lo atrapa.
          if (game.thief) until(game, () => game.outcome !== null);
        } else strikeTarget(game);
        seenMs = 0;
      }
    }
    game.advance(10);
  }
  return game.phase === 'finale' ? game.leftMs : null;
}

describe('el ritmo', () => {
  const seeds = Array.from({ length: 60 }, (_, i) => `ritmo-${i}`);
  const play = (misses: number) => seeds.map((seed) => ordinaryPlayer(seed, misses));
  const lost = (misses: number) =>
    play(misses).filter((spare) => spare === null).length / seeds.length;

  it('quien no falla llega al final con tiempo de sobra, pero no tanto como para relajarse', () => {
    const spare = play(0).map((ms) => ms ?? 0);
    const mean = spare.reduce((a, b) => a + b) / spare.length;
    expect(Math.min(...spare)).toBeGreaterThan(12_000);
    expect(mean).toBeGreaterThan(15_000);
    expect(mean).toBeLessThan(21_000);
  });

  it('dos fallos se perdonan, y tres ponen en peligro el final', () => {
    expect(lost(2)).toBe(0);
    expect(lost(3)).toBeGreaterThan(0.5);
    expect(lost(4)).toBeGreaterThan(0.85);
  });
});
