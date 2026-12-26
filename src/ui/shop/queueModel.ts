import { GAME_WIDTH, MAX_GAME_WIDTH } from '../../config';
import type { ClientTypeId } from '../../core/clients';
import type { MoodState } from '../../core/patience';
import { CLIENT_SPRITE } from '../client/clientArt';
import { SLOT_X } from './queueLayout';

/**
 * Cómo se mueven los clientes: entran por la derecha, avanzan en la cola y se van. Solo posiciones,
 * sin Phaser. Nunca suben: su base asomaría por encima del mostrador.
 */

export type LeaveReason = 'served' | 'lost';

export interface Actor {
  readonly id: number;
  readonly type: ClientTypeId;
  readonly mood: MoodState;
  /** Centro del sprite. */
  readonly x: number;
  /** Cuánto se ha hundido, de 0 a 1. */
  readonly drop: number;
  readonly swayX: number;
  readonly leaving: LeaveReason | null;
}

export interface QueuedCustomer {
  id: number;
  type: ClientTypeId;
  mood: MoodState;
}

export interface QueueModel {
  /** Todos los que se ven, incluidos los que se están yendo. */
  readonly actors: readonly Actor[];
  /** La cola del core en este instante; el orden es el de los huecos. */
  sync(customers: readonly QueuedCustomer[]): void;
  leave(id: number, reason: LeaveReason): void;
  /** Menea la cabeza: ahora no puede pasar. */
  refuse(id: number): void;
  /** true si ya está quieto en su hueco. */
  hasArrived(id: number): boolean;
  advance(dtMs: number): void;
}

/** Fuera de la pantalla, incluso con las extensiones laterales. */
const EDGE = (MAX_GAME_WIDTH - GAME_WIDTH) / 2 + CLIENT_SPRITE.width;
const ENTER_X = GAME_WIDTH + EDGE;
const EXIT_X = -EDGE;
/** Píxeles de juego por milisegundo. */
const WALK_SPEED = 0.7;
/** Lo que el servido se queda saltando con su cara contenta, y cuánto le deja la cola antes de avanzar. */
const HOP_MS = 550;
const HOPS = 3;
const YIELD_MS = 250;
const REFUSE_MS = 400;
/** Posturas al perder la paciencia: como una marioneta a la que le aflojan los hilos. */
const SINK = {
  durationMs: 900,
  drop: [0, 0, 0.05, 0.03, 0.14, 0.12, 0.3, 0.28, 0.55, 0.8, 1],
  sway: [-2, 2, -2, 2, -1, 1, -1, 1, 0, 0, 0],
};

type State = { -readonly [K in keyof Actor]: Actor[K] } & {
  slot: number;
  elapsedMs: number;
  refuseMs: number;
};

/** Valor interpolado entre posturas repartidas por igual. */
function pose(frames: readonly number[], progress: number): number {
  const at = progress * (frames.length - 1);
  const from = frames[Math.floor(at)]!;
  const to = frames[Math.floor(at) + 1] ?? from;
  return from + (to - from) * (at % 1);
}

export function createQueueModel(): QueueModel {
  let actors: State[] = [];
  const find = (id: number) => actors.find((actor) => actor.id === id);

  const wait = (actor: State, dtMs: number) => {
    // El de delante aún está celebrando: se le deja un momento para que se le vea la cara.
    const celebrating = actors.some(
      ({ leaving, elapsedMs }) => leaving === 'served' && elapsedMs < YIELD_MS,
    );
    const target = celebrating ? actor.x : SLOT_X[actor.slot]!;
    const distance = target - actor.x;
    const step = WALK_SPEED * dtMs;
    actor.x = Math.abs(distance) <= step ? target : actor.x + Math.sign(distance) * step;
    const walking = actor.x !== target;
    actor.drop = walking ? Math.abs(Math.sin(actor.elapsedMs / 70)) * 0.05 : 0;
    actor.swayX = walking ? Math.sin(actor.elapsedMs / 140) * 1.5 : 0;
    actor.refuseMs = Math.max(0, actor.refuseMs - dtMs);
    if (actor.refuseMs > 0) actor.swayX = Math.sin(actor.refuseMs / 25) * 5;
  };

  /** Devuelve false cuando ya no queda nada que ver. */
  const step = (actor: State, dtMs: number) => {
    actor.elapsedMs += dtMs;
    if (actor.leaving === 'lost') {
      const progress = actor.elapsedMs / SINK.durationMs;
      if (progress >= 1) return false;
      actor.drop = pose(SINK.drop, progress);
      actor.swayX = pose(SINK.sway, progress);
    } else if (actor.leaving === 'served') {
      // Tres saltitos de alegría (hacia abajo) y se va por la izquierda.
      const hopping = actor.elapsedMs < HOP_MS;
      actor.drop = hopping
        ? Math.abs(Math.sin((actor.elapsedMs / HOP_MS) * HOPS * Math.PI)) * 0.12
        : 0;
      actor.swayX = 0;
      if (!hopping) actor.x -= WALK_SPEED * dtMs;
      return actor.x > EXIT_X;
    } else {
      wait(actor, dtMs);
    }
    return true;
  };

  return {
    get actors() {
      return actors;
    },
    sync(customers) {
      customers.forEach(({ id, type, mood }, slot) => {
        const actor = find(id);
        if (actor) Object.assign(actor, { slot, mood });
        else {
          actors.push({
            id,
            type,
            mood,
            slot,
            x: ENTER_X,
            drop: 0,
            swayX: 0,
            leaving: null,
            elapsedMs: 0,
            refuseMs: 0,
          });
        }
      });
    },
    leave(id, reason) {
      const actor = find(id);
      if (!actor) return;
      actor.leaving = reason;
      actor.mood = reason === 'served' ? 'calm' : 'angry';
      actor.elapsedMs = 0;
    },
    refuse(id) {
      const actor = find(id);
      if (actor) actor.refuseMs = REFUSE_MS;
    },
    hasArrived(id) {
      const actor = find(id);
      return !!actor && !actor.leaving && actor.x === SLOT_X[actor.slot];
    },
    advance(dtMs) {
      if (!Number.isFinite(dtMs) || dtMs <= 0) return;
      actors = actors.filter((actor) => step(actor, dtMs));
    },
  };
}
