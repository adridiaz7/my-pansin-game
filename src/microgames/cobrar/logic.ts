import { pick, randomInt, type Rng } from '../../core/rng';
import type { Difficulty, MicrogameResult } from '../types';

/**
 * Reglas de "¡Cobra!": juntar el cambio exacto en la mano de un cliente, arrastrando monedas. Sin Phaser.
 * Las coordenadas son de la zona del microjuego, con el origen arriba a la izquierda.
 */

/** Comportamiento de cada variante; `ctx.variant` es la posición en la lista. */
export const VARIANTS = [
  /** La mano está vacía: se le meten monedas de tres montones que no se acaban. */
  { takeBack: false },
  /** "Se te ha ido la mano": ya tiene monedas de más y hay que sacarlas. Desde `TAKE_BACK_FROM`. */
  { takeBack: true },
] as const;

/** Restar cuesta más que sumar: por debajo de esta dificultad (los primeros días) siempre se paga. */
const TAKE_BACK_FROM: Difficulty = 2;

export const BASE_DURATION_MS = 7500;
/** Tras un estornudo, cuánto tarda en poderse coger otra moneda. */
export const SNEEZE_MS = 600;

const VALUES = [1, 2, 5] as const;
/** El botón de camisa: parece una moneda y no vale nada. */
const BUTTON = 0;

/**
 * `targets`: cifras de la variante de pagar (con 1, 2 y 5, ninguna pide más de 3 monedas).
 * `inHand` y `remove`: monedas que hay en la mano y cuántas sobran, en la variante de sacar.
 * `sway`: lo que se mece la mano a cada lado, en píxeles.
 */
const LEVELS = {
  1: { targets: [6, 7, 8, 9], inHand: 0, remove: [], sway: 0, button: false },
  2: { targets: [8, 9, 11, 12], inHand: 5, remove: [2], sway: 40, button: false },
  3: { targets: [9, 11, 12, 15], inHand: 5, remove: [2], sway: 80, button: true },
} as const;

/** Si con el tiempo que hay no caben las monedas de la dificultad, se pide una de estas. */
const HURRIED_TARGETS = [3, 4, 6, 7] as const;
/** Lo que se calcula para leer la cifra y para arrastrar cada moneda. */
const READ_MS = 1200;
const PER_COIN_MS = 900;
/** Parejas que no suman lo que vale ninguna moneda: sobran dos de verdad. */
const PAIRS = [
  [1, 2],
  [1, 5],
  [2, 5],
] as const;
/** Con pocos cincos, las cuentas de la mano se quedan pequeñas. */
const KEPT_VALUES = [1, 1, 2, 2, 5] as const;

const SCORE = { last: 50, instant: 100, sneeze: 10, min: 40 };
/** Parte del tiempo en la que acertar aún da la puntuación máxima. */
const GRACE = 0.05;

const SWAY_PERIOD_MS = 2400;
/** En la variante de sacar, las monedas van en la mano: se mece la mitad para poder pillarlas. */
const TAKE_BACK_SWAY = 0.5;

/** La mano y la zona en la que cuenta lo que se suelta, respecto a su centro. */
export const HAND = { x: 590, y: 128, halfWidth: 205, bottom: 100 };
/** Radio de cada moneda, por su valor; en la mano van algo más pequeñas. */
const PILE_RADIUS: Record<number, number> = { 0: 44, 1: 42, 2: 48, 5: 54 };
const HELD_BACK_RADIUS: Record<number, number> = { 0: 38, 1: 37, 2: 41, 5: 45 };
/** Montones: distancia del centro al borde de abajo y posiciones según cuántos hay. */
const PILE = { bottom: 74, xs: { 3: [260, 464, 668], 4: [170, 370, 570, 770] } };
/** Huecos de la mano, respecto a su centro. */
const SLOTS = [
  [-120, -36],
  [0, -36],
  [120, -36],
  [-60, 44],
  [60, 44],
  [160, 40],
] as const;

export interface Point {
  x: number;
  y: number;
}

export interface Coin extends Point {
  id: number;
  /** 1, 2 o 5; 0 es el botón. */
  value: number;
  radius: number;
}

export interface ChangeOptions {
  difficulty: Difficulty;
  variant: number;
  durationMs: number;
  rng: Rng;
  width: number;
  height: number;
}

