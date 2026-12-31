import { SHOP } from '../config';
import { createArrivals, type Arrivals } from './arrivals';
import { CLIENT_TYPE_IDS, CLIENT_TYPES, type ClientTypeId, type GuestId } from './clients';
import type { EventBus } from './events';
import type { Incident, IncidentId, Incidents } from './incidents';
import { createOrder, type Order } from './order';
import { createPatience, type MoodState, type Patience, type PatienceChange } from './patience';
import { PRODUCT_IDS, RECIPES, type ProductId, type RecipeStep } from './recipes';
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
  /** Está retenido: no se le puede atender ni pierde paciencia (cartas del infinito). */
  readonly held?: true;
}

/** El "tique" de un microjuego lanzado: su resultado solo vale mientras siga en juego. */
export type Attempt = {
  readonly id: number;
  readonly customerId: number;
  /** Lo que ha pedido el cliente. */
  readonly product: ProductId;
} & (
  | {
      readonly incident: false;
      /** El `id` del microjuego que hay que lanzar. */
      readonly step: RecipeStep;
    }
  | { readonly incident: true; readonly step: IncidentId }
);

export interface ShopEvents {
  customerArrived: { customer: Customer };
  customerAttended: { customer: Customer };
  moodChanged: { customerId: number; from: MoodState; to: MoodState };
  stepCompleted: { customer: Customer; nextStep: RecipeStep };
  stepFailed: { customer: Customer; step: RecipeStep };
  /** Los imprevistos no son pasos: ni avanzan el pedido ni cuentan como fallo. */
  incidentSolved: { customer: Customer; incident: IncidentId };
  incidentFailed: { customer: Customer; incident: IncidentId };
  customerServed: { customer: Customer; failures: number; incidentsSolved: number };
  customerLost: {
    customer: Customer;
    reason: 'patience' | 'retries';
    /** Estaba en el mostrador; si no, aún esperaba en la cola. */
    attended: boolean;
    cancelledAttemptId: number | null;
  };
  /** Se va contento sin que nadie le haya hecho el pedido. */
  customerFed: { customer: Customer };
}

export interface Shop {
  /** [0] es el atendido; el resto, en orden de espera. */
  readonly customers: readonly Customer[];
  /** El paso en juego, si lo hay. */
  readonly attempt: Attempt | null;
  /** Pasa tiempo simulado (lo que devuelve `clock.advance`). */
  advance(dtMs: number): void;
  /** Empieza lo que toca al atendido, un paso o un imprevisto; `null` si no hay nadie o ya hay uno en juego. */
  startStep(): Attempt | null;
  /** Anota el resultado; `false` si ese tique ya no vale y se ignora. */
  resolveStep(attemptId: number, success: boolean): boolean;
  /** Pasa a alguien de la cola al mostrador; `false` si no se puede. */
  choose(customerId: number): boolean;
  /** Le devuelve a alguien una fracción de su paciencia; `false` si no está. */
  calm(customerId: number, fraction: number): boolean;
  /** Retiene a alguien de la cola, o lo suelta; `false` si no está o es el atendido. */
  hold(customerId: number, held: boolean): boolean;
  /** Alguien de la cola se va contento sin su pedido; `false` si no está o es el atendido. */
  feed(customerId: number): boolean;
  /** Hora de cierre: no entra nadie más; la cola se puede terminar. */
  closeDoors(): void;
  /** Hora punta: entra alguien en cuanto haya hueco, y desde ahí llegan más seguidos. */
  startRush(): void;
  /** Hace venir a un invitado: es el siguiente en entrar, en cuanto haya hueco. */
  invite(guest: GuestId): void;
  /**
   * Para la tienda en seco: la cola se queda como está y ya no avanza ni admite pasos ni
   * resultados. Devuelve el tique que estaba en juego, o `null`.
   */
  stop(): number | null;
  /**
   * Como `stop`, pero además vacía la tienda sin avisar de nada: nadie cuenta como perdido ni como
   * servido. Devuelve quién había y el paso que se corta (llega el jefe, GDD §4).
   */
  evacuate(): { customers: readonly Customer[]; cancelledAttemptId: number | null };
}

