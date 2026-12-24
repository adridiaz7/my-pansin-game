import type { Rng } from '../../core/rng';
import type { Difficulty, MicrogameResult } from '../types';

/**
 * Reglas de "¡Salta!": una baguette corre y hay que tocar para que salte charcos marrones. Sin Phaser.
 *
 * Todo se mide en milisegundos, no en píxeles: un charco es "de tal instante a tal otro". Así las reglas
 * valen para cualquier tamaño de zona, y la vista solo convierte el tiempo en distancia.
 */

/** Comportamiento de cada variante; `ctx.variant` es la posición en la lista. */
export const VARIANTS = [
  /** Goteo: los charcos vienen repartidos. */
  { cramps: false },
  /** Retortijones: dos casi pegados y después, calma. */
  { cramps: true },
] as const;

export const BASE_DURATION_MS = 6000;

/**
 * `airMs`: lo que dura un salto. `puddleMs`: lo que se tarda en cruzar un charco.
 * El margen para tocar es `airMs - puddleMs + 2 × GRACE_MS`: 450, 360 y 280 ms.
 */
const LEVELS = {
  1: { puddles: 3, airMs: 600, puddleMs: 210, pxPerSec: 320 },
  2: { puddles: 3, airMs: 560, puddleMs: 260, pxPerSec: 360 },
  3: { puddles: 4, airMs: 520, puddleMs: 300, pxPerSec: 400 },
} as const;

/** Cuánto se puede pisar un charco sin caerse, antes de despegar o al aterrizar. */
const GRACE_MS = 30;
/** Caídas con las que se pierde. */
export const MAX_FALLS = 2;
/** Lo que tarda en levantarse de una caída. */
export const DOWN_MS = 300;
/** Lo que se queda despatarrada por saltar a lo loco. */
export const SPLAYED_MS = 500;
/** Toques en el aire con los que aterriza despatarrada: uno se perdona. */
const FLAIL_TAPS = 2;
/** Lo que descansa al aterrizar. Un toque ahí se pierde sin castigo: así no vale botar a ritmo fijo. */
export const REST_MS = 200;

/** Cuándo llega el primer charco, como pronto: da tiempo a verlo venir. */
const FIRST_MS = 1100;
/** Aire entre el final del último charco y el final del tiempo. */
const END_MARGIN_MS = 400;
/** Lo que hay entre dos charcos, como poco, además del salto. */
const LANDING_MS = 250;
/** Lo que separa de más dos charcos que no vienen pegados, si hay sitio. */
const CALM_MS = 250;
/** El monociclo corre más: solo cambia lo que se ve venir, no los tiempos. */
const RIDING_PACE = 1.15;
/** Aire entre la subida al monociclo y los charcos de alrededor. */
const MOUNT_CLEAR_MS = 150;

const SCORE = { clean: 100, fallen: 60 };

export type PuddleState = 'ahead' | 'cleared' | 'fallen';

export interface Puddle {
  /** Cuándo llega la baguette a su borde. */
  readonly atMs: number;
  readonly lengthMs: number;
  readonly state: PuddleState;
}

export interface RunOptions {
  difficulty: Difficulty;
  variant: number;
  durationMs: number;
  rng: Rng;
}

export interface Run {
  readonly puddles: readonly Puddle[];
  readonly elapsedMs: number;
  readonly falls: number;
  readonly jumps: number;
  readonly airborne: boolean;
  /** De 0 (suelo) a 1 (lo más alto del salto). */
  readonly height: number;
  /** Despatarrada en el suelo: no puede saltar. */
  readonly splayed: boolean;
  /** Cuándo fue la última caída, el último salto y el último aterrizaje despatarrado. */
  readonly fallAtMs: number | undefined;
  readonly jumpAtMs: number | undefined;
  readonly splayAtMs: number | undefined;
  /** Cuándo se sube al monociclo, y si ya va en él. */
  readonly mountMs: number;
  readonly riding: boolean;
  readonly airMs: number;
  /** Aparece al pasar el último charco o al caerse por segunda vez, y ya no cambia. */
  readonly result: MicrogameResult | undefined;
  /** Píxeles de suelo que han pasado en el instante `ms`. */
  distanceAt(ms: number): number;
  update(dtMs: number): void;
  /** Un toque. Devuelve true si ha saltado. */
  jump(): boolean;
}

