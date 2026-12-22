import { SHOP } from '../config';
import { createArrivals } from './arrivals';
import { CLIENT_TYPE_IDS, CLIENT_TYPES, type ClientTypeId } from './clients';
import type { EventBus } from './events';
import { createOrder, type Order } from './order';
import { createPatience, type MoodState, type Patience, type PatienceChange } from './patience';
import { PRODUCT_IDS, type ProductId, type RecipeStep } from './recipes';
import type { Rng } from './rng';

/**
 * El mostrador (GDD §4): llegan clientes, hacen cola, se atiende a uno y su pedido avanza paso a
 * paso. El tiempo entra por `advance` y lo que ocurre sale por el bus de eventos.
 */

/** Foto de un cliente de la cola en un instante; `id` es único (un tipo puede venir dos veces). */
export interface Customer {
  readonly id: number;
  readonly type: ClientTypeId;
  readonly product: ProductId;
  readonly stepIndex: number;
  readonly retriesLeft: number;
  readonly patienceRatio: number;
  readonly mood: MoodState;
}

/** El "tique" de un microjuego lanzado: su resultado solo vale mientras siga en juego. */
export interface Attempt {
  readonly id: number;
  readonly customerId: number;
  readonly product: ProductId;
  readonly step: RecipeStep;
}

export interface ShopEvents {
  customerArrived: { customer: Customer };
  customerAttended: { customer: Customer };
  moodChanged: { customerId: number; from: MoodState; to: MoodState };
  stepCompleted: { customer: Customer; nextStep: RecipeStep };
  stepFailed: { customer: Customer; step: RecipeStep };
  customerServed: { customer: Customer; failures: number };
  customerLost: {
    customer: Customer;
    reason: 'patience' | 'retries';
    cancelledAttemptId: number | null;
  };
}

export interface Shop {
  /** [0] es el atendido; el resto, en orden de espera. */
  readonly customers: readonly Customer[];
  /** El paso en juego, si lo hay. */
  readonly attempt: Attempt | null;
  /** Pasa tiempo simulado (lo que devuelve `clock.advance`). */
  advance(dtMs: number): void;
  /** Empieza el paso que toca al atendido; `null` si no hay nadie o ya hay uno en juego. */
  startStep(): Attempt | null;
  /** Anota el resultado; `false` si ese tique ya no vale y se ignora. */
  resolveStep(attemptId: number, success: boolean): boolean;
  /** Pasa a alguien de la cola al mostrador; `false` si no se puede. */
  choose(customerId: number): boolean;
  /** Hora de cierre: no entra nadie más; la cola se puede terminar. */
  closeDoors(): void;
  /**
   * Para la tienda en seco: la cola se queda como está y ya no avanza ni admite pasos ni
   * resultados. Devuelve el tique que estaba en juego, o `null`.
   */
  stop(): number | null;
}

export interface ShopOptions {
  bus: EventBus<ShopEvents>;
  rng: Rng;
  /** Cola elegible: se desbloquea durante la semana (GDD §8.3). */
  canChooseCustomer: boolean;
  clientTypes?: readonly ClientTypeId[];
  products?: readonly ProductId[];
}

/** Un cliente dentro de la tienda, con su estado vivo. */
interface Entry {
  id: number;
  type: ClientTypeId;
  order: Order;
  patience: Patience;
}

