import type { Rng } from '../../core/rng';
import type { Difficulty, MicrogameResult } from '../types';

/**
 * Reglas de "¡Alimenta!": con un tirachinas se cuelan croissants en la boca de una mula que se abre y
 * se cierra. Sin Phaser ni navegador. Las medidas son píxeles desde la esquina de la zona.
 */

export type Croissant = 'good' | 'burnt';
/** Cómo acaba un tiro: dentro, escupido, contra los dientes, contra la cabeza, por encima o al suelo. */
export type Outcome = 'eaten' | 'spit' | 'teeth' | 'face' | 'over' | 'floor';
export interface Vector {
  x: number;
  y: number;
}

/** `ctx.variant` es la posición en la lista. */
export const VARIANTS = [
  /** Todos los croissants son buenos. */
  { burnt: false },
  /** Hay quemados: si traga uno, lo escupe. */
  { burnt: true },
] as const;

export const LEVELS = {
  /** `half`: media altura de la boca. `open`: parte del ciclo abierta. `guide`: parte del vuelo pintada. */
  1: { half: 50, cycleMs: 1400, open: 0.85, guide: 0.6, bob: 0 },
  2: { half: 42, cycleMs: 1300, open: 0.55, guide: 0.4, bob: 0 },
  3: { half: 38, cycleMs: 1200, open: 0.48, guide: 0.25, bob: 30 },
} as const;

export const GOAL = 2;
/** Arrastre mínimo para disparar y máximo que estira la goma, en píxeles. */
export const PULL = { min: 25, max: 120 };
/** Tocar un quemado: a qué distancia vale (el dedo es gordo) y cuánto puede temblar. */
const TAP = { reach: 75, slack: 12 };
/** Velocidad de salida por píxel de arrastre. */
const POWER = 7.5;
export const GRAVITY = 1500;
export const RADIUS = 24;
/** Lo que tarda en haber otro croissant desde que el anterior acaba. */
const RELOAD_MS = 150;
/** Lo que se queda con asco tras tragar un quemado. */
export const STUN_MS = 800;
/** Desde la boca hacia arriba sigue habiendo mula; más arriba, el tiro pasa. */
const HEAD_ABOVE = 120;
const BOB_PERIOD_MS = 1700;
const BURNT_CHANCE = 0.4;
const SCORE = { full: 100, perMiss: 15, min: 40 };
const PREVIEW_STEP_S = 0.05;

export interface Shot {
  readonly croissant: Croissant;
  readonly velocity: Vector;
  readonly launchMs: number;
  /** Cuándo llega a donde acaba. */
  readonly endMs: number;
  /** Aparece al llegar. */
  outcome?: Outcome;
}

/** Posición en la parábola a los `t` segundos: fórmula exacta, igual a 30 que a 120 fotogramas. */
export function positionAt(from: Vector, velocity: Vector, t: number): Vector {
  return { x: from.x + velocity.x * t, y: from.y + velocity.y * t + (GRAVITY * t * t) / 2 };
}

/** El arrastre (ya invertido) que lleva de `from` a `to` en `seconds`. Lo usan el bot y los tests. */
export function aimAt(from: Vector, to: Vector, seconds: number): Vector {
  return {
    x: (to.x - from.x) / seconds / POWER,
    y: ((to.y - from.y) / seconds - (GRAVITY * seconds) / 2) / POWER,
  };
}

function clampPull({ x, y }: Vector): Vector {
  const scale = Math.min(1, PULL.max / (Math.hypot(x, y) || 1));
  return { x: x * scale, y: y * scale };
}

export interface SlingOptions {
  difficulty: Difficulty;
  variant: number;
  durationMs: number;
  rng: Rng;
  width: number;
  height: number;
}

export type Sling = ReturnType<typeof createSling>;

