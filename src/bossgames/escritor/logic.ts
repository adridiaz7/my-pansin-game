/**
 * «Tacha la frase», el juego del escritor (GDD §6.3): lo que escribe se cumple en cuanto pone el punto.
 * No sabe de píxeles ni de Phaser: la vista dice qué palabras se han cruzado, no dónde.
 */
import type { BossEvents, BossFight, BossResult } from '../../core/boss';
import type { EventBus } from '../../core/events';
import { pick, type Rng } from '../../core/rng';

/** Todos los números del juego. Los tiempos de escritura se dividen entre la velocidad del día. */
export const WRITER = {
  durationMs: 45_000,
  /** Trozos de la bellota, cuántos se ganan en la fase 1 y monedas por la bellota entera. */
  total: 7,
  learnPieces: 3,
  reward: 80,
  /** `letterMs`: cada letra. `dotMs`: lo que tarda el punto tras la última, el margen para tachar. */
  learn: { letterMs: 80, dotMs: 1_800 },
  twist: { letterMs: 60, dotMs: 1_700 },
  /**
   * Lo que se ve cómo ha quedado antes de la siguiente frase: poco si no ha pasado nada malo, para no
   * frenar; más si algo ha caído o ha robado, que hay que verlo.
   */
  goodRestMs: 450,
  restMs: 900,
  /** Tras tachar la que no era: sin poder tocar, y la frase (ya perdida) se acaba de escribir antes. */
  stunMs: 600,
  doomedHaste: 2,
  /** Lo que tarda un ladrón en llegar a la bellota. */
  thiefMs: 2_200,
  /** El «Fin»: tres letras muy despacio y el punto. Unos 6 s en total. */
  finale: { letterMs: 700, dotMs: 3_900 },
  /** En la fase 2, de cada tanda de frases, cuántas hay de cada clase. */
  twistMix: ['threat', 'threat', 'thief', 'thief', 'harmless', 'harmless'],
} as const satisfies Record<string, unknown>;

export type WriterRules = {
  [K in keyof typeof WRITER]: (typeof WRITER)[K] extends number
    ? number
    : (typeof WRITER)[K] extends readonly string[]
      ? readonly LineKind[]
      : { letterMs: number; dotMs: number };
};

export type LineKind = 'threat' | 'thief' | 'harmless';

export interface MarkedPhrase {
  readonly text: string;
  /** La que hay que tachar. */
  readonly word: string;
}

export interface WriterPhrases {
  readonly threats: readonly MarkedPhrase[];
  readonly thieves: readonly MarkedPhrase[];
  readonly harmless: readonly string[];
}

export interface Word {
  /** Como se escribe, con sus signos. */
  readonly text: string;
  /** Sin signos: para compararla con la marcada. */
  readonly clean: string;
  /** Posición de su primera letra y la siguiente a la última, dentro de la frase. */
  readonly start: number;
  readonly end: number;
}

/** Parte una frase en palabras. El punto final no es de ninguna: lo pone la pluma al cumplirla. */
export function wordsOf(text: string): Word[] {
  let start = 0;
  return text
    .replace(/\.$/, '')
    .split(' ')
    .map((word) => {
      const end = start + word.length;
      const item = { text: word, clean: word.replace(/[^\p{L}\p{N}]/gu, ''), start, end };
      start = end + 1;
      return item;
    });
}

export interface Line {
  readonly id: number;
  readonly kind: LineKind;
  readonly text: string;
  readonly words: readonly Word[];
  /** La palabra que hay que tachar; `null` si no hay ninguna. */
  readonly target: number | null;
  /** En la fase 1 la palabra peligrosa sale en rojo. */
  readonly tinted: boolean;
}

/** Cómo ha acabado una frase. `hit`: se ha cumplido la amenaza. */
export type Outcome = 'saved' | 'hit' | 'harmless' | 'stolen' | 'caught';

export interface WriterEvents {
  saved: { line: Line; word: number };
  wrong: { line: Line; word: number };
  /** Se ha cumplido una amenaza: cae sobre la bellota, haya o no trozos que perder. */
  fell: { line: Line };
  thiefOut: { line: Line };
  caught: { line: Line };
  /** No ha llegado el «…al»: cierra el libro de golpe. */
  slammed: undefined;
}

