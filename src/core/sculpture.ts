/**
 * El juego del alcalde (GDD §6.3): esculpir su estatua de chocolate a golpes de cincel. Él da órdenes,
 * cambia de opinión y alarga el tenedor para comérsela. No sabe dónde está cada cosa en la pantalla: la vista
 * dice qué marca se ha tocado.
 */
import { SCULPTURE } from '../config';
import type { BossEvents, BossFight, BossResult } from './boss';
import type { EventBus } from './events';
import { pick, type Rng } from './rng';

/** De abajo arriba. */
export const STATUE_PARTS = [
  'pedestal',
  'shoes',
  'trousers',
  'belly',
  'chest',
  'face',
  'quiff',
] as const;
export type StatuePart = (typeof STATUE_PARTS)[number];

/** Sitios de cada parte donde puede salir una marca; la vista decide cuáles son. */
export const MARK_SPOTS = [0, 1, 2, 3, 4] as const;

export interface Mark {
  readonly id: number;
  readonly part: StatuePart;
  readonly spot: number;
  /** Donde ha dicho que no. */
  readonly trap: boolean;
}

export interface SculptureOrder {
  readonly part: StatuePart;
  /** La que no quiere que toques. */
  readonly not: StatuePart | null;
  /** Si dice antes la que no. */
  readonly notFirst: boolean;
}

export interface SculptureEvents {
  chipped: Mark;
  wrong: Mark;
  slapped: { part: StatuePart };
}

export interface Sculpture extends BossFight {
  readonly phase: 'sculpt' | 'sheet' | 'ended';
  readonly done: Readonly<Record<StatuePart, boolean>>;
  /** Golpes dados donde no era: la vista deforma esa parte. */
  readonly flaws: Readonly<Record<StatuePart, number>>;
  readonly order: SculptureOrder | null;
  /** Golpes que lleva la parte pedida. */
  readonly hits: number;
  readonly marks: readonly Mark[];
  /** Su mano, que en pantalla lleva un tenedor: a por qué va y cuánto le queda, de 0 a 1. */
  readonly hand: { readonly part: StatuePart; readonly reach: number } | null;
  readonly stunned: boolean;
  /** Cuánto se ha tirado de la sábana, de 0 a 1. */
  readonly pulled: number;
  /** `false` si esa marca ya no está o aún dura el aturdimiento. */
  hit(markId: number): boolean;
  /** Un manotazo. `false` si no hay mano. */
  slap(): boolean;
  /** Tira de la sábana tantos píxeles. */
  pull(px: number): void;
}

const areNeighbours = (a: StatuePart, b: StatuePart) =>
  Math.abs(STATUE_PARTS.indexOf(a) - STATUE_PARTS.indexOf(b)) < 2;

const forEachPart = <T>(value: T) =>
  Object.fromEntries(STATUE_PARTS.map((part) => [part, value])) as Record<StatuePart, T>;

