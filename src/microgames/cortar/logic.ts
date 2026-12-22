import type { Rng } from '../../core/rng';
import type { Difficulty, MicrogameResult } from '../types';

/**
 * Reglas de "¡Corta!": trazar cuchillazos sobre las marcas de una hogaza. Sin Phaser ni navegador.
 * Las coordenadas son de la zona del microjuego: (0, 0) es su esquina de arriba a la izquierda.
 */

/** Comportamiento de cada variante; `ctx.variant` es la posición en la lista. */
export const VARIANTS = [
  /** Marcas verticales y pan quieto. */
  { tiltDeg: 0, hops: false },
  /** Marcas inclinadas, a un lado u otro. */
  { tiltDeg: 30, hops: false },
  /** El pan tiene patas y salta de sitio. */
  { tiltDeg: 0, hops: true },
] as const;

const LEVELS = {
  1: { cuts: 3, tolerance: 44, maxMistakes: 3, restMs: 900 },
  2: { cuts: 4, tolerance: 38, maxMistakes: 3, restMs: 750 },
  3: { cuts: 5, tolerance: 32, maxMistakes: 2, restMs: 600 },
} as const;

/** La hogaza. A la izquierda está el pico con la cara, que no se corta. */
export const LOAF = { width: 660, height: 210, face: 140, end: 40 };
/** Lo que se separan dos trozos al cortarlos. */
export const GAP = 8;
const MARK_LENGTH = 170;
/** Parte de la marca que hay que recorrer para cortarla. */
const CUT_AT = 0.7;
/** Desvío máximo entre el trazo y la marca. */
const MIN_COS = Math.cos((35 * Math.PI) / 180);
/** El trazo se evalúa en tramos de al menos esto: así el temblor del dedo no cuenta. */
const MIN_STEP = 16;
/** Un trazo así de largo sobre el pan, sin seguir ninguna marca, es un corte malo. */
const BAD_LENGTH = 60;
/** Recorrido sobre una marca que basta para no considerarlo un corte malo. */
const FOLLOW_LENGTH = 30;
const HOP = { durationMs: 200, rise: 35, maxShift: 110, minShare: 0.6, margin: 10 };
const PENALTY = { deviation: 20, mistake: 20 };

export interface Point {
  x: number;
  y: number;
}

export interface Mark {
  from: Point;
  to: Point;
  cut: boolean;
  /** Tramos ya surcados, como fracciones de la marca. */
  covered: readonly Span[];
}

export type Span = readonly [number, number];

/** Tajo torcido de un corte malo, relativo al centro del pan. */
export interface Gash {
  from: Point;
  to: Point;
}

export interface LoafOptions {
  difficulty: Difficulty;
  variant: number;
  durationMs: number;
  rng: Rng;
  width: number;
  height: number;
}

export interface Loaf {
  readonly center: Point;
  /** Inclinación de los cortes: lo que se desplaza en horizontal por cada píxel que baja. */
  readonly slant: number;
  readonly marks: readonly Mark[];
  readonly tolerance: number;
  readonly mistakes: number;
  readonly maxMistakes: number;
  readonly gashes: readonly Gash[];
  readonly hopping: boolean;
  /** Avance del salto, de 0 a 1. */
  readonly hopProgress: number;
  /** Lo que falta para el próximo salto; 0 mientras salta, infinito si no salta. */
  readonly msToHop: number;
  /** El dedo que está cortando. */
  readonly activePointer: number | undefined;
  readonly result: MicrogameResult | undefined;
  update(dtMs: number): void;
  press(pointerId: number, point: Point): void;
  drag(pointerId: number, point: Point): void;
  release(pointerId: number, point: Point, cancelled?: boolean): void;
}

interface Stroke {
  pointerId: number;
  first: Point;
  anchor: Point;
  onBread: number;
  followed: number;
  /** El pan ha saltado durante el trazo: ya no puede ser un corte malo. */
  hopped: boolean;
  hop: number;
  /** Surcos antes del trazo, por si se cancela. */
  before: Span[][];
}

