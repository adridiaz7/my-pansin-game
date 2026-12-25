import type { Rng } from '../../core/rng';
import type { Difficulty, MicrogameResult } from '../types';

/**
 * Reglas de "¡Equilibra!": con una bandeja se cazan profiteroles que caen, sin que la torre se venga
 * abajo. Sin Phaser. Coordenadas: las de la zona, con (0, 0) arriba a la izquierda.
 */

// ── SENSACIÓN: los números que hay que retocar tras probarlo ───────────────────────────────────────

/** El cimbreo: la torre es un muelle que sale de la bandeja. */
export const WOBBLE = {
  /** Rigidez (rad/s) con la bandeja vacía. Más = menos cimbreo y vuelve antes. */
  stiffness: 16,
  /** Cuánto ablanda cada piso. Más = las torres altas se mueven más. */
  softening: 0.18,
  /** Freno del muelle, de 0 (no para nunca) a 1 (no rebota). */
  damping: 0.2,
  /** Cuánto pesa lo torcida que está la torre frente al máximo de cimbreo. */
  leanWeight: 0.4,
  /** Desde cuántos pisos se puede derrumbar. */
  fragileFrom: 2,
} as const;

/** La bandeja persigue al dedo: con `follow` más bajo va más suave y con `maxSpeed` más bajo, más lenta. */
export const TRAY = { follow: 14, maxSpeed: 900, half: 80 } as const;

/**
 * Por dificultad: piezas que hay que atrapar y que caen, margen de captura a cada lado, lo que se ve
 * caer cada una, cimbreo máximo de la cima y distancia de caída al centro.
 */
export const LEVELS = {
  1: { needed: 3, throws: 4, margin: 50, fallMs: 1000, limit: 70, reach: [80, 130] },
  2: { needed: 4, throws: 5, margin: 42, fallMs: 850, limit: 60, reach: [85, 140] },
  3: { needed: 4, throws: 4, margin: 34, fallMs: 750, limit: 50, reach: [90, 150] },
} as const;

/** Parte del descentrado que se queda en la torre: el resto se asienta solo. */
const SETTLE = 0.6;
/** Lo que tiene que aguantar la torre acabada. */
const SETTLE_MS = 300;
/** Distancia a la que el calcetín te da. */
const SOCK_HIT = 62;
/**
 * Lo que tarda el profiterol en llegar detrás del calcetín: el hueco para entrar a por él. Más = más
 * fácil. Con las piezas muy seguidas, se queda en una parte del tiempo que hay entre ellas.
 */
const SOCK_LEAD = { ms: 420, share: 0.6 };

// ──────────────────────────────────────────────────────────────────────────────────────────────────

/** Comportamiento de cada variante; `ctx.variant` es la posición en la lista. */
export const VARIANTS = [
  /** Solo profiteroles. */
  { sock: false },
  /** Un calcetín de Pansin se adelanta a uno de ellos y cae en su mismo sitio: hay que esperar al lado. */
  { sock: true },
] as const;

/** Medidas a tamaño normal; en hora punta se escalan. */
export const SIZES = { height: 388, radius: 28, pitch: 44, trayDepth: 40 } as const;

/** Paso fijo de la simulación: el cimbreo sale igual a 30 que a 60 fotogramas por segundo. */
const STEP_MS = 5;
/** La primera llega aquí (ms o parte de la duración, lo que sea menor) y la última antes del final. */
const FIRST = { ms: 1100, share: 0.26 };
const LAST_SHARE = 0.84;
/** Con menos tiempo entre piezas, se quita una. */
const MIN_GAP_MS = 520;
/** Velocidad máxima que se exige para ir de una pieza a la siguiente, en px por segundo. */
const MAX_DEMAND = 500;
const SCORE = { max: 100, min: 40, offCenter: 30, miss: 15 };

export type ItemKind = 'puff' | 'sock';
export type ItemState = 'waiting' | 'falling' | 'caught' | 'missed' | 'dodged' | 'hit';

export interface Item {
  readonly kind: ItemKind;
  readonly x: number;
  readonly landAt: number;
  readonly fallMs: number;
  readonly state: ItemState;
}

export interface TowerOptions {
  difficulty: Difficulty;
  variant: number;
  durationMs: number;
  rng: Rng;
  width: number;
  height: number;
}

