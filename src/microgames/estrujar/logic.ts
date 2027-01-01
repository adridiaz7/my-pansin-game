import type { Difficulty, MicrogameResult } from '../types';

/**
 * Reglas de «¡Estruja!»: Eloise le aprieta la barriga a Pansin para que eche lo que lleva dentro. Se mantiene
 * pulsado y se suelta en su punto, como luego el botón del pedo. Sin Phaser ni navegador.
 */

/** Comportamiento de cada variante; `ctx.variant` es la posición en la lista. */
export const VARIANTS = [
  /** Aprieta siempre igual. */
  { curve: 1 },
  /** Empieza despacio y acaba de golpe. */
  { curve: 1.7 },
] as const;

/** Apretones buenos que hacen falta. */
export const NEEDED = 3;
/** Entre qué partes del apretón hay que soltar; en 1, se pasa. */
export const POINT = { from: 0.6, to: 1 };
/** Lo que tarda en apretar del todo. */
const FULL_MS = { 1: 1500, 2: 1200, 3: 950 };
/** Lo que tarda en volver a su sitio al soltar. */
const RELAX_MS = 260;
/** Los planos de mientras se juega: la barriga, cómo le sienta cada apretón y, con el tercero, el final. */
export type HugShot = 'belly' | 'kick' | 'face' | 'eyes' | 'fart' | 'smoke';
/** Lo que se ve tras cada apretón bueno, y cuánto. Al principio aún se ve la barriga soltando el gas. */
const REACTIONS: readonly (readonly (readonly [shot: HugShot, ms: number])[])[] = [
  [
    ['belly', 620],
    ['kick', 1_500],
  ],
  [
    ['belly', 620],
    ['face', 1_600],
  ],
  [
    ['eyes', 2_700],
    ['fart', 3_100],
    ['smoke', 1_700],
  ],
];
const SCORE = { max: 100, miss: 15, min: 40 };

export interface HugOptions {
  difficulty: Difficulty;
  variant: number;
  durationMs: number;
}

export interface Hug {
  /** Cuánto aprieta ahora, de 0 a 1. */
  readonly squeeze: number;
  /** Está en su punto: si se suelta, vale. */
  readonly ready: boolean;
  readonly held: boolean;
  readonly done: number;
  /** Se está viendo la reacción: no se puede apretar. */
  readonly busy: boolean;
  readonly shot: HugShot;
  /** Lo que lleva este plano. */
  readonly shotMs: number;
  /** En qué acabó el último apretón; `count` sube con cada uno. */
  readonly last: { kind: 'fart' | 'weak' | 'burst'; count: number } | undefined;
  readonly result: MicrogameResult | undefined;
  update(dtMs: number): void;
  press(): void;
  release(): void;
}

export function createHug({ difficulty, variant, durationMs }: HugOptions): Hug {
  const { curve } = VARIANTS[variant]!;
  let elapsedMs = 0;
  let heldMs = 0;
  let held = false;
  /** Lo que queda por aflojar tras soltar. */
  let relax = 0;
  let done = 0;
  let misses = 0;
  let last: Hug['last'];
  let result: MicrogameResult | undefined;
  /** La reacción que se está viendo: mientras, no se juega. */
  let reaction: { shots: (readonly [HugShot, number])[]; then?: MicrogameResult } | undefined;
  let shotMs = 0;

  const pressure = () => Math.min(1, heldMs / FULL_MS[difficulty]) ** curve;
  const squeeze = () => (held ? pressure() : relax);
  const ready = () => held && squeeze() >= POINT.from && squeeze() < POINT.to;
  const finish = (kind: 'fart' | 'weak' | 'burst') => {
    last = { kind, count: (last?.count ?? 0) + 1 };
    if (kind !== 'fart') misses++;
  };

  return {
    get squeeze() {
      return squeeze();
    },
    get ready() {
      return ready();
    },
    get held() {
      return held;
    },
    get done() {
      return done;
    },
    get busy() {
      return reaction !== undefined;
    },
    get shot() {
      return reaction?.shots[0]?.[0] ?? (done >= NEEDED ? 'smoke' : 'belly');
    },
    get shotMs() {
      return shotMs;
    },
    get last() {
      return last;
    },
    get result() {
      return result;
    },
    update(dtMs) {
      if (result) return;
      shotMs += dtMs;
      if (reaction) {
        relax = Math.max(0, relax - dtMs / RELAX_MS);
        if (shotMs < reaction.shots[0]![1]) return;
        shotMs = 0;
        reaction.shots.shift();
        if (reaction.shots.length > 0) return;
        result = reaction.then;
        reaction = undefined;
        return;
      }
      elapsedMs = Math.min(elapsedMs + dtMs, durationMs);
      if (held) {
        heldMs += dtMs;
        if (pressure() >= POINT.to) {
          held = false;
          relax = 0;
          finish('burst');
        }
      } else relax = Math.max(0, relax - dtMs / RELAX_MS);
      if (elapsedMs === durationMs) result = { success: false, score: 0, timeLeftMs: 0 };
    },
    press() {
      if (result || reaction || held) return;
      held = true;
      heldMs = 0;
    },
    release() {
      if (result || !held) return;
      const good = ready();
      relax = squeeze();
      held = false;
      finish(good ? 'fart' : 'weak');
      if (!good) return;
      reaction = { shots: [...REACTIONS[done]!] };
      shotMs = 0;
      done++;
      if (done < NEEDED) return;
      const score = Math.max(SCORE.min, SCORE.max - misses * SCORE.miss);
      reaction.then = { success: true, score, timeLeftMs: durationMs - elapsedMs };
    },
  };
}
