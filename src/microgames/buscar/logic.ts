import { pick, randomInt, type Rng } from '../../core/rng';
import type { Difficulty, MicrogameResult } from '../types';

/**
 * Reglas de "¡Busca!": encontrar lo que ha perdido un personaje entre trastos. Sin Phaser ni navegador.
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
  /** El objeto asoma por detrás de un trasto. */
  'peek',
  /** Está tapado del todo: solo sobresale una punta y hay que apartar el bulto. */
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

/** Qué se busca, quién lo ha perdido y qué trasto no puede salir porque se confundiría. */
export const SOUGHT = {
  glasses: { owner: 'granny', banned: undefined },
  teeth: { owner: 'granny', banned: 'teeth' },
  rosary: { owner: 'nun', banned: undefined },
  mask: { owner: 'wrestler', banned: 'pants' },
} as const satisfies Record<string, { owner: string; banned: ItemKind | undefined }>;
export type Sought = keyof typeof SOUGHT;
export type Owner = (typeof SOUGHT)[Sought]['owner'];
const SOUGHT_IDS = Object.keys(SOUGHT) as Sought[];

const DECOYS = ['decoyA', 'decoyB', 'decoyC'] as const;
/** `twin`: casi igual que el bueno, salvo en un detalle. Sale siempre. Los `decoy`, cada objeto los suyos. */
export type LostKind = 'real' | 'twin' | (typeof DECOYS)[number];

export const ITEM = { width: 92, height: 76 };
export const LOST = { width: 84, height: 40 };
/** Zona tocable de un objeto: más generosa que el dibujo. */
export const LOST_HIT = { width: 96, height: 80 };
/** Lo que sobresale la punta de un bulto, y por dónde también se puede coger. */
export const TIP = 38;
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
const CORNER_WIDTH = 190;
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

export interface Lost extends Point {
  kind: LostKind;
  /** El trasto que las tapa. */
  item: number;
  /** Lado del trasto por el que asoma (o su punta): -1 izquierda, 1 derecha. */
  side: -1 | 1;
}

export interface SearchOptions {
  difficulty: Difficulty;
  variant: number;
  durationMs: number;
  rng: Rng;
  /** Para los tests: si falta, se sortea. */
  sought?: Sought;
  width: number;
  height: number;
}

export interface Search {
  readonly sought: Sought;
  readonly covered: boolean;
  /** Fracción del objeto que asoma en el revoltijo. */
  readonly visible: number;
  /** El rincón del personaje. */
  readonly corner: Rect;
  /** El montón de trastos. */
  readonly pile: Rect;
  readonly items: readonly Item[];
  readonly lost: readonly Lost[];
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
  const sought = options.sought ?? pick(rng, SOUGHT_IDS);
  const covered = VARIANTS[variant] === 'uncover';

  const cornerOnLeft = rng.next() < 0.5;
  const corner: Rect = {
    x: cornerOnLeft ? 0 : width - CORNER_WIDTH,
    y: 0,
    width: CORNER_WIDTH,
    height,
  };
  const pile: Rect = {
    x: cornerOnLeft ? CORNER_WIDTH : 0,
    y: 0,
    width: width - CORNER_WIDTH,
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

  // Los que esconden algo no van pegados en la misma fila: así un objeto no pisa a otro.
  const pairs = covered ? level.covers : level.fakes + 1;
  const hosts: number[] = [];
  cells.forEach((cell, i) => {
    const crowded = hosts.some(
      (other) => cells[other]!.row === cell.row && Math.abs(cells[other]!.column - cell.column) < 2,
    );
    if (hosts.length < pairs && !crowded) hosts.push(i);
  });

  const kinds = shuffle(
    rng,
    ITEM_KINDS.filter((kind) => kind !== SOUGHT[sought].banned),
  );
  const sides: (-1 | 1)[] = [];
  const items: Item[] = cells.map((cell, id) => {
    let x = pile.x + MARGIN.side + cellWidth * (cell.column + 0.5);
    if (hosts.includes(id)) {
      // En las columnas de los extremos asoman hacia dentro.
      const side =
        cell.column === 0 ? 1 : cell.column === COLUMNS - 1 ? -1 : pick(rng, [-1, 1] as const);
      sides[id] = side;
      // El trasto se aparta para dejar sitio a lo que asoma.
      if (!covered) x -= side * (LOST.width * level.visible) * 0.45;
    }
    return {
      id,
      kind: kinds[id % kinds.length]!,
      x: x + (rng.next() * 2 - 1) * JITTER.x,
      // Los que esconden algo, sin desorden vertical: con la zona baja, dos objetos se pisarían.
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

  const fakes: LostKind[] = ['twin', ...shuffle(rng, [...DECOYS])];
  const lost: Lost[] = hosts.map((id, i) => {
    const item = items[id]!;
    const side = sides[id]!;
    const out = ITEM.width / 2 - LOST.width / 2 + LOST.width * level.visible;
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

  const exposed = (pair: Lost) => !covered || items[pair.item]!.gone;

  /** El trasto bajo el dedo. Los que esconden algo están encima de los demás; los del fondo, los últimos. */
  const itemAt = (point: Point): number | undefined => {
    const touches = (item: Item) => {
      if (item.gone) return false;
      if (inside(point, item, ITEM.width, ITEM.height)) return true;
      const pair = covered ? lost.find((other) => other.item === item.id) : undefined;
      if (!pair) return false;
      const tip = { x: item.x + pair.side * (ITEM.width / 2 + TIP / 2), y: item.y };
      return inside(point, tip, TIP, ITEM.height);
    };
    const hidden = items.find((item) => hosts.includes(item.id) && touches(item));
    return (hidden ?? items.find(touches))?.id;
  };

  return {
    sought,
    covered,
    visible: level.visible,
    corner,
    pile,
    items,
    lost,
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
      const pair = lost.find(
        (other) => exposed(other) && inside(point, other, LOST_HIT.width, LOST_HIT.height),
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
        if (lost.some((pair) => pair.kind === 'real' && pair.item === item)) {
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