export interface Change {
  /** La que se juega de verdad: en la dificultad 1, siempre la de pagar. */
  readonly variant: number;
  /** La cifra que hay que juntar. */
  readonly target: number;
  /** Lo que hay ahora en la mano. */
  readonly total: number;
  /** Lo que se puede coger: los montones, o las monedas que quedan en la mano. */
  readonly coins: readonly Coin[];
  /** Variante de pagar: lo que se ha ido metiendo en la mano. */
  readonly placed: readonly number[];
  /** Variante de sacar: lo que se ha quitado. */
  readonly removed: readonly number[];
  /** La moneda que va en el dedo, donde está ahora. */
  readonly held: Coin | undefined;
  readonly activePointer: number | undefined;
  /** Centro de la mano ahora mismo. */
  readonly hand: Point;
  /** Lo que se suelta aquí está en la mano. */
  readonly zone: { x: number; y: number; width: number; height: number };
  readonly sneezes: number;
  /** true mientras dura el estornudo. */
  readonly sneezing: boolean;
  readonly elapsedMs: number;
  /** Aparece al clavar la cifra o al agotarse el tiempo, y ya no cambia. */
  readonly result: MicrogameResult | undefined;
  /** Qué moneda toca mover para ganar. */
  hint(): Coin | undefined;
  press(pointerId: number, at: Point): void;
  drag(pointerId: number, at: Point): void;
  release(pointerId: number, at: Point, cancelled?: boolean): void;
  update(dtMs: number): void;
}

