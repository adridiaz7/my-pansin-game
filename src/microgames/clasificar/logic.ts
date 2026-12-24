import { randomInt, type Rng } from '../../core/rng';
import type { Difficulty, MicrogameResult } from '../types';

/**
 * Reglas de "¡Clasifica!": salen bollos de uno en uno y hay que lanzar cada uno a su sitio. Sin Phaser ni
 * navegador: del puntero solo importa cuánto y hacia dónde se ha arrastrado.
 */

export type BunKind = 'good' | 'burnt' | 'odd';
/** Aspecto, que no cambia adónde va: las trampas de las dificultades altas. */
export type BunLook = 'plain' | 'toasted' | 'sugared';
export type Bin = 'left' | 'right' | 'up';

export interface Bun {
  readonly id: number;
  readonly kind: BunKind;
  readonly look: BunLook;
}

/** Comportamiento de cada variante; `ctx.variant` es la posición en la lista. */
export const VARIANTS = [
  /** Cesto y basura. */
  { toilet: false },
  /** Además hay bollos que parpadean, y van al váter. */
  { toilet: true },
] as const;

const LEVELS = {
  1: { buns: 4, odd: 1, toasted: false, sugared: false },
  2: { buns: 5, odd: 1, toasted: true, sugared: false },
  3: { buns: 6, odd: 2, toasted: true, sugared: true },
};

/** Cuánto hay que arrastrar para que el bollo salga, en píxeles de juego. */
export const SWIPE_PX = 50;
/** Lo que se mueve un dedo sin querer: por debajo es un toque. */
const TAP_PX = 12;
/** Ángulos sobre la horizontal. Con váter, entre los dos no se adivina; sin él, todo lo anterior es un lado. */
const SIDE_MAX_DEG = 35;
const UP_MIN_DEG = 55;
const STEEP_DEG = 55;
/** Lo que tarda en llegar el siguiente bollo. */
export const ENTER_MS = 150;
const SCORE = { base: 50, time: 50 };
/** Con qué frecuencia cae en la trampa un bollo, además del que la lleva seguro. */
const TRICK_CHANCE = 0.4;

export const binFor = (kind: BunKind): Bin =>
  kind === 'good' ? 'left' : kind === 'burnt' ? 'right' : 'up';

export type SortEvent = { type: 'thrown'; bun: Bun; bin: Bin; correct: boolean } | { type: 'tap' };

export interface SortingOptions {
  difficulty: Difficulty;
  variant: number;
  durationMs: number;
  rng: Rng;
}

export interface Sorting {
  readonly buns: readonly Bun[];
  /** Cuántos se han lanzado ya, bien o mal. */
  readonly thrown: number;
  /** El que se puede lanzar ahora; `undefined` mientras llega el siguiente. */
  readonly current: Bun | undefined;
  /** Cuánto lleva a la vista el actual. */
  readonly readyMs: number;
  readonly hasToilet: boolean;
  readonly elapsedMs: number;
  /** Aparece al ganar o perder, y ya no cambia. */
  readonly result: MicrogameResult | undefined;
  update(dtMs: number): void;
  press(pointerId: number, x: number, y: number): void;
  move(pointerId: number, x: number, y: number): SortEvent | undefined;
  release(pointerId: number, x: number, y: number, cancelled: boolean): SortEvent | undefined;
}

