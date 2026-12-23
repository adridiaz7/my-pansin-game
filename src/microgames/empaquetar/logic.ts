import { pick, randomInt, type Rng } from '../../core/rng';
import type { Difficulty, MicrogameResult } from '../types';

/**
 * Reglas de "¡Empaqueta!": llenar la caja arrastrando piezas de bollería que no se giran. Sin Phaser.
 * Las coordenadas son de la zona del microjuego, con el origen arriba a la izquierda.
 */

/** Comportamiento de cada variante; `ctx.variant` es la posición en la lista. */
export const VARIANTS = [
  /** La caja está vacía. */
  { glued: false },
  /** Hay una rosquilla pegada dentro que no se puede mover. */
  { glued: true },
] as const;

export const BASE_DURATION_MS = 6500;

/** `cols`: ancho de la caja; `count`: piezas que la llenan; `spare`: piezas que sobran. */
const LEVELS = {
  1: { cols: 3, count: 3, spare: 0 },
  2: { cols: 4, count: 4, spare: 0 },
  3: { cols: 4, count: 4, spare: 1 },
} as const;
const ROWS = 2;
const MAX_COLS = 4;

/** Casilla de la caja y de la pieza cogida. */
export const CELL = 100;
/** Casilla de las piezas que esperan fuera: más pequeñas para que quepan sin pisarse. */
export const TRAY_CELL = 56;
/** Imán: distancia máxima, en píxeles, entre donde se suelta la pieza y el hueco en el que entra. */
export const SNAP = CELL * 0.7;

/** La caja va un poco por debajo del centro, para dejar sitio a la tapa abierta. */
const BOX_DROP = 6;
/** Borde de cartón alrededor de las casillas. */
export const BOX_RIM = 16;
/** Hueco entre la caja y las zonas de fuera, y entre estas y el borde. */
const GAP = 8;
const EDGE = 4;
/** Sitio para la sombra de la pieza levantada, a la derecha y debajo. */
const SHADOW = 14;
/** Margen alrededor de una pieza colocada que todavía cuenta como tocarla. */
const TOUCH_MARGIN = 14;
/** Fuera de la caja por más de esto, la pieza vuelve a su sitio de fuera. */
const OUT_MARGIN = 30;

const SCORE = { last: 50, instant: 100 };

export type Cell = readonly [number, number];
export type PieceKind =
  'donut' | 'square' | 'barWide' | 'barTall' | 'ellNW' | 'ellNE' | 'ellSW' | 'ellSE';

/** Casillas de cada pieza. En las L, las letras dicen qué esquina les falta (N = arriba, W = izquierda). */
export const SHAPES: Record<PieceKind, readonly Cell[]> = {
  donut: [[0, 0]],
  square: [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ],
  barWide: [
    [0, 0],
    [1, 0],
  ],
  barTall: [
    [0, 0],
    [0, 1],
  ],
  ellNW: [
    [1, 0],
    [0, 1],
    [1, 1],
  ],
  ellNE: [
    [0, 0],
    [0, 1],
    [1, 1],
  ],
  ellSW: [
    [0, 0],
    [1, 0],
    [1, 1],
  ],
  ellSE: [
    [0, 0],
    [1, 0],
    [0, 1],
  ],
};
const KINDS = Object.keys(SHAPES) as PieceKind[];

export interface Point {
  x: number;
  y: number;
}

export interface Rect extends Point {
  width: number;
  height: number;
}

/** Una casilla de la caja: la de la esquina de arriba a la izquierda de la pieza. */
export interface Spot {
  col: number;
  row: number;
}

export interface Piece {
  id: number;
  kind: PieceKind;
  /** Pegada a la caja: no se puede coger. */
  fixed: boolean;
  /** Dónde está en la caja; sin valor, está fuera. */
  at: Spot | undefined;
  /** Su sitio de fuera, que es también la zona tocable; la pegada no tiene. */
  slot: Rect | undefined;
}

/** Un arrastre que acerca a la solución. */
export interface Move {
  id: number;
  from: Point;
  to: Point;
  /** Casilla a la que va; sin valor, es para sacar una pieza mal puesta. */
  cell: Spot | undefined;
}

export interface PackingOptions {
  difficulty: Difficulty;
  variant: number;
  durationMs: number;
  rng: Rng;
  width: number;
  height: number;
}

