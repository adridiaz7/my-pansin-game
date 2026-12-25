/**
 * «Ramen contra ventanas», el juego del informático (GDD §6.3): se echan los ingredientes en orden mientras
 * saltan ventanas emergentes. No sabe de píxeles ni de Phaser: la vista dice qué se ha tocado, no dónde.
 */
import type { BossEvents, BossFight, BossResult } from '../../core/boss';
import type { EventBus } from '../../core/events';
import { pick, randomInt, type Rng } from '../../core/rng';

export const INGREDIENTS = [
  'broth',
  'noodles',
  'egg',
  'nori',
  'naruto',
  'scallion',
  'pork',
] as const;
export type Ingredient = (typeof INGREDIENTS)[number];

/** `drop`: basta con echarlo. Los demás piden después un gesto sobre el cuenco. */
export type Gesture = 'drop' | 'hold' | 'stir' | 'tap';

/** Todos los números del juego. Los tiempos de las ventanas y del caldo se dividen entre la velocidad. */
export const RAMEN = {
  durationMs: 45_000,
  /** Trozos (un ingrediente cada uno), cuántos se ganan en la fase 1 y monedas por el ramen entero. */
  total: 7,
  learnPieces: 3,
  reward: 80,
  /** El gesto de cada ingrediente. `needed`: golpes, pasadas o milisegundos vertiendo. */
  recipe: {
    broth: { gesture: 'hold', needed: 2_000 },
    noodles: { gesture: 'stir', needed: 5 },
    egg: { gesture: 'tap', needed: 4 },
    nori: { gesture: 'drop', needed: 0 },
    naruto: { gesture: 'drop', needed: 0 },
    scallion: { gesture: 'tap', needed: 5 },
    pork: { gesture: 'tap', needed: 4 },
  } as Record<Ingredient, { gesture: Gesture; needed: number }>,
  /** Huecos de la bandeja: sobran dos, para que la posición cambie más. */
  slots: 9,
  /** Sin poder cocinar, tras echar lo que no era o tras un «¡ERROR!». */
  stunMs: 900,
  /** La primera ventana. */
  firstPopupMs: 2_500,
  /** Fase 1: lo que tarda la siguiente desde que se cierra la anterior. */
  learnGapMs: 4_000,
  /** Fase 2: sale una cada tanto, y cada una sin cerrar saca otra. */
  twistEveryMs: 4_200,
  multiplyMs: 3_800,
  /** Con tantas abiertas salta la cuenta atrás; si no se cierra alguna, «¡ERROR!». */
  maxPopups: 4,
  crashMs: 2_200,
  /** Veces que huye la X en la fase 2: de cada tanda de ventanas, unas no huyen. */
  dodgeMix: [0, 0, 1, 1, 2],
  /** El final: las preguntas, el tiempo para todas y lo que hay que esperar antes de contestar cada una. */
  questions: 3,
  finaleMs: 7_500,
  guardMs: 250,
};
export type RamenRules = Omit<typeof RAMEN, 'recipe' | 'dodgeMix'> & {
  recipe: Record<Ingredient, { gesture: Gesture; needed: number }>;
  dodgeMix: readonly number[];
};

export interface Question {
  readonly text: string;
  /** Si la respuesta buena es «sí». */
  readonly yes: boolean;
}

export interface RamenTexts {
  readonly popups: readonly unknown[];
  readonly lastQuestion: Question;
  readonly questions: readonly Question[];
}

export interface Popup {
  readonly id: number;
  /** Posición del texto en la lista de `es.ts`. */
  readonly text: number;
  /** Qué tapa. */
  readonly over: 'tray' | 'note';
  /** Desplazamiento dentro de esa zona, de 0 a 1. */
  readonly jitter: { readonly x: number; readonly y: number };
  /** Esquina de la X: 0 arriba derecha, 1 arriba izquierda, 2 abajo derecha, 3 abajo izquierda. */
  readonly corner: number;
  /** Veces que aún huirá la X. */
  readonly dodges: number;
}

export interface Work {
  readonly ingredient: Ingredient;
  readonly gesture: Exclude<Gesture, 'drop'>;
  /** De 0 a 1. */
  readonly progress: number;
}

