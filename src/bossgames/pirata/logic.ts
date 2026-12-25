/**
 * «Señales de humo», el juego del pirata (GDD §6.3): él echa el humo y el jugador lo moldea repasando una
 * silueta de puntos, para pedir chocolate a un barco lejano. No sabe de Phaser: recibe por dónde ha pasado
 * el dedo, en píxeles de juego.
 */
import type { BossEvents, BossFight, BossResult } from '../../core/boss';
import type { EventBus } from '../../core/events';
import { pick, randomInt, type Rng } from '../../core/rng';
import type { Point } from '../../ui/coords';
import {
  AREA,
  FINALE_SHAPE,
  LEARN_SHAPES,
  placeShape,
  TWIST_SHAPES,
  type Shape,
  type ShapeName,
} from './shapes';

/** Todos los números del juego. Los tiempos de la manía y del final se dividen entre la velocidad. */
export const SMOKE = {
  durationMs: 45_000,
  /** Partes del pedido, cuántas se ganan en la fase 1 y monedas por el pedido entero. */
  total: 7,
  learnPieces: 3,
  reward: 80,
  /** A cuánto de un punto vale el dedo; en el final, más, que es a lo grande. */
  reach: 34,
  finaleReach: 44,
  /** Cuántos puntos por delante se pueden coger de una vez: perdona cortar una esquina. */
  skip: 4,
  /** Lo que se ve la señal terminada antes de la siguiente. */
  restMs: 750,
  /**
   * El viento, en la fase 2: tras `windAfterMs` con la misma señal avisa `windWarnMs` y sopla `windBlowMs`,
   * quitando un punto cada `windDotMs`.
   */
  windAfterMs: 5_000,
  windWarnMs: 900,
  windBlowMs: 1_800,
  windDotMs: 220,
  /**
   * La tos, en la fase 2: la primera a los `coughFirstMs` y luego cada `coughEveryMs`. Avisa `coughWarnMs`,
   * echa `blots` borrones y da `spoilMs` para limpiarlos.
   */
  coughFirstMs: 1_800,
  coughEveryMs: 5_500,
  coughWarnMs: 900,
  blots: 2,
  blotRadius: 36,
  spoilMs: 3_000,
  /** Lo que hay que frotar dentro de un borrón, en píxeles. */
  rubPx: 130,
  /** El tamaño de las siluetas cortas que reponen un trozo perdido. */
  shortScale: 0.75,
  /** El final: lo que se ve la respuesta del otro barco y lo que hay para devolverla. */
  replyMs: 1_300,
  finaleMs: 6_000,
} as const;

export type SmokeRules = { [K in keyof typeof SMOKE]: number };

export interface Signal extends Shape {
  readonly id: number;
  /** Puntos repasados desde el principio y desde el final: vale empezar por cualquier lado. */
  readonly head: number;
  readonly tail: number;
}

export interface Blot extends Point {
  readonly id: number;
  /** Lo que queda por limpiar, de 1 a 0. */
  readonly dirt: number;
}

export interface SmokeEvents {
  signalSent: { signal: Signal };
  coughWarn: undefined;
  coughed: undefined;
  cleared: { at: Point };
  /** Un borrón sin limpiar: cuesta un trozo. */
  spoiled: undefined;
  windWarn: undefined;
  windBlew: undefined;
  finaleStarted: undefined;
  /** La grosería no ha salido a tiempo. */
  drowned: undefined;
}

export interface Smoke extends BossFight {
  readonly phase: 'learn' | 'twist' | 'finale' | 'ended';
  /** `rest`: la señal acaba de salir. `reply`: contesta el otro barco y aún no se puede tocar. */
  readonly step: 'draw' | 'rest' | 'reply';
  /** Lo que se está repasando (o se acaba de repasar). */
  readonly signal: Signal | null;
  readonly blots: readonly Blot[];
  /** El aviso de la tos, de 0 a 1. */
  readonly coughWarning: number | null;
  /** Lo que queda antes de que un borrón cueste un trozo, de 1 a 0. */
  readonly freshness: number;
  readonly wind: { readonly blowing: boolean } | null;
  /** Lo que queda para devolver la grosería, de 1 a 0. */
  readonly finale: number | null;
  /** El dedo ha ido de `from` a `to` (apoyarlo es un movimiento sin recorrido): frota o repasa. */
  drag(from: Point, to: Point): void;
}

/** Lo que dista un punto de un segmento. */
function distance(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = dx * dx + dy * dy;
  const t = length ? Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.y - a.y) * dy) / length)) : 0;
  return Math.hypot(a.x + dx * t - p.x, a.y + dy * t - p.y);
}

/** Una bolsa: no repite nada hasta que ha salido todo. */
function bagOf<T>(rng: Rng, items: readonly T[]): () => T {
  let bag: T[] = [];
  return () => {
    if (bag.length === 0) bag = [...items];
    const item = pick(rng, bag);
    bag.splice(bag.indexOf(item), 1);
    return item;
  };
}

interface Stain {
  id: number;
  x: number;
  y: number;
  rubbed: number;
}