export interface Tower {
  readonly width: number;
  readonly height: number;
  readonly scale: number;
  readonly needed: number;
  readonly margin: number;
  /** Cimbreo máximo antes del derrumbe. */
  readonly limit: number;
  readonly items: readonly Item[];
  /** Lo torcido de cada piso respecto a la bandeja, de abajo arriba. */
  readonly stack: readonly number[];
  readonly trayX: number;
  /** Adónde va la bandeja. */
  readonly trayTarget: number;
  /** Lo que se ha desplazado la cima por el cimbreo. */
  readonly sway: number;
  /** Centro de la cima, o de la bandeja vacía. */
  readonly topX: number;
  /** De 0 (firme) a 1 (se cae). */
  readonly danger: number;
  readonly missed: number;
  /** Hacia qué lado se ha derrumbado. */
  readonly collapsed: -1 | 1 | undefined;
  readonly activePointer: number | undefined;
  readonly elapsedMs: number;
  readonly result: MicrogameResult | undefined;
  /** Borde de arriba de la bandeja. */
  readonly trayY: number;
  pieceX(level: number): number;
  slotY(level: number): number;
  itemY(item: Item): number;
  update(dtMs: number): void;
  press(pointerId: number, x: number): void;
  drag(pointerId: number, x: number): void;
  release(pointerId: number): void;
}

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function createTower(options: TowerOptions): Tower {
  const { difficulty, variant, durationMs, rng, width, height } = options;
  const level = LEVELS[difficulty];
  const scale = Math.min(1, height / SIZES.height);
  const withSock = VARIANTS[variant]!.sock;

  const first = Math.min(FIRST.ms, durationMs * FIRST.share);
  const span = durationMs * LAST_SHARE - first;
  let throws: number = level.throws;
  while (throws > 2 && span / (throws - 1) < MIN_GAP_MS) throws--;
  const needed = Math.min(level.needed, throws);
  const gap = span / (throws - 1);

  const items = dealItems();
  const stack: number[] = [];
  let elapsedMs = 0;
  let pendingMs = 0;
  let trayX = width / 2;
  let trayTarget = trayX;
  /** Posición y velocidad de la cima, sin lo torcido: de su diferencia con la bandeja sale el cimbreo. */
  let top = trayX;
  let topSpeed = 0;
  let missed = 0;
  let offCenter = 0;
  let winAt: number | undefined;
  let collapsed: -1 | 1 | undefined;
  let finger: { id: number; x: number } | undefined;
  let result: MicrogameResult | undefined;

  /** Las piezas van alternando de lado: sin tocar nada no se atrapa ninguna. */
  function dealItems(): Mutable<Item>[] {
    // Entre dos piezas hay una distancia de `2 * reach` como mucho.
    const far = Math.min(level.reach[1], (MAX_DEMAND * gap) / 2000);
    const near = Math.max(level.margin + 20, Math.min(level.reach[0], far));
    let side = rng.next() < 0.5 ? -1 : 1;
    const list: Mutable<Item>[] = [];
    const sockAt = withSock ? 1 + Math.floor(rng.next() * (needed - 1)) : -1;
    for (let i = 0; i < throws; i++) {
      const landAt = first + i * gap;
      const x = width / 2 + side * (near + rng.next() * Math.max(0, far - near));
      side = -side;
      if (i === sockAt) {
        const sockLands = landAt - Math.min(SOCK_LEAD.ms, gap * SOCK_LEAD.share);
        const fallMs = Math.min(level.fallMs, sockLands);
        list.push({ kind: 'sock', x, landAt: sockLands, fallMs, state: 'waiting' });
      }
      const fallMs = Math.min(level.fallMs, landAt);
      list.push({ kind: 'puff', x, landAt, fallMs, state: 'waiting' });
    }
    return list;
  }

  const sway = () => (stack.length ? top - trayX : 0);
  const pieceX = (i: number) => trayX + stack[i]! + (sway() * (i + 1)) / stack.length;
  const topX = () => (stack.length ? pieceX(stack.length - 1) : trayX);
  const trayY = height - SIZES.trayDepth * scale;
  const slotY = (i: number) => trayY - (SIZES.radius + i * SIZES.pitch) * scale;
  const leaning = () => (stack.length ? sway() + WOBBLE.leanWeight * stack[stack.length - 1]! : 0);

  function finish(success: boolean): void {
    if (!success) {
      result = { success: false, score: 0, timeLeftMs: durationMs - elapsedMs };
      return;
    }
    const off = stack.length ? offCenter / stack.length : 0;
    const score = SCORE.max - off * SCORE.offCenter - missed * SCORE.miss;
    result = {
      success: true,
      score: Math.max(SCORE.min, Math.round(score)),
      timeLeftMs: durationMs - elapsedMs,
    };
  }

  function collapse(side: number): void {
    collapsed = side < 0 ? -1 : 1;
    finish(false);
  }

  function land(item: Mutable<Item>): void {
    const off = item.x - topX();
    if (item.kind === 'sock') {
      const hit = Math.abs(off) <= SOCK_HIT * scale;
      item.state = hit ? 'hit' : 'dodged';
      if (hit) collapse(-off);
      return;
    }
    if (Math.abs(off) <= level.margin) {
      item.state = 'caught';
      offCenter += Math.abs(off) / level.margin;
      stack.push((stack.at(-1) ?? 0) + SETTLE * off);
      // La cima nueva hereda el cimbreo que había.
      if (stack.length === 1) [top, topSpeed] = [trayX, 0];
      if (stack.length === needed) winAt = elapsedMs + SETTLE_MS;
      return;
    }
    item.state = 'missed';
    missed++;
    if (missed > throws - needed) finish(false);
  }

  function step(dtMs: number): void {
    const dt = dtMs / 1000;
    elapsedMs += dtMs;

    const speed = clamp((trayTarget - trayX) * TRAY.follow, -TRAY.maxSpeed, TRAY.maxSpeed);
    trayX += speed * dt;
    if (stack.length) {
      const stiffness = WOBBLE.stiffness / (1 + WOBBLE.softening * stack.length);
      topSpeed +=
        (stiffness ** 2 * (trayX - top) + 2 * WOBBLE.damping * stiffness * (speed - topSpeed)) * dt;
      top += topSpeed * dt;
    }
    if (stack.length >= WOBBLE.fragileFrom && Math.abs(leaning()) > level.limit) {
      return collapse(leaning());
    }

    for (const item of items) {
      if (result) return;
      if (item.state === 'waiting' && elapsedMs >= item.landAt - item.fallMs) {
        item.state = 'falling';
      }
      // Con la torre ya completa no llega nada más.
      if (item.state === 'falling' && elapsedMs >= item.landAt && winAt === undefined) land(item);
    }
    if (!result && winAt !== undefined && elapsedMs >= winAt) finish(true);
  }

  return {
    width,
    height,
    scale,
    needed,
    margin: level.margin,
    limit: level.limit,
    items,
    stack,
    trayY,
    get trayX() {
      return trayX;
    },
    get trayTarget() {
      return trayTarget;
    },
    get sway() {
      return sway();
    },
    get topX() {
      return topX();
    },
    get danger() {
      return stack.length >= WOBBLE.fragileFrom
        ? Math.min(1, Math.abs(leaning()) / level.limit)
        : 0;
    },
    get missed() {
      return missed;
    },
    get collapsed() {
      return collapsed;
    },
    get activePointer() {
      return finger?.id;
    },
    get elapsedMs() {
      return elapsedMs;
    },
    get result() {
      return result;
    },
    pieceX,
    slotY,
    itemY(item) {
      const t = clamp(1 - (item.landAt - elapsedMs - pendingMs) / item.fallMs, 0, 1);
      const from = (SIZES.radius + 8) * scale;
      // Cae acelerando, pero se ve desde el principio.
      return from + (slotY(stack.length) - from) * (0.35 * t + 0.65 * t * t);
    },
    update(dtMs) {
      if (result) return;
      pendingMs += dtMs;
      while (!result && pendingMs >= STEP_MS - 1e-6) {
        pendingMs -= STEP_MS;
        step(STEP_MS);
        if (!result && elapsedMs >= durationMs) finish(false);
      }
    },
    press(pointerId, x) {
      if (result || finger) return;
      finger = { id: pointerId, x };
    },
    drag(pointerId, x) {
      if (result || finger?.id !== pointerId) return;
      // Relativo: se mueve lo mismo que el dedo, y en el borde no se acumula recorrido.
      trayTarget = clamp(trayTarget + x - finger.x, TRAY.half, width - TRAY.half);
      finger.x = x;
    },
    release(pointerId) {
      if (finger?.id === pointerId) finger = undefined;
    },
  };
}

