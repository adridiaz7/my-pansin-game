import type { EventBus } from '../../core/events';
import type { Attempt, Shop, ShopEvents } from '../../core/shop';

/**
 * El "camarero": une la tienda del core con la pantalla del microjuego. Empieza el pedido cuando se le
 * pide, encadena los pasos de la receta y se asegura de que cada paso lanzado quede resuelto, porque
 * un tique sin resolver dejaría la cola bloqueada. No conoce Phaser.
 */

/** Por qué se lanza el paso: el primero del pedido, el siguiente o repetir el fallado. */
export type StepKind = 'first' | 'next' | 'retry';

/** Cómo queda el pedido tras un resultado. */
export type StepOutcome = 'next' | 'retry' | 'done' | 'lost';

export interface StepRequest {
  attempt: Attempt;
  kind: StepKind;
  /** Da el resultado; se puede llamar más de una vez, pero solo cuenta la primera. */
  settle(success: boolean): StepOutcome | undefined;
}

/** Quien abre y cierra la pantalla del microjuego. */
export interface StepLauncher {
  /** true desde que se le pide un paso hasta que su pantalla se ha cerrado. */
  readonly busy: boolean;
  launch(request: StepRequest): void;
  /** Cierra lo que haya en marcha, sin resultado. */
  abort(): void;
}

export interface OrderRunnerDeps {
  shop: Pick<Shop, 'customers' | 'startStep' | 'choose'>;
  /** Se inyectan aparte: en el día completo serán `day.advance` y `day.resolveStep`. */
  advance(dtMs: number): void;
  resolveStep(attemptId: number, success: boolean): boolean;
  bus: EventBus<ShopEvents>;
  launcher: StepLauncher;
  /** Tras acabar un pedido, cuánto se ignora el toque que empezaría el siguiente. */
  guardMs: number;
}

export interface OrderRunner {
  /** De quién es el pedido en marcha, o `null`. */
  readonly activeCustomerId: number | null;
  /** Empieza el pedido del atendido; `false` si no se puede. */
  start(): boolean;
  /** Pasa a alguien de la cola al mostrador; con un pedido a medias no se puede. */
  choose(customerId: number): boolean;
  /** Pasa tiempo de juego. */
  tick(dtMs: number): void;
  /** Corta en seco el pedido en marcha (por ejemplo, si acaba el día). */
  abort(): void;
}

export function createOrderRunner({
  shop,
  advance,
  resolveStep,
  bus,
  launcher,
  guardMs,
}: OrderRunnerDeps): OrderRunner {
  let order: number | null = null;
  let current: Attempt | null = null;
  let kind: StepKind = 'first';
  let outcome: StepOutcome | undefined;
  let guardLeftMs = 0;

  const endOrder = () => {
    order = null;
    guardLeftMs = guardMs;
  };

  const goOn = () => {
    outcome = 'next';
    kind = 'next';
  };
  bus.on('stepCompleted', goOn);
  // Un imprevisto no se repite: se acierte o no, después viene el paso que tocaba.
  bus.on('incidentSolved', goOn);
  bus.on('incidentFailed', goOn);
  bus.on('stepFailed', () => {
    outcome = 'retry';
    kind = 'retry';
  });
  bus.on('customerServed', ({ customer }) => {
    if (customer.id !== order) return;
    outcome = 'done';
    endOrder();
  });
  bus.on('customerLost', ({ customer, cancelledAttemptId }) => {
    if (customer.id !== order) return;
    outcome = 'lost';
    endOrder();
    if (cancelledAttemptId !== null && current?.id === cancelledAttemptId) {
      current = null;
      launcher.abort();
    }
  });

  const settle = (attemptId: number, success: boolean) => {
    if (current?.id !== attemptId) return undefined;
    current = null;
    outcome = undefined;
    resolveStep(attemptId, success);
    return outcome as StepOutcome | undefined;
  };

  const launchNextStep = () => {
    const attempt = shop.startStep();
    if (!attempt || attempt.customerId !== order) {
      order = null;
      return;
    }
    current = attempt;
    launcher.launch({ attempt, kind, settle: (success) => settle(attempt.id, success) });
  };

  return {
    get activeCustomerId() {
      return order;
    },
    start() {
      const attended = shop.customers[0];
      if (order !== null || guardLeftMs > 0 || !attended) return false;
      order = attended.id;
      kind = 'first';
      return true;
    },
    choose(customerId) {
      return order === null && shop.choose(customerId);
    },
    tick(dtMs) {
      advance(dtMs);
      guardLeftMs = Math.max(0, guardLeftMs - dtMs);
      if (order !== null && !current && !launcher.busy) launchNextStep();
    },
    abort() {
      const pending = current;
      current = null;
      order = null;
      launcher.abort();
      if (pending) resolveStep(pending.id, false);
    },
  };
}
