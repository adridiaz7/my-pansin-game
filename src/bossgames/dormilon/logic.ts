/**
 * «Adivina el sueño», el juego del dormilón (GDD §6.3): no dice lo que quiere, lo sueña, y el sueño se va
 * aclarando. No sabe de píxeles ni de Phaser: la vista dice qué carta o qué despertador se ha tocado.
 */
import type { BossEvents, BossFight, BossResult } from '../../core/boss';
import type { EventBus } from '../../core/events';
import { pick, type Rng } from '../../core/rng';

/** Todos los números del juego. Los tiempos del sueño y del final se dividen entre la velocidad del día. */
export const SLEEPER = {
  durationMs: 45_000,
  /** Trozos (sueños en el tarro), cuántos se ganan en la fase 1 y monedas por los siete. */
  total: 7,
  learnPieces: 3,
  reward: 80,
  /** Lo que tarda el sueño en verse claro, y lo que aguanta después antes de escaparse. */
  clearMs: 4_000,
  lingerMs: 1_500,
  /** Hasta aquí el trozo vale entero; de aquí a verse claro baja hasta `minValue`. */
  quickMs: 1_800,
  minValue: 0.5,
  /** Lo que se ve el resultado antes del siguiente sueño: menos tras un fallo, que ya cuesta bastante. */
  goodRestMs: 950,
  restMs: 650,
  /** En la fase 2, desde cuántos trozos hay 5 cartas en vez de 4. */
  hardPieces: 5,
  /** El final: cuántos despertadores, en cuántos sitios y lo que tarda el ruido en llenarse sin apagar. */
  alarms: 5,
  slots: 8,
  finaleMs: 6_000,
  /** La parte del ruido que no depende de cuántos suenan. */
  noiseFloor: 0.4,
  /** Las veces que se escapa el despertador saltarín. */
  minJumps: 1,
  maxJumps: 2,
} as const satisfies Record<string, number>;

export type SleeperRules = { [K in keyof typeof SLEEPER]: number };

/** Lo que puede soñar entero, o como base de una mezcla. */
export const BODIES = [
  'cruasan',
  'tetera',
  'pez',
  'calcetin',
  'paraguas',
  'cactus',
  'pato',
  'zapato',
  'llave',
  'seta',
  'sombrero',
  'gafas',
] as const;
/** Lo que se le pega a un objeto en la fase 2. */
export const PARTS = ['patas', 'alas', 'ruedas', 'cuernos'] as const;

export type Body = (typeof BODIES)[number];
export type Part = (typeof PARTS)[number];
export type Thing = Body | Part;

export const isPart = (thing: Thing): thing is Part => (PARTS as readonly Thing[]).includes(thing);

/** Los que se confunden con cada uno mientras está borroso: en la fase 1 no salen juntos; en la 2, sí. */
export const KIN: Readonly<Record<Body, readonly Body[]>> = {
  cruasan: ['sombrero', 'pez', 'gafas'],
  tetera: ['pato', 'zapato', 'sombrero'],
  pez: ['pato', 'cruasan', 'zapato'],
  calcetin: ['zapato', 'cactus', 'llave'],
  paraguas: ['seta', 'sombrero', 'llave'],
  cactus: ['seta', 'calcetin', 'paraguas'],
  pato: ['tetera', 'pez', 'zapato'],
  zapato: ['calcetin', 'pato', 'tetera'],
  llave: ['gafas', 'paraguas', 'calcetin'],
  seta: ['paraguas', 'sombrero', 'cactus'],
  sombrero: ['seta', 'cruasan', 'tetera'],
  gafas: ['llave', 'cruasan', 'paraguas'],
};

export interface Dream {
  readonly id: number;
  /** Un objeto; en la fase 2, el objeto y lo que se le ha pegado. */
  readonly answer: readonly Thing[];
  readonly cards: readonly Thing[];
  /** Las acertadas hasta ahora. */
  readonly picked: readonly Thing[];
}

export interface Alarm {
  readonly slot: number;
  readonly ringing: boolean;
  /** Las veces que aún se escapará al tocarlo. */
  readonly jumps: number;
}

/** Cómo ha acabado un sueño. `gone`: se ha escapado sin respuesta. */
export type Outcome = 'guessed' | 'wrong' | 'gone';

export interface SleeperEvents {
  /** Una de las dos, bien. */
  picked: { card: number };
  guessed: { card: number; value: number };
  wrong: { card: number };
  gone: undefined;
  silenced: { alarm: number };
  /** El saltarín se escapa: desde dónde. */
  jumped: { alarm: number; from: number };
  /** Empiezan a sonar los despertadores. */
  finaleStarted: undefined;
  /** El ruido se ha llenado. */
  woke: undefined;
}

