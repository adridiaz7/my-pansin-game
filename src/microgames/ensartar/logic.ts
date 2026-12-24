import type { Rng } from '../../core/rng';
import type { Difficulty, MicrogameResult } from '../types';

/**
 * Reglas de "¡Ensarta!": un palo de brocheta sube y baja detrás del puntero, y hay que meterle tres
 * rosquillas voladoras por el agujero sin pinchar el flotador de pato. Sin Phaser. Coordenadas: las de la
 * zona, con (0, 0) arriba a la izquierda.
 */

/** Rosquillas que hay que ensartar. */
export const NEEDED = 3;

/**
 * Por dificultad: rosquillas que salen, lo que puede desviarse el palo del centro del agujero, lo que tarda
 * cada una en llegar hasta la punta y lo que ondula en la variante 1.
 */
export const LEVELS = {
  1: { donuts: 4, margin: 34, flightMs: 1600, wave: 16 },
  2: { donuts: 4, margin: 28, flightMs: 1350, wave: 22 },
  3: { donuts: 3, margin: 24, flightMs: 1200, wave: 28 },
} as const;

/** El palo: dónde está la punta, cuánto corre detrás del puntero y lo que se queda del borde. */
export const STICK = { tipX: 270, maxSpeed: 900, margin: 40 } as const;

/**
 * Medidas a tamaño normal; en hora punta se encogen. `outer` y `halfWidth` son los radios de la rosquilla,
 * que se ve en tres cuartos (más alta que ancha). El pato toca con el cuerpo (`duckHit`, por debajo de su
 * centro) y con la cabeza, que sobresale por arriba (`duckHead`).
 */
export const SIZES = { height: 388, outer: 62, halfWidth: 38, duckHit: 52, duckHead: 68 } as const;

/** Comportamiento de cada variante; `ctx.variant` es la posición en la lista. */
export const VARIANTS = [
  /** Vuelan rectas. */
  { waves: false },
  /** Las rosquillas ondulan y cruzan la punta a la altura de su rumbo. El pato, demasiado gordo, no. */
  { waves: true },
] as const;

/** Lo que se separan las rosquillas del centro, alternando arriba y abajo: quieto no se ensarta ninguna. */
const REACH = { min: 78, max: 94 };
/** El pato vuela casi a la altura de una rosquilla vecina. */
const DUCK_JITTER = 16;
const WAVE_PERIOD_MS = 900;
/** Cuándo cruza la primera (ms o parte de la duración, lo que sea menor) y la última. */
const FIRST = { ms: 1400, share: 0.26 };
const LAST_SHARE = 0.9;
/** Medio grosor del palo: a esa distancia de la masa todavía la toca. */
const STICK_HALF = 6;
/** Lo que se ve entrar la tercera antes de dar la victoria. */
const SETTLE_MS = 220;
/** Paso fijo de la simulación: el juego es igual a 30 que a 60 fotogramas por segundo. */
const STEP_MS = 5;
const SCORE = { max: 100, min: 40, offCenter: 30, lost: 15 };

export type ItemKind = 'donut' | 'duck';
/** `bounced` y `passed` son rosquillas perdidas; `dodged` y `popped`, el pato. */
export type ItemState =
  'waiting' | 'flying' | 'skewered' | 'bounced' | 'passed' | 'dodged' | 'popped';

export interface Item {
  readonly kind: ItemKind;
  /** Altura a la que cruza la punta. */
  readonly baseY: number;
  /** Cuándo cruza la punta. */
  readonly landAt: number;
  readonly flightMs: number;
  readonly state: ItemState;
  /** Altura del palo cuando cruzó; hasta entonces, 0. */
  readonly hitY: number;
}

export interface SkewerOptions {
  difficulty: Difficulty;
  variant: number;
  durationMs: number;
  rng: Rng;
  width: number;
  height: number;
}

