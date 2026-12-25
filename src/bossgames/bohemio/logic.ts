/**
 * «Pollo a la fuga», el juego del bohemio (GDD §6.3): los muslos saltan de la sartén y se cazan con el
 * cubo. No sabe de Phaser: de la pantalla solo le importa a qué altura del eje x está cada cosa.
 */
import type { BossEvents, BossFight, BossResult } from '../../core/boss';
import type { EventBus } from '../../core/events';
import { randomInt, type Rng } from '../../core/rng';

/**
 * Todos los números del juego. Distancias en píxeles de juego y tiempos en ms; la velocidad del día
 * acorta vuelos y esperas y hace correr más al pollo.
 */
export const FRIED = {
  durationMs: 45_000,
  /** Trozos del cubo, cuántos se ganan en la fase 1 y monedas por el cubo lleno. */
  total: 7,
  learnPieces: 3,
  reward: 80,

  /** Hasta dónde llega el cubo, dónde empieza y a cuántos píxeles por ms sigue al dedo. */
  minX: 500,
  maxX: 880,
  startX: 690,
  bucketSpeed: 1.6,
  /** A cuánto del centro del cubo puede caer un muslo y aún entrar. */
  catchReach: 62,
  /**
   * `flightMs`: lo que está en el aire. `gapMs`: lo que tarda la sartén en soltar el siguiente, desde que
   * cae el anterior (fase 1) o desde que soltó el anterior (fase 2). `perPiece`: muslos por trozo.
   * `minStep` y `maxStep`: a cuánto cae uno del otro.
   */
  learn: { flightMs: 1_500, gapMs: 450, perPiece: 2, minStep: 100, maxStep: 230 },
  twist: { flightMs: 1_550, gapMs: 950, perPiece: 3, minStep: 90, maxStep: 210 },
  /** Lo que se enfurruña la sartén cuando un muslo acaba en el suelo. */
  dropPauseMs: 1_600,

  /** La carcajada: la primera, cada cuánto y con cuánto aviso. */
  laugh: { firstMs: 2_200, everyMs: 5_500, warnMs: 900 },
  /** Un muslo que ya va por aquí del vuelo no cambia de rumbo. */
  steadyFrom: 0.7,
  /** Cuánto hay que pasar el dedo por encima de los pelos: unos 3 o 4 barridos. */
  sweepPx: 520,
  /** Cuánto aguanta el pollo con pelos antes de echarse a perder un trozo. */
  spoilMs: 3_800,

  /** El pollo entero: unos 6 s desde que salta del cubo hasta que llega al borde. */
  finale: {
    startX: 500,
    edgeX: 900,
    leapMs: 800,
    /** Píxeles por segundo: más deprisa cada vez que se zafa. */
    runSpeed: [65, 80, 100],
    /** Al zafarse: cuánto tarda en rehacerse y cuánto avanza de un brinco. */
    squirmMs: 550,
    jumpPx: 50,
    hits: 3,
    reach: 72,
    /** Lo que se queda el cubo plantado en vacío. */
    missMs: 400,
    /** Hasta dónde se puede plantar el cubo. */
    minX: 380,
    maxX: 900,
  },
} as const satisfies Record<string, unknown>;

interface Pace {
  flightMs: number;
  gapMs: number;
  perPiece: number;
  minStep: number;
  maxStep: number;
}

export type ChickenRules = {
  [K in keyof typeof FRIED]: (typeof FRIED)[K] extends number
    ? number
    : K extends 'learn' | 'twist'
      ? Pace
      : K extends 'laugh'
        ? { firstMs: number; everyMs: number; warnMs: number }
        : (typeof FRIED)[K];
};

/** Un muslo en el aire. */
export interface Flying {
  readonly id: number;
  /** Dónde está ahora y dónde va a caer. */
  readonly x: number;
  readonly toX: number;
  /** Lo que lleva volado, de 0 a 1. */
  readonly progress: number;
  readonly landsInMs: number;
}

/** El pollo entero del final. */
export interface Runner {
  readonly x: number;
  /** `leap`: saliendo del cubo. `squirm`: recién zafado. `pinned` y `gone`: atrapado o fugado. */
  readonly state: 'leap' | 'run' | 'squirm' | 'pinned' | 'gone';
  /** Veces que le ha caído el cubo encima. */
  readonly hits: number;
  /** Lo que lleva del salto o del brinco, de 0 a 1. */
  readonly progress: number;
}

