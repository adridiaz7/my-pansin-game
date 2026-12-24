import type { Rng } from '../../core/rng';
import type { Difficulty, MicrogameResult } from '../types';

/**
 * Reglas de "¡Espolvorea!": el azúcar solo cae al agitar el azucarero, y cubre la rosquilla que hay
 * debajo. Sin Phaser ni navegador. Las posiciones son relativas a la zona del microjuego.
 */

export const BASE_DURATION_MS = 5500;

/** Comportamiento de cada variante; `ctx.variant` es la posición en la lista. */
export const VARIANTS = [
  /** Quietas en una bandeja. */
  { conveyor: false },
  /** En una cinta que va de lado a lado. */
  { conveyor: true },
] as const;

const DONUTS = { 1: 2, 2: 3, 3: 3 };
/** Cobertura (1 = lista) a la que la rosquilla queda enterrada. */
const LIMIT = { 1: 2, 2: 2, 3: 1.6 };

/** Recorrido agitando que hace falta para dejar lista una rosquilla: menos de 1 s con un gesto cómodo. */
const TARGET_TRAVEL = 380;
/** Lo máximo que aprovecha un trazo: cruzar de lado a lado casi no echa nada. */
const STROKE_MAX = 90;
/** Lo que hay que retroceder para que cuente como cambio de sentido: un temblor no agita. */
const REVERSE_MIN = 12;

/** Medio ancho y medio alto de una rosquilla. */
const DONUT = { rx: 92, ry: 76 };
/** Hueco bajo la fila, para la bandeja y los indicadores. */
const BOTTOM = 54;
/** Distancia entre centros según cuántas haya: en la cinta van más juntas para tener sitio. */
const SPACING = { still: { 2: 340, 3: 290 }, conveyor: { 2: 310, 3: 250 } };
const BELT = { amplitude: 90, periodMs: 4500, margin: 20 };

const SCORE = { best: 100, worst: 50 };
/** Margen de redondeo al sumar trocitos. */
const EPSILON = 1e-9;

export interface Point {
  x: number;
  y: number;
}

export interface Donut extends Point {
  readonly rx: number;
  readonly ry: number;
  /** Azúcar que lleva: 1 es lo justo. */
  readonly coverage: number;
  readonly ready: boolean;
}

export interface SugaringOptions {
  difficulty: Difficulty;
  variant: number;
  durationMs: number;
  rng: Rng;
  /** Tamaño de la zona. */
  width: number;
  height: number;
}

export interface Sugaring {
  readonly donuts: readonly Donut[];
  /** Cobertura a la que una rosquilla queda enterrada. */
  readonly limit: number;
  /** Rosquilla enterrada, si es por eso por lo que se ha fallado. */
  readonly buried: number | undefined;
  /** El dedo que sujeta el azucarero. */
  readonly activePointer: number | undefined;
  /** Cambios de sentido que se llevan. */
  readonly shakes: number;
  /** Azúcar que ha caído, en píxeles agitados, haya rosquilla debajo o no. */
  readonly poured: number;
  /** Aparece al cubrirlas todas, al enterrar una o al agotarse el tiempo, y ya no cambia. */
  readonly result: MicrogameResult | undefined;
  start(): void;
  press(pointerId: number, at: Point): void;
  drag(pointerId: number, to: Point): void;
  release(pointerId: number): void;
  update(dtMs: number): void;
}

/** El vaivén en un eje: de dónde salió el trazo y hasta dónde ha llegado. */
interface Stroke {
  direction: -1 | 0 | 1;
  origin: number;
  /** Punto en el que se alcanzó el extremo. */
  extreme: Point;
  /** El primer trazo aún no es agitar. */
  counts: boolean;
}

type Axis = 'x' | 'y';