export interface Sleeper extends BossFight {
  readonly phase: 'learn' | 'twist' | 'finale' | 'ended';
  /** El sueño de la nube; `null` en el final. */
  readonly dream: Dream | null;
  /** Lo claro que se ve, de 0 a 1. */
  readonly clarity: number;
  /** Lo que vale el trozo si se acierta ahora, de `minValue` a 1. */
  readonly value: number;
  /** `null` mientras el sueño sigue en juego. */
  readonly outcome: Outcome | null;
  /** Lo que vale cada trozo del tarro, de abajo arriba. */
  readonly values: readonly number[];
  /** Los despertadores; `null` hasta el final. */
  readonly alarms: readonly Alarm[] | null;
  /** Lo que lleva lleno el medidor de ruido, de 0 a 1: con él se le abre el ojo. */
  readonly noise: number;
  /** Toca una carta. `true` si ha tenido efecto. */
  choose(card: number): boolean;
  /** Toca un despertador. `true` si ha tenido efecto. */
  silence(alarm: number): boolean;
}

export function createSleeper({
  bus,
  rng,
  rules = SLEEPER,
  speed = 1,
}: {
  bus: EventBus<BossEvents & SleeperEvents>;
  rng: Rng;
  rules?: SleeperRules;
  speed?: number;
}): Sleeper {
  const { total } = rules;
  const clearMs = rules.clearMs / speed;
  const quickMs = rules.quickMs / speed;
  const dreamMs = clearMs + rules.lingerMs / speed;

  let phase: Sleeper['phase'] = 'learn';
  /** Qué se está esperando; `remainingMs` es lo que falta (salvo con los despertadores). */
  let step: 'dream' | 'rest' | 'alarms' = 'dream';
  let remainingMs = 0;
  let dream: Dream | null = null;
  let outcome: Outcome | null = null;
  let alarms: Alarm[] | null = null;
  let noise = 0;
  let leftMs = rules.durationMs;
  let nextId = 1;
  let result: BossResult | null = null;
  const values: number[] = [];
  let eaten = 0;

  const shuffle = <T>(items: readonly T[]): T[] => {
    const pool = [...items];
    return items.map(() => pool.splice(pool.indexOf(pick(rng, pool)), 1)[0]!);
  };

  /** Bolsas: cada objeto sale una vez antes de repetir, y nunca el del sueño anterior. */
  const bagOf = <T extends Thing>(items: readonly T[]) => {
    let bag: T[] = [];
    return (avoid: readonly Thing[]): T => {
      if (!bag.some((item) => !avoid.includes(item))) bag = [...items];
      const item = pick(
        rng,
        bag.filter((other) => !avoid.includes(other)),
      );
      bag.splice(bag.indexOf(item), 1);
      return item;
    };
  };
  const nextBody = bagOf(BODIES);
  const nextPart = bagOf(PARTS);

  const cardsFor = (answer: readonly Thing[]): Thing[] => {
    const body = answer[0] as Body;
    const cards: Thing[] = [...answer];
    const add = (from: readonly Thing[]) => {
      const free = from.filter((item) => !cards.includes(item));
      if (free.length > 0) cards.push(pick(rng, free));
    };
    if (answer.length === 1) {
      const alike = (a: Body, b: Body) => KIN[a].includes(b) || KIN[b].includes(a);
      while (cards.length < 3)
        add(BODIES.filter((item) => !cards.some((card) => alike(item, card as Body))));
    } else {
      add(KIN[body]);
      add(PARTS);
      if (values.length >= rules.hardPieces) add(rng.next() < 0.5 ? KIN[body] : PARTS);
    }
    return shuffle(cards);
  };

  const sameCards = (a: readonly Thing[], b: readonly Thing[]) =>
    a.length === b.length && a.every((item) => b.includes(item));

  const startDream = () => {
    const last = dream;
    const before = last?.answer ?? [];
    const answer: Thing[] = [nextBody(before)];
    if (phase === 'twist') answer.push(nextPart(before));
    let cards = cardsFor(answer);
    while (last && sameCards(cards, last.cards)) cards = cardsFor(answer);
    dream = { id: nextId++, answer, cards, picked: [] };
    step = 'dream';
    outcome = null;
    remainingMs = dreamMs;
  };

  const startAlarms = () => {
    const slots = shuffle(Array.from({ length: rules.slots }, (_, i) => i)).slice(0, rules.alarms);
    const runner = Math.floor(rng.next() * rules.alarms);
    const jumps = rules.minJumps + Math.floor(rng.next() * (rules.maxJumps - rules.minJumps + 1));
    alarms = slots.map((slot, i) => ({ slot, ringing: true, jumps: i === runner ? jumps : 0 }));
    dream = null;
    outcome = null;
    step = 'alarms';
    bus.emit('finaleStarted', undefined);
  };

  const elapsed = () => dreamMs - remainingMs;
  const clarity = () => {
    if (!dream) return 0;
    return step === 'dream' ? Math.min(1, elapsed() / clearMs) : 1;
  };
  const value = () => {
    const late = (elapsed() - quickMs) / (clearMs - quickMs);
    return 1 - (1 - rules.minValue) * Math.min(1, Math.max(0, late));
  };

  const settle = (how: Outcome) => {
    outcome = how;
    step = 'rest';
    remainingMs = how === 'guessed' ? rules.goodRestMs : rules.restMs;
  };

  const lose = () => {
    if (values.length === 0) return;
    values.pop();
    eaten++;
    bus.emit('pieceEaten', { pieces: values.length, reason: 'failure' });
  };

  const end = () => {
    phase = 'ended';
    dream = null;
    const pieces = values.length;
    const worth = values.reduce((sum, item) => sum + item, 0);
    const coins = Math.round((rules.reward * worth) / total);
    result = { completed: pieces === total, pieces, total, eaten, coins, leftMs };
    bus.emit('bossEnded', result);
  };

  /** Ruido por milisegundo, según cuántos sigan sonando. */
  const noiseRate = () => {
    const ringing = alarms!.filter((alarm) => alarm.ringing).length / alarms!.length;
    return ((rules.noiseFloor + (1 - rules.noiseFloor) * ringing) * speed) / rules.finaleMs;
  };

  /** Se ha agotado la espera en curso. */
  const next = () => {
    if (step === 'dream') {
      settle('gone');
      bus.emit('gone', undefined);
    } else if (step === 'alarms') {
      noise = 1;
      bus.emit('woke', undefined);
      lose();
      end();
    } else if (phase === 'finale') startAlarms();
    else startDream();
  };

  startDream();

  return {
    get phase() {
      return phase;
    },
    get pieces() {
      return values.length;
    },
    total,
    get leftMs() {
      return leftMs;
    },
    get result() {
      return result;
    },
    get dream() {
      return dream;
    },
    get clarity() {
      return clarity();
    },
    get value() {
      return step === 'dream' ? value() : 1;
    },
    get outcome() {
      return outcome;
    },
    get values() {
      return values;
    },
    get alarms() {
      return alarms;
    },
    get noise() {
      return noise;
    },
    advance(dtMs) {
      if (!Number.isFinite(dtMs) || dtMs <= 0) return;
      // De suceso en suceso: un salto grande da lo mismo que muchos fotogramas.
      for (let restMs = dtMs; restMs > 0 && phase !== 'ended';) {
        const clocked = phase !== 'finale';
        const rate = step === 'alarms' ? noiseRate() : 0;
        const due = rate ? (1 - noise) / rate : remainingMs;
        const ms = Math.min(restMs, due, clocked ? leftMs : Infinity);
        restMs -= ms;
        if (rate) noise += ms * rate;
        else remainingMs -= ms;
        if (clocked) leftMs -= ms;
        // En un empate manda el reloj. El margen absorbe los decimales.
        if (clocked && leftMs <= 0) end();
        else if (due - ms <= 1e-6) next();
      }
    },
    choose(card) {
      const thing = dream?.cards[card];
      if (!dream || !thing || step !== 'dream' || phase === 'ended') return false;
      if (dream.picked.includes(thing)) return false;
      if (!dream.answer.includes(thing)) {
        settle('wrong');
        bus.emit('wrong', { card });
        lose();
        return true;
      }
      dream = { ...dream, picked: [...dream.picked, thing] };
      if (dream.picked.length < dream.answer.length) {
        bus.emit('picked', { card });
        return true;
      }
      const worth = value();
      values.push(worth);
      if (values.length === total) phase = 'finale';
      else if (values.length >= rules.learnPieces) phase = 'twist';
      settle('guessed');
      bus.emit('guessed', { card, value: worth });
      bus.emit('pieceAdded', { pieces: values.length });
      return true;
    },
    silence(index) {
      const alarm = alarms?.[index];
      if (!alarm?.ringing || phase !== 'finale') return false;
      if (alarm.jumps > 0) {
        const free = Array.from({ length: rules.slots }, (_, i) => i).filter(
          (slot) => !alarms!.some((other) => other.slot === slot),
        );
        alarms![index] = { slot: pick(rng, free), ringing: true, jumps: alarm.jumps - 1 };
        bus.emit('jumped', { alarm: index, from: alarm.slot });
        return true;
      }
      alarms![index] = { ...alarm, ringing: false };
      bus.emit('silenced', { alarm: index });
      if (alarms!.every((other) => !other.ringing)) end();
      return true;
    },
  };
}
