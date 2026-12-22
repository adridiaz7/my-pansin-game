import { describe, expect, it } from 'vitest';
import { SHOP } from '../config';
import type { ClientTypeId } from './clients';
import { createEventBus } from './events';
import type { ProductId } from './recipes';
import { createRng } from './rng';
import { createShop, type Shop, type ShopEvents } from './shop';

const EVENT_NAMES = [
  'customerArrived',
  'customerAttended',
  'moodChanged',
  'stepCompleted',
  'stepFailed',
  'customerServed',
  'customerLost',
] as const;

interface SetupOptions {
  seed?: string;
  canChooseCustomer?: boolean;
  clientTypes?: readonly ClientTypeId[];
  products?: readonly ProductId[];
}

/** Tienda con un registro de todo lo que emite. Por defecto, solo abuelas: aguantan más. */
function setup({
  seed = 'test',
  canChooseCustomer = true,
  clientTypes = ['abuela'],
  products = ['barra'],
}: SetupOptions = {}) {
  const bus = createEventBus<ShopEvents>();
  const log: { name: keyof ShopEvents; data: ShopEvents[keyof ShopEvents] }[] = [];
  for (const name of EVENT_NAMES) bus.on(name, (data) => log.push({ name, data }));
  const shop = createShop({
    bus,
    rng: createRng(seed),
    canChooseCustomer,
    clientTypes,
    products,
  });
  const names = () => log.map((entry) => entry.name);
  const events = <K extends keyof ShopEvents>(name: K) =>
    log.filter((entry) => entry.name === name).map((entry) => entry.data as ShopEvents[K]);
  return { bus, shop, log, names, events };
}

const STEP_MS = 100;

/** Avanza fotograma a fotograma hasta que se cumpla la condición. */
function advanceUntil(shop: Shop, done: () => boolean): void {
  for (let i = 0; !done(); i++) {
    if (i > 10_000) throw new Error('La condición no se cumple nunca');
    shop.advance(STEP_MS);
  }
}

const fill = (shop: Shop, count: number) =>
  advanceUntil(shop, () => shop.customers.length >= count);

const ids = (shop: Shop) => shop.customers.map((customer) => customer.id);

describe('tienda: llegada y cola', () => {
  it('al abrir no hay nadie y no se puede empezar un paso', () => {
    const { shop, log } = setup();
    expect(shop.customers).toEqual([]);
    expect(shop.attempt).toBeNull();
    expect(shop.startStep()).toBeNull();
    expect(log).toEqual([]);
  });

  it('el primero en llegar pasa a ser atendido', () => {
    const { shop, names, events } = setup();
    shop.advance(SHOP.firstArrivalMs - 1);
    expect(shop.customers).toHaveLength(0);
    shop.advance(1);
    expect(shop.customers).toHaveLength(1);
    expect(names()).toEqual(['customerArrived', 'customerAttended']);
    expect(events('customerAttended')[0]!.customer).toEqual(shop.customers[0]);
    expect(shop.customers[0]).toMatchObject({
      type: 'abuela',
      product: 'barra',
      stepIndex: 0,
      retriesLeft: SHOP.retriesPerOrder,
      patienceRatio: 1,
      mood: 'calm',
    });
  });

  it('los demás esperan en orden de llegada', () => {
    const { shop, events } = setup();
    fill(shop, 3);
    expect(ids(shop)).toEqual(events('customerArrived').map(({ customer }) => customer.id));
    expect(new Set(ids(shop)).size).toBe(3);
    expect(events('customerAttended')).toHaveLength(1);
  });

  it('con la cola llena no entra nadie más', () => {
    const { shop, events } = setup();
    fill(shop, SHOP.queueSize);
    shop.advance(SHOP.arrivalIntervalMs.max);
    expect(shop.customers).toHaveLength(SHOP.queueSize);
    expect(events('customerArrived')).toHaveLength(SHOP.queueSize);
  });

  it('la paciencia de todos baja, también durante un microjuego', () => {
    const { shop } = setup();
    fill(shop, 2);
    shop.startStep();
    const before = shop.customers.map((customer) => customer.patienceRatio);
    shop.advance(STEP_MS);
    shop.customers.forEach((customer, i) => {
      expect(customer.patienceRatio).toBeLessThan(before[i]!);
    });
  });

  it('avisa cuando un cliente cambia de cara', () => {
    const { shop, events } = setup();
    fill(shop, 1);
    const [first] = ids(shop);
    advanceUntil(shop, () => shop.customers[0]!.mood !== 'calm');
    expect(events('moodChanged')[0]).toEqual({ customerId: first, from: 'calm', to: 'upset' });
  });

  it('al cerrar las puertas no entra nadie más', () => {
    const { shop } = setup();
    fill(shop, 2);
    shop.closeDoors();
    shop.advance(SHOP.arrivalIntervalMs.max);
    expect(shop.customers).toHaveLength(2);
  });
});