/** Manos del piloto automático: velocidad y aceleración de un jugador tranquilo. */
const PILOT = { speed: 700, accel: 3200, ease: 6 };
/** Lo que deja de más entre la torre y el calcetín mientras espera a que pase. */
const SAFE = 26;

/**
 * Juega solo: lleva la cima bajo el siguiente profiterol sin dar tirones. Lo usan el bot y los tests.
 * `move` devuelve cuánto mover el dedo en este fotograma.
 */
export function createAutopilot(tower: Tower): { move(dtMs: number): number } {
  let speed = 0;
  return {
    move(dtMs) {
      const dt = dtMs / 1000;
      const pending = tower.items.filter(({ state }) => state === 'waiting' || state === 'falling');
      const next = pending.find(({ kind }) => kind === 'puff');
      // Apunta con la bandeja, no con la cima: perseguir el cimbreo lo empeora.
      const lean = tower.stack.at(-1) ?? 0;
      let diff = next ? next.x - lean - tower.trayTarget : 0;
      // Si el calcetín va por delante, espera al lado y entra cuando ha pasado.
      if (pending[0]?.kind === 'sock') diff -= Math.sign(diff) * (SOCK_HIT * tower.scale + SAFE);
      const wanted = clamp(diff * PILOT.ease, -PILOT.speed, PILOT.speed);
      speed += clamp(wanted - speed, -PILOT.accel * dt, PILOT.accel * dt);
      return speed * dt;
    },
  };
}