export interface ChickenEvents {
  thrown: { id: number };
  caught: { toX: number };
  dropped: { toX: number };
  /** Ha dado en los pelos. */
  bounced: { toX: number };
  laughWarn: undefined;
  /** `moved`: los muslos que han cambiado de rumbo. */
  laughed: { moved: number[] };
  cleaned: undefined;
  spoiled: undefined;
  finaleStarted: undefined;
  slipped: { x: number; hits: number };
  missed: { x: number };
  pinned: { x: number };
  fled: undefined;
}

export interface Chicken extends BossFight {
  readonly phase: 'learn' | 'twist' | 'finale' | 'ended';
  readonly bucketX: number;
  readonly flying: readonly Flying[];
  /** Muslos cazados del trozo en curso, y los que hacen falta. */
  readonly morsels: number;
  readonly perPiece: number;
  readonly hairy: boolean;
  /** Los pelos que quedan, de 1 a 0. */
  readonly hair: number;
  /** Lo que falta para que se eche a perder un trozo, de 1 a 0. */
  readonly freshness: number;
  /** El «¡JA…!»: cuánto lleva del aviso, de 0 a 1. `null` si no está avisando. */
  readonly warning: number | null;
  /** `null` fuera del final (y se queda como acabó). */
  readonly runner: Runner | null;
  /** El dedo está en `x`: el cubo va hacia allí. Con pelos no se mueve. */
  moveTo(x: number): void;
  /** El dedo ha recorrido tantos píxeles por encima de los pelos. */
  sweep(px: number): void;
  /** Planta el cubo en `x`, en el final. `true` si le ha caído encima al pollo. */
  slam(x: number): boolean;
}