export function createSugaring(options: SugaringOptions): Sugaring {
  const { difficulty, variant, durationMs, rng, width, height } = options;
  const { conveyor } = VARIANTS[variant]!;
  const count = DONUTS[difficulty];
  const limit = LIMIT[difficulty];
  const spacing = SPACING[conveyor ? 'conveyor' : 'still'][count as 2 | 3];
  const span = spacing * (count - 1) + DONUT.rx * 2;
  const amplitude = conveyor
    ? Math.max(0, Math.min(BELT.amplitude, (width - span) / 2 - BELT.margin))
    : 0;
  const phase = rng.next() * Math.PI * 2;

  const sugar = Array.from({ length: count }, () => 0);
  let elapsedMs = 0;
  let started = false;
  let pointer: number | undefined;
  let strokes: Record<Axis, Stroke> | undefined;
  let shakes = 0;
  let poured = 0;
  let buried: number | undefined;
  let result: MicrogameResult | undefined;

  const offset = () => amplitude * Math.sin(phase + (elapsedMs / BELT.periodMs) * Math.PI * 2);
  const coverage = (i: number) => sugar[i]! / TARGET_TRAVEL;
  const ready = (i: number) => coverage(i) >= 1 - EPSILON;

  const donuts: Donut[] = sugar.map((_, i) => ({
    get x() {
      return width / 2 + (i - (count - 1) / 2) * spacing + offset();
    },
    y: height - BOTTOM - DONUT.ry,
    ...DONUT,
    get coverage() {
      return coverage(i);
    },
    get ready() {
      return ready(i);
    },
  }));

  const finish = (success: boolean) => {
    const excess = sugar.reduce((sum, _, i) => sum + Math.max(0, coverage(i) - 1), 0) / count;
    const score = Math.round(SCORE.best - (SCORE.best - SCORE.worst) * (excess / (limit - 1)));
    result = { success, score: success ? score : 0, timeLeftMs: durationMs - elapsedMs };
  };

  /** Reparte el azúcar que cae a lo largo de un tramo: cada rosquilla se queda con su parte. */
  const pour = (from: Point, to: Point, amount: number) => {
    poured += amount;
    donuts.forEach((donut, i) => {
      const across = inside(from.x, to.x, donut.x - donut.rx, donut.x + donut.rx);
      // Por debajo de la rosquilla, el azúcar cae fuera.
      const above = inside(from.y, to.y, -Infinity, donut.y + donut.ry);
      const share = Math.min(across[1], above[1]) - Math.max(across[0], above[0]);
      if (share > 0) sugar[i]! += amount * share;
    });
  };

  const shake = (axis: Axis, stroke: Stroke, to: Point) => {
    const value = to[axis];
    const extreme = stroke.extreme[axis];
    const beyond = (value - extreme) * stroke.direction;

    if (stroke.direction === 0) {
      if (Math.abs(value - stroke.origin) <= REVERSE_MIN) return;
      stroke.direction = value > stroke.origin ? 1 : -1;
      stroke.extreme = to;
    } else if (beyond >= 0) {
      // Sigue el mismo trazo: solo se aprovecha hasta su tope.
      const before = Math.abs(extreme - stroke.origin);
      const amount = Math.min(before + beyond, STROKE_MAX) - Math.min(before, STROKE_MAX);
      if (stroke.counts && amount > 0) {
        pour(stroke.extreme, lerp(stroke.extreme, to, amount / beyond), amount);
      }
      stroke.extreme = to;
    } else if (-beyond > REVERSE_MIN) {
      const amount = Math.min(-beyond, STROKE_MAX);
      shakes++;
      pour(stroke.extreme, lerp(stroke.extreme, to, amount / -beyond), amount);
      stroke.direction = stroke.direction === 1 ? -1 : 1;
      stroke.origin = extreme;
      stroke.extreme = to;
      stroke.counts = true;
    }
  };

  return {
    donuts,
    limit,
    get buried() {
      return buried;
    },
    get activePointer() {
      return pointer;
    },
    get shakes() {
      return shakes;
    },
    get poured() {
      return poured;
    },
    get result() {
      return result;
    },
    start() {
      started = true;
    },
    press(pointerId, { x, y }) {
      if (!started || result || pointer !== undefined) return;
      pointer = pointerId;
      const fresh = (origin: number): Stroke => ({
        direction: 0,
        origin,
        extreme: { x, y },
        counts: false,
      });
      strokes = { x: fresh(x), y: fresh(y) };
    },
    drag(pointerId, { x, y }) {
      if (result || pointerId !== pointer || !strokes) return;
      shake('x', strokes.x, { x, y });
      shake('y', strokes.y, { x, y });
      const full = sugar.findIndex((_, i) => coverage(i) >= limit - EPSILON);
      if (full >= 0) {
        buried = full;
        finish(false);
      } else if (sugar.every((_, i) => ready(i))) {
        finish(true);
      }
    },
    release(pointerId) {
      if (pointerId !== pointer) return;
      pointer = undefined;
      strokes = undefined;
    },
    update(dtMs) {
      if (!started || result) return;
      elapsedMs = Math.min(elapsedMs + dtMs, durationMs);
      if (elapsedMs === durationMs) finish(false);
    },
  };
}

const lerp = (from: Point, to: Point, t: number): Point => ({
  x: from.x + (to.x - from.x) * t,
  y: from.y + (to.y - from.y) * t,
});

/** Qué parte del tramo, de 0 a 1, cae entre `min` y `max`. */
function inside(from: number, to: number, min: number, max: number): [number, number] {
  if (from === to) return from >= min && from <= max ? [0, 1] : [1, 0];
  const a = (min - from) / (to - from);
  const b = (max - from) / (to - from);
  return [Math.max(0, Math.min(a, b)), Math.min(1, Math.max(a, b))];
}