export function createSmoke({
  bus,
  rng,
  rules = SMOKE,
  speed = 1,
}: {
  bus: EventBus<BossEvents & SmokeEvents>;
  rng: Rng;
  rules?: SmokeRules;
  speed?: number;
}): Smoke {
  const { total } = rules;
  const time = (ms: number) => ms / speed;
  const nextLearn = bagOf<ShapeName>(rng, LEARN_SHAPES);
  const nextTwist = bagOf<ShapeName>(rng, TWIST_SHAPES);

  let phase: Smoke['phase'] = 'learn';
  let step: Smoke['step'] = 'draw';
  let pieces = 0;
  let eaten = 0;
  let leftMs: number = rules.durationMs;
  let result: BossResult | null = null;

  let shape: Shape;
  let id = 0;
  let head = 0;
  let tail = 0;
  /** El extremo por el que se ha avanzado lo último: por ahí deshace el viento. */
  let lastEnd: 'head' | 'tail' = 'head';
  /** Lo que queda del descanso, de la respuesta o del final. */
  let stepMs = 0;

  let blots: Stain[] = [];
  let spoilMs = 0;
  let coughInMs = time(rules.coughFirstMs);
  let warnMs: number | null = null;
  let windStage: 'calm' | 'warn' | 'blow' = 'calm';
  let windMs = 0;
  let windDotMs = 0;
  /** Trozos perdidos sin reponer: se recuperan con siluetas cortas, que un fallo no hunda la pelea. */
  let owed = 0;
  let nextBlot = 1;

  const signal = (): Signal => ({ ...shape, id, head, tail });

  const calm = () => {
    windStage = 'calm';
    windMs = time(rules.windAfterMs);
  };

  const start = (name: ShapeName, size = 1) => {
    shape = placeShape(name, rng, size);
    id++;
    head = tail = 0;
    lastEnd = 'head';
    calm();
  };

  const end = () => {
    phase = 'ended';
    blots = [];
    warnMs = null;
    windStage = 'calm';
    const coins = Math.round((rules.reward * pieces) / total);
    result = { completed: pieces === total, pieces, total, eaten, coins, leftMs };
    bus.emit('bossEnded', result);
  };

  const lose = (reason: 'hunger' | 'failure') => {
    if (pieces === 0) return;
    pieces--;
    eaten++;
    owed++;
    bus.emit('pieceEaten', { pieces, reason });
  };

  /** La silueta está entera. */
  const send = () => {
    bus.emit('signalSent', { signal: signal() });
    if (phase === 'finale') return end();
    step = 'rest';
    stepMs = rules.restMs;
    pieces++;
    bus.emit('pieceAdded', { pieces });
    if (pieces === total) {
      phase = 'finale';
      blots = [];
      warnMs = null;
      windStage = 'calm';
      bus.emit('finaleStarted', undefined);
    } else if (pieces >= rules.learnPieces) phase = 'twist';
  };

  /** Se acaba la espera del descanso, de la respuesta o del final. */
  const nextStep = () => {
    if (step === 'rest' && phase === 'finale') {
      start(FINALE_SHAPE);
      step = 'reply';
      stepMs = time(rules.replyMs);
    } else if (step === 'rest') {
      step = 'draw';
      const short = phase === 'learn' || owed > 0;
      if (owed > 0) owed--;
      if (short && phase !== 'learn') start(nextLearn(), rules.shortScale);
      else start(short ? nextLearn() : nextTwist());
    } else if (step === 'reply') {
      step = 'draw';
      stepMs = time(rules.finaleMs);
    } else {
      bus.emit('drowned', undefined);
      lose('failure');
      end();
    }
  };

  const covered = (i: number) => i < head || i >= shape.dots.length - tail;
  const blotted = (p: Point) =>
    blots.some((blot) => Math.hypot(blot.x - p.x, blot.y - p.y) <= rules.blotRadius);

  const cough = () => {
    // Sobre lo que aún falta por repasar, separados entre sí.
    const free = shape.dots.filter((_, i) => !covered(i));
    const spots = free.length > 0 ? free : [...shape.dots];
    for (let i = 0; i < rules.blots; i++) {
      const far = spots.filter((p) =>
        blots.every((blot) => Math.hypot(blot.x - p.x, blot.y - p.y) > rules.blotRadius * 2),
      );
      // Sin sitio para otro, cae al lado.
      const at = far.length
        ? far[randomInt(rng, 0, far.length - 1)]!
        : { x: AREA.x + randomInt(rng, 60, AREA.width - 60), y: AREA.y + 60 };
      blots.push({ id: nextBlot++, x: at.x, y: at.y, rubbed: 0 });
    }
    spoilMs = time(rules.spoilMs);
    bus.emit('coughed', undefined);
  };

  /** La tos y el viento solo cuentan mientras se dibuja en la fase 2. */
  const hazards = () => phase === 'twist' && step === 'draw';

  const windElapsed = () => {
    if (windStage === 'calm') {
      windStage = 'warn';
      windMs = time(rules.windWarnMs);
      bus.emit('windWarn', undefined);
    } else if (windStage === 'warn') {
      windStage = 'blow';
      windMs = time(rules.windBlowMs);
      windDotMs = time(rules.windDotMs);
      bus.emit('windBlew', undefined);
    } else calm();
  };

  const coughElapsed = () => {
    if (warnMs !== null) {
      warnMs = null;
      cough();
      coughInMs = time(rules.coughEveryMs);
    } else {
      warnMs = time(rules.coughWarnMs);
      bus.emit('coughWarn', undefined);
    }
  };

  const erode = () => {
    const end =
      (lastEnd === 'head' ? head : tail) > 0 ? lastEnd : lastEnd === 'head' ? 'tail' : 'head';
    if (end === 'head' && head > 0) head--;
    else if (end === 'tail' && tail > 0) tail--;
  };

  /** El siguiente suceso, en ms: nunca se salta ninguno. */
  const nextIn = () => {
    const waits = [];
    if (step !== 'draw' || phase === 'finale') waits.push(stepMs);
    if (hazards()) {
      waits.push(windMs);
      if (windStage === 'blow') waits.push(windDotMs);
      if (blots.length > 0) waits.push(spoilMs);
      else waits.push(warnMs ?? coughInMs);
    }
    return Math.min(Infinity, ...waits);
  };

  const pass = (ms: number) => {
    if (step !== 'draw' || phase === 'finale') {
      stepMs -= ms;
      if (stepMs <= 0) nextStep();
      return;
    }
    if (!hazards()) return;
    windMs -= ms;
    if (windStage === 'blow') {
      windDotMs -= ms;
      if (windDotMs <= 0) {
        windDotMs = time(rules.windDotMs);
        erode();
      }
    }
    if (windMs <= 0) windElapsed();
    if (blots.length > 0) {
      spoilMs -= ms;
      if (spoilMs > 0) return;
      blots = [];
      bus.emit('spoiled', undefined);
      lose('hunger');
    } else if (warnMs !== null) {
      warnMs -= ms;
      if (warnMs <= 0) coughElapsed();
    } else {
      coughInMs -= ms;
      if (coughInMs <= 0) coughElapsed();
    }
  };

  start(nextLearn());

  return {
    get phase() {
      return phase;
    },
    get step() {
      return step;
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
    get signal() {
      return signal();
    },
    get blots() {
      return blots.map(({ id, x, y, rubbed }) => ({ id, x, y, dirt: 1 - rubbed / rules.rubPx }));
    },
    get coughWarning() {
      return warnMs === null ? null : 1 - warnMs / time(rules.coughWarnMs);
    },
    get freshness() {
      return blots.length > 0 ? spoilMs / time(rules.spoilMs) : 1;
    },
    get wind() {
      return windStage === 'calm' ? null : { blowing: windStage === 'blow' };
    },
    get finale() {
      return phase === 'finale' && step === 'draw' ? stepMs / time(rules.finaleMs) : null;
    },
    advance(dtMs) {
      if (!Number.isFinite(dtMs) || dtMs <= 0) return;
      // De suceso en suceso: un salto grande da lo mismo que muchos fotogramas.
      for (let restMs = dtMs; restMs > 1e-6 && phase !== 'ended';) {
        const clocked = phase !== 'finale';
        const ms = Math.min(restMs, nextIn(), clocked ? leftMs : Infinity);
        restMs -= ms;
        if (clocked) leftMs -= ms;
        // En un empate manda el reloj.
        if (clocked && leftMs <= 1e-6) {
          leftMs = 0;
          end();
        } else pass(ms);
      }
    },
    drag(from, to) {
      if (phase === 'ended' || step !== 'draw') return;
      const length = Math.hypot(to.x - from.x, to.y - from.y);
      const stain = blots.find((blot) => distance(blot, from, to) <= rules.blotRadius + 8);
      if (stain) {
        stain.rubbed += length;
        if (stain.rubbed >= rules.rubPx) {
          blots = blots.filter((blot) => blot !== stain);
          bus.emit('cleared', { at: { x: stain.x, y: stain.y } });
        }
      }
      const reach = phase === 'finale' ? rules.finaleReach : rules.reach;
      const count = shape.dots.length;
      /** Cuántos puntos gana ese extremo: el más lejano que pise de los que vienen, sin pasar borrones. */
      const gain = (done: number, at: (i: number) => Point) => {
        let won = 0;
        for (let i = 0; i <= rules.skip && head + tail + i < count; i++) {
          const dot = at(done + i);
          if (blotted(dot)) break;
          if (distance(dot, from, to) <= reach) won = i + 1;
        }
        return won;
      };
      for (let moved = true; moved && head + tail < count;) {
        moved = false;
        const ahead = gain(head, (i) => shape.dots[i]!);
        if (ahead > 0) {
          head += ahead;
          lastEnd = 'head';
          moved = true;
          continue;
        }
        const behind = gain(tail, (i) => shape.dots[count - 1 - i]!);
        if (behind > 0) {
          tail += behind;
          lastEnd = 'tail';
          moved = true;
        }
      }
      if (head + tail >= count) send();
    },
  };
}