export interface Writer extends BossFight {
  readonly phase: 'learn' | 'twist' | 'finale' | 'ended';
  /** La frase de la página; `null` en el final. */
  readonly line: Line | null;
  /** Letras ya escritas. */
  readonly written: number;
  readonly fullyWritten: boolean;
  wordWritten(word: number): boolean;
  /** Lo que lleva la pluma camino del punto, de 0 a 1. */
  readonly dot: number;
  /** `null` mientras la frase sigue en juego. */
  readonly outcome: Outcome | null;
  /** Se ha tachado la que no era: ya no se puede salvar. */
  readonly doomed: boolean;
  readonly stunned: boolean;
  /** El ladrón que corre hacia la bellota: cuánto lleva recorrido, de 0 a 1. */
  readonly thief: { readonly progress: number } | null;
  /** El «Fin»: letras escritas y lo que lleva recorrido hasta el punto, de 0 a 1. */
  readonly finale: { readonly written: number; readonly progress: number } | null;
  /**
   * Las palabras que ha cruzado un trazo. `released`: si ya se ha levantado el dedo; hasta entonces,
   * cruzar otra no cuenta, porque aún puede llegar a la buena. `true` si ha tenido efecto.
   */
  strike(words: readonly number[], released: boolean): boolean;
  catchThief(): boolean;
  /** Pone el «…al» detrás del «Fin». */
  addEnding(): boolean;
}

const FIN_LETTERS = 3;

/** Una bolsa: no repite nada hasta que ha salido todo. */
function bagOf<T>(rng: Rng, items: readonly T[]): () => T {
  if (items.length === 0) throw new RangeError('El escritor necesita frases de todas las clases');
  let bag: T[] = [];
  return () => {
    if (bag.length === 0) bag = [...items];
    const item = pick(rng, bag);
    bag.splice(bag.indexOf(item), 1);
    return item;
  };
}