export function createShop({
  bus,
  rng,
  canChooseCustomer,
  clientTypes = CLIENT_TYPE_IDS,
  products = PRODUCT_IDS,
}: ShopOptions): Shop {
  const arrivals = createArrivals({ rng, clientTypes, products });
  const queue: Entry[] = [];
  /** Lo que falta para que llegue el siguiente; a 0 y con la cola llena, espera fuera. */
  let waitMs = SHOP.firstArrivalMs;
  let closed = false;
  let stopped = false;
  let attempt: Attempt | null = null;
  let nextCustomerId = 1;
  let nextAttemptId = 1;

  // Los avisos se apartan y se emiten al terminar cada operación, con el estado ya al día.
  const outbox: (() => void)[] = [];
  let flushing = false;

  const post = <K extends keyof ShopEvents>(name: K, data: ShopEvents[K]) => {
    outbox.push(() => bus.emit(name, data));
  };

  const flush = () => {
    // Si un suscriptor actúa sobre la tienda, sus avisos se ponen a la cola y salen en orden.
    if (flushing) return;
    flushing = true;
    try {
      for (let send = outbox.shift(); send; send = outbox.shift()) send();
    } finally {
      flushing = false;
    }
  };

  const snapshot = ({ id, type, order, patience }: Entry): Customer => ({
    id,
    type,
    product: order.product,
    stepIndex: order.stepIndex,
    retriesLeft: order.retriesLeft,
    patienceRatio: patience.ratio,
    mood: patience.state,
  });

  /** Hace entrar al que toca, si ha llegado su hora y hay hueco. */
  const admit = () => {
    if (closed || waitMs > 0 || queue.length >= SHOP.queueSize) return;
    const { type, product } = arrivals.next(queue.map((entry) => entry.type));
    const entry: Entry = {
      id: nextCustomerId++,
      type,
      order: createOrder(product),
      patience: createPatience({ durationMs: CLIENT_TYPES[type].patienceMs }),
    };
    queue.push(entry);
    waitMs = arrivals.nextDelayMs();
    post('customerArrived', { customer: snapshot(entry) });
    if (queue.length === 1) post('customerAttended', { customer: snapshot(entry) });
  };

  const notifyMoods = (entry: Entry, changes: readonly PatienceChange[]) => {
    for (const change of changes) {
      if (change.type !== 'state') continue;
      post('moodChanged', { customerId: entry.id, from: change.from, to: change.to });
    }
  };

  /** Saca a un cliente de la tienda y, si era el atendido, llama al siguiente. */
  const remove = (entry: Entry) => {
    const index = queue.indexOf(entry);
    queue.splice(index, 1);
    const next = queue[0];
    if (index === 0 && next) post('customerAttended', { customer: snapshot(next) });
  };

  const serve = (entry: Entry) => {
    post('customerServed', { customer: snapshot(entry), failures: entry.order.failures });
    remove(entry);
  };

  const lose = (
    entry: Entry,
    reason: 'patience' | 'retries',
    cancelledAttemptId: number | null,
  ) => {
    post('customerLost', { customer: snapshot(entry), reason, cancelledAttemptId });
    remove(entry);
  };

  const succeed = (entry: Entry) => {
    if (entry.order.succeed() === 'done') serve(entry);
    else post('stepCompleted', { customer: snapshot(entry), nextStep: entry.order.step });
  };

  const fail = (entry: Entry, step: RecipeStep) => {
    const outcome = entry.order.fail();
    notifyMoods(entry, entry.patience.penalize(SHOP.failurePenalty));
    post('stepFailed', { customer: snapshot(entry), step });
    if (outcome === 'exhausted') lose(entry, 'retries', null);
    else if (entry.patience.depleted) lose(entry, 'patience', null);
  };

  /** Lo que falta para el próximo suceso: una llegada o una paciencia agotada. */
  const untilNextEvent = () => {
    const arrival = !closed && waitMs > 0 ? waitMs : Infinity;
    return Math.min(arrival, ...queue.map((entry) => entry.patience.remainingMs));
  };

  /** Pasa tiempo sin saltarse ningún suceso; en un empate, primero salen y luego entran. */
  const elapse = (ms: number) => {
    for (const entry of queue) notifyMoods(entry, entry.patience.advance(ms));
    waitMs = Math.max(0, waitMs - ms);

    for (const entry of queue.filter((candidate) => candidate.patience.depleted)) {
      let cancelledAttemptId: number | null = null;
      if (attempt?.customerId === entry.id) {
        cancelledAttemptId = attempt.id;
        attempt = null;
      }
      lose(entry, 'patience', cancelledAttemptId);
    }
    admit();
  };

  return {
    get customers() {
      return queue.map(snapshot);
    },
    get attempt() {
      return attempt;
    },
    advance(dtMs) {
      if (stopped || !Number.isFinite(dtMs) || dtMs <= 0) return;
      // Un salto grande se recorre de suceso en suceso: da lo mismo que muchos fotogramas.
      let leftMs = dtMs;
      while (leftMs > 0) {
        const stepMs = Math.min(leftMs, untilNextEvent());
        elapse(stepMs);
        leftMs -= stepMs;
      }
      flush();
    },
    startStep() {
      const attended = queue[0];
      if (stopped || !attended || attempt) return null;
      const { product, step } = attended.order;
      attempt = { id: nextAttemptId++, customerId: attended.id, product, step };
      return attempt;
    },
    resolveStep(attemptId, success) {
      const entry = queue.find((candidate) => candidate.id === attempt?.customerId);
      if (!attempt || attempt.id !== attemptId || !entry) return false;
      const { step } = attempt;
      attempt = null;
      if (success) succeed(entry);
      else fail(entry, step);
      admit();
      flush();
      return true;
    },
    choose(customerId) {
      const index = queue.findIndex((entry) => entry.id === customerId);
      if (stopped || !canChooseCustomer || attempt || index <= 0) return false;
      const [chosen] = queue.splice(index, 1) as [Entry];
      queue.unshift(chosen);
      post('customerAttended', { customer: snapshot(chosen) });
      flush();
      return true;
    },
    closeDoors() {
      closed = true;
    },
    stop() {
      const cancelledAttemptId = attempt?.id ?? null;
      attempt = null;
      stopped = true;
      return cancelledAttemptId;
    },
  };
}
