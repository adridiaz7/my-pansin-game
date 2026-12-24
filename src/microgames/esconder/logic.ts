import { randomInt, type Rng } from '../../core/rng';
import type { Difficulty, MicrogameResult } from '../types';

/**
 * Reglas de "¡Escóndelas!": meter cucarachas bajo el gorro de panadero mientras el inspector no mira; si ve
 * moverse una, se acabó. Sin Phaser. Las coordenadas son de la zona, con el origen arriba a la izquierda.
 */

/** Comportamiento de cada variante; `ctx.variant` es la posición en la lista. */
export const VARIANTS = [
  /** El inspector se gira. */
  { fugitive: false, fake: false },
  /** Una cucaracha se escapa del gorro. */
  { fugitive: true, fake: false },
  /** Amago: avisa, estornuda y no mira. */
  { fugitive: false, fake: true },
] as const;

export const BASE_DURATION_MS = 7500;

/**
 * `bugs`: cucarachas; `looks`: veces que mira; `warnMs`: aviso antes de mirar; `lookMs`: cuánto mira,
 * gracia incluida; `graceMs`: margen para frenar al empezar a mirar; `tolerance`: píxeles que puede
 * moverse un bicho sin que lo note.
 */
export const LEVELS = {
  1: { bugs: 2, looks: 1, warnMs: 600, lookMs: 900, graceMs: 200, tolerance: 18 },
  2: { bugs: 3, looks: 2, warnMs: 500, lookMs: 800, graceMs: 150, tolerance: 14 },
  3: { bugs: 3, looks: 2, warnMs: 400, lookMs: 700, graceMs: 150, tolerance: 14 },
} as const;

/** El aviso no baja de aquí por deprisa que vaya la jornada: es lo que hace justo el giro. */
export const MIN_WARN_MS = 350;
/** Lo que dura el estornudo del amago. */
const SNEEZE_MS = 500;
/**
 * Cuándo llega el primer aviso, y el rato de espaldas entre una mirada y el aviso siguiente. El primero llega
 * tan pronto para que ni quien tarda 600 ms por cucaracha acabe sin haberle visto mirar.
 */
const FIRST_MS = { min: 400, max: 550 };
const GAP_MS = { min: 700, max: 1100 };
/** Por debajo de esta duración, los tiempos del inspector se encogen en proporción. */
const FULL_MS = BASE_DURATION_MS * 0.9;
/** Tiempo libre que hay que dejar por cada cucaracha que esconder; si no cabe, mira menos veces. */
const FREE_MS_PER_BUG = 900;
/** La fugitiva: lo que tarda en asomarse y el rato mínimo que ha de faltar para el aviso siguiente. */
const ESCAPE = { delayMs: 250, clearMs: 300, offsetX: 175 };

/** Media casilla tocable de un bicho: 96×96. Es también lo más que se acerca al borde. */
export const BUG_HALF = 48;
/** El gorro se traga lo que tenga el centro a menos de esto del suyo. */
export const HAT_REACH = { x: 100, y: 70 };
/** Altura del gorro sobre el borde de abajo. */
const HAT_BOTTOM = 75;
/** Sitios de salida: dos a cada lado. */
const SIDE_X = 115;
const JITTER = { x: 35, y: 16 };

const SCORE = { last: 50, instant: 100 };

export interface Point {
  x: number;
  y: number;
}

export interface Bug extends Point {
  readonly id: number;
  /** Dentro del gorro. */
  hidden: boolean;
}

export type InspectorState = 'back' | 'warning' | 'looking' | 'sneezing';

interface Visit {
  warnAt: number;
  actAt: number;
  endAt: number;
  fake: boolean;
}

export interface HidingOptions {
  difficulty: Difficulty;
  variant: number;
  durationMs: number;
  rng: Rng;
  width: number;
  height: number;
}

