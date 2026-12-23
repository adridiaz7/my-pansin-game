import type { Rng } from '../../core/rng';
import type { Difficulty, MicrogameResult } from '../types';

/**
 * Reglas de "¡Decora!": seguir con la manga pastelera un trazo curvo sobre un pastel. Sin Phaser.
 *
 * Hay dos sistemas de coordenadas:
 * - **pantalla**: las de la zona del microjuego, con (0, 0) arriba a la izquierda;
 * - **diseño**: las del pastel quieto en una zona de 388 px de alto, con x = 0 en su centro.
 * `toScreen` pasa de uno a otro, aplicando la escala de hora punta y el tambaleo.
 */

/** Comportamiento de cada variante; `ctx.variant` es la posición en la lista. */
export const VARIANTS = [
  /** Quieta: el pastel no se mueve. */
  { wobbles: false },
  /** Tambaleante: se mece sobre su base como un flan, con el trazo encima. */
  { wobbles: true },
] as const;

export type PipedProduct = 'magdalena' | 'tarta' | 'torre_profiteroles';

export const BASE_DURATION_MS = 4000;

/** Dificultad: margen a cada lado, inclinación máxima del tambaleo y ondas de cada trazo. */
const LEVELS = {
  1: { tolerance: 46, swayDeg: 4, waves: { magdalena: 2, tarta: 3, torre_profiteroles: 3 } },
  2: { tolerance: 40, swayDeg: 6, waves: { magdalena: 3, tarta: 4, torre_profiteroles: 4 } },
  3: { tolerance: 34, swayDeg: 8, waves: { magdalena: 3, tarta: 4, torre_profiteroles: 4 } },
} as const;

/**
 * Forma de cada trazo, en diseño. Magdalena y tarta: una onda de ancho `span` sobre un arco. Torre: un
 * hilo que baja de `top` a `bottom` en zigzag, hasta `span` de ancho; arriba solo ocupa `narrow` de eso.
 * En la torre, las `waves` son pasadas de lado a lado.
 */
const TRACES = {
  magdalena: { span: 280, base: 165, arch: 20, amplitude: 52 },
  tarta: { span: 640, base: 190, arch: 8, amplitude: 50 },
  torre_profiteroles: { span: 280, top: 92, bottom: 296, narrow: 0.45 },
} as const;

/** Alto de diseño y altura de la base del pastel, que no se mueve. */
export const DESIGN = { height: 388, baseY: 372 };

/** Parte del trazo que hay que cubrir para ganar. */
const WIN_AT = 0.95;
/** Distancia a la punta desde la que se puede empezar o retomar. */
const GRAB = 60;
/** Tramo por delante en el que se avanza: corto, para que no se pueda atajar. */
const AHEAD = 40;
/** Tramo por detrás en el que todavía no se considera que te has salido. */
const BACK = 60;
/** El dedo tiene que moverse esto para contar: quieto (o temblando) no decora. */
const MIN_STEP = 6;
/** Los movimientos largos se recorren en tramos de esto. */
const SAMPLE = 6;
/** Separación entre puntos del trazo. */
const SPACING = 4;
/** Velocidad máxima exigida, en px por segundo: con más, se acorta el trazo. */
const MAX_SPEED = 500;
/** Lo que se tarda en reaccionar antes de empezar a trazar. */
const REACTION_MS = 500;
const MIN_SPAN = 120;
const SWAY_PERIOD_MS = 1400;
const SCORE = { max: 100, min: 40, deviation: 20, blob: 10 };

export interface Point {
  x: number;
  y: number;
}

export interface PipingOptions {
  difficulty: Difficulty;
  variant: number;
  product: PipedProduct;
  durationMs: number;
  rng: Rng;
  width: number;
  height: number;
}