interface Chick {
  id: number;
  fromX: number;
  toX: number;
  flightMs: number;
  ageMs: number;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
/** Para comparar tiempos que vienen de restar decimales. */
const EPSILON = 1e-6;

export function createChicken({
  bus,
  rng,
  rules = FRIED,
  speed = 1,
}: {
  bus: EventBus<BossEvents & ChickenEvents>;
  rng: Rng;
  rules?: ChickenRules;
  speed?: number;
}): Chicken {
  const { total, finale } = rules;
  let phase: Chicken['phase'] = 'learn';
  let pieces = 0;
  let eaten = 0;
  let leftMs = rules.durationMs;
  let result: BossResult | null = null;

  let bucketX = rules.startX;
  let targetX = bucketX;
  let chicks: Chick[] = [];
  let nextId = 1;
  let lastX = bucketX;
  let morsels = 0;
  /** La sartén; en la fase 1 solo corre si no hay nada en el aire. */
  let panMs = rules.learn.gapMs / speed;
  let laughMs = rules.laugh.firstMs;
  let warnMs = 0;
  let warned = false;
  let hairPx = 0;
  let spoilMs = 0;

  let runner: { x: number; state: Runner['state']; hits: number; ms: number } | null = null;
  let missMs = 0;

  const pace = () => (phase === 'learn' ? rules.learn : rules.twist);

  /** Un sitio donde caer, ni muy cerca ni muy lejos de `from`. */
  const spotFrom = (from: number) => {
    const { minStep, maxStep } = pace();
    const spans = [
      [from - maxStep, from - minStep],
      [from + minStep, from + maxStep],
    ]
      .map(([a, b]) => [Math.ceil(Math.max(a!, rules.minX)), Math.floor(Math.min(b!, rules.maxX))])
      .filter(([a, b]) => b! >= a!);
    const size = spans.reduce((sum, [a, b]) => sum + b! - a! + 1, 0);
    let at = randomInt(rng, 0, size - 1);
    for (const [a, b] of spans) {
      if (at <= b! - a!) return a! + at;
      at -= b! - a! + 1;
    }
    throw new RangeError('No queda sitio donde caer');
  };

  const throwOne = () => {
    // En la fase 1 cae siempre lejos del cubo: hay que moverse.
    lastX = spotFrom(phase === 'learn' ? bucketX : lastX);
    const chick = {
      id: nextId++,
      fromX: PAN_X,
      toX: lastX,
      flightMs: pace().flightMs / speed,
      ageMs: 0,
    };
    chicks.push(chick);
    bus.emit('thrown', { id: chick.id });
  };

  const end = () => {
    phase = 'ended';
    chicks = [];
    warnMs = hairPx = 0;
    warned = false;
    const coins = Math.round((rules.reward * pieces) / total);
    result = { completed: pieces === total, pieces, total, eaten, coins, leftMs };
    bus.emit('bossEnded', result);
  };

  const lose = (reason: 'hunger' | 'failure') => {
    if (pieces === 0) return;
    pieces--;
    eaten++;
    bus.emit('pieceEaten', { pieces, reason });
  };

  const startFinale = () => {
    phase = 'finale';
    chicks = [];
    warnMs = hairPx = 0;
    warned = false;
    runner = { x: finale.startX, state: 'leap', hits: 0, ms: 0 };
    bus.emit('finaleStarted', undefined);
  };

  const land = (chick: Chick) => {
    const { toX } = chick;
    const inside = Math.abs(toX - bucketX) <= rules.catchReach;
    if (inside && hairPx > 0) bus.emit('bounced', { toX });
    else if (inside) {
      bus.emit('caught', { toX });
      if (++morsels >= pace().perPiece) {
        morsels = 0;
        pieces++;
        bus.emit('pieceAdded', { pieces });
        if (pieces === total) startFinale();
        else if (phase === 'learn' && pieces >= rules.learnPieces) {
          phase = 'twist';
          panMs = rules.twist.gapMs / speed;
          laughMs = rules.laugh.firstMs;
        }
      }
    } else {
      panMs += rules.dropPauseMs / speed;
      bus.emit('dropped', { toX });
    }
  };

  const laugh = () => {
    const moved: number[] = [];
    for (const chick of chicks) {
      const p = chick.ageMs / chick.flightMs;
      if (p >= rules.steadyFrom) continue;
      const x = chick.fromX + (chick.toX - chick.fromX) * p;
      const toX = spotFrom(chick.toX);
      // Se cambia de dónde «venía» para que ahora mismo siga en el mismo sitio.
      chick.fromX = (x - toX * p) / (1 - p);
      chick.toX = lastX = toX;
      moved.push(chick.id);
    }
    hairPx = rules.sweepPx;
    spoilMs = rules.spoilMs;
    targetX = bucketX;
    laughMs = rules.laugh.everyMs;
    bus.emit('laughed', { moved });
  };

  const moveBucket = (ms: number) => {
    if (hairPx > 0) return;
    const step = rules.bucketSpeed * ms;
    bucketX += clamp(targetX - bucketX, -step, step);
  };

  /** Hasta el siguiente suceso de las fases 1 y 2. */
  const playStep = (restMs: number) => {
    const panRuns = phase === 'twist' || chicks.length === 0;
    const laughRuns = phase === 'twist' && hairPx === 0;
    const ms = Math.max(
      0,
      Math.min(
        restMs,
        leftMs,
        panRuns ? panMs : Infinity,
        laughRuns ? (warned ? warnMs : laughMs) : Infinity,
        hairPx > 0 ? spoilMs : Infinity,
        ...chicks.map((chick) => chick.flightMs - chick.ageMs),
      ),
    );
    leftMs -= ms;
    moveBucket(ms);
    for (const chick of chicks) chick.ageMs += ms;
    if (panRuns) panMs -= ms;
    if (laughRuns) {
      if (warned) warnMs -= ms;
      else laughMs -= ms;
    }
    if (hairPx > 0) spoilMs -= ms;

    // En un empate manda el reloj.
    if (leftMs <= EPSILON) {
      leftMs = 0;
      end();
      return ms;
    }
    const landed = chicks.filter((chick) => chick.flightMs - chick.ageMs <= EPSILON);
    chicks = chicks.filter((chick) => !landed.includes(chick));
    for (const chick of landed) if (phase === 'learn' || phase === 'twist') land(chick);
    if (phase !== 'learn' && phase !== 'twist') return ms;

    if (hairPx > 0 && spoilMs <= EPSILON) {
      spoilMs = rules.spoilMs;
      bus.emit('spoiled', undefined);
      lose('hunger');
    }
    if (laughRuns && hairPx === 0) {
      if (warned) {
        if (warnMs <= EPSILON) {
          warned = false;
          warnMs = 0;
          laugh();
        }
      } else if (laughMs <= EPSILON) {
        warned = true;
        warnMs = rules.laugh.warnMs / speed;
        laughMs = 0;
        bus.emit('laughWarn', undefined);
      }
    }
    if (panMs <= EPSILON && (phase === 'twist' || chicks.length === 0)) {
      panMs = pace().gapMs / speed;
      throwOne();
    }
    return ms;
  };

  const phaseMs = (state: Runner['state']) =>
    (state === 'leap' ? finale.leapMs : finale.squirmMs) / speed;

  const runStep = (restMs: number) => {
    const it = runner!;
    const rate =
      it.state === 'run'
        ? (finale.runSpeed[Math.min(it.hits, finale.runSpeed.length - 1)]! * speed) / 1000
        : it.state === 'squirm'
          ? finale.jumpPx / phaseMs('squirm')
          : 0;
    const untilEdge = rate > 0 ? (finale.edgeX - it.x) / rate : Infinity;
    const untilNext = it.state === 'run' ? Infinity : phaseMs(it.state) - it.ms;
    const ms = Math.max(0, Math.min(restMs, untilEdge, untilNext));
    it.x += rate * ms;
    it.ms += ms;
    missMs = Math.max(0, missMs - ms);
    moveBucket(ms);
    if (it.x >= finale.edgeX - EPSILON) {
      it.state = 'gone';
      bus.emit('fled', undefined);
      lose('failure');
      end();
    } else if (it.state !== 'run' && it.ms >= phaseMs(it.state) - EPSILON) {
      it.state = 'run';
      it.ms = 0;
    }
    return ms;
  };

  return {
    get phase() {
      return phase;
    },
    get pieces() {
      return pieces;
    },
    total,
    get leftMs() {
      return leftMs;
    },
    get result() {
      return result;
    },
    get bucketX() {
      return bucketX;
    },
    get flying() {
      return chicks.map(({ id, fromX, toX, flightMs, ageMs }) => ({
        id,
        x: fromX + (toX - fromX) * (ageMs / flightMs),
        toX,
        progress: ageMs / flightMs,
        landsInMs: flightMs - ageMs,
      }));
    },
    get morsels() {
      return morsels;
    },
    get perPiece() {
      return pace().perPiece;
    },
    get hairy() {
      return hairPx > 0;
    },
    get hair() {
      return hairPx / rules.sweepPx;
    },
    get freshness() {
      return hairPx > 0 ? spoilMs / rules.spoilMs : 1;
    },
    get warning() {
      return warned ? 1 - warnMs / (rules.laugh.warnMs / speed) : null;
    },
    get runner() {
      if (!runner) return null;
      const { x, state, hits, ms } = runner;
      const progress = state === 'leap' || state === 'squirm' ? ms / phaseMs(state) : 1;
      return { x, state, hits, progress };
    },
    advance(dtMs) {
      if (!Number.isFinite(dtMs) || dtMs <= 0) return;
      // De suceso en suceso: un salto grande da lo mismo que muchos fotogramas.
      for (let restMs = dtMs; restMs > EPSILON && phase !== 'ended';) {
        restMs -= phase === 'finale' ? runStep(restMs) : playStep(restMs);
      }
    },
    moveTo(x) {
      if (phase === 'ended' || hairPx > 0 || !Number.isFinite(x)) return;
      targetX =
        phase === 'finale' ? clamp(x, finale.minX, finale.maxX) : clamp(x, rules.minX, rules.maxX);
    },
    sweep(px) {
      if (hairPx === 0 || !(px > 0)) return;
      hairPx = Math.max(0, hairPx - px);
      if (hairPx < EPSILON) {
        hairPx = 0;
        // Donde se ha quedado: no sale corriendo hasta que se mueva el dedo.
        targetX = bucketX;
        bus.emit('cleaned', undefined);
      }
    },
    slam(x) {
      if (phase !== 'finale' || runner?.state !== 'run' || missMs > 0) return false;
      bucketX = targetX = clamp(x, finale.minX, finale.maxX);
      if (Math.abs(bucketX - runner.x) > finale.reach) {
        missMs = finale.missMs;
        bus.emit('missed', { x: bucketX });
        return false;
      }
      runner.hits++;
      runner.ms = 0;
      if (runner.hits < finale.hits) {
        runner.state = 'squirm';
        bus.emit('slipped', { x: runner.x, hits: runner.hits });
      } else {
        runner.state = 'pinned';
        bus.emit('pinned', { x: runner.x });
        end();
      }
      return true;
    },
  };
}

/** De dónde saltan: la sartén. */
export const PAN_X = 392;
