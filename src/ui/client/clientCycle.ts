import { createPatience, type MoodState } from '../../core/patience';

export type ClientPhase = 'waiting' | 'leaving' | 'gone' | 'arriving';

/** El cliente de prueba: espera, se hunde tras el mostrador al agotarse y vuelve. */
export interface ClientCycle {
  readonly phase: ClientPhase;
  readonly mood: MoodState;
  readonly ratio: number;
  /** Cuánto se ha hundido: 0 a la vista, 1 tapado del todo. */
  readonly drop: number;
  /** Balanceo de marioneta, en píxeles de juego. */
  readonly swayX: number;
  advance(dtMs: number): void;
}

/** Posturas clave, repartidas por igual en cada fase: como una marioneta a la que le aflojan los hilos. */
const POSES = {
  leaving: {
    durationMs: 900,
    drop: [0, 0, 0.05, 0.03, 0.14, 0.12, 0.3, 0.28, 0.55, 0.8, 1],
    sway: [-2, 2, -2, 2, -1, 1, -1, 1, 0, 0, 0],
  },
  gone: { durationMs: 600, drop: [1], sway: [0] },
  arriving: {
    durationMs: 700,
    drop: [1, 0.72, 0.46, 0.25, 0.1, 0, 0.05, 0],
    sway: [0, 1, -1, 1, -1, 1, 0, 0],
  },
};

const NEXT = { leaving: 'gone', gone: 'arriving', arriving: 'waiting' } as const;

export function createClientCycle(patienceMs: number): ClientCycle {
  let patience = createPatience({ durationMs: patienceMs });
  let phase: ClientPhase = 'waiting';
  let elapsedMs = 0;

  const pose = (key: 'drop' | 'sway') => {
    if (phase === 'waiting') return 0;
    const { durationMs, [key]: frames } = POSES[phase];
    // Se pasa de una postura a la siguiente sin saltos.
    const at = (elapsedMs / durationMs) * (frames.length - 1);
    const from = frames[Math.floor(at)]!;
    const to = frames[Math.floor(at) + 1] ?? from;
    return from + (to - from) * (at % 1);
  };

  const enter = (next: ClientPhase) => {
    phase = next;
    elapsedMs = 0;
    // Vuelve como nuevo: la cara ya es tranquila mientras sube.
    if (next === 'arriving') patience = createPatience({ durationMs: patienceMs });
  };

  /** Avanza dentro de la fase actual y devuelve el tiempo sobrante. */
  const step = (dtMs: number) => {
    if (phase === 'waiting') {
      const remainingMs = patience.ratio * patienceMs;
      patience.advance(dtMs);
      if (!patience.depleted) return 0;
      enter('leaving');
      return dtMs - remainingMs;
    }
    const remainingMs = POSES[phase].durationMs - elapsedMs;
    if (dtMs < remainingMs) {
      elapsedMs += dtMs;
      return 0;
    }
    enter(NEXT[phase]);
    return dtMs - remainingMs;
  };

  return {
    get phase() {
      return phase;
    },
    get mood() {
      return patience.state;
    },
    get ratio() {
      return patience.ratio;
    },
    get drop() {
      return pose('drop');
    },
    get swayX() {
      return pose('sway');
    },
    advance(dtMs) {
      if (!Number.isFinite(dtMs) || dtMs <= 0) return;
      // El tiempo que sobra de una fase se gasta en la siguiente: un salto grande no pierde nada.
      let leftMs = dtMs;
      while (leftMs > 0) leftMs = step(leftMs);
    },
  };
}