export function createChange(options: ChangeOptions): Change {
  const { difficulty, durationMs, rng, width, height } = options;
  const variant = difficulty < TAKE_BACK_FROM ? 0 : options.variant;
  const { takeBack } = VARIANTS[variant]!;
  const level = LEVELS[difficulty];
  /** Cuántas monedas da tiempo a mover. */
  const limit = Math.max(1, Math.floor((durationMs - READ_MS) / PER_COIN_MS));
  const { values, target, surplus } = takeBack ? dealHand() : dealPiles();
  const sway = level.sway * (takeBack ? TAKE_BACK_SWAY : 1);
  const phase = rng.next() * Math.PI * 2;

  /** Ids de las monedas sacadas de la mano. */
  const out = new Set<number>();
  const placed: number[] = [];
  let held: { id: number; pointerId: number; at: Point } | undefined;
  let elapsedMs = 0;
  let sneezeMs = 0;
  let sneezes = 0;
  let result: MicrogameResult | undefined;

  function dealPiles() {
    let targets: readonly number[] = level.targets.filter((n) => fewest(n).length <= limit);
    if (targets.length === 0) {
      targets = HURRIED_TARGETS.filter((n) => fewest(n).length <= Math.max(2, limit));
    }
    const values: number[] = level.button ? [...VALUES, BUTTON] : [...VALUES];
    return { values, target: pick(rng, targets), surplus: [] as number[] };
  }

  function dealHand() {
    const count = Math.min(pick(rng, level.remove), limit);
    const surplus: number[] = count === 1 ? [pick(rng, VALUES)] : [...pick(rng, PAIRS)];
    const kept = Array.from({ length: level.inHand - count }, () => pick(rng, KEPT_VALUES));
    const values: number[] = shuffle([...surplus, ...kept]);
    // El botón, siempre en el último hueco.
    if (level.button) values.push(BUTTON);
    return { values, target: sum(kept), surplus };
  }

  function shuffle(list: number[]): number[] {
    for (let i = list.length - 1; i > 0; i--) {
      const j = randomInt(rng, 0, i);
      [list[i], list[j]] = [list[j]!, list[i]!];
    }
    return list;
  }

  const total = () =>
    takeBack ? sum(values.filter((_, id) => !out.has(id))) : sum(placed as readonly number[]);

  const hand = (): Point => ({
    x: HAND.x + sway * Math.sin((elapsedMs / SWAY_PERIOD_MS) * Math.PI * 2 + phase),
    y: HAND.y,
  });

  const zone = () => {
    const { x, y } = hand();
    return { x: x - HAND.halfWidth, y: 0, width: HAND.halfWidth * 2, height: y + HAND.bottom };
  };

  const inZone = ({ x, y }: Point) => {
    const box = zone();
    return x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height;
  };

  const coinAt = (id: number): Coin => {
    const value = values[id]!;
    if (takeBack) {
      const [dx, dy] = SLOTS[id]!;
      const center = hand();
      return { id, value, radius: HELD_BACK_RADIUS[value]!, x: center.x + dx, y: center.y + dy };
    }
    const xs = PILE.xs[values.length as 3 | 4];
    return { id, value, radius: PILE_RADIUS[value]!, x: xs[id]!, y: height - PILE.bottom };
  };

  const coins = () => values.map((_, id) => coinAt(id)).filter(({ id }) => !out.has(id));

  const clamp = ({ x, y }: Point, radius: number): Point => ({
    x: Math.min(width - radius, Math.max(radius, x)),
    y: Math.min(height - radius, Math.max(radius, y)),
  });

  function sneeze() {
    sneezes++;
    sneezeMs = SNEEZE_MS;
    placed.length = 0;
    out.clear();
  }

  function settle() {
    const now = total();
    if (takeBack ? now < target : now > target) return sneeze();
    if (now !== target) return;
    const timeLeftMs = durationMs - elapsedMs;
    const speed = Math.min(1, timeLeftMs / (durationMs * (1 - GRACE)));
    const score = Math.round(SCORE.last + (SCORE.instant - SCORE.last) * speed);
    result = {
      success: true,
      score: Math.max(SCORE.min, score - SCORE.sneeze * sneezes),
      timeLeftMs,
    };
  }

  return {
    variant,
    target,
    get total() {
      return total();
    },
    get coins() {
      return coins();
    },
    get placed() {
      return [...placed];
    },
    get removed() {
      return [...out].map((id) => values[id]!);
    },
    get held() {
      if (!held) return undefined;
      const coin = coinAt(held.id);
      return { ...coin, ...clamp(held.at, coin.radius) };
    },
    get activePointer() {
      return held?.pointerId;
    },
    get hand() {
      return hand();
    },
    get zone() {
      return zone();
    },
    get sneezes() {
      return sneezes;
    },
    get sneezing() {
      return sneezeMs > 0;
    },
    get elapsedMs() {
      return elapsedMs;
    },
    get result() {
      return result;
    },
    hint() {
      if (result) return undefined;
      if (!takeBack) {
        const next = fewest(target - total())[0];
        return coins().find((coin) => coin.value === next);
      }
      // Entre las que quedan, una que forme parte de lo que sobra.
      const pending = [...surplus];
      for (const id of out) {
        const i = pending.indexOf(values[id]!);
        if (i >= 0) pending.splice(i, 1);
      }
      return coins().find((coin) => coin.value === pending[0]);
    },
    press(pointerId, at) {
      if (result || held || sneezeMs > 0) return;
      // Si se solapan dos, la de arriba: la última que se pinta.
      const coin = coins()
        .reverse()
        .find(({ x, y, radius }) => Math.hypot(at.x - x, at.y - y) <= radius);
      if (coin) held = { id: coin.id, pointerId, at };
    },
    drag(pointerId, at) {
      if (result || held?.pointerId !== pointerId) return;
      held.at = at;
    },
    release(pointerId, at, cancelled = false) {
      if (result || held?.pointerId !== pointerId) return;
      const { id } = held;
      held = undefined;
      // En la de pagar cuenta lo que entra en la mano; en la de sacar, lo que sale.
      if (cancelled || inZone(at) === takeBack) return;
      if (values[id] === BUTTON) return sneeze();
      if (takeBack) out.add(id);
      else placed.push(values[id]!);
      settle();
    },
    update(dtMs) {
      if (result) return;
      sneezeMs = Math.max(0, sneezeMs - dtMs);
      elapsedMs = Math.min(elapsedMs + dtMs, durationMs);
      if (elapsedMs === durationMs) {
        held = undefined;
        result = { success: false, score: 0, timeLeftMs: 0 };
      }
    },
  };
}

const sum = (values: readonly number[]) => values.reduce((all, value) => all + value, 0);

/** Las monedas mínimas para una cifra. Con 1, 2 y 5, coger siempre la mayor es lo óptimo. */
function fewest(amount: number): number[] {
  const coins: number[] = [];
  for (const value of [5, 2, 1]) {
    while (amount >= value) {
      coins.push(value);
      amount -= value;
    }
  }
  return coins;
}