export interface Hiding {
  readonly bugs: readonly Bug[];
  readonly hat: Point;
  readonly inspector: InspectorState;
  /** Mira y ya ha pasado la gracia: mover un bicho delata. */
  readonly watching: boolean;
  /** El bicho que va en el dedo. */
  readonly held: Bug | undefined;
  readonly activePointer: number | undefined;
  /** El bicho al que ha visto moverse. */
  readonly caught: number | undefined;
  /** El último bicho que se ha salido del gorro. */
  readonly escaped: number | undefined;
  /** Aparece al esconder todos, al ser pillado o al agotarse el tiempo, y ya no cambia. */
  readonly result: MicrogameResult | undefined;
  start(): void;
  press(pointerId: number, at: Point): void;
  drag(pointerId: number, at: Point): void;
  release(pointerId: number, at: Point, cancelled?: boolean): void;
  update(dtMs: number): void;
}

/** Cuándo avisa y mira (o estornuda), decidido de antemano. */
function schedule({ difficulty, variant, durationMs, rng }: HidingOptions): Visit[] {
  const level = LEVELS[difficulty];
  const { fugitive, fake } = VARIANTS[variant]!;
  const scale = Math.min(1, durationMs / FULL_MS);
  const between = ({ min, max }: { min: number; max: number }) =>
    (min + rng.next() * (max - min)) * scale;
  const warnMs = Math.max(MIN_WARN_MS, level.warnMs * scale);
  const lookMs = Math.max(level.graceMs + 300, level.lookMs * scale);
  const sneezeMs = SNEEZE_MS * scale;

  const needed = (level.bugs + (fugitive ? 1 : 0)) * FREE_MS_PER_BUG;
  let looks: number = level.looks;
  const blocked = () => looks * (warnMs + lookMs) + (fake ? warnMs + sneezeMs : 0);
  while (looks > 1 && durationMs - blocked() < needed) looks--;

  const kinds: boolean[] = Array.from({ length: looks }, () => false);
  // El amago va detrás de la primera mirada de verdad: delante, un jugador rápido acabaría sin ver ninguna.
  if (fake) kinds.splice(1, 0, true);

  let atMs = between(FIRST_MS);
  return kinds.map((isFake) => {
    const actAt = atMs + warnMs;
    const visit = {
      warnAt: atMs,
      actAt,
      endAt: actAt + (isFake ? sneezeMs : lookMs),
      fake: isFake,
    };
    atMs = visit.endAt + between(GAP_MS);
    return visit;
  });
}

/** Reparte las cucarachas por los lados, alternando izquierda y derecha. */
function scatter(count: number, width: number, height: number, rng: Rng): Bug[] {
  const rows = [height * 0.34, height - 70];
  const first = randomInt(rng, 0, 1);
  const used = [randomInt(rng, 0, 1), randomInt(rng, 0, 1)];
  return Array.from({ length: count }, (_, id) => {
    const side = (first + id) % 2;
    const row = (used[side]! + Math.floor(id / 2)) % 2;
    const jitter = (size: number) => (rng.next() * 2 - 1) * size;
    const x = SIDE_X + jitter(JITTER.x);
    return {
      id,
      x: side === 0 ? x : width - x,
      y: Math.min(height - BUG_HALF, rows[row]! + jitter(JITTER.y)),
      hidden: false,
    };
  });
}