/**
 * Momentos en los que llega cada charco. El tiempo que sobra se reparte a suertes: si llegaran siempre
 * parecido, bastaría con aprenderse un ritmo y tocar sin mirar.
 */
function schedule(cramps: boolean, count: number, minGap: number, lastMs: number, rng: Rng) {
  const first = Math.min(FIRST_MS, lastMs - minGap * (count - 1));
  const pair = cramps ? Math.floor(rng.next() * (count - 1)) : -1;
  const slack = lastMs - first - minGap * (count - 1);
  const calms = count - 1 - (cramps ? 1 : 0);
  const calm = calms > 0 ? Math.min(CALM_MS, slack / calms) : 0;
  // Un trozo al azar antes del primero, otro en cada hueco tranquilo y el último al final.
  const shares = Array.from({ length: count + 1 }, (_, i) =>
    i === pair + 1 && cramps ? 0 : rng.next(),
  );
  const free = (slack - calm * calms) / shares.reduce((sum, share) => sum + share, 0);
  let at = first + shares[0]! * free;
  const gaps = Array.from({ length: count - 1 }, (_, i) =>
    i === pair ? minGap : minGap + calm + shares[i + 1]! * free,
  );
  return [at, ...gaps.map((gap) => (at += gap))].map(Math.round);
}