export function createWriter({
  bus,
  rng,
  phrases,
  rules = WRITER,
  speed = 1,
}: {
  bus: EventBus<BossEvents & WriterEvents>;
  rng: Rng;
  phrases: WriterPhrases;
  rules?: WriterRules;
  speed?: number;
}): Writer {
  const { total } = rules;
  const nextThreat = bagOf(rng, phrases.threats);
  const nextThief = bagOf(rng, phrases.thieves);
  const nextHarmless = bagOf(rng, phrases.harmless);
  const nextKind = bagOf(rng, rules.twistMix);

  let phase: Writer['phase'] = 'learn';
  /** Qué se está esperando; `remainingMs` es lo que falta. */
  let step: 'write' | 'thief' | 'rest' | 'fin' = 'write';
  let remainingMs = 0;
  let letterMs = 0;
  let dotMs = 0;
  let line: Line | null = null;
  let outcome: Outcome | null = null;
  let doomed = false;
  let pieces = 0;
  let eaten = 0;
  let leftMs = rules.durationMs;
  let stunMs = 0;
  let nextId = 1;
  let result: BossResult | null = null;

  const writeMs = () => (step === 'fin' ? FIN_LETTERS : line!.words.at(-1)!.end) * letterMs + dotMs;

  const written = () => {
    if (!line) return 0;
    const letters = line.words.at(-1)!.end;
    if (step !== 'write') return letters;
    // El margen absorbe los decimales de dividir entre la velocidad.
    return Math.min(letters, Math.floor((writeMs() - remainingMs) / letterMs + 1e-6));
  };

  const wordWritten = (word: number) => {
    const item = line?.words[word];
    return item !== undefined && written() >= item.end;
  };

  const startLine = () => {
    const kind = phase === 'learn' ? 'threat' : nextKind();
    const phrase =
      kind === 'harmless'
        ? { text: nextHarmless(), word: null }
        : kind === 'thief'
          ? nextThief()
          : nextThreat();
    const words = wordsOf(phrase.text);
    const target =
      phrase.word === null ? null : words.findIndex(({ clean }) => clean === phrase.word);
    line = { id: nextId++, kind, text: phrase.text, words, target, tinted: phase === 'learn' };
    const pace = phase === 'learn' ? rules.learn : rules.twist;
    letterMs = pace.letterMs / speed;
    dotMs = pace.dotMs / speed;
    step = 'write';
    outcome = null;
    doomed = false;
    remainingMs = writeMs();
  };

  const settle = (how: Outcome) => {
    outcome = how;
    step = 'rest';
    remainingMs = how === 'hit' || how === 'stolen' ? rules.restMs : rules.goodRestMs;
  };

  const gain = () => {
    pieces++;
    if (pieces === total) phase = 'finale';
    else if (pieces >= rules.learnPieces) phase = 'twist';
  };

  const lose = (reason: 'hunger' | 'failure') => {
    if (pieces === 0) return;
    pieces--;
    eaten++;
    bus.emit('pieceEaten', { pieces, reason });
  };

  const end = () => {
    phase = 'ended';
    line = null;
    const coins = Math.round((rules.reward * pieces) / total);
    result = { completed: pieces === total, pieces, total, eaten, coins, leftMs };
    bus.emit('bossEnded', result);
  };

  const fulfil = () => {
    const current = line!;
    if (current.kind === 'thief') {
      step = 'thief';
      remainingMs = rules.thiefMs;
      bus.emit('thiefOut', { line: current });
    } else if (current.kind === 'threat') {
      settle('hit');
      bus.emit('fell', { line: current });
      lose('failure');
    } else settle('harmless');
  };

  /** Se ha agotado la espera en curso. */
  const next = () => {
    if (step === 'write') fulfil();
    else if (step === 'thief') {
      settle('stolen');
      lose('hunger');
    } else if (step === 'fin') {
      bus.emit('slammed', undefined);
      lose('failure');
      end();
    } else if (phase === 'finale') {
      step = 'fin';
      line = null;
      letterMs = rules.finale.letterMs / speed;
      dotMs = rules.finale.dotMs / speed;
      remainingMs = writeMs();
    } else startLine();
  };

  startLine();

  return {
    get phase() {
      return phase;
    },
    get pieces() {
      return pieces;
    },
    total,
    get leftMs() {
      return leftMs;
    },
    get result() {
      return result;
    },
    get line() {
      return line;
    },
    get written() {
      return written();
    },
    get fullyWritten() {
      return line !== null && written() === line.words.at(-1)!.end;
    },
    wordWritten,
    get dot() {
      if (step !== 'write') return line ? 1 : 0;
      return Math.max(0, 1 - remainingMs / dotMs);
    },
    get outcome() {
      return outcome;
    },
    get doomed() {
      return doomed;
    },
    get stunned() {
      return stunMs > 0;
    },
    get thief() {
      return step === 'thief' && phase !== 'ended'
        ? { progress: 1 - remainingMs / rules.thiefMs }
        : null;
    },
    get finale() {
      if (step !== 'fin' || phase !== 'finale') return null;
      const elapsed = writeMs() - remainingMs;
      return {
        written: Math.min(FIN_LETTERS, Math.floor(elapsed / letterMs + 1e-6)),
        progress: elapsed / writeMs(),
      };
    },
    advance(dtMs) {
      if (!Number.isFinite(dtMs) || dtMs <= 0) return;
      stunMs = Math.max(0, stunMs - dtMs);
      // De suceso en suceso: un salto grande da lo mismo que muchos fotogramas.
      for (let restMs = dtMs; restMs > 0 && phase !== 'ended';) {
        const clocked = phase !== 'finale';
        const ms = Math.min(restMs, remainingMs, clocked ? leftMs : Infinity);
        restMs -= ms;
        remainingMs -= ms;
        if (clocked) leftMs -= ms;
        // En un empate manda el reloj.
        if (clocked && leftMs <= 0) end();
        else if (remainingMs <= 0) next();
      }
    },
    strike(words, released) {
      if (!line || step !== 'write' || phase === 'ended' || doomed || stunMs > 0) return false;
      const crossed = words.filter(wordWritten);
      if (crossed.length === 0) return false;
      const current = line;
      const { target } = current;
      // Se perdona rozar la de al lado, pero no vale tachar la frase entera.
      if (target !== null && crossed.length <= 2 && crossed.includes(target)) {
        gain();
        settle('saved');
        bus.emit('saved', { line: current, word: target });
        bus.emit('pieceAdded', { pieces });
        return true;
      }
      if (!released && crossed.length < 3) return false;
      doomed = true;
      stunMs = rules.stunMs;
      const haste = rules.doomedHaste;
      letterMs /= haste;
      dotMs /= haste;
      remainingMs /= haste;
      bus.emit('wrong', { line: current, word: crossed.find((word) => word !== target)! });
      return true;
    },
    catchThief() {
      if (step !== 'thief' || phase === 'ended' || stunMs > 0) return false;
      const current = line!;
      settle('caught');
      bus.emit('caught', { line: current });
      return true;
    },
    addEnding() {
      if (step !== 'fin' || phase !== 'finale') return false;
      end();
      return true;
    },
  };
}