export function createHiding(options: HidingOptions): Hiding {
  const { difficulty, variant, durationMs, rng, width, height } = options;
  const level = LEVELS[difficulty];
  const { fugitive } = VARIANTS[variant]!;
  const hat: Point = { x: width / 2, y: height - HAT_BOTTOM };
  const bugs = scatter(level.bugs, width, height, rng);
  const visits = schedule(options);
  const escapeSide = rng.next() < 0.5 ? -1 : 1;

  let elapsedMs = 0;
  let started = false;
  let held: { bug: Bug; pointerId: number; grab: Point } | undefined;
  /** Dónde estaba cada bicho cuando ha empezado a vigilar. */
  let anchors: Point[] | undefined;
  let escapeAt: number | undefined;
  let escaped: number | undefined;
  let caught: number | undefined;
  let result: MicrogameResult | undefined;

  const visit = () => visits.find((v) => elapsedMs >= v.warnAt && elapsedMs < v.endAt);
  const inspector = (): InspectorState => {
    const now = visit();
    if (!now) return 'back';
    if (elapsedMs < now.actAt) return 'warning';
    return now.fake ? 'sneezing' : 'looking';
  };
  const watching = () => inspector() === 'looking' && elapsedMs >= visit()!.actAt + level.graceMs;

  const finish = (success: boolean, score: number) => {
    held = undefined;
    result = { success, score, timeLeftMs: durationMs - elapsedMs };
  };

  /** Lleva el bicho del dedo hasta allí: le pueden ver, o puede caer en el gorro. */
  const move = (to: Point) => {
    const { bug, grab } = held!;
    const clamp = (value: number, max: number) =>
      Math.min(max - BUG_HALF, Math.max(BUG_HALF, value));
    bug.x = clamp(to.x - grab.x, width);
    bug.y = clamp(to.y - grab.y, height);
    const anchor = anchors?.[bug.id];
    if (anchor && Math.hypot(bug.x - anchor.x, bug.y - anchor.y) > level.tolerance) {
      caught = bug.id;
      finish(false, 0);
      return;
    }
    if (Math.abs(bug.x - hat.x) > HAT_REACH.x || Math.abs(bug.y - hat.y) > HAT_REACH.y) return;
    bug.hidden = true;
    held = undefined;
    if (bugs.every((other) => other.hidden)) {
      const share = (durationMs - elapsedMs) / durationMs;
      finish(true, Math.round(SCORE.last + (SCORE.instant - SCORE.last) * share));
    }
  };

  /** Una sola vez: la primera que entra vuelve a salir, siempre de espaldas y con margen. */
  const escape = () => {
    if (!fugitive || escaped !== undefined) return;
    const bug = bugs.find((other) => other.hidden);
    if (!bug) return;
    escapeAt ??= elapsedMs + ESCAPE.delayMs;
    const next = visits.find((v) => v.endAt > elapsedMs);
    if (elapsedMs < escapeAt || (next && next.warnAt - elapsedMs < ESCAPE.clearMs)) return;
    bug.hidden = false;
    bug.x = hat.x + escapeSide * ESCAPE.offsetX;
    bug.y = hat.y;
    escaped = bug.id;
  };

  return {
    bugs,
    hat,
    get inspector() {
      return inspector();
    },
    get watching() {
      return watching();
    },
    get held() {
      return held?.bug;
    },
    get activePointer() {
      return held?.pointerId;
    },
    get caught() {
      return caught;
    },
    get escaped() {
      return escaped;
    },
    get result() {
      return result;
    },
    start() {
      started = true;
    },
    press(pointerId, at) {
      if (!started || result || held) return;
      const near = bugs
        .filter((bug) => !bug.hidden)
        .filter((bug) => Math.abs(at.x - bug.x) <= BUG_HALF && Math.abs(at.y - bug.y) <= BUG_HALF)
        .sort((a, b) => Math.hypot(at.x - a.x, at.y - a.y) - Math.hypot(at.x - b.x, at.y - b.y))[0];
      if (near) held = { bug: near, pointerId, grab: { x: at.x - near.x, y: at.y - near.y } };
    },
    drag(pointerId, at) {
      if (result || held?.pointerId !== pointerId) return;
      move(at);
    },
    release(pointerId, at, cancelled = false) {
      if (result || held?.pointerId !== pointerId) return;
      // Cancelado no es del jugador: se suelta donde estaba.
      if (!cancelled) move(at);
      held = undefined;
    },
    update(dtMs) {
      if (result) return;
      elapsedMs = Math.min(elapsedMs + dtMs, durationMs);
      if (elapsedMs === durationMs) return finish(false, 0);
      if (!watching()) anchors = undefined;
      else anchors ??= bugs.map(({ x, y }) => ({ x, y }));
      if (inspector() === 'back') escape();
    },
  };
}