export interface Skewer {
  readonly width: number;
  readonly height: number;
  readonly scale: number;
  readonly items: readonly Item[];
  readonly stickY: number;
  readonly skewered: number;
  /** Rosquillas que ya no se pueden ensartar. */
  readonly lost: number;
  readonly elapsedMs: number;
  readonly result: MicrogameResult | undefined;
  itemX(item: Item, atMs?: number): number;
  itemY(item: Item, atMs?: number): number;
  /** Adónde va el palo: la altura del puntero. */
  point(y: number): void;
  update(dtMs: number): void;
}

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function createSkewer(options: SkewerOptions): Skewer {
  const { difficulty, variant, durationMs, rng, width, height } = options;
  const level = LEVELS[difficulty];
  const scale = Math.min(1, height / SIZES.height);
  const wave = VARIANTS[variant]!.waves ? level.wave * scale : 0;
  const spawnX = width - SIZES.halfWidth * scale - 8;

  const items = dealItems();
  let elapsedMs = 0;
  let pendingMs = 0;
  let stickY = height / 2;
  let targetY = stickY;
  let skewered = 0;
  let lost = 0;
  let offCenter = 0;
  let winAt: number | undefined;
  let result: MicrogameResult | undefined;

  function dealItems(): Mutable<Item>[] {
    let side = rng.next() < 0.5 ? -1 : 1;
    const heights: { kind: ItemKind; baseY: number }[] = [];
    for (let i = 0; i < level.donuts; i++) {
      const reach = (REACH.min + rng.next() * (REACH.max - REACH.min)) * scale;
      heights.push({ kind: 'donut', baseY: height / 2 + side * reach });
      side = -side;
    }
    // Nunca el primero, y siempre antes de la tercera rosquilla: se cruza con todo el mundo.
    const at = 1 + Math.floor(rng.next() * (NEEDED - 1));
    // A la altura de la anterior (hay que irse) o de la siguiente (hay que esperar para entrar).
    const neighbour = heights[rng.next() < 0.5 ? at - 1 : at]!;
    const jitter = (rng.next() - 0.5) * DUCK_JITTER * scale;
    heights.splice(at, 0, { kind: 'duck', baseY: neighbour.baseY + jitter });

    const first = Math.min(FIRST.ms, durationMs * FIRST.share);
    const gap = (durationMs * LAST_SHARE - first) / (heights.length - 1);
    return heights.map((item, i) => {
      const landAt = first + i * gap;
      const flightMs = Math.min(level.flightMs, landAt);
      return { ...item, landAt, flightMs, state: 'waiting', hitY: 0 };
    });
  }

  function finish(success: boolean): void {
    const timeLeftMs = Math.max(0, durationMs - elapsedMs);
    if (!success) {
      result = { success: false, score: 0, timeLeftMs };
      return;
    }
    const score = SCORE.max - (offCenter / skewered) * SCORE.offCenter - lost * SCORE.lost;
    result = { success: true, score: Math.max(SCORE.min, Math.round(score)), timeLeftMs };
  }

  /** La pieza llega a la punta: se decide según lo lejos que esté el palo. */
  function cross(item: Mutable<Item>): void {
    const off = stickY - item.baseY;
    item.hitY = stickY;
    if (item.kind === 'duck') {
      const popped = off <= SIZES.duckHit * scale && off >= -SIZES.duckHead * scale;
      item.state = popped ? 'popped' : 'dodged';
      if (popped) finish(false);
      return;
    }
    const margin = level.margin * scale;
    if (Math.abs(off) <= margin) {
      item.state = 'skewered';
      offCenter += Math.abs(off) / margin;
      if (++skewered === NEEDED) winAt = elapsedMs + SETTLE_MS;
      return;
    }
    item.state = Math.abs(off) <= (SIZES.outer + STICK_HALF) * scale ? 'bounced' : 'passed';
    if (++lost > level.donuts - NEEDED) finish(false);
  }

  function step(dtMs: number): void {
    elapsedMs += dtMs;
    const reach = (STICK.maxSpeed * scale * dtMs) / 1000;
    stickY += clamp(targetY - stickY, -reach, reach);
    for (const item of items) {
      if (result) return;
      if (item.state === 'waiting' && elapsedMs >= item.landAt - item.flightMs) {
        item.state = 'flying';
      }
      // Con las tres dentro ya no cuenta nada más.
      if (item.state === 'flying' && elapsedMs >= item.landAt && winAt === undefined) cross(item);
    }
    if (result) return;
    if (winAt !== undefined) {
      if (elapsedMs >= Math.min(winAt, durationMs)) finish(true);
    } else if (elapsedMs >= durationMs) {
      finish(false);
    }
  }

  return {
    width,
    height,
    scale,
    items,
    get stickY() {
      return stickY;
    },
    get skewered() {
      return skewered;
    },
    get lost() {
      return lost;
    },
    get elapsedMs() {
      return elapsedMs;
    },
    get result() {
      return result;
    },
    itemX(item, atMs = elapsedMs) {
      const ahead = (item.landAt - atMs) / item.flightMs;
      return STICK.tipX + ahead * (spawnX - STICK.tipX);
    },
    itemY(item, atMs = elapsedMs) {
      if (item.kind === 'duck') return item.baseY;
      // En el cruce (`atMs` = `landAt`) la onda vale cero: se ensarta a la altura de su rumbo.
      return item.baseY + Math.sin(((item.landAt - atMs) / WAVE_PERIOD_MS) * Math.PI * 2) * wave;
    },
    point(y) {
      if (!result) targetY = clamp(y, STICK.margin * scale, height - STICK.margin * scale);
    },
    update(dtMs) {
      pendingMs += dtMs;
      while (!result && pendingMs >= STEP_MS - 1e-6) {
        pendingMs -= STEP_MS;
        step(STEP_MS);
      }
    },
  };
}

/** Lo que el piloto deja de más al apartarse del pato. */
const PILOT = { clear: 12, dodge: 104 };

/**
 * Juega solo, mirando lo mismo que el jugador: va a la altura de la siguiente rosquilla y se aparta del
 * pato. Lo usan el bot y los tests. `target` es la altura a la que hay que poner el puntero.
 */
export function createAutopilot(game: Skewer): { target(): number } {
  const pending = () => game.items.filter((i) => i.state === 'waiting' || i.state === 'flying');
  return {
    target() {
      const [next, after] = pending();
      if (!next) return game.stickY;
      if (next.kind === 'donut') return next.baseY;
      const s = game.scale;
      const off = after ? after.baseY - next.baseY : 0;
      // Si la rosquilla de detrás queda lejos del pato, ya puede ir a por ella.
      if (off > (SIZES.duckHit + PILOT.clear) * s || off < -(SIZES.duckHead + PILOT.clear) * s) {
        return after!.baseY;
      }
      return next.baseY + (next.baseY > game.height / 2 ? -1 : 1) * PILOT.dodge * s;
    },
  };
}
