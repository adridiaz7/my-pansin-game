import { pick, randomInt, type Rng } from '../../core/rng';
import type { Difficulty, MicrogameResult } from '../types';

/**
 * Reglas de "¡Busca!": encontrar las gafas de la abuela entre trastos. Sin Phaser ni navegador.
 * Las coordenadas son las de la zona: (0, 0) es su esquina superior izquierda.
 */

export interface Point {
  x: number;
  y: number;
}

export interface Rect extends Point {
  width: number;
  height: number;
}

/** `ctx.variant` es la posición en la lista. */
export const VARIANTS = [
  /** Las gafas asoman por detrás de un trasto. */
  'peek',
  /** Están tapadas del todo: solo asoma una patilla y hay que apartar el bulto. */
  'uncover',
] as const;

export const ITEM_KINDS = [
  'duck',
  'cat',
  'teeth',
  'pants',
  'fish',
  'potty',
  'sock',
  'clock',
  'cheese',
  'cactus',
] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];

const FAKE_KINDS = ['diving', 'joke', 'monocle'] as const;
/** `chainless`: iguales que las buenas, pero sin cadenita. Salen siempre, para que el color no baste. */
export type GlassesKind = 'real' | 'chainless' | (typeof FAKE_KINDS)[number];

export const ITEM = { width: 92, height: 76 };
export const GLASSES = { width: 84, height: 40 };
/** Zona tocable de unas gafas: más generosa que el dibujo. */
export const GLASSES_HIT = { width: 96, height: 80 };
/** Lo que sobresale la patilla de un bulto, y por dónde también se puede coger. */
export const PATILLA = 38;
/** Menos que `tap` es un toque; desde `remove`, el bulto queda apartado. */
export const DRAG = { tap: 20, remove: 60 };
export const LOCK_MS = 400;

const LEVELS: Record<
  Difficulty,
  { items: number; rows: number; fakes: number; visible: number; covers: number; errors: number }
> = {
  1: { items: 14, rows: 3, fakes: 2, visible: 0.5, covers: 2, errors: 3 },
  2: { items: 17, rows: 4, fakes: 3, visible: 0.45, covers: 3, errors: 3 },
  3: { items: 20, rows: 4, fakes: 4, visible: 0.4, covers: 4, errors: 2 },
};

const COLUMNS = 5;
const GRANNY_WIDTH = 190;
const MARGIN = { side: 22, vertical: 8 };
const JITTER = { x: 6, y: 3 };
/** Los del fondo rellenan los cruces de la rejilla, con más desorden y más giro. */
const BURIED = { jitter: 14, angle: 40 };
const ERROR_SCORE = 25;

export interface Item extends Point {
  id: number;
  kind: ItemKind;
  /** Giro del dibujo, en grados. No cambia la zona tocable. */
  angle: number;
  /** Del fondo del montón: va debajo de los demás y nunca esconde nada. */
  buried: boolean;
  /** Apartado: ya no está. */
  gone: boolean;
}

export interface Glasses extends Point {
  kind: GlassesKind;
  /** El trasto que las tapa. */
  item: number;
  /** Lado del trasto por el que asoman (o su patilla): -1 izquierda, 1 derecha. */
  side: -1 | 1;
}

export interface SearchOptions {
  difficulty: Difficulty;
  variant: number;
  durationMs: number;
  rng: Rng;
  width: number;
  height: number;
}

export interface Search {
  readonly covered: boolean;
  /** Fracción de las gafas que asoma en el revoltijo. */
  readonly visible: number;
  /** El rincón de la abuela. */
  readonly granny: Rect;
  /** El montón de trastos. */
  readonly pile: Rect;
  readonly items: readonly Item[];
  readonly glasses: readonly Glasses[];
  readonly errors: number;
  readonly maxErrors: number;
  /** El último error: dónde y cuándo, para que la vista lo celebre. */
  readonly miss: (Point & { atMs: number; item?: number }) | undefined;
  /** El bulto bueno, tocado sin arrastrar: no castiga, y la vista lo menea para enseñar el gesto. */
  readonly nudge: { item: number; atMs: number } | undefined;
  /** El bulto que se está arrastrando y cuánto se ha movido. */
  readonly held: { item: number; dx: number; dy: number } | undefined;
  readonly elapsedMs: number;
  readonly result: MicrogameResult | undefined;
  update(dtMs: number): void;
  press(pointerId: number, point: Point): void;
  drag(pointerId: number, point: Point): void;
  release(pointerId: number, point: Point, cancelled?: boolean): void;
}

