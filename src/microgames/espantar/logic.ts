import type { Rng } from '../../core/rng';
import type { Difficulty, MicrogameResult } from '../types';

/**
 * Reglas de "¡Espanta!": unas palomas marchan hacia el pan y hay que darles un manotazo antes de que
 * piquen. Sin Phaser ni navegador; las posiciones son relativas a la zona del microjuego.
 */

/** Comportamiento de cada variante; `ctx.variant` es la posición en la lista. */
export const VARIANTS = [
  /** La marcha: un toque por paloma. */
  { fat: false, messenger: false },
  /** La gorda: una paloma enorme que aguanta varios toques. */
  { fat: true, messenger: false },
  /** La mensajera: lleva una carta y no se toca. La primera vez se perdona. */
  { fat: false, messenger: true },
] as const;

/**
 * Tiempos en milisegundos para una partida de `durationMs`; si la partida dura menos (más `speed`),
 * se encogen en la misma proporción.
 */
const LEVELS = {
  1: { durationMs: 6000, count: 4, everyMs: 800, walkMs: 2400, aimMs: 400, radius: 60, fatHits: 2 },
  2: { durationMs: 5100, count: 6, everyMs: 500, walkMs: 1800, aimMs: 350, radius: 52, fatHits: 3 },
  3: { durationMs: 4200, count: 7, everyMs: 400, walkMs: 1400, aimMs: 300, radius: 48, fatHits: 4 },
};

/** Lo que tarda la mano en volver tras un manotazo al aire. No se escala: es lo que dura el gesto. */
export const MISS_LOCK_MS = 250;
const FAT = { size: 1.6, walk: 1.4, knockback: 0.3, dazeMs: 350 };
/** La mensajera cruza de lado a lado, sin prisa. */
const MESSENGER = { walk: 2, spawn: { min: 0.15, max: 0.4 }, touches: 2, dazeMs: 600 };
const SCORE = { base: 50, time: 50, miss: 8, min: 40 };
/** La mitad del ancho del pan: donde se plantan a picarlo. */
export const BREAD_HALF_WIDTH = 115;
/** Hueco que se deja a cada lado de la zona, en radios. */
const EDGE = 1.35;
/** Las palomas van por tres filas, medidas desde abajo, para no taparse del todo. */
const LANES = [78, 122, 166];
const FAT_LANE = 112;

export type PigeonKind = 'small' | 'fat' | 'messenger';
export type PigeonState = 'waiting' | 'walking' | 'aiming' | 'gone';

export interface Pigeon {
  readonly id: number;
  readonly kind: PigeonKind;
  /** Por dónde entra: -1 izquierda, 1 derecha. */
  readonly side: -1 | 1;
  /** Radio que se puede tocar. */
  readonly radius: number;
  readonly x: number;
  readonly y: number;
  readonly state: PigeonState;
  /** Camino recorrido, de 0 a 1. */
  readonly progress: number;
  /** Cuánto falta para que pique; infinito si no va a hacerlo. */
  readonly msToPeck: number;
  readonly hitsLeft: number;
  /** Atontada tras un golpe: ni avanza ni cuenta otro. */
  readonly dazed: boolean;
}

export type TapOutcome =
  | { type: 'ko' | 'knock' | 'warning' | 'messenger'; pigeon: Pigeon }
  | { type: 'miss' | 'locked' | 'ignored' };

export interface FlockOptions {
  difficulty: Difficulty;
  variant: number;
  durationMs: number;
  rng: Rng;
  width: number;
  height: number;
}

export interface Flock {
  readonly pigeons: readonly Pigeon[];
  /** Centro del pan, en horizontal. */
  readonly bread: { readonly x: number };
  readonly elapsedMs: number;
  /** Aparece al ganar o perder, y ya no cambia. */
  readonly result: MicrogameResult | undefined;
  /** Quién ha hecho perder, y cómo. */
  readonly loser: { reason: 'peck' | 'messenger'; pigeon: Pigeon } | undefined;
  update(dtMs: number): void;
  tap(x: number, y: number): TapOutcome;
}