/** Resuelve el siguiente paso del atendido y devuelve si el resultado ha contado. */
function play(shop: Shop, success: boolean): boolean {
  const attempt = shop.startStep();
  if (!attempt) throw new Error('No se puede empezar un paso');
  return shop.resolveStep(attempt.id, success);
}

describe('tienda: pedido', () => {
  it('solo puede haber un paso en juego', () => {
    const { shop } = setup();
    fill(shop, 1);
    const attempt = shop.startStep();
    expect(attempt).toMatchObject({ customerId: ids(shop)[0], product: 'barra', step: 'amasar' });
    expect(shop.attempt).toEqual(attempt);
    expect(shop.startStep()).toBeNull();
  });

  it('completar un paso avisa del siguiente', () => {
    const { shop, events } = setup();
    fill(shop, 1);
    expect(play(shop, true)).toBe(true);
    expect(shop.attempt).toBeNull();
    expect(events('stepCompleted')).toMatchObject([
      { customer: { stepIndex: 1 }, nextStep: 'hornear' },
    ]);
  });

  it('completar el último paso sirve al cliente y atiende al siguiente', () => {
    const { shop, names, events, log } = setup({ products: ['pan_rebanadas'] });
    fill(shop, 2);
    const [first, second] = ids(shop);
    log.length = 0;
    play(shop, true);
    expect(names()).toEqual(['customerServed', 'customerAttended']);
    expect(events('customerServed')[0]).toMatchObject({ customer: { id: first }, failures: 0 });
    expect(events('customerAttended')[0]!.customer.id).toBe(second);
    expect(ids(shop)).toEqual([second]);
  });

  it('el que esperaba fuera entra al quedar hueco', () => {
    const { shop } = setup({ products: ['pan_rebanadas'] });
    fill(shop, SHOP.queueSize);
    shop.advance(SHOP.arrivalIntervalMs.max);
    const before = ids(shop);
    play(shop, true);
    expect(shop.customers).toHaveLength(SHOP.queueSize);
    expect(before).not.toContain(ids(shop).at(-1));
    expect(shop.customers.at(-1)!.patienceRatio).toBe(1);
  });

  it('fallar un paso quita paciencia y repite ese paso', () => {
    const { shop, events } = setup();
    fill(shop, 1);
    play(shop, true);
    const before = shop.customers[0]!.patienceRatio;
    play(shop, false);
    expect(shop.customers[0]!.patienceRatio).toBeCloseTo(before - SHOP.failurePenalty);
    expect(events('stepFailed')).toMatchObject([
      { customer: { stepIndex: 1, retriesLeft: SHOP.retriesPerOrder - 1 }, step: 'hornear' },
    ]);
    expect(shop.startStep()!.step).toBe('hornear');
  });

  it('al agotar los reintentos el cliente se va enfadado', () => {
    const { shop, events } = setup();
    fill(shop, 1);
    const [first] = ids(shop);
    for (let i = 0; i <= SHOP.retriesPerOrder; i++) play(shop, false);
    expect(events('customerLost')).toMatchObject([
      { customer: { id: first }, reason: 'retries', cancelledAttemptId: null },
    ]);
    expect(ids(shop)).not.toContain(first);
  });

  it('si la penalización vacía la paciencia, el cliente se va', () => {
    const { shop, events } = setup();
    fill(shop, 1);
    const [first] = ids(shop);
    advanceUntil(shop, () => shop.customers[0]!.patienceRatio < SHOP.failurePenalty);
    play(shop, false);
    expect(events('customerLost')).toMatchObject([
      { customer: { id: first }, reason: 'patience', cancelledAttemptId: null },
    ]);
    expect(ids(shop)).not.toContain(first);
  });

  it('el resultado de un tique repetido se ignora', () => {
    const { shop, log } = setup();
    fill(shop, 1);
    const attempt = shop.startStep()!;
    shop.resolveStep(attempt.id, true);
    const events = log.length;
    expect(shop.resolveStep(attempt.id, false)).toBe(false);
    expect(log).toHaveLength(events);
    expect(shop.customers[0]).toMatchObject({ stepIndex: 1, patienceRatio: expect.any(Number) });
    expect(shop.customers[0]!.retriesLeft).toBe(SHOP.retriesPerOrder);
  });

  it('un suscriptor puede actuar sobre la tienda sin desordenar los avisos', () => {
    const { bus, shop, names, log } = setup({ products: ['pan_rebanadas'] });
    fill(shop, 2);
    log.length = 0;
    // Se sirve al segundo en cuanto llega al mostrador.
    bus.on('customerAttended', () => play(shop, true));
    play(shop, true);
    expect(names()).toEqual(['customerServed', 'customerAttended', 'customerServed']);
  });
});