export interface Packing {
  readonly cols: number;
  readonly rows: number;
  /** Las casillas de la caja, sin el borde. */
  readonly box: Rect;
  readonly pieces: readonly Piece[];
  /** La pieza que va en el dedo. */
  readonly held: Piece | undefined;
  readonly activePointer: number | undefined;
  /** Dónde encajaría la pieza cogida si se soltara ahora. */
  readonly snap: Spot | undefined;
  /** Casillas ocupadas. */
  readonly filled: number;
  /** Aparece al llenar la caja o al agotarse el tiempo, y ya no cambia. */
  readonly result: MicrogameResult | undefined;
  /** Dónde está una pieza ahora mismo y cuánto mide cada una de sus casillas. */
  rectOf(id: number): Rect & { cell: number };
  /** Punto por el que se puede coger. */
  grip(id: number): Point;
  hint(): Move | undefined;
  start(): void;
  press(pointerId: number, at: Point): void;
  drag(pointerId: number, at: Point): void;
  release(pointerId: number, at: Point, cancelled?: boolean): void;
  update(dtMs: number): void;
}

interface Placement {
  kind: PieceKind;
  col: number;
  row: number;
}

const columns = (kind: PieceKind) => Math.max(...SHAPES[kind].map(([x]) => x)) + 1;
const rowsOf = (kind: PieceKind) => Math.max(...SHAPES[kind].map(([, y]) => y)) + 1;
const cellsAt = (kind: PieceKind, { col, row }: Spot) =>
  SHAPES[kind].map(([x, y]) => [col + x, row + y] as const);
const key = (col: number, row: number) => `${col},${row}`;

/** Las cuatro L cuentan como un solo tipo al sortear, para que no salgan cuatro veces más que el resto. */
const family = (kind: PieceKind) => (kind.startsWith('ell') ? 'ell' : kind);

/** Todas las formas de llenar los huecos con justo `count` piezas. La caja es pequeña: son pocas. */
function tilings(cols: number, taken: ReadonlySet<string>, count: number): Placement[][] {
  const found: Placement[][] = [];
  const used = new Set(taken);
  const chosen: Placement[] = [];
  const search = () => {
    let free: Spot | undefined;
    // Por columnas, para que la primera casilla libre sea siempre la misma.
    for (let col = 0; col < cols && !free; col++) {
      for (let row = 0; row < ROWS && !free; row++) {
        if (!used.has(key(col, row))) free = { col, row };
      }
    }
    if (!free) {
      if (chosen.length === count) found.push([...chosen]);
      return;
    }
    if (chosen.length === count) return;
    for (const kind of KINDS) {
      // La casilla libre la tapa la primera de la pieza en ese mismo orden: la de más a la izquierda.
      const [ax, ay] = [...SHAPES[kind]].sort((a, b) => a[0] - b[0] || a[1] - b[1])[0]!;
      const spot = { col: free.col - ax, row: free.row - ay };
      const cells = cellsAt(kind, spot);
      const fits = cells.every(
        ([x, y]) => x >= 0 && y >= 0 && x < cols && y < ROWS && !used.has(key(x, y)),
      );
      if (!fits) continue;
      for (const [x, y] of cells) used.add(key(x, y));
      chosen.push({ kind, ...spot });
      search();
      chosen.pop();
      for (const [x, y] of cells) used.delete(key(x, y));
    }
  };
  search();
  return found;
}

/**
 * Sortea primero qué tipos de pieza salen y después cómo se colocan, para que los repartos con muchas
 * posiciones posibles no se coman al resto.
 */
function deal(cols: number, glued: Spot | undefined, count: number, rng: Rng): Placement[] {
  const taken = new Set(glued ? [key(glued.col, glued.row)] : []);
  const groups = new Map<string, Placement[][]>();
  for (const tiling of tilings(cols, taken, count)) {
    const families = tiling.map(({ kind }) => family(kind)).sort();
    // Todas iguales se resuelve sin mirar.
    if (new Set(families).size < 2) continue;
    const name = families.join();
    const group = groups.get(name);
    if (group) group.push(tiling);
    else groups.set(name, [tiling]);
  }
  return pick(rng, pick(rng, [...groups.values()]));
}

function shuffle<T>(rng: Rng, list: T[]): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = randomInt(rng, 0, i);
    [list[i], list[j]] = [list[j]!, list[i]!];
  }
  return list;
}

/** Los sitios de fuera de un lado, según cuántas piezas le tocan. */
function sideSlots(count: number, area: Rect): Rect[] {
  const { x, y, width, height } = area;
  const half = { width: width / 2, height: height / 2 };
  if (count === 1) return [area];
  if (count === 2) {
    return [0, 1].map((i) => ({ x, y: y + i * half.height, width, height: half.height }));
  }
  return [
    { x, y, ...half },
    { x: x + half.width, y, ...half },
    { x, y: y + half.height, width, height: half.height },
  ];
}