export function createSling({ difficulty, variant, durationMs, rng, width, height }: SlingOptions) {
  const level = LEVELS[difficulty];
  const { burnt } = VARIANTS[variant]!;
  // Tirachinas y boca, cerca del centro: con el apagón, la luz fija está ahí.
  const anchor: Vector = { x: width / 2 - 180, y: height - 120 };
  const mouthX = width / 2 + 140;
  const mouthBaseY = height - 150;
  const floorY = height - 20;
  const cyclePhase = rng.next() * level.cycleMs;
  const bobPhase = rng.next() * Math.PI * 2;

  const shots: Shot[] = [];
  let elapsedMs = 0;
  let hits = 0;
  let misses = 0;
  let stunUntilMs = 0;
  let loaded: Croissant | null = 'good';
  let next: Croissant = burnt ? 'burnt' : 'good';
  let reloadAtMs = 0;
  let held: { id: number; start: Vector; at: Vector } | undefined;
  let result: MicrogameResult | undefined;

  const mouthOpenAt = (ms: number) =>
    ms >= stunUntilMs && (ms + cyclePhase) % level.cycleMs < level.cycleMs * level.open;
  const mouthYAt = (ms: number) =>
    mouthBaseY + level.bob * Math.sin((ms / BOB_PERIOD_MS) * Math.PI * 2 + bobPhase);

  const aim = (): Vector | null =>
    held ? clampPull({ x: held.start.x - held.at.x, y: held.start.y - held.at.y }) : null;

  /** Segundos de vuelo hasta donde acaba: la altura de la mula, el suelo o el borde izquierdo. */
  const flightSeconds = ({ x, y }: Vector) => {
    const floor = (-y + Math.sqrt(y * y + 2 * GRAVITY * (floorY - anchor.y))) / GRAVITY;
    if (x > 0) return Math.min(floor, (mouthX - anchor.x) / x);
    if (x < 0) return Math.min(floor, (anchor.x - RADIUS) / -x);
    return floor;
  };

  const judge = (shot: Shot): Outcome => {
    const at = positionAt(anchor, shot.velocity, (shot.endMs - shot.launchMs) / 1000);
    // El margen absorbe el redondeo de los decimales.
    if (at.x < mouthX - 0.5) return 'floor';
    const off = at.y - mouthYAt(shot.endMs);
    if (off < -HEAD_ABOVE) return 'over';
    if (Math.abs(off) > level.half) return 'face';
    if (!mouthOpenAt(shot.endMs)) return 'teeth';
    return shot.croissant === 'burnt' ? 'spit' : 'eaten';
  };

  const land = (shot: Shot) => {
    shot.outcome = judge(shot);
    if (shot.outcome === 'eaten') hits++;
    else if (shot.outcome === 'spit') {
      hits = Math.max(0, hits - 1);
      stunUntilMs = shot.endMs + STUN_MS;
    }
    // Tirar un quemado a otro lado es lo que hay que hacer: no es un fallo.
    if (shot.outcome !== 'eaten' && !(shot.croissant === 'burnt' && shot.outcome !== 'spit')) {
      misses++;
    }
    reloadAtMs = shot.endMs + RELOAD_MS;
  };

  return {
    anchor,
    mouthX,
    mouthBaseY,
    mouthHalf: level.half,
    goal: GOAL,
    shots: shots as readonly Shot[],
    mouthOpenAt,
    mouthYAt,
    get elapsedMs() {
      return elapsedMs;
    },
    get hits() {
      return hits;
    },
    get loaded() {
      return loaded;
    },
    get aim() {
      return aim();
    },
    get stunned() {
      return elapsedMs < stunUntilMs;
    },
    get result() {
      return result;
    },

    /** La guía de puntos: el principio del vuelo que saldría si se soltara ahora. */
    preview(): Vector[] {
      const pull = aim();
      if (!pull || !loaded || Math.hypot(pull.x, pull.y) < PULL.min) return [];
      const velocity = { x: pull.x * POWER, y: pull.y * POWER };
      const reach = flightSeconds(velocity) * level.guide;
      const points: Vector[] = [];
      for (let t = PREVIEW_STEP_S; t <= reach; t += PREVIEW_STEP_S) {
        points.push(positionAt(anchor, velocity, t));
      }
      return points;
    },

    press(id: number, x: number, y: number): void {
      if (result || held) return;
      held = { id, start: { x, y }, at: { x, y } };
    },
    drag(id: number, x: number, y: number): void {
      if (held?.id === id) held.at = { x, y };
    },
    release(id: number, cancelled = false): void {
      if (held?.id !== id) return;
      const pull = aim()!;
      const { start } = held;
      held = undefined;
      if (result || cancelled || !loaded) return;
      const length = Math.hypot(pull.x, pull.y);
      const onIt = Math.hypot(start.x - anchor.x, start.y - anchor.y) <= TAP.reach;
      if (loaded === 'burnt' && onIt && length <= TAP.slack) {
        // Un toque lo deja caer: es un tiro sin fuerza.
        pull.x = pull.y = 0;
      } else if (length < PULL.min) return;
      const velocity = { x: pull.x * POWER, y: pull.y * POWER };
      const endMs = elapsedMs + flightSeconds(velocity) * 1000;
      shots.push({ croissant: loaded, velocity, launchMs: elapsedMs, endMs });
      loaded = null;
      reloadAtMs = Infinity;
    },

    update(dtMs: number): void {
      if (result) return;
      elapsedMs = Math.min(elapsedMs + dtMs, durationMs);
      const flying = shots.at(-1);
      if (flying && !flying.outcome && flying.endMs <= elapsedMs) land(flying);
      if (hits >= GOAL) {
        const score = Math.max(SCORE.min, SCORE.full - SCORE.perMiss * misses);
        result = { success: true, score, timeLeftMs: durationMs - elapsedMs };
      } else if (elapsedMs >= durationMs) {
        result = { success: false, score: 0, timeLeftMs: 0 };
      } else if (!loaded && elapsedMs >= reloadAtMs) {
        loaded = next;
        next = burnt && next === 'good' && rng.next() < BURNT_CHANCE ? 'burnt' : 'good';
      }
    },
  };
}