export function createLoaf(options: LoafOptions): Loaf {
  const { difficulty, variant, durationMs, rng, width, height } = options;
  const { cuts, tolerance, maxMistakes, restMs } = LEVELS[difficulty];
  const { tiltDeg, hops } = VARIANTS[variant]!;

  const tilt = ((rng.next() < 0.5 ? -1 : 1) * tiltDeg * Math.PI) / 180;
  const half = { x: (Math.sin(tilt) * MARK_LENGTH) / 2, y: (Math.cos(tilt) * MARK_LENGTH) / 2 };
  const spacing = (LOAF.width - LOAF.face - LOAF.end) / cuts;
  const offsets = Array.from(
    { length: cuts },
    (_, i) => -LOAF.width / 2 + LOAF.face + spacing * (i + 0.5),
  );
  const home = { x: width / 2, y: height / 2 + 8 };
  const spots = hops ? hopSpots() : [0];

  const covered: Span[][] = offsets.map(() => []);
  const done = offsets.map(() => false);
  const gashes: Gash[] = [];
  const deviation = { sum: 0, length: 0 };
  let stroke: Stroke | undefined;
  let elapsedMs = 0;
  let mistakes = 0;
  let result: MicrogameResult | undefined;

  /** Sitios a los que salta, uno a cada lado. */
  function hopSpots(): number[] {
    const room = (width - LOAF.width - GAP * cuts) / 2 - HOP.margin;
    const shift = Math.max(0, Math.min(room, HOP.maxShift));
    const side = rng.next() < 0.5 ? -1 : 1;
    const count = Math.ceil(durationMs / (restMs + HOP.durationMs)) + 1;
    return Array.from({ length: count }, (_, i) =>
      i === 0
        ? 0
        : side * (i % 2 ? 1 : -1) * shift * (HOP.minShare + rng.next() * (1 - HOP.minShare)),
    );
  }

  const cycle = () => {
    const length = restMs + HOP.durationMs;
    const index = Math.floor(elapsedMs / length);
    return { index, intoMs: elapsedMs - index * length };
  };
  const hopping = () => hops && cycle().intoMs >= restMs;
  const hopProgress = () => (hopping() ? (cycle().intoMs - restMs) / HOP.durationMs : 0);
  /** Cambia cada vez que el pan salta. */
  const hopNumber = () => (hops ? cycle().index + (hopping() ? 1 : 0) : 0);

  const center = (): Point => {
    if (!hops) return home;
    const { index } = cycle();
    const progress = hopProgress();
    const from = spots[Math.min(index, spots.length - 1)]!;
    const to = spots[Math.min(index + 1, spots.length - 1)]!;
    return {
      x: home.x + from + (to - from) * progress,
      y: home.y - Math.sin(Math.PI * progress) * HOP.rise,
    };
  };

  const marks = (): Mark[] => {
    const { x, y } = center();
    const total = done.filter(Boolean).length;
    let left = 0;
    return offsets.map((offset, i) => {
      // Los trozos ya cortados empujan las marcas: la geometría sigue al dibujo.
      const markX = x + offset + GAP * (left - total / 2);
      if (done[i]) left++;
      return {
        from: { x: markX - half.x, y: y - half.y },
        to: { x: markX + half.x, y: y + half.y },
        cut: done[i]!,
        covered: covered[i]!,
      };
    });
  };

  /** Aplica un tramo recto del trazo a las marcas y al pan. */
  function segment(current: Stroke, a: Point, b: Point): void {
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (length === 0) return;
    const { x, y } = center();
    const onBread = clip(
      { x: a.x - x, y: a.y - y },
      { x: b.x - x, y: b.y - y },
      { x: -LOAF.width / 2, y: -LOAF.height / 2 },
      { x: LOAF.width / 2, y: LOAF.height / 2 },
    );
    if (onBread) current.onBread += length * (onBread[1] - onBread[0]);

    marks().forEach((mark, i) => {
      // Coordenadas respecto a la marca: u a lo largo, v en perpendicular.
      const [dx, dy] = [
        (mark.to.x - mark.from.x) / MARK_LENGTH,
        (mark.to.y - mark.from.y) / MARK_LENGTH,
      ];
      const local = (p: Point) => ({
        x: (p.x - mark.from.x) * dx + (p.y - mark.from.y) * dy,
        y: (p.y - mark.from.y) * dx - (p.x - mark.from.x) * dy,
      });
      const [p, q] = [local(a), local(b)];
      if (Math.abs(q.x - p.x) / length < MIN_COS) return;
      const inside = clip(p, q, { x: 0, y: -tolerance }, { x: MARK_LENGTH, y: tolerance });
      if (!inside) return;
      const [u0, u1] = inside.map((t) => p.x + (q.x - p.x) * t) as [number, number];
      const followed = Math.abs(u1 - u0);
      current.followed += followed;
      if (done[i]) return;

      const v = p.y + (q.y - p.y) * ((inside[0] + inside[1]) / 2);
      deviation.sum += (Math.abs(v) / tolerance) * followed;
      deviation.length += followed;
      covered[i] = merge(covered[i]!, [
        Math.min(u0, u1) / MARK_LENGTH,
        Math.max(u0, u1) / MARK_LENGTH,
      ]);
      const total = covered[i]!.reduce((sum, [from, to]) => sum + to - from, 0);
      if (total >= CUT_AT) done[i] = true;
    });
    if (done.every(Boolean)) win();
  }

  function advance(current: Stroke, point: Point, last: boolean): void {
    // En el aire no se corta, y al caer el trazo continúa desde donde esté el dedo.
    if (hopping() || current.hop !== hopNumber()) {
      current.hopped = true;
      current.hop = hopNumber();
      current.anchor = point;
      return;
    }
    const { anchor } = current;
    if (!last && Math.hypot(point.x - anchor.x, point.y - anchor.y) < MIN_STEP) return;
    current.anchor = point;
    segment(current, anchor, point);
  }

  function win(): void {
    const off = deviation.length ? deviation.sum / deviation.length : 0;
    result = {
      success: true,
      score: Math.round(100 - off * PENALTY.deviation - mistakes * PENALTY.mistake),
      timeLeftMs: durationMs - elapsedMs,
    };
  }

  return {
    get center() {
      return center();
    },
    slant: Math.tan(tilt) || 0,
    get marks() {
      return marks();
    },
    tolerance,
    get mistakes() {
      return mistakes;
    },
    maxMistakes,
    gashes,
    get hopping() {
      return hopping();
    },
    get hopProgress() {
      return hopProgress();
    },
    get msToHop() {
      if (!hops) return Infinity;
      return Math.max(0, restMs - cycle().intoMs);
    },
    get activePointer() {
      return stroke?.pointerId;
    },
    get result() {
      return result;
    },
    update(dtMs) {
      if (result) return;
      elapsedMs = Math.min(elapsedMs + dtMs, durationMs);
      if (elapsedMs === durationMs) result = { success: false, score: 0, timeLeftMs: 0 };
    },
    press(pointerId, point) {
      if (result || stroke) return;
      stroke = {
        pointerId,
        first: point,
        anchor: point,
        onBread: 0,
        followed: 0,
        hopped: hopping(),
        hop: hopNumber(),
        before: covered.map((spans) => [...spans]),
      };
    },
    drag(pointerId, point) {
      if (result || stroke?.pointerId !== pointerId) return;
      advance(stroke, point, false);
    },
    release(pointerId, point, cancelled = false) {
      const current = stroke;
      if (current?.pointerId !== pointerId) return;
      stroke = undefined;
      if (result) return;
      if (cancelled) {
        // Los cortes completos ya se han visto caer: solo se deshacen los surcos a medias.
        current.before.forEach((spans, i) => {
          if (!done[i]) covered[i] = spans;
        });
        return;
      }
      advance(current, point, true);
      if (result || current.hopped || current.hop !== hopNumber()) return;
      if (current.onBread < BAD_LENGTH || current.followed >= FOLLOW_LENGTH) return;
      const { x, y } = center();
      gashes.push({
        from: { x: current.first.x - x, y: current.first.y - y },
        to: { x: point.x - x, y: point.y - y },
      });
      mistakes++;
      if (mistakes >= maxMistakes) {
        result = { success: false, score: 0, timeLeftMs: durationMs - elapsedMs };
      }
    },
  };
}

/** Parte del segmento a–b que queda dentro del rectángulo, como [t0, t1] de 0 a 1. */
function clip(a: Point, b: Point, min: Point, max: Point): [number, number] | undefined {
  let [t0, t1] = [0, 1];
  for (const axis of ['x', 'y'] as const) {
    const delta = b[axis] - a[axis];
    if (delta === 0) {
      if (a[axis] < min[axis] || a[axis] > max[axis]) return undefined;
      continue;
    }
    const enter = ((delta > 0 ? min : max)[axis] - a[axis]) / delta;
    const exit = ((delta > 0 ? max : min)[axis] - a[axis]) / delta;
    [t0, t1] = [Math.max(t0, enter), Math.min(t1, exit)];
    if (t0 >= t1) return undefined;
  }
  return [t0, t1];
}

/** Une un tramo nuevo con los que ya había, sin contar dos veces lo repetido. */
function merge(spans: readonly Span[], [from, to]: Span): Span[] {
  const apart: Span[] = [];
  for (const span of spans) {
    if (span[1] < from || span[0] > to) {
      apart.push(span);
    } else {
      [from, to] = [Math.min(from, span[0]), Math.max(to, span[1])];
    }
  }
  return [...apart, [from, to]];
}