export function createPacking(options: PackingOptions): Packing {
  const { difficulty, variant, durationMs, rng, width, height } = options;
  const { cols, count, spare } = LEVELS[difficulty];
  const box: Rect = {
    x: (width - cols * CELL) / 2,
    y: (height - ROWS * CELL) / 2 + BOX_DROP,
    width: cols * CELL,
    height: ROWS * CELL,
  };

  const glued = VARIANTS[variant]!.glued
    ? { col: randomInt(rng, 0, cols - 1), row: randomInt(rng, 0, ROWS - 1) }
    : undefined;
  const solution = deal(cols, glued, count, rng);
  const loose: { kind: PieceKind; goal: Spot | undefined }[] = solution.map(
    ({ kind, col, row }) => ({ kind, goal: { col, row } }),
  );
  for (let i = 0; i < spare; i++) loose.push({ kind: pick(rng, KINDS), goal: undefined });
  shuffle(rng, loose);

  // Las zonas de fuera son igual de anchas en todas las dificultades: las que deja la caja grande.
  const sideWidth = (width - MAX_COLS * CELL) / 2 - BOX_RIM - GAP - EDGE;
  const onLeft = Math.ceil(loose.length / 2);
  const slots = [
    ...sideSlots(onLeft, { x: EDGE, y: 0, width: sideWidth, height }),
    ...sideSlots(loose.length - onLeft, {
      x: width - EDGE - sideWidth,
      y: 0,
      width: sideWidth,
      height,
    }),
  ];

  const pieces: Piece[] = loose.map(({ kind }, id) => ({
    id,
    kind,
    fixed: false,
    at: undefined,
    slot: slots[id]!,
  }));
  if (glued) {
    pieces.push({ id: pieces.length, kind: 'donut', fixed: true, at: glued, slot: undefined });
  }

  /** `grab`: punto de la pieza por el que se ha cogido, en casillas. */
  let held: { id: number; pointerId: number; grab: Point; at: Point } | undefined;
  let elapsedMs = 0;
  let started = false;
  let result: MicrogameResult | undefined;

  const filled = () =>
    pieces.reduce((total, piece) => total + (piece.at ? SHAPES[piece.kind].length : 0), 0);

  const spotOrigin = ({ col, row }: Spot): Point => ({
    x: box.x + col * CELL,
    y: box.y + row * CELL,
  });

  const rectOf = (id: number): Rect & { cell: number } => {
    const piece = pieces[id]!;
    const [w, h] = [columns(piece.kind), rowsOf(piece.kind)];
    const sized = (cell: number, { x, y }: Point) => ({
      x,
      y,
      width: w * cell,
      height: h * cell,
      cell,
    });
    if (held?.id === id) {
      const clamp = (value: number, max: number) => Math.min(max, Math.max(EDGE, value));
      return sized(CELL, {
        x: clamp(held.at.x - held.grab.x * CELL, width - w * CELL - SHADOW),
        y: clamp(held.at.y - held.grab.y * CELL, height - h * CELL - SHADOW),
      });
    }
    if (piece.at) return sized(CELL, spotOrigin(piece.at));
    const slot = piece.slot!;
    return sized(TRAY_CELL, {
      x: slot.x + (slot.width - w * TRAY_CELL) / 2,
      y: slot.y + (slot.height - h * TRAY_CELL) / 2,
    });
  };

  const grip = (id: number): Point => {
    const piece = pieces[id]!;
    const rect = rectOf(id);
    if (!piece.at) return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
    // En la caja cuenta la casilla: el centro de una L puede caer en la que le falta.
    const [x, y] = SHAPES[piece.kind][0]!;
    return { x: rect.x + (x + 0.5) * rect.cell, y: rect.y + (y + 0.5) * rect.cell };
  };

  /** Si la pieza cabe ahí sin salirse ni pisar a otra (sin contarse a sí misma). */
  const fits = (piece: Piece, spot: Spot) => {
    const taken = new Set(
      pieces
        .filter((other) => other !== piece && other.at)
        .flatMap((other) => cellsAt(other.kind, other.at!).map(([x, y]) => key(x, y))),
    );
    return cellsAt(piece.kind, spot).every(
      ([x, y]) => x >= 0 && y >= 0 && x < cols && y < ROWS && !taken.has(key(x, y)),
    );
  };

  /** El hueco válido más cercano dentro del alcance del imán. */
  const snapOf = (): Spot | undefined => {
    if (!held) return undefined;
    const piece = pieces[held.id]!;
    const rect = rectOf(piece.id);
    let best: Spot | undefined;
    let bestDistance = SNAP;
    for (let col = 0; col < cols; col++) {
      for (let row = 0; row < ROWS; row++) {
        const origin = spotOrigin({ col, row });
        const distance = Math.hypot(rect.x - origin.x, rect.y - origin.y);
        if (distance <= bestDistance && fits(piece, { col, row })) {
          best = { col, row };
          bestDistance = distance;
        }
      }
    }
    return best;
  };

  /** Lo que hay bajo el dedo: una pieza colocada o la de ese sitio de fuera. */
  const pieceAt = ({ x, y }: Point): Piece | undefined => {
    const inside = (rect: Rect, margin: number) =>
      x >= rect.x - margin &&
      x <= rect.x + rect.width + margin &&
      y >= rect.y - margin &&
      y <= rect.y + rect.height + margin;
    const onCell = (margin: number) =>
      pieces.find(
        (piece) =>
          piece.at &&
          cellsAt(piece.kind, piece.at).some(([col, row]) =>
            inside({ ...spotOrigin({ col, row }), width: CELL, height: CELL }, margin),
          ),
      );
    // Primero la casilla exacta: el margen solo cuenta si no se ha tocado ninguna.
    return (
      onCell(0) ??
      onCell(TOUCH_MARGIN) ??
      pieces.find((piece) => !piece.at && piece.slot && inside(piece.slot, 0))
    );
  };

  const press = (pointerId: number, at: Point) => {
    if (!started || result || held) return;
    const piece = pieceAt(at);
    if (!piece || piece.fixed) return;
    const rect = rectOf(piece.id);
    const within = (value: number, max: number) => Math.min(max, Math.max(0, value));
    const grab = {
      x: within((at.x - rect.x) / rect.cell, columns(piece.kind)),
      y: within((at.y - rect.y) / rect.cell, rowsOf(piece.kind)),
    };
    held = { id: piece.id, pointerId, grab, at };
  };

  const release = (pointerId: number, at: Point, cancelled = false) => {
    if (result || held?.pointerId !== pointerId) return;
    held.at = at;
    const piece = pieces[held.id]!;
    const rect = rectOf(piece.id);
    const spot = cancelled ? undefined : snapOf();
    held = undefined;
    if (cancelled) return;
    if (!spot) {
      const centre = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
      const out =
        centre.x < box.x - OUT_MARGIN ||
        centre.x > box.x + box.width + OUT_MARGIN ||
        centre.y < box.y - OUT_MARGIN ||
        centre.y > box.y + box.height + OUT_MARGIN;
      if (out) piece.at = undefined;
      return;
    }
    piece.at = spot;
    if (filled() < cols * ROWS) return;
    const timeLeftMs = durationMs - elapsedMs;
    const share = timeLeftMs / durationMs;
    const score = Math.round(SCORE.last + (SCORE.instant - SCORE.last) * share);
    result = { success: true, score, timeLeftMs };
  };

  const hint = (): Move | undefined => {
    if (result) return undefined;
    const goals = loose.map(({ goal }) => goal);
    const same = (a: Spot | undefined, b: Spot | undefined) =>
      a?.col === b?.col && a?.row === b?.row;
    // Primero se sacan las que estorban.
    const wrong = goals.findIndex((goal, id) => pieces[id]!.at && !same(pieces[id]!.at, goal));
    if (wrong >= 0) {
      const slot = pieces[wrong]!.slot!;
      const to = { x: slot.x + slot.width / 2, y: slot.y + slot.height / 2 };
      return { id: wrong, from: grip(wrong), to, cell: undefined };
    }
    const id = goals.findIndex((goal, i) => goal && !pieces[i]!.at);
    if (id < 0) return undefined;
    const from = grip(id);
    const rect = rectOf(id);
    const origin = spotOrigin(goals[id]!);
    const to = {
      x: origin.x + ((from.x - rect.x) / rect.cell) * CELL,
      y: origin.y + ((from.y - rect.y) / rect.cell) * CELL,
    };
    return { id, from, to, cell: goals[id] };
  };

  return {
    cols,
    rows: ROWS,
    box,
    pieces,
    get held() {
      return held && pieces[held.id];
    },
    get activePointer() {
      return held?.pointerId;
    },
    get snap() {
      return snapOf();
    },
    get filled() {
      return filled();
    },
    get result() {
      return result;
    },
    rectOf,
    grip,
    hint,
    start() {
      started = true;
    },
    press,
    drag(pointerId, at) {
      if (result || held?.pointerId !== pointerId) return;
      held.at = at;
    },
    release,
    update(dtMs) {
      if (result) return;
      elapsedMs = Math.min(elapsedMs + dtMs, durationMs);
      if (elapsedMs < durationMs) return;
      held = undefined;
      result = { success: false, score: 0, timeLeftMs: 0 };
    },
  };
}
