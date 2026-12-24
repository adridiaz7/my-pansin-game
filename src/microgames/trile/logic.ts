import { pick, randomInt, type Rng } from '../../core/rng';
import type { Difficulty, MicrogameResult } from '../types';

/**
 * Reglas de "Trile de váteres": Pansín está en uno de tres váteres, cambian de sitio a saltos y hay que
 * tocar el suyo. Sin Phaser ni navegador. Las posiciones van en píxeles de la zona del microjuego.
 */

export const TOILET = { width: 116, height: 130 };
/** Distancia entre los centros de dos sitios; también es el ancho de cada columna tocable. */
export const SPACING = 210;
/** Lo que sube el que salta y lo que baja el otro, que pasa por delante del que se queda quieto. */
const JUMP = 135;
const DUCK = 40;
/** El sitio de reposo queda un poco bajo, para dejar aire a los saltos. */
const REST_BELOW_CENTER = 40;
/** Por encima y por debajo del váter, lo que sigue contando como tocarlo. */
const TOUCH_MARGIN = 45;

/** Comportamiento de cada variante; `ctx.variant` es la posición en la lista. */
export const VARIANTS = [
  /** Pídola: uno salta por encima y el otro pasa por debajo. */
  { feints: { 1: 0, 2: 0, 3: 0 } },
  /** Amago: además, a veces el tercero salta y cae donde estaba. */
  { feints: { 1: 1, 2: 1, 3: 2 } },
] as const;

/** Cuántos cambios pide cada dificultad y lo que dura cada uno si hay tiempo. */
const LEVELS = {
  1: { swaps: 3, swapMs: 760 },
  2: { swaps: 4, swapMs: 720 },
  3: { swaps: 5, swapMs: 580 },
};
/** Más rápido que esto la vista no sigue el salto: se hacen menos cambios. */
export const MIN_SWAP_MS = 500;
/** Con menos cambios, el de Pansín no podría moverse dos veces y volver a su sitio. */
const MIN_SWAPS = 3;
/** Fracciones de la duración para mirar y para elegir, y lo mínimo para elegir. */
const REVEAL = 0.18;
const CHOOSE = { share: 0.25, minMs: 1200 };
/** Lo que tarda en caer la tapa, al final de la fase de mirar. */
const LID_MS = 140;
/** Parte de cada cambio en la que se está en movimiento; el resto es el aterrizaje. */
export const AIR_SHARE = 0.85;

const SCORE = { slowest: 50, fastest: 100 };

/** Las tres parejas de sitios que se pueden cambiar. */
const PAIRS = [
  [0, 1],
  [0, 2],
  [1, 2],
] as const;
type Pair = (typeof PAIRS)[number];

const isNeighbours = ([a, b]: Pair) => b - a === 1;

/** Dónde acaba lo que estaba en `slot` después de cambiar esa pareja. */
const after = (slot: number, [a, b]: Pair) => (slot === a ? b : slot === b ? a : slot);

/**
 * Todas las series de cambios válidas para un váter que empieza en `start`, agrupadas por el sitio donde
 * acaba. Valen las que no repiten pareja seguida, lo mueven dos veces o más y dejan hueco a los amagos.
 */
export function sequencesFor(start: number, count: number, feints: number): Pair[][][] {
  const groups: Pair[][][] = [[], [], []];
  const build = (pairs: Pair[], slot: number, moves: number) => {
    if (pairs.length === count) {
      if (moves >= 2 && pairs.filter(isNeighbours).length >= feints) groups[slot]!.push(pairs);
      return;
    }
    for (const pair of PAIRS) {
      if (pair === pairs.at(-1)) continue;
      const next = after(slot, pair);
      build([...pairs, pair], next, moves + (next === slot ? 0 : 1));
    }
  };
  build([], start, 0);
  return groups;
}

