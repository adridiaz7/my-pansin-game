import { pick, randomInt, type Rng } from '../../core/rng';
import type { Difficulty, MicrogameResult } from '../types';

/**
 * Reglas de "¡Protege!": un paraguas gira alrededor de la tarta y para los salpicones que escupe la
 * tubería del baño. Sin Phaser. Coordenadas: las de la zona, con (0, 0) arriba a la izquierda.
 * Las reglas van en ángulos (0 a la derecha, 90 arriba, 180 a la izquierda): así no dependen del
 * tamaño de la zona.
 */

/** Por dificultad: salpicones, lo que cubre la tela a cada lado, vuelo y tiempo para arreglarlo. */
export const LEVELS = {
  1: { splashes: 3, half: 28, flightMs: 1150, fixMs: 900 },
  2: { splashes: 5, half: 23, flightMs: 1000, fixMs: 750 },
  3: { splashes: 6, half: 19, flightMs: 850, fixMs: 650 },
} as const;

/** Boquillas de la tubería, en grados. Con tres al principio, para no recargar la pantalla. */
export const SPOUTS = {
  1: [15, 90, 165],
  2: [15, 55, 90, 125, 165],
  3: [15, 55, 90, 125, 165],
} as const;

export const TURN = {
  /** Lo más deprisa que gira el paraguas. */
  degPerSecond: 540,
  /** Lo más que se pide entre dos salpicones: bastante menos que el tope. */
  demandDegPerSecond: 300,
  maxJump: 150,
} as const;

export const AIM = {
  /** Los extremos: más abajo la tela se saldría por debajo de la zona. */
  min: 15,
  max: 165,
  start: 90,
  /** Encima de la tarta el ángulo bailaría: ahí el paraguas se queda como está. */
  deadRadius: 45,
} as const;

/** Cuánto se hincha la boquilla antes de escupir. */
export const WARN_MS = 300;

export const GUST = {
  warnMs: 500,
  /** Lo que tarda en soplar después del salpicón anterior. */
  lagMs: 120,
} as const;

/** Comportamiento de cada variante; `ctx.variant` es la posición en la lista. */
export const VARIANTS = [
  /** Salpicones sueltos. */
  { gust: false },
  /** Una ráfaga le da la vuelta al paraguas: hay que tocar para arreglarlo. */
  { gust: true },
] as const;

/** Manchas que pierden la partida: la primera se perdona. */
const MAX_STAINS = 2;
/** Menos salpicones antes que apretarlos más que esto. */
const MIN_GAP_MS = 600;
/** Con pocos salpicones no se estira la espera: acaba antes. */
const MAX_GAP_MS = 1150;
const MIN_SPLASHES = 3;
/** El último llega aquí (parte de la duración). */
const LAST_SHARE = 0.92;
/** El primero llega lo que tarda en volar más este margen, y nunca pasada esta parte. */
const FIRST = { marginMs: 250, maxShare: 0.35 };
const STEP_MS = 5;
const SCORE = { max: 100, stain: 30 };

export type SplashState = 'waiting' | 'flying' | 'blocked' | 'missed';

export interface Splash {
  /** La boquilla de la que sale y por donde llega, en grados. */
  readonly angle: number;
  readonly launchAt: number;
  /** Cuándo llega a la altura de la tela. */
  readonly arriveAt: number;
  readonly state: SplashState;
}

export interface ShieldOptions {
  difficulty: Difficulty;
  variant: number;
  durationMs: number;
  rng: Rng;
  width: number;
  height: number;
}

