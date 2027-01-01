import type { StepLauncher, StepRequest } from '../shop/orderRunner';

/** La Fuerza en pantalla: cómo hace un pedido sola y cómo llega el sello. Solo tiempos; lo dibuja `ForceView.ts`. */

/** El pedido, en milisegundos: sale la mano, lo levanta, lo amasa a golpes, queda hecho y vuela al cliente. */
export const COOK = {
  lifts: 250,
  kneads: [750, 1_150, 1_550],
  done: 1_950,
  flies: 2_250,
  served: 2_800,
};
/** El sello: la olla tiembla, sale de ella, se luce y se guarda en la columna. */
export const AWARD = { rises: 700, shines: 1_300, flies: 3_300, ends: 4_000 };

const ease = (value: number, from: number, to: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

export interface CookFrame {
  /** Cuánto ha salido la mano y cuánto ha subido el pedido, de 0 a 1. */
  hand: number;
  lift: number;
  /** El último golpe, de 1 a 0, y si fue a lo ancho o a lo alto. */
  punch: number;
  wide: boolean;
  done: boolean;
  /** El salto que da al quedar hecho, de 1 a 0. */
  pop: number;
  /** Cuánto lleva de camino al cliente, de 0 a 1. */
  flight: number;
}
export function cookFrame(ms: number): CookFrame {
  const hits = COOK.kneads.filter((at) => ms >= at);
  const last = hits.at(-1);
  const done = ms >= COOK.done;
  return {
    hand: ease(ms, 0, COOK.lifts + 150) * (1 - ease(ms, COOK.flies, COOK.served)),
    lift: ease(ms, COOK.lifts, COOK.lifts + 450),
    punch: last === undefined || done ? 0 : Math.exp(-(ms - last) / 130),
    wide: hits.length % 2 === 1,
    done,
    pop: done ? Math.exp(-(ms - COOK.done) / 120) : 0,
    flight: ease(ms, COOK.flies, COOK.served),
  };
}

export interface ForceLauncher extends StepLauncher {
  /** Lo que lleva con el pedido que está haciendo ella, o `null`. */
  readonly cookingMs: number | null;
  tick(dtMs: number): void;
}
/** Quien abre los microjuegos, salvo si el pedido lo hace la Fuerza: entonces no se abre nada y sale bien. */
export function createForceLauncher(
  hands: StepLauncher,
  forced: () => number | null,
): ForceLauncher {
  let cooking: { request: StepRequest; ms: number } | undefined;
  return {
    get busy() {
      return cooking !== undefined || hands.busy;
    },
    get cookingMs() {
      return cooking?.ms ?? null;
    },
    launch(request) {
      if (request.attempt.customerId !== forced()) return hands.launch(request);
      // Lo hace entero de una vez: los demás pasos se dan por hechos.
      cooking = { request, ms: request.kind === 'first' ? 0 : COOK.served };
    },
    tick(dtMs) {
      if (!cooking) return;
      cooking.ms += dtMs;
      if (cooking.ms < COOK.served) return;
      const { request } = cooking;
      cooking = undefined;
      request.settle(true);
    },
    abort() {
      cooking = undefined;
      hands.abort();
    },
  };
}