export interface Piping {
  /** El trazo entero, en diseño, desde la salida. */
  readonly path: readonly Point[];
  /** Largo del trazo y parte ya decorada, en píxeles de pantalla. */
  readonly length: number;
  readonly distance: number;
  /** De 0 a 1. */
  readonly progress: number;
  /** Margen a cada lado, en píxeles de pantalla. */
  readonly tolerance: number;
  /** Escala del diseño: menor que 1 en hora punta. */
  readonly scale: number;
  /** Pegotes, en diseño: se mueven con el pastel. */
  readonly blobs: readonly Point[];
  /** El dedo que está decorando. */
  readonly activePointer: number | undefined;
  /** true si ese dedo va por el trazo y sale crema. */
  readonly piping: boolean;
  readonly elapsedMs: number;
  readonly result: MicrogameResult | undefined;
  /** Punto del trazo, en diseño, a `distance` píxeles de la salida. */
  pointAt(distance: number): Point;
  /** De diseño a pantalla, tal y como está ahora el pastel. */
  toScreen(point: Point): Point;
  update(dtMs: number): void;
  press(pointerId: number, point: Point): void;
  drag(pointerId: number, point: Point): void;
  release(pointerId: number, point: Point, cancelled?: boolean): void;
}

export function createPiping(options: PipingOptions): Piping {
  const { difficulty, variant, product, durationMs, rng, width, height } = options;
  const { tolerance, swayDeg, waves } = LEVELS[difficulty];
  const scale = Math.min(1, height / DESIGN.height);
  const direction = rng.next() < 0.5 ? 1 : -1;
  const phase = rng.next() * Math.PI * 2;
  const maxSway = VARIANTS[variant]!.wobbles ? Math.tan((swayDeg * Math.PI) / 180) : 0;

  const path = fittedPath();
  const step = SPACING * scale;
  const length = (path.length - 1) * step;
  const goal = Math.ceil((path.length - 1) * WIN_AT);

  let index = 0;
  let elapsedMs = 0;
  let result: MicrogameResult | undefined;
  let stroke:
    { pointerId: number; anchor: Point; onTrack: boolean; blobsBefore: number } | undefined;
  const blobs: Point[] = [];
  const deviation = { sum: 0, steps: 0 };

  /** Si el trazo pide ir demasiado deprisa, primero pierde ondas y después ancho. */
  function fittedPath(): Point[] {
    const room = (MAX_SPEED * Math.max(REACTION_MS, durationMs - REACTION_MS)) / 1000;
    const trace = TRACES[product];
    let count: number = waves[product];
    let span: number = trace.span;
    let points = buildPath(trace, span, count);
    while ((points.length - 1) * SPACING * scale * WIN_AT > room && span > MIN_SPAN) {
      if (count > 1) count--;
      else span -= 20;
      points = buildPath(trace, span, count);
    }
    return points;
  }

  /** Puntos repartidos a distancias iguales a lo largo de la curva. */
  function buildPath(trace: (typeof TRACES)[PipedProduct], span: number, count: number): Point[] {
    const curve = (t: number): Point => {
      if ('top' in trace) {
        const half = (span / 2) * (trace.narrow + (1 - trace.narrow) * t);
        return {
          x: direction * half * Math.sin(Math.PI * count * t),
          y: trace.top + (trace.bottom - trace.top) * t,
        };
      }
      const { base, arch, amplitude } = trace;
      return {
        x: direction * span * (t - 0.5),
        y: base - arch * Math.sin(Math.PI * t) - amplitude * Math.sin(Math.PI * 2 * count * t),
      };
    };
    const points = [curve(0)];
    let last = points[0]!;
    let walked = 0;
    for (let i = 1; i <= 2000; i++) {
      const next = curve(i / 2000);
      let left = Math.hypot(next.x - last.x, next.y - last.y);
      while (walked + left >= SPACING) {
        const t = (SPACING - walked) / left;
        last = { x: last.x + (next.x - last.x) * t, y: last.y + (next.y - last.y) * t };
        points.push(last);
        left = Math.hypot(next.x - last.x, next.y - last.y);
        walked = 0;
      }
      walked += left;
      last = next;
    }
    return points;
  }

  /** Cuánto se inclina ahora: desplazamiento en x por cada píxel de altura. */
  const sway = () => maxSway * Math.sin((elapsedMs / SWAY_PERIOD_MS) * Math.PI * 2 + phase);

  const toScreen = ({ x, y }: Point): Point => ({
    x: width / 2 + (x + sway() * (DESIGN.baseY - y)) * scale,
    y: y * scale,
  });

  const toDesign = ({ x, y }: Point): Point => {
    const designY = y / scale;
    return { x: (x - width / 2) / scale - sway() * (DESIGN.baseY - designY), y: designY };
  };

  /** Distancia en pantalla de un punto (en diseño) al punto `i` del trazo. */
  const gap = (point: Point, i: number) =>
    Math.hypot(point.x - path[i]!.x, point.y - path[i]!.y) * scale;

  /** El punto del trazo más cercano entre dos posiciones. */
  function nearest(point: Point, from: number, to: number): { at: number; off: number } {
    let best = { at: from, off: gap(point, from) };
    for (let i = from + 1; i <= to; i++) {
      const off = gap(point, i);
      if (off < best.off) best = { at: i, off };
    }
    return best;
  }

  /** Aplica una posición del dedo (en pantalla). */
  function visit(current: NonNullable<typeof stroke>, screen: Point): void {
    if (result) return;
    const point = toDesign(screen);
    if (!current.onTrack) {
      // Para volver a sacar crema hay que volver a la punta.
      if (gap(point, index) > tolerance) return;
      current.onTrack = true;
    }
    const last = path.length - 1;
    const ahead = Math.min(last, index + Math.round(AHEAD / step));
    const around = nearest(point, Math.max(0, index - Math.round(BACK / step)), ahead);
    if (around.off > tolerance) {
      current.onTrack = false;
      // Si aún no ha salido crema en este trazo (recién pulsado), no hay pegote.
      if (index > 0) blobs.push(point);
      return;
    }
    const next = nearest(point, index, ahead);
    if (next.off > tolerance || next.at <= index) return;
    const advanced = next.at - index;
    deviation.sum += (next.off / tolerance) * advanced;
    deviation.steps += advanced;
    index = next.at;
    if (index >= goal) win();
  }

  function advance(current: NonNullable<typeof stroke>, point: Point, last: boolean): void {
    const from = current.anchor;
    const distance = Math.hypot(point.x - from.x, point.y - from.y);
    if (distance === 0 || (!last && distance < MIN_STEP)) return;
    current.anchor = point;
    const steps = Math.ceil(distance / SAMPLE);
    for (let i = 1; i <= steps; i++) {
      visit(current, {
        x: from.x + ((point.x - from.x) * i) / steps,
        y: from.y + ((point.y - from.y) * i) / steps,
      });
    }
  }

  function win(): void {
    const off = deviation.steps ? deviation.sum / deviation.steps : 0;
    const score = SCORE.max - off * SCORE.deviation - blobs.length * SCORE.blob;
    result = {
      success: true,
      score: Math.max(SCORE.min, Math.round(score)),
      timeLeftMs: durationMs - elapsedMs,
    };
  }

  return {
    path,
    length,
    get distance() {
      return index * step;
    },
    get progress() {
      return index / (path.length - 1);
    },
    tolerance,
    scale,
    blobs,
    get activePointer() {
      return stroke?.pointerId;
    },
    get piping() {
      return stroke?.onTrack ?? false;
    },
    get elapsedMs() {
      return elapsedMs;
    },
    get result() {
      return result;
    },
    pointAt(distance) {
      const i = Math.min(path.length - 1, Math.max(0, Math.round(distance / step)));
      return path[i]!;
    },
    toScreen,
    update(dtMs) {
      if (result) return;
      elapsedMs = Math.min(elapsedMs + dtMs, durationMs);
      if (elapsedMs === durationMs) result = { success: false, score: 0, timeLeftMs: 0 };
    },
    press(pointerId, point) {
      if (result || stroke) return;
      const design = toDesign(point);
      const off = gap(design, index);
      if (off > GRAB) return;
      stroke = { pointerId, anchor: point, onTrack: off <= tolerance, blobsBefore: blobs.length };
    },
    drag(pointerId, point) {
      if (result || stroke?.pointerId !== pointerId) return;
      advance(stroke, point, false);
    },
    release(pointerId, point, cancelled = false) {
      const current = stroke;
      if (current?.pointerId !== pointerId) return;
      if (!result) {
        // Si lo cancela el sistema, los pegotes de ese arrastre no cuentan.
        if (cancelled) blobs.length = current.blobsBefore;
        else advance(current, point, true);
      }
      stroke = undefined;
    },
  };
}