export interface Shield {
  readonly width: number;
  readonly height: number;
  /** Centro de la tarta, alrededor del que gira el paraguas. */
  readonly cake: { readonly x: number; readonly y: number };
  /** Distancia del centro a la tela. */
  readonly radius: number;
  /** Lo que cubre la tela a cada lado, en grados. */
  readonly half: number;
  readonly spouts: readonly number[];
  readonly splashes: readonly Splash[];
  /** Hacia dónde apunta el paraguas. */
  readonly angle: number;
  /** Hacia dónde quiere ir. */
  readonly target: number;
  readonly stains: number;
  /** Del revés: no para nada. */
  readonly inverted: boolean;
  /** La ráfaga se está anunciando o acaba de soplar. */
  readonly gusting: boolean;
  /** Cuándo sopla; sin valor en la variante sin ráfaga. */
  readonly gustAtMs: number | undefined;
  readonly elapsedMs: number;
  readonly result: MicrogameResult | undefined;
  /** El puntero está en este punto de la zona. */
  aim(point: { x: number; y: number }): void;
  /** Un toque: arregla el paraguas si está del revés. */
  tap(): void;
  update(dtMs: number): void;
}

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function createShield(options: ShieldOptions): Shield {
  const { difficulty, variant, durationMs, rng, width, height } = options;
  const level = LEVELS[difficulty];
  const spouts = SPOUTS[difficulty];
  const cake = { x: width / 2, y: height - 62 };
  const radius = Math.min(125, height * 0.32);

  const { arrivals, gustAtMs } = schedule();
  const flightMs = Math.min(level.flightMs, arrivals[0]!);
  const angles = deal();
  const splashes: Mutable<Splash>[] = arrivals.map((arriveAt, i) => ({
    angle: angles[i]!,
    launchAt: arriveAt - flightMs,
    arriveAt,
    state: 'waiting',
  }));

  let elapsedMs = 0;
  let pendingMs = 0;
  let angle: number = AIM.start;
  let target: number = AIM.start;
  let stains = 0;
  let inverted = false;
  let blown = false;
  let result: MicrogameResult | undefined;

  /** Cuándo llega cada salpicón y cuándo sopla la ráfaga. */
  function schedule(): { arrivals: number[]; gustAtMs: number | undefined } {
    const first = Math.min(level.flightMs + FIRST.marginMs, durationMs * FIRST.maxShare);
    const span = durationMs * LAST_SHARE - first;
    const gusty = VARIANTS[variant]!.gust;
    /** El hueco donde sopla tiene que dar para el aviso y para arreglarlo. */
    const need = gusty ? GUST.lagMs + level.fixMs : 0;
    let count: number = level.splashes;
    const gapsFor = (n: number) => {
      const even = Math.min(MAX_GAP_MS, span / (n - 1));
      if (even >= need) return { gap: even, gustGap: even };
      return { gap: (span - need) / (n - 2), gustGap: need };
    };
    while (count > MIN_SPLASHES && gapsFor(count).gap < MIN_GAP_MS) count--;
    const { gap, gustGap } = gapsFor(count);
    // Nunca antes del primero ni después del último: así se ve venir qué se ha roto.
    const after = gusty ? randomInt(rng, 1, count - 2) : -1;
    const times = [first];
    for (let i = 0; i < count - 1; i++) times.push(times[i]! + (i === after ? gustGap : gap));
    return { arrivals: times, gustAtMs: gusty ? times[after]! + GUST.lagMs : undefined };
  }

  /**
   * Reparte boquillas: nunca la misma dos veces seguidas, sin pedir un giro imposible y de forma que
   * con el paraguas quieto no se pueda ganar. Se repite el sorteo hasta que sale uno que cumple.
   */
  function deal(): number[] {
    for (;;) {
      const list: number[] = [];
      for (let i = 0; i < arrivals.length; i++) {
        const previous = list.at(-1);
        const reach =
          previous === undefined
            ? TURN.maxJump
            : Math.min(
                TURN.maxJump,
                (TURN.demandDegPerSecond * (arrivals[i]! - arrivals[i - 1]!)) / 1000,
              );
        const from: number = previous ?? AIM.start;
        const choices = spouts.filter((s) => s !== previous && Math.abs(s - from) <= reach);
        if (choices.length === 0) break;
        list.push(pick(rng, choices));
      }
      if (list.length === arrivals.length && mostParked(list) <= list.length - MAX_STAINS) {
        return list;
      }
    }
  }

  /** Los que pararía, como mucho, un paraguas que no se moviera. */
  function mostParked(list: readonly number[]): number {
    return Math.max(
      ...list.map((from) => list.filter((a) => a >= from && a <= from + 2 * level.half).length),
    );
  }

  function finish(success: boolean): void {
    result = {
      success,
      score: success ? SCORE.max - stains * SCORE.stain : 0,
      timeLeftMs: Math.max(0, durationMs - elapsedMs),
    };
  }

  function step(dtMs: number): void {
    elapsedMs += dtMs;
    const max = (TURN.degPerSecond * dtMs) / 1000;
    angle += clamp(target - angle, -max, max);

    if (!blown && gustAtMs !== undefined && elapsedMs >= gustAtMs) {
      blown = true;
      inverted = true;
    }
    for (const splash of splashes) {
      if (splash.state === 'waiting' && elapsedMs >= splash.launchAt) splash.state = 'flying';
      if (splash.state !== 'flying' || elapsedMs < splash.arriveAt) continue;
      const covered = !inverted && Math.abs(angle - splash.angle) <= level.half;
      splash.state = covered ? 'blocked' : 'missed';
      if (!covered && ++stains >= MAX_STAINS) return finish(false);
    }
    if (splashes.every(({ state }) => state === 'blocked' || state === 'missed')) finish(true);
    else if (elapsedMs >= durationMs) finish(false);
  }

  return {
    width,
    height,
    cake,
    radius,
    half: level.half,
    spouts,
    splashes,
    gustAtMs,
    get angle() {
      return angle;
    },
    get target() {
      return target;
    },
    get stains() {
      return stains;
    },
    get inverted() {
      return inverted;
    },
    get gusting() {
      if (gustAtMs === undefined) return false;
      return elapsedMs >= gustAtMs - GUST.warnMs && elapsedMs < gustAtMs + GUST.warnMs;
    },
    get elapsedMs() {
      return elapsedMs;
    },
    get result() {
      return result;
    },
    aim({ x, y }) {
      if (result) return;
      const dx = x - cake.x;
      // Por debajo de la tarta cuenta como en un espejo: el dedo puede ir ahí sin tapar nada.
      const dy = Math.abs(cake.y - y);
      if (Math.hypot(dx, dy) < AIM.deadRadius) return;
      target = clamp((Math.atan2(dy, dx) * 180) / Math.PI, AIM.min, AIM.max);
    },
    tap() {
      if (!result) inverted = false;
    },
    update(dtMs) {
      if (result) return;
      pendingMs += dtMs;
      while (!result && pendingMs >= STEP_MS - 1e-6) {
        pendingMs -= STEP_MS;
        step(STEP_MS);
      }
    },
  };
}