export interface Swap {
  /** Los dos sitios que se cambian, de izquierda a derecha. */
  slots: Pair;
  /** El váter que salta por encima. */
  jumper: number;
  /** El que pasa por debajo. */
  slider: number;
  /** El que salta sin moverse de su sitio. */
  feint?: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface Pose extends Point {
  /** Cuánto se ha levantado del suelo; negativo si se agacha. */
  lift: number;
}

export interface ShellOptions {
  difficulty: Difficulty;
  variant: number;
  durationMs: number;
  rng: Rng;
  width: number;
  height: number;
}

export type Phase = 'reveal' | 'shuffle' | 'choose' | 'done';

export interface Shell {
  readonly phase: Phase;
  readonly elapsedMs: number;
  /** El váter de Pansín: 0, 1 o 2. */
  readonly pansin: number;
  readonly swaps: readonly Swap[];
  readonly swapMs: number;
  readonly revealMs: number;
  /** Cuándo se paran los váteres. */
  readonly stopMs: number;
  /** La tapa del de Pansín: 1 abierta, 0 cerrada. */
  readonly lidOpen: number;
  /** Cuántos cambios han aterrizado ya. */
  readonly landed: number;
  /** El váter que se ha tocado, si se ha elegido. */
  readonly choice: number | undefined;
  readonly result: MicrogameResult | undefined;
  /** El sitio (0 a 2, de izquierda a derecha) donde está ahora un váter. */
  slotOf(toilet: number): number;
  pose(toilet: number): Pose;
  update(dtMs: number): void;
  tap(point: Point): void;
}

export function createShell(options: ShellOptions): Shell {
  const { difficulty, variant, durationMs, rng, width, height } = options;
  const level = LEVELS[difficulty];
  const revealMs = durationMs * REVEAL;
  const budget = durationMs - revealMs - Math.max(CHOOSE.minMs, durationMs * CHOOSE.share);
  const count = Math.max(MIN_SWAPS, Math.min(level.swaps, Math.floor(budget / MIN_SWAP_MS)));
  const swapMs = Math.min(level.swapMs, budget / count);
  const stopMs = revealMs + count * swapMs;
  const restY = height / 2 + REST_BELOW_CENTER;
  const xOf = (slot: number) => width / 2 + (slot - 1) * SPACING;

  // Cada váter empieza en el sitio de su número.
  const pansin = randomInt(rng, 0, 2);
  const feints = VARIANTS[variant]!.feints[difficulty];
  // Primero se sortea dónde acaba y después cómo llega: así los tres sitios salen igual de veces.
  const pairs = pick(rng, sequencesFor(pansin, count, feints)[randomInt(rng, 0, 2)]!);

  const neighbours = pairs.flatMap((pair, i) => (isNeighbours(pair) ? [i] : []));
  const feinting = new Set<number>();
  while (feinting.size < feints) feinting.add(pick(rng, neighbours));

  /** `orders[i]`: el sitio de cada váter antes del cambio i; la última, al parar. */
  const orders: number[][] = [[0, 1, 2]];
  const swaps: Swap[] = pairs.map((slots, i) => {
    const order = orders[i]!;
    const [first, second] = slots.map((slot) => order.indexOf(slot)) as [number, number];
    const firstJumps = rng.next() < 0.5;
    orders.push(order.map((slot) => after(slot, slots)));
    return {
      slots,
      jumper: firstJumps ? first : second,
      slider: firstJumps ? second : first,
      ...(feinting.has(i) && { feint: 3 - first - second }),
    };
  });

  let elapsedMs = 0;
  let choice: number | undefined;
  let result: MicrogameResult | undefined;

  /** Cuántos cambios se han completado y por dónde va el actual (de 0 a 1 mientras está en el aire). */
  const progress = () => {
    const at = Math.max(0, elapsedMs - revealMs) / swapMs;
    const index = Math.min(count, Math.floor(at + 1e-9));
    return { index, air: index === count ? 0 : Math.min(1, (at - index) / AIR_SHARE) };
  };

  const phase = (): Phase =>
    result ? 'done' : elapsedMs < revealMs ? 'reveal' : elapsedMs < stopMs ? 'shuffle' : 'choose';

  const pose = (toilet: number): Pose => {
    const { index, air } = progress();
    const from = orders[index]![toilet]!;
    const swap = swaps[index];
    // Sube enseguida y baja al final: en medio va arriba del todo, sin atravesar a nadie.
    const arc = air < 1 ? Math.min(1, Math.sin(Math.PI * air) * 1.6) : 0;
    let x = xOf(from);
    let lift = 0;
    if (swap && (toilet === swap.jumper || toilet === swap.slider)) {
      const eased = air * air * (3 - 2 * air);
      x += (xOf(after(from, swap.slots)) - x) * eased;
      lift = arc * (toilet === swap.jumper ? JUMP : -DUCK);
    } else if (swap && toilet === swap.feint) {
      lift = arc * JUMP;
    }
    return { x, y: restY - lift, lift };
  };

  return {
    pansin,
    swaps,
    swapMs,
    revealMs,
    stopMs,
    get phase() {
      return phase();
    },
    get elapsedMs() {
      return elapsedMs;
    },
    get lidOpen() {
      return Math.min(1, Math.max(0, (revealMs - elapsedMs) / LID_MS));
    },
    get landed() {
      const at = (elapsedMs - revealMs) / swapMs;
      return Math.max(0, Math.min(count, Math.floor(at - AIR_SHARE + 1)));
    },
    get choice() {
      return choice;
    },
    get result() {
      return result;
    },
    slotOf: (toilet) => orders[progress().index]![toilet]!,
    pose,
    update(dtMs) {
      if (result) return;
      elapsedMs = Math.min(elapsedMs + dtMs, durationMs);
      if (elapsedMs === durationMs) result = { success: false, score: 0, timeLeftMs: 0 };
    },
    tap({ x, y }) {
      // Antes de que paren no se castiga: con el dedo es fácil adelantarse.
      if (phase() !== 'choose') return;
      const reach = TOILET.height / 2 + TOUCH_MARGIN;
      if (Math.abs(y - restY) > reach) return;
      const slot = [0, 1, 2].find((i) => Math.abs(x - xOf(i)) <= SPACING / 2);
      if (slot === undefined) return;
      choice = orders[count]!.indexOf(slot);
      const timeLeftMs = durationMs - elapsedMs;
      const success = choice === pansin;
      const share = timeLeftMs / (durationMs - stopMs);
      const score = Math.round(SCORE.slowest + (SCORE.fastest - SCORE.slowest) * share);
      result = { success, score: success ? score : 0, timeLeftMs };
    },
  };
}