export interface Finale {
  readonly index: number;
  readonly total: number;
  readonly question: Question;
  /** Si el «sí» está a la izquierda. */
  readonly yesFirst: boolean;
  /** Si el botón grande y llamativo es el malo. */
  readonly trap: boolean;
  /** Ya se puede contestar. */
  readonly ready: boolean;
  /** Tiempo gastado, de 0 a 1. */
  readonly progress: number;
}

export interface RamenEvents {
  /** Se ha echado el que tocaba y pide su gesto. */
  working: { ingredient: Ingredient };
  worked: { ingredient: Ingredient };
  added: { ingredient: Ingredient };
  wrong: { ingredient: Ingredient };
  /** Sale del cuenco al perder un trozo. */
  removed: { ingredient: Ingredient };
  popupOut: { popup: Popup };
  popupClosed: { popup: Popup };
  dodged: { popup: Popup };
  /** Demasiadas ventanas: se cierran todas. */
  crashed: undefined;
  answered: undefined;
  /** El final ha fallado: se cuelga el sistema. */
  hung: undefined;
}

export interface Ramen extends BossFight {
  readonly phase: 'learn' | 'twist' | 'finale' | 'ended';
  /** El orden de esta partida; los `pieces` primeros ya están en el cuenco. */
  readonly order: readonly Ingredient[];
  /** El que toca; `null` al final. */
  readonly next: Ingredient | null;
  /** Los huecos de la bandeja. */
  readonly tray: readonly (Ingredient | null)[];
  readonly work: Work | null;
  readonly stunned: boolean;
  /** De abajo arriba: la última es la que está encima. */
  readonly popups: readonly Popup[];
  /** Lo que queda para el «¡ERROR!», de 1 a 0; `null` si no hay peligro. */
  readonly crash: number | null;
  readonly finale: Finale | null;
  /** Se suelta un ingrediente en el cuenco. `true` si ha tenido efecto. */
  drop(ingredient: Ingredient): boolean;
  /** Un golpe. */
  tap(): boolean;
  /** Una pasada removiendo. */
  stir(): boolean;
  /** Se está vertiendo o se ha dejado de hacerlo. */
  hold(holding: boolean): void;
  pressClose(id: number): 'closed' | 'dodged' | null;
  answer(yes: boolean): boolean;
}

/** Una bolsa: no repite nada hasta que ha salido todo. */
function bagOf<T>(rng: Rng, items: readonly T[]): () => T {
  if (items.length === 0) throw new RangeError('El informático necesita textos');
  let bag: T[] = [];
  return () => {
    if (bag.length === 0) bag = [...items];
    const item = pick(rng, bag);
    bag.splice(bag.indexOf(item), 1);
    return item;
  };
}