export interface ShopOptions {
  bus: EventBus<ShopEvents>;
  rng: Rng;
  /** Cola elegible: se desbloquea durante la semana (GDD §8.3). */
  canChooseCustomer: boolean;
  clientTypes?: readonly ClientTypeId[];
  /** Los que se estrenan hoy: entran los primeros. */
  debuts?: readonly ClientTypeId[];
  products?: readonly ProductId[];
  /** Sin esto, los pedidos van sin sobresaltos. */
  incidents?: Incidents;
  /** Si el jugador va lanzado: con hueco en la cola, el siguiente llega antes. */
  isHot?(): boolean;
  /** Quién llega y cuándo, si no es el sorteo de siempre (modo infinito). */
  arrivals?: Arrivals;
  /** Multiplica lo que aguantan los que van llegando. */
  patienceFactor?(): number;
  /** Si a este se le perdona el fallo que se acaba de cometer. */
  forgives?(customerId: number): boolean;
}

/** Un cliente dentro de la tienda, con su estado vivo. */
interface Entry {
  id: number;
  type: ClientTypeId;
  order: Order;
  patience: Patience;
  /** El imprevisto que le queda por salir; `undefined` hasta que se empieza su pedido. */
  incident: Incident | null | undefined;
  incidentsSolved: number;
  held: boolean;
}