interface Bird {
  id: number;
  kind: PigeonKind;
  side: -1 | 1;
  radius: number;
  y: number;
  spawnMs: number;
  walkMs: number;
  startX: number;
  endX: number;
  progress: number;
  aimedMs: number;
  hitsLeft: number;
  dazeMs: number;
  gone: boolean;
}

export function createFlock(options: FlockOptions): Flock {
  const { difficulty, variant, durationMs, rng, width, height } = options;
  const level = LEVELS[difficulty];
  const rules = VARIANTS[variant]!;
  const scale = durationMs / level.durationMs;
  const aimMs = level.aimMs * scale;
  const center = width / 2;
  let elapsedMs = 0;
  let lockMs = 0;
  let misses = 0;
  let result: MicrogameResult | undefined;
  let loser: Flock['loser'];

  const coin = (): -1 | 1 => (rng.next() < 0.5 ? -1 : 1);

  const bird = (
    id: number,
    kind: PigeonKind,
    side: -1 | 1,
    lane: number,
    spawnMs: number,
  ): Bird => {
    const radius = level.radius * (kind === 'fat' ? FAT.size : 1);
    const edge = center + side * (center - radius * EDGE);
    const slow = kind === 'fat' ? FAT.walk : kind === 'messenger' ? MESSENGER.walk : 1;
    return {
      id,
      kind,
      side,
      radius,
      y: height - lane,
      spawnMs,
      walkMs: level.walkMs * scale * slow,
      startX: edge,
      endX: kind === 'messenger' ? width - edge : center + side * (BREAD_HALF_WIDTH + radius * 0.5),
      progress: 0,
      aimedMs: 0,
      hitsLeft: kind === 'fat' ? level.fatHits : kind === 'messenger' ? MESSENGER.touches : 1,
      dazeMs: 0,
      gone: false,
    };
  };

  // La gorda ocupa el sitio de dos.
  const count = level.count - (rules.fat ? 1 : 0);
  const fatIndex = rules.fat ? (rng.next() < 0.5 ? 0 : 1) : -1;
  let side = coin();
  let lane = Math.floor(rng.next() * LANES.length);
  const birds = Array.from({ length: count }, (_, i) => {
    // Casi siempre se alternan los lados; a veces vienen dos seguidas por el mismo.
    side = i === 1 || rng.next() < 0.75 ? (-side as -1 | 1) : side;
    lane = (lane + 1 + Math.floor(rng.next() * 2)) % LANES.length;
    const fat = i === fatIndex;
    return bird(
      i,
      fat ? 'fat' : 'small',
      side,
      fat ? FAT_LANE : LANES[lane]!,
      i * level.everyMs * scale,
    );
  });
  if (rules.messenger) {
    const spread = (count - 1) * level.everyMs * scale;
    const { min, max } = MESSENGER.spawn;
    const spawnMs = spread * (min + rng.next() * (max - min));
    birds.push(bird(count, 'messenger', coin(), LANES[1]!, spawnMs));
  }

  const stateOf = (b: Bird): PigeonState => {
    if (b.gone) return 'gone';
    if (elapsedMs < b.spawnMs) return 'waiting';
    return b.progress >= 1 && b.kind !== 'messenger' ? 'aiming' : 'walking';
  };

  const views = birds.map((b): Pigeon & { bird: Bird } => ({
    bird: b,
    id: b.id,
    kind: b.kind,
    side: b.side,
    radius: b.radius,
    y: b.y,
    get x() {
      return b.startX + (b.endX - b.startX) * b.progress;
    },
    get state() {
      return stateOf(b);
    },
    get progress() {
      return b.progress;
    },
    get msToPeck() {
      if (b.kind === 'messenger') return Infinity;
      const waiting = Math.max(0, b.spawnMs - elapsedMs);
      return waiting + b.dazeMs + (1 - b.progress) * b.walkMs + aimMs - b.aimedMs;
    },
    get hitsLeft() {
      return b.hitsLeft;
    },
    get dazed() {
      return b.dazeMs > 0;
    },
  }));

  const lose = (reason: 'peck' | 'messenger', pigeon: Pigeon) => {
    loser = { reason, pigeon };
    result = { success: false, score: 0, timeLeftMs: durationMs - elapsedMs };
  };

  const advance = (b: Bird, dtMs: number) => {
    // Recién aparecida, solo camina el trozo del fotograma que lleva fuera.
    let left = Math.min(dtMs, elapsedMs - b.spawnMs);
    if (b.gone || left <= 0) return;
    const dazed = Math.min(left, b.dazeMs);
    b.dazeMs -= dazed;
    left -= dazed;
    const walking = Math.min(left, (1 - b.progress) * b.walkMs);
    b.progress = Math.min(1, b.progress + walking / b.walkMs);
    left -= walking;
    if (b.kind === 'messenger') {
      if (b.progress >= 1) b.gone = true;
    } else {
      b.aimedMs += left;
    }
  };

  return {
    pigeons: views,
    bread: { x: center },
    get elapsedMs() {
      return elapsedMs;
    },
    get result() {
      return result;
    },
    get loser() {
      return loser;
    },
    update(dtMs) {
      if (result) return;
      const step = Math.min(dtMs, durationMs - elapsedMs);
      elapsedMs += step;
      lockMs = Math.max(0, lockMs - step);
      for (const b of birds) advance(b, step);
      const pecker = views.find(({ bird }) => !bird.gone && bird.aimedMs >= aimMs);
      if (pecker) return lose('peck', pecker);
      if (elapsedMs >= durationMs) result = { success: false, score: 0, timeLeftMs: 0 };
    },
    tap(x, y) {
      if (result) return { type: 'ignored' };
      if (lockMs > 0) return { type: 'locked' };
      const under = views.filter(
        (p) =>
          (p.state === 'walking' || p.state === 'aiming') &&
          Math.hypot(p.x - x, p.y - y) <= p.radius,
      );
      // La más urgente primero; la mensajera, que nunca pica, queda la última.
      const target = under.filter((p) => !p.dazed).sort((a, b) => a.msToPeck - b.msToPeck)[0];
      if (!target) {
        // Insistir sobre una atontada no es fallar: solo no sirve.
        if (under.length > 0) return { type: 'ignored' };
        lockMs = MISS_LOCK_MS;
        misses++;
        return { type: 'miss' };
      }
      const b = target.bird;
      if (b.kind === 'messenger') {
        b.hitsLeft--;
        if (b.hitsLeft > 0) {
          // Aún no se sabe que esa no se toca: avisa y resta como un manotazo al aire.
          b.dazeMs = MESSENGER.dazeMs * scale;
          misses++;
          return { type: 'warning', pigeon: target };
        }
        lose('messenger', target);
        return { type: 'messenger', pigeon: target };
      }
      b.hitsLeft--;
      b.aimedMs = 0;
      if (b.hitsLeft > 0) {
        b.progress = Math.max(0, b.progress - FAT.knockback);
        b.dazeMs = FAT.dazeMs * scale;
        return { type: 'knock', pigeon: target };
      }
      b.gone = true;
      if (birds.every((other) => other.gone || other.kind === 'messenger')) {
        const timeLeftMs = durationMs - elapsedMs;
        const score = SCORE.base + (SCORE.time * timeLeftMs) / durationMs - SCORE.miss * misses;
        result = {
          success: true,
          score: Math.round(Math.max(SCORE.min, score)),
          timeLeftMs,
        };
      }
      return { type: 'ko', pigeon: target };
    },
  };
}