function shuffle<T>(rng: Rng, items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(rng, 0, i);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

export function createRamen({
  bus,
  rng,
  texts,
  rules = RAMEN,
  speed = 1,
}: {
  bus: EventBus<BossEvents & RamenEvents>;
  rng: Rng;
  texts: RamenTexts;
  rules?: RamenRules;
  speed?: number;
}): Ramen {
  const { total, recipe } = rules;
  const nextText = bagOf(
    rng,
    texts.popups.map((_, i) => i),
  );
  const nextDodges = bagOf(rng, rules.dodgeMix);
  const nextOver = bagOf(rng, ['tray', 'tray', 'note'] as const);
  const order = shuffle(rng, INGREDIENTS);
  const questions = [texts.lastQuestion, ...shuffle(rng, texts.questions)].slice(
    0,
    rules.questions,
  );

  const newTray = () => {
    const empty = Array.from({ length: rules.slots - INGREDIENTS.length }, () => null);
    return shuffle<Ingredient | null>(rng, [...INGREDIENTS, ...empty]);
  };

  let phase: Ramen['phase'] = 'learn';
  let tray = newTray();
  let pieces = 0;
  let eaten = 0;
  let leftMs = rules.durationMs;
  let result: BossResult | null = null;
  let work: { ingredient: Ingredient; done: number; needed: number } | null = null;
  let holding = false;
  let stunMs = 0;
  let popups: (Popup & { multiplyMs: number })[] = [];
  let nextId = 1;
  /** Para la siguiente ventana. */
  let spawnMs = rules.firstPopupMs / speed;
  let crashMs: number | null = null;
  let question = 0;
  let elapsedMs = 0;
  let questionAtMs = 0;
  let asked = { yesFirst: true, trap: true };

  const neededFor = (ingredient: Ingredient) => {
    const { gesture, needed } = recipe[ingredient];
    return gesture === 'hold' ? needed / speed : needed;
  };

  const end = () => {
    phase = 'ended';
    popups = [];
    work = null;
    crashMs = null;
    const coins = Math.round((rules.reward * pieces) / total);
    result = { completed: pieces === total, pieces, total, eaten, coins, leftMs };
    bus.emit('bossEnded', result);
  };

  const lose = (reason: 'hunger' | 'failure') => {
    if (pieces === 0) return;
    pieces--;
    eaten++;
    // Lo que se estaba haciendo ya no toca.
    work = null;
    bus.emit('removed', { ingredient: order[pieces]! });
    bus.emit('pieceEaten', { pieces, reason });
  };

  const ask = () => {
    asked = { yesFirst: rng.next() < 0.5, trap: rng.next() < 0.75 };
    questionAtMs = elapsedMs;
  };

  const gain = (ingredient: Ingredient) => {
    pieces++;
    tray = newTray();
    if (pieces === total) {
      phase = 'finale';
      popups = [];
      crashMs = null;
      ask();
    } else if (pieces >= rules.learnPieces && phase === 'learn') {
      phase = 'twist';
      // La manía empieza enseguida.
      spawnMs = Math.min(spawnMs, 800 / speed);
    }
    bus.emit('added', { ingredient });
    bus.emit('pieceAdded', { pieces });
  };

  const finishWork = () => {
    const { ingredient } = work!;
    work = null;
    holding = false;
    bus.emit('worked', { ingredient });
    gain(ingredient);
  };

  const spawn = () => {
    const dodges = phase === 'twist' ? nextDodges() : 0;
    const popup = {
      id: nextId++,
      text: nextText(),
      over: nextOver(),
      jitter: { x: rng.next(), y: rng.next() },
      corner: 0,
      dodges,
      multiplyMs: rules.multiplyMs / speed,
    };
    popups.push(popup);
    bus.emit('popupOut', { popup });
    if (popups.length >= rules.maxPopups) crashMs ??= rules.crashMs / speed;
  };

  const crash = () => {
    popups = [];
    crashMs = null;
    spawnMs = rules.twistEveryMs / speed;
    stunMs = rules.stunMs;
    holding = false;
    bus.emit('crashed', undefined);
    lose('hunger');
  };

  const hang = () => {
    bus.emit('hung', undefined);
    lose('failure');
    end();
  };

  /** Cuánto falta para el siguiente suceso. */
  const untilNext = () => {
    if (phase === 'finale') return rules.finaleMs - elapsedMs;
    let ms = leftMs;
    if (stunMs > 0) ms = Math.min(ms, stunMs);
    if (crashMs !== null) ms = Math.min(ms, crashMs);
    if (holding && work) ms = Math.min(ms, work.needed - work.done);
    // Con el cupo lleno no salen más: solo corre la cuenta atrás.
    if (popups.length < rules.maxPopups) {
      if (phase === 'twist') {
        ms = Math.min(ms, spawnMs);
        for (const popup of popups) ms = Math.min(ms, popup.multiplyMs);
      } else if (popups.length === 0) ms = Math.min(ms, spawnMs);
    }
    return Math.max(0, ms);
  };

  const step = (ms: number) => {
    if (phase === 'finale') {
      elapsedMs += ms;
      if (elapsedMs >= rules.finaleMs - 1e-6) hang();
      return;
    }
    leftMs -= ms;
    stunMs = Math.max(0, stunMs - ms);
    // En un empate manda el reloj.
    if (leftMs <= 1e-6) {
      leftMs = 0;
      end();
      return;
    }
    if (holding && work) {
      work.done += ms;
      if (work.done >= work.needed - 1e-6) finishWork();
    }
    // Al acabar el caldo puede haber empezado el final.
    if ((phase as Ramen['phase']) === 'finale') return;
    if (crashMs !== null) {
      crashMs -= ms;
      if (crashMs <= 1e-6) {
        crash();
        return;
      }
    }
    if (popups.length >= rules.maxPopups) return;
    if (phase === 'twist') {
      spawnMs -= ms;
      for (const popup of [...popups]) {
        popup.multiplyMs -= ms;
        if (popup.multiplyMs <= 1e-6 && popups.length < rules.maxPopups) {
          popup.multiplyMs = rules.multiplyMs / speed;
          spawn();
        }
      }
      if (spawnMs <= 1e-6 && popups.length < rules.maxPopups) {
        spawnMs = rules.twistEveryMs / speed;
        spawn();
      }
    } else if (popups.length === 0) {
      spawnMs -= ms;
      if (spawnMs <= 1e-6) {
        spawnMs = rules.learnGapMs / speed;
        spawn();
      }
    }
  };

  const cooking = () => (phase === 'learn' || phase === 'twist') && stunMs === 0;

  const gesture = (kind: Gesture) =>
    cooking() && work !== null && recipe[work.ingredient].gesture === kind;

  const count = (kind: Gesture) => {
    if (!gesture(kind)) return false;
    work!.done++;
    if (work!.done >= work!.needed) finishWork();
    return true;
  };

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
    order,
    get next() {
      return order[pieces] ?? null;
    },
    get tray() {
      return tray;
    },
    get work() {
      if (!work) return null;
      const kind = recipe[work.ingredient].gesture as Work['gesture'];
      return { ingredient: work.ingredient, gesture: kind, progress: work.done / work.needed };
    },
    get stunned() {
      return stunMs > 0;
    },
    get popups() {
      return popups;
    },
    get crash() {
      return crashMs === null ? null : crashMs / (rules.crashMs / speed);
    },
    get finale() {
      if (phase !== 'finale') return null;
      return {
        index: question,
        total: questions.length,
        question: questions[question]!,
        ...asked,
        ready: elapsedMs - questionAtMs >= rules.guardMs,
        progress: elapsedMs / rules.finaleMs,
      };
    },
    advance(dtMs) {
      if (!Number.isFinite(dtMs) || dtMs <= 0) return;
      // De suceso en suceso: un salto grande da lo mismo que muchos fotogramas.
      for (let restMs = dtMs; restMs > 1e-6 && phase !== 'ended';) {
        const ms = Math.min(restMs, untilNext());
        restMs -= ms;
        step(ms);
      }
    },
    drop(ingredient) {
      if (!cooking() || work) return false;
      if (ingredient !== order[pieces]) {
        stunMs = rules.stunMs;
        bus.emit('wrong', { ingredient });
        lose('failure');
        return true;
      }
      if (recipe[ingredient].gesture === 'drop') gain(ingredient);
      else {
        work = { ingredient, done: 0, needed: neededFor(ingredient) };
        bus.emit('working', { ingredient });
      }
      return true;
    },
    tap: () => count('tap'),
    stir: () => count('stir'),
    hold(on) {
      holding = on && gesture('hold');
    },
    pressClose(id) {
      const popup = popups.find((item) => item.id === id);
      if (!popup || phase === 'ended') return null;
      if (popup.dodges > 0) {
        const corner = (popup.corner + randomInt(rng, 1, 3)) % 4;
        const moved = { ...popup, corner, dodges: popup.dodges - 1 };
        popups[popups.indexOf(popup)] = moved;
        bus.emit('dodged', { popup: moved });
        return 'dodged';
      }
      popups.splice(popups.indexOf(popup), 1);
      if (popups.length < rules.maxPopups) crashMs = null;
      // En la fase 1 el hueco cuenta desde que se cierra.
      if (phase === 'learn') spawnMs = rules.learnGapMs / speed;
      bus.emit('popupClosed', { popup });
      return 'closed';
    },
    answer(yes) {
      if (phase !== 'finale' || elapsedMs - questionAtMs < rules.guardMs) return false;
      if (yes !== questions[question]!.yes) {
        hang();
        return true;
      }
      bus.emit('answered', undefined);
      question++;
      if (question === questions.length) {
        question--;
        end();
      } else ask();
      return true;
    },
  };
}