export function createRun({ difficulty, variant, durationMs, rng }: RunOptions): Run {
  const { puddles: wanted, airMs, puddleMs, pxPerSec } = LEVELS[difficulty];
  const minGap = airMs + LANDING_MS;
  const lastMs = durationMs - puddleMs - END_MARGIN_MS;
  // Con mucha prisa no caben todos: menos charcos, nunca menos que las caídas que hacen perder.
  const count = Math.max(MAX_FALLS, Math.min(wanted, 1 + Math.floor((lastMs - FIRST_MS) / minGap)));
  const puddles = schedule(VARIANTS[variant]!.cramps, count, minGap, lastMs, rng).map((atMs) => ({
    atMs,
    lengthMs: puddleMs,
    state: 'ahead' as PuddleState,
    groundedMs: 0,
  }));

  // A mitad de partida, pero nunca encima de un charco ni después del último.
  let mountMs = Math.min(durationMs / 2, puddles.at(-1)!.atMs - 2 * MOUNT_CLEAR_MS);
  for (const { atMs } of puddles) {
    if (mountMs > atMs - MOUNT_CLEAR_MS && mountMs < atMs + puddleMs + MOUNT_CLEAR_MS) {
      mountMs = atMs + puddleMs + MOUNT_CLEAR_MS;
    }
  }

  let elapsedMs = 0;
  let falls = 0;
  let jumps = 0;
  let airTaps = 0;
  let jumping = false;
  let jumpAtMs: number | undefined;
  let fallAtMs: number | undefined;
  let splayAtMs: number | undefined;
  let downUntilMs = 0;
  let splayedUntilMs = 0;
  let result: MicrogameResult | undefined;

  const overlap = (from: number, to: number, start: number, end: number) =>
    Math.max(0, Math.min(to, end) - Math.max(from, start));

  /** Aterriza si ya le toca. Saltar a lo loco (sin charco o braceando) se paga. */
  const land = () => {
    if (!jumping || elapsedMs < jumpAtMs! + airMs) return;
    jumping = false;
    const landMs = jumpAtMs! + airMs;
    const overSomething = puddles.some(
      ({ atMs }) => overlap(jumpAtMs!, landMs, atMs, atMs + puddleMs) > 0,
    );
    if (overSomething && airTaps < FLAIL_TAPS) return;
    splayAtMs = landMs;
    splayedUntilMs = landMs + SPLAYED_MS;
  };

  /** Pisar un charco entre `fromMs` y ahora, descontando lo que haya ido por el aire. */
  const tread = (fromMs: number) => {
    for (const puddle of puddles) {
      if (puddle.state !== 'ahead') continue;
      const start = Math.max(fromMs, puddle.atMs);
      const end = Math.min(elapsedMs, puddle.atMs + puddleMs);
      const flown = jumpAtMs === undefined ? 0 : overlap(start, end, jumpAtMs, jumpAtMs + airMs);
      puddle.groundedMs += Math.max(0, end - start - flown);
      if (puddle.groundedMs > GRACE_MS) {
        puddle.state = 'fallen';
        falls++;
        fallAtMs = end - (puddle.groundedMs - GRACE_MS);
        downUntilMs = fallAtMs + DOWN_MS;
        if (falls === MAX_FALLS) return;
      } else if (elapsedMs >= puddle.atMs + puddleMs) {
        puddle.state = 'cleared';
      }
    }
  };

  const resolve = () => {
    const timeLeftMs = Math.max(0, durationMs - elapsedMs);
    if (falls >= MAX_FALLS) result = { success: false, score: 0, timeLeftMs };
    else if (puddles.every((puddle) => puddle.state !== 'ahead')) {
      result = { success: true, score: falls ? SCORE.fallen : SCORE.clean, timeLeftMs };
    } else if (timeLeftMs === 0) result = { success: false, score: 0, timeLeftMs: 0 };
  };

  return {
    puddles,
    mountMs,
    airMs,
    get elapsedMs() {
      return elapsedMs;
    },
    get falls() {
      return falls;
    },
    get jumps() {
      return jumps;
    },
    get airborne() {
      return jumping;
    },
    get height() {
      if (!jumping) return 0;
      const t = (elapsedMs - jumpAtMs!) / airMs;
      return 4 * t * (1 - t);
    },
    get splayed() {
      return elapsedMs < splayedUntilMs;
    },
    get fallAtMs() {
      return fallAtMs;
    },
    get jumpAtMs() {
      return jumpAtMs;
    },
    get splayAtMs() {
      return splayAtMs;
    },
    get riding() {
      return elapsedMs >= mountMs;
    },
    get result() {
      return result;
    },
    distanceAt(ms) {
      const riding = Math.max(0, ms - mountMs);
      return (pxPerSec * (ms + riding * (RIDING_PACE - 1))) / 1000;
    },
    update(dtMs) {
      if (result) return;
      const fromMs = elapsedMs;
      elapsedMs = Math.min(elapsedMs + dtMs, durationMs);
      tread(fromMs);
      land();
      resolve();
    },
    jump() {
      if (result) return false;
      if (jumping) {
        airTaps++;
        return false;
      }
      // Aporrearla en el suelo no la levanta: vuelve a empezar la espera.
      if (elapsedMs < splayedUntilMs) splayedUntilMs = elapsedMs + SPLAYED_MS;
      if (elapsedMs < Math.max(downUntilMs, splayedUntilMs)) return false;
      if (jumpAtMs !== undefined && elapsedMs < jumpAtMs + airMs + REST_MS) return false;
      jumping = true;
      jumpAtMs = elapsedMs;
      airTaps = 0;
      jumps++;
      return true;
    },
  };
}

/** Lo que haría quien juega bien: tocar en el centro del margen del siguiente charco. */
export function botShouldTap(run: Run): boolean {
  if (run.result || run.airborne || run.splayed) return false;
  const next = run.puddles.find((puddle) => puddle.state === 'ahead');
  return !!next && run.elapsedMs >= next.atMs - (run.airMs - next.lengthMs) / 2;
}