export function createShop({
  bus,
  rng,
  canChooseCustomer,
  clientTypes = CLIENT_TYPE_IDS,
  debuts,
  products = PRODUCT_IDS,
  incidents,
  isHot = () => false,
  arrivals: ownArrivals,
  patienceFactor = () => 1,
  forgives = () => false,
}: ShopOptions): Shop {
  const arrivals =
    ownArrivals ??
    createArrivals({
      rng,
      clientTypes,
      products,
      ...(debuts && { debuts }),
    });
  const queue: Entry[] = [];
  /** Lo que falta para que llegue el siguiente; a 0 y con la cola llena, espera fuera. */
  let waitMs = SHOP.firstArrivalMs;
  let closed = false;
  let rush = false;
  let invited: GuestId | null = null;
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

  const snapshot = ({ id, type, order, patience, held }: Entry): Customer => ({
    id,
    type,
    product: order.product,
    stepIndex: order.stepIndex,
    retriesLeft: order.retriesLeft,
    patienceRatio: patience.ratio,
    mood: patience.state,
    ...(held && { held }),
  });

  /** Si al primero lo tienen retenido, pasa delante alguien que esté libre. */
  const skipHeld = () => {
    if (!queue[0]?.held) return;
    const free = queue.findIndex(({ held }) => !held);
    if (free > 0) queue.unshift(...queue.splice(free, 1));
  };

  /** Hace entrar al que toca, si ha llegado su hora y hay hueco. */
  const admit = () => {
    if (closed || waitMs > 0 || queue.length >= SHOP.queueSize) return;
    const { type, product } = invited
      ? arrivals.invited(invited)
      : arrivals.next(queue.map((entry) => entry.type));
    invited = null;
    const entry: Entry = {
      id: nextCustomerId++,
      type,
      order: createOrder(product),
      patience: createPatience({ durationMs: CLIENT_TYPES[type].patienceMs * patienceFactor() }),
      incident: undefined,
      incidentsSolved: 0,
      held: false,
    };
    queue.push(entry);
    skipHeld();
    waitMs = arrivals.nextDelayMs(
      isHot() && queue.length < SHOP.hotQueue ? 'hot' : rush ? 'rush' : 'normal',
    );
    post('customerArrived', { customer: snapshot(entry) });
    if (queue[0] === entry) post('customerAttended', { customer: snapshot(entry) });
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
    skipHeld();
    const next = queue[0];
    if (index === 0 && next) post('customerAttended', { customer: snapshot(next) });
  };

  const serve = (entry: Entry) => {
    const { order, incidentsSolved } = entry;
    post('customerServed', {
      customer: snapshot(entry),
      failures: order.failures,
      incidentsSolved,
    });
    remove(entry);
  };

  const lose = (
    entry: Entry,
    reason: 'patience' | 'retries',
    cancelledAttemptId: number | null,
    attended = true,
  ) => {
    post('customerLost', { customer: snapshot(entry), reason, attended, cancelledAttemptId });
    remove(entry);
  };

  const succeed = (entry: Entry) => {
    if (entry.order.succeed() === 'done') serve(entry);
    else post('stepCompleted', { customer: snapshot(entry), nextStep: entry.order.step });
  };

  const fail = (entry: Entry, step: RecipeStep) => {
    if (forgives(entry.id)) {
      post('stepFailed', { customer: snapshot(entry), step });
      return;
    }
    const outcome = entry.order.fail();
    notifyMoods(entry, entry.patience.penalize(SHOP.failurePenalty));
    post('stepFailed', { customer: snapshot(entry), step });
    if (outcome === 'exhausted') lose(entry, 'retries', null);
    else if (entry.patience.depleted) lose(entry, 'patience', null);
  };

  const resolveIncident = (entry: Entry, incident: IncidentId, success: boolean) => {
    // Sale una sola vez, se acierte o no.
    entry.incident = null;
    if (success) {
      entry.incidentsSolved++;
      post('incidentSolved', { customer: snapshot(entry), incident });
      return;
    }
    notifyMoods(entry, entry.patience.penalize(SHOP.incidentPenalty));
    post('incidentFailed', { customer: snapshot(entry), incident });
    if (entry.patience.depleted) lose(entry, 'patience', null);
  };

  /** Lo que falta para el próximo suceso: una llegada o una paciencia agotada. */
  const untilNextEvent = () => {
    const arrival = !closed && waitMs > 0 ? waitMs : Infinity;
    const patient = queue.filter(({ held }) => !held);
    return Math.min(arrival, ...patient.map((entry) => entry.patience.remainingMs));
  };

  /** Pasa tiempo sin saltarse ningún suceso; en un empate, primero salen y luego entran. */
  const elapse = (ms: number) => {
    for (const entry of queue) {
      if (!entry.held) notifyMoods(entry, entry.patience.advance(ms));
    }
    waitMs = Math.max(0, waitMs - ms);

    // Se mira antes de que salga nadie: si se van dos a la vez, el segundo no ha llegado a pasar.
    const attended = queue[0];
    for (const entry of queue.filter((candidate) => candidate.patience.depleted)) {
      let cancelledAttemptId: number | null = null;
      if (attempt?.customerId === entry.id) {
        cancelledAttemptId = attempt.id;
        attempt = null;
      }
      lose(entry, 'patience', cancelledAttemptId, entry === attended);
    }
    admit();
  };

  const stop = () => {
    const cancelledAttemptId = attempt?.id ?? null;
    attempt = null;
    stopped = true;
    return cancelledAttemptId;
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
      if (stopped || !attended || attended.held || attempt) return null;
      const { product, step, stepIndex } = attended.order;
      if (attended.incident === undefined) {
        attended.incident = incidents?.next(RECIPES[product].length) ?? null;
      }
      const common = { id: nextAttemptId++, customerId: attended.id, product };
      attempt =
        attended.incident?.beforeStep === stepIndex
          ? { ...common, incident: true, step: attended.incident.id }
          : { ...common, incident: false, step };
      return attempt;
    },
    resolveStep(attemptId, success) {
      const entry = queue.find((candidate) => candidate.id === attempt?.customerId);
      if (!attempt || attempt.id !== attemptId || !entry) return false;
      const resolved = attempt;
      attempt = null;
      if (resolved.incident) resolveIncident(entry, resolved.step, success);
      else if (success) succeed(entry);
      else fail(entry, resolved.step);
      admit();
      flush();
      return true;
    },
    choose(customerId) {
      const index = queue.findIndex((entry) => entry.id === customerId);
      if (stopped || !canChooseCustomer || attempt || index <= 0) return false;
      if (queue[index]!.held) return false;
      const [chosen] = queue.splice(index, 1) as [Entry];
      queue.unshift(chosen);
      post('customerAttended', { customer: snapshot(chosen) });
      flush();
      return true;
    },
    calm(customerId, fraction) {
      const entry = queue.find(({ id }) => id === customerId);
      if (stopped || !entry) return false;
      notifyMoods(entry, entry.patience.restore(fraction));
      flush();
      return true;
    },
    hold(customerId, held) {
      const index = queue.findIndex(({ id }) => id === customerId);
      const entry = queue[index];
      if (stopped || !entry || (held && index === 0)) return false;
      entry.held = held;
      return true;
    },
    feed(customerId) {
      const index = queue.findIndex(({ id }) => id === customerId);
      const entry = queue[index];
      // Retenido puede haberse quedado el primero, pero entonces no lo atiende nadie.
      if (stopped || !entry || (index === 0 && !entry.held)) return false;
      post('customerFed', { customer: snapshot(entry) });
      remove(entry);
      admit();
      flush();
      return true;
    },
    startRush() {
      rush = true;
      waitMs = 0;
    },
    invite(guest) {
      invited = guest;
      waitMs = 0;
    },
    closeDoors() {
      closed = true;
    },
    stop,
    evacuate() {
      const customers = queue.map(snapshot);
      queue.length = 0;
      return { customers, cancelledAttemptId: stop() };
    },
  };
}