export function createSculpture({
  bus,
  rng,
  rules = SCULPTURE,
  speed = 1,
}: {
  bus: EventBus<BossEvents & SculptureEvents>;
  rng: Rng;
  rules?: typeof SCULPTURE;
  speed?: number;
}): Sculpture {
  const total = STATUE_PARTS.length;
  const done = forEachPart(false);
  const flaws = forEachPart(0);
  const everyMs = rules.handEveryMs / speed;
  const reachMs = rules.handReachMs / speed;
  let phase: Sculpture['phase'] = 'sculpt';
  let order: SculptureOrder | null = null;
  let marks: Mark[] = [];
  let hits = 0;
  let nextId = 1;
  let leftMs = rules.durationMs;
  let handPart: StatuePart | null = null;
  /** Lo que falta para que salga o, si ya ha salido, para que llegue. */
  let handMs = everyMs;
  let stunMs = 0;
  let sheetMs = rules.sheetMs;
  let pulledPx = 0;
  let eaten = 0;
  let result: BossResult | null = null;

  const count = () => STATUE_PARTS.filter((part) => done[part]).length;

  const placeMarks = (previous?: Mark) => {
    const { part, not } = order!;
    const spot = pick(
      rng,
      MARK_SPOTS.filter((item) => item !== previous?.spot),
    );
    marks = [{ id: nextId++, part, spot, trap: false }];
    if (not) marks.push({ id: nextId++, part: not, spot: pick(rng, MARK_SPOTS), trap: true });
  };

  const giveOrder = () => {
    const last = order?.part;
    const missing = STATUE_PARTS.filter((part) => !done[part]);
    // Si se puede, no repite: que se note que es otra orden.
    const fresh = missing.filter((part) => part !== last);
    const part = pick(rng, fresh.length > 0 ? fresh : missing);
    const fickle = count() >= rules.trapsFrom;
    order = {
      part,
      not: fickle
        ? pick(
            rng,
            // Ni la de al lado: con el dedo no se distinguirían las dos marcas.
            STATUE_PARTS.filter((other) => !areNeighbours(part, other)),
          )
        : null,
      notFirst: fickle && rng.next() < 0.5,
    };
    hits = 0;
    placeMarks();
  };

  const clear = () => {
    marks = [];
    order = null;
    handPart = null;
  };

  const end = () => {
    clear();
    phase = 'ended';
    const pieces = count();
    const coins = Math.round((rules.reward * pieces) / total);
    result = { completed: pieces === total, pieces, total, eaten, coins, leftMs };
    bus.emit('bossEnded', result);
  };

  const moveHand = () => {
    if (!handPart) {
      const tasty = STATUE_PARTS.filter((part) => done[part]);
      handPart = pick(rng, tasty);
      handMs = reachMs;
      return;
    }
    done[handPart] = false;
    flaws[handPart] = 0;
    eaten++;
    handPart = null;
    handMs = everyMs;
    bus.emit('pieceEaten', { pieces: count(), reason: 'hunger' });
  };

  giveOrder();

  return {
    get phase() {
      return phase;
    },
    get pieces() {
      return count();
    },
    total,
    get leftMs() {
      return leftMs;
    },
    get result() {
      return result;
    },
    done,
    flaws,
    get order() {
      return order;
    },
    get hits() {
      return hits;
    },
    get marks() {
      return marks;
    },
    get hand() {
      return handPart && { part: handPart, reach: 1 - handMs / reachMs };
    },
    get stunned() {
      return stunMs > 0;
    },
    get pulled() {
      return Math.min(1, pulledPx / rules.pullPx);
    },
    advance(dtMs) {
      if (!Number.isFinite(dtMs) || dtMs <= 0) return;
      stunMs = Math.max(0, stunMs - dtMs);
      if (phase === 'sheet') {
        sheetMs -= dtMs;
        if (sheetMs <= 0) end();
        return;
      }
      // De suceso en suceso: un salto grande da lo mismo que muchos fotogramas.
      for (let restMs = dtMs; restMs > 0 && phase === 'sculpt';) {
        const hungry = handPart !== null || count() >= rules.handFrom;
        const ms = Math.min(restMs, leftMs, hungry ? handMs : Infinity);
        restMs -= ms;
        leftMs -= ms;
        if (hungry) handMs -= ms;
        // En un empate manda el reloj: no se come nada en el último instante.
        if (leftMs <= 0) end();
        else if (hungry && handMs <= 0) moveHand();
      }
    },
    hit(markId) {
      const mark = marks.find(({ id }) => id === markId);
      if (!mark || stunMs > 0 || phase !== 'sculpt') return false;
      if (mark.trap) {
        flaws[mark.part]++;
        stunMs = rules.stunMs;
        bus.emit('wrong', mark);
        return true;
      }
      hits++;
      bus.emit('chipped', mark);
      if (hits < rules.hitsPerPart) {
        placeMarks(mark);
        return true;
      }
      done[mark.part] = true;
      if (count() === total) {
        clear();
        phase = 'sheet';
      } else giveOrder();
      bus.emit('pieceAdded', { pieces: count() });
      return true;
    },
    slap() {
      if (!handPart) return false;
      const part = handPart;
      handPart = null;
      handMs = everyMs;
      bus.emit('slapped', { part });
      return true;
    },
    pull(px) {
      if (phase !== 'sheet') return;
      pulledPx += Math.max(0, px);
      if (pulledPx >= rules.pullPx) end();
    },
  };
}