function shuffle<T>(rng: Rng, list: T[]): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = randomInt(rng, 0, i);
    [list[i], list[j]] = [list[j]!, list[i]!];
  }
  return list;
}

const inside = (point: Point, center: Point, width: number, height: number): boolean =>
  Math.abs(point.x - center.x) <= width / 2 && Math.abs(point.y - center.y) <= height / 2;

export function createSearch(options: SearchOptions): Search {
  const { difficulty, variant, durationMs, rng, width, height } = options;
  const level = LEVELS[difficulty];
  const covered = VARIANTS[variant] === 'uncover';

  const grannyOnLeft = rng.next() < 0.5;
  const granny: Rect = {
    x: grannyOnLeft ? 0 : width - GRANNY_WIDTH,
    y: 0,
    width: GRANNY_WIDTH,
    height,
  };
  const pile: Rect = {
    x: grannyOnLeft ? GRANNY_WIDTH : 0,
    y: 0,
    width: width - GRANNY_WIDTH,
    height,
  };

  // Rejilla con un poco de desorden: parece un montón, pero cada trasto se distingue.
  const cellWidth = (pile.width - MARGIN.side * 2) / COLUMNS;
  const cellHeight = (height - MARGIN.vertical * 2) / level.rows;
  const cells = shuffle(
    rng,
    Array.from({ length: COLUMNS * level.rows }, (_, i) => ({
      column: i % COLUMNS,
      row: Math.floor(i / COLUMNS),
    })),
  ).slice(0, level.items);

  // Los que esconden gafas no van pegados en la misma fila: así unas gafas no pisan a otras.
  const pairs = covered ? level.covers : level.fakes + 1;
  const hosts: number[] = [];
  cells.forEach((cell, i) => {
    const crowded = hosts.some(
      (other) => cells[other]!.row === cell.row && Math.abs(cells[other]!.column - cell.column) < 2,
    );
    if (hosts.length < pairs && !crowded) hosts.push(i);
  });

  const kinds = shuffle(rng, [...ITEM_KINDS]);
  const sides: (-1 | 1)[] = [];
  const items: Item[] = cells.map((cell, id) => {
    let x = pile.x + MARGIN.side + cellWidth * (cell.column + 0.5);
    if (hosts.includes(id)) {
      // En las columnas de los extremos asoman hacia dentro.
      const side =
        cell.column === 0 ? 1 : cell.column === COLUMNS - 1 ? -1 : pick(rng, [-1, 1] as const);
      sides[id] = side;
      // El trasto se aparta para dejar sitio a lo que asoma.
      if (!covered) x -= side * (GLASSES.width * level.visible) * 0.45;
    }
    return {
      id,
      kind: kinds[id % kinds.length]!,
      x: x + (rng.next() * 2 - 1) * JITTER.x,
      // Los que esconden gafas, sin desorden vertical: con la zona baja, dos gafas se pisarían.
      y:
        MARGIN.vertical +
        cellHeight * (cell.row + 0.5) +
        (rng.next() * 2 - 1) * (hosts.includes(id) ? 0 : JITTER.y),
      angle: (rng.next() * 2 - 1) * 10,
      buried: false,
      gone: false,
    };
  });

  // Entre cada cuatro casillas asoma otro trasto, por debajo: es lo que lo convierte en un montón.
  for (let row = 1; row < level.rows; row++) {
    for (let column = 1; column < COLUMNS; column++) {
      const id = items.length;
      items.push({
        id,
        kind: kinds[(id * 3 + row) % kinds.length]!,
        x: pile.x + MARGIN.side + cellWidth * column + (rng.next() * 2 - 1) * BURIED.jitter,
        y: MARGIN.vertical + cellHeight * row + (rng.next() * 2 - 1) * BURIED.jitter,
        angle: (rng.next() * 2 - 1) * BURIED.angle,
        buried: true,
        gone: false,
      });
    }
  }

  const fakes: GlassesKind[] = ['chainless', ...shuffle(rng, [...FAKE_KINDS])];
  const glasses: Glasses[] = hosts.map((id, i) => {
    const item = items[id]!;
    const side = sides[id]!;
    const out = ITEM.width / 2 - GLASSES.width / 2 + GLASSES.width * level.visible;
    return {
      kind: i === 0 ? 'real' : fakes[(i - 1) % fakes.length]!,
      item: id,
      side,
      x: covered ? item.x : item.x + side * out,
      y: item.y,
    };
  });

  let elapsedMs = 0;
  let lockedUntilMs = 0;
  let errors = 0;
  let miss: Search['miss'];
  let nudge: Search['nudge'];
  let result: MicrogameResult | undefined;
  let finger: { id: number; from: Point; item: number | undefined } | undefined;
  let held: Search['held'];

  const fail = () => {
    result = { success: false, score: 0, timeLeftMs: durationMs - elapsedMs };
    held = undefined;
  };

  const error = (point: Point, item?: number) => {
    errors++;
    lockedUntilMs = elapsedMs + LOCK_MS;
    miss = { x: point.x, y: point.y, atMs: elapsedMs, ...(item !== undefined && { item }) };
    if (errors >= level.errors) fail();
  };

  const exposed = (pair: Glasses) => !covered || items[pair.item]!.gone;

  /** El trasto bajo el dedo. Los que esconden algo están encima de los demás; los del fondo, los últimos. */
  const itemAt = (point: Point): number | undefined => {
    const touches = (item: Item) => {
      if (item.gone) return false;
      if (inside(point, item, ITEM.width, ITEM.height)) return true;
      const pair = covered ? glasses.find((other) => other.item === item.id) : undefined;
      if (!pair) return false;
      const patilla = { x: item.x + pair.side * (ITEM.width / 2 + PATILLA / 2), y: item.y };
      return inside(point, patilla, PATILLA, ITEM.height);
    };
    const hidden = items.find((item) => hosts.includes(item.id) && touches(item));
    return (hidden ?? items.find(touches))?.id;
  };

  return {
    covered,
    visible: level.visible,
    granny,
    pile,
    items,
    glasses,
    maxErrors: level.errors,
    get errors() {
      return errors;
    },
    get miss() {
      return miss;
    },
    get nudge() {
      return nudge;
    },
    get held() {
      return held;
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
      if (elapsedMs === durationMs) fail();
    },
    press(id, point) {
      if (result || finger) return;
      finger = { id, from: { x: point.x, y: point.y }, item: undefined };
      if (elapsedMs < lockedUntilMs || !inside(point, centerOf(pile), pile.width, pile.height)) {
        return;
      }
      const pair = glasses.find(
        (other) => exposed(other) && inside(point, other, GLASSES_HIT.width, GLASSES_HIT.height),
      );
      if (pair?.kind === 'real') {
        const score = Math.max(0, 100 - errors * ERROR_SCORE);
        result = { success: true, score, timeLeftMs: durationMs - elapsedMs };
      } else if (pair) error(point, pair.item);
      else {
        const item = itemAt(point);
        // En Destapa, sobre un trasto aún no se sabe si es un toque o un arrastre.
        if (covered && item !== undefined) finger.item = item;
        else error(point, item);
      }
    },
    drag(id, point) {
      if (result || finger?.id !== id || finger.item === undefined) return;
      held = { item: finger.item, dx: point.x - finger.from.x, dy: point.y - finger.from.y };
    },
    release(id, point, cancelled = false) {
      if (finger?.id !== id) return;
      const { item, from } = finger;
      finger = undefined;
      held = undefined;
      if (result || cancelled || item === undefined) return;
      const distance = Math.hypot(point.x - from.x, point.y - from.y);
      if (distance >= DRAG.remove) items[item]!.gone = true;
      else if (distance < DRAG.tap) {
        // Ha acertado el bulto y solo le falta el gesto: castigarlo sería injusto.
        if (glasses.some((pair) => pair.kind === 'real' && pair.item === item)) {
          nudge = { item, atMs: elapsedMs };
        } else error(from, item);
      }
    },
  };
}

const centerOf = ({ x, y, width, height }: Rect): Point => ({
  x: x + width / 2,
  y: y + height / 2,
});