export function createSorting({ difficulty, variant, durationMs, rng }: SortingOptions): Sorting {
  const { toilet } = VARIANTS[variant]!;
  const buns = deal(difficulty, toilet, rng);
  /** Pulsaciones vivas; las que ya han lanzado se borran. */
  const presses = new Map<number, { x: number; y: number; moved: boolean }>();
  let elapsedMs = 0;
  let readyAt = 0;
  let thrown = 0;
  let result: MicrogameResult | undefined;

  const current = (): Bun | undefined =>
    !result && elapsedMs >= readyAt ? buns[thrown] : undefined;

  const throwTo = (bin: Bin): SortEvent | undefined => {
    const bun = current();
    if (!bun) return;
    const correct = bin === binFor(bun.kind);
    thrown++;
    readyAt = elapsedMs + ENTER_MS;
    const timeLeftMs = durationMs - elapsedMs;
    if (!correct) result = { success: false, score: 0, timeLeftMs };
    else if (thrown === buns.length) {
      const score = Math.round(SCORE.base + (SCORE.time * timeLeftMs) / durationMs);
      result = { success: true, score, timeLeftMs };
    }
    return { type: 'thrown', bun, bin, correct };
  };

  const binTowards = (dx: number, dy: number): Bin | undefined => {
    if (Math.hypot(dx, dy) < SWIPE_PX) return;
    const angle = (Math.atan2(Math.abs(dy), Math.abs(dx)) * 180) / Math.PI;
    const side: Bin = dx < 0 ? 'left' : 'right';
    if (dy < 0 && toilet) {
      if (angle >= UP_MIN_DEG) return 'up';
      return angle <= SIDE_MAX_DEG ? side : undefined;
    }
    return angle <= STEEP_DEG ? side : undefined;
  };

  const move = (pointerId: number, x: number, y: number): SortEvent | undefined => {
    const press = presses.get(pointerId);
    if (!press || result) return;
    const dx = x - press.x;
    const dy = y - press.y;
    press.moved ||= Math.hypot(dx, dy) > TAP_PX;
    const bin = binTowards(dx, dy);
    if (!bin) return;
    // El gesto se gasta aunque no haya bollo: si no, saldría volando sin haberlo visto.
    presses.delete(pointerId);
    return throwTo(bin);
  };

  return {
    buns,
    hasToilet: toilet,
    get thrown() {
      return thrown;
    },
    get current() {
      return current();
    },
    get readyMs() {
      return Math.max(0, elapsedMs - readyAt);
    },
    get elapsedMs() {
      return elapsedMs;
    },
    get result() {
      return result;
    },
    update(dtMs) {
      if (result) return;
      elapsedMs = Math.min(elapsedMs + dtMs, durationMs);
      if (elapsedMs === durationMs) result = { success: false, score: 0, timeLeftMs: 0 };
    },
    press(pointerId, x, y) {
      if (!result) presses.set(pointerId, { x, y, moved: false });
    },
    move,
    release(pointerId, x, y, cancelled) {
      if (cancelled) {
        presses.delete(pointerId);
        return;
      }
      const event = move(pointerId, x, y);
      const press = presses.get(pointerId);
      presses.delete(pointerId);
      if (event) return event;
      return press && !press.moved && !result ? { type: 'tap' } : undefined;
    },
  };
}

/** Reparte los bollos: siempre hay buenos y quemados, y el que parpadea nunca abre. */
function deal(difficulty: Difficulty, toilet: boolean, rng: Rng): Bun[] {
  const level = LEVELS[difficulty];
  const odd = toilet ? level.odd : 0;
  const plain: BunKind[] = ['good', 'burnt'];
  while (plain.length < level.buns - odd) plain.push(rng.next() < 0.5 ? 'good' : 'burnt');
  const kinds = shuffle(plain, rng);
  for (let i = 0; i < odd; i++) kinds.splice(randomInt(rng, 1, kinds.length), 0, 'odd');

  /** El primero de cada clase que cae en la trampa la lleva seguro, para que se vea siempre. */
  const tricked = new Set<BunKind>();
  const look = (kind: BunKind): BunLook => {
    const trick =
      kind === 'good' && level.toasted
        ? 'toasted'
        : kind === 'burnt' && level.sugared
          ? 'sugared'
          : undefined;
    if (!trick || (tricked.has(kind) && rng.next() >= TRICK_CHANCE)) return 'plain';
    tricked.add(kind);
    return trick;
  };
  return kinds.map((kind, id) => ({ id, kind, look: look(kind) }));
}

function shuffle<T>(items: T[], rng: Rng): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(rng, 0, i);
    [items[i], items[j]] = [items[j]!, items[i]!];
  }
  return items;
}
