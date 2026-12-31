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
  isHot?: () => boolean;
  forgives?: (customerId: number) => boolean;
}

/** Tienda con un registro de todo lo que emite. Por defecto, solo abuelas: aguantan más. */
function setup({
  seed = 'test',
  canChooseCustomer = true,
  clientTypes = ['abuela'],
  products = ['barra'],
  isHot,
  forgives,
}: SetupOptions = {}) {
  const bus = createEventBus<ShopEvents>();
  const log: { name: keyof ShopEvents; data: ShopEvents[keyof ShopEvents] }[] = [];
  for (const name of EVENT_NAMES) bus.on(name, (data) => log.push({ name, data }));
  const shop = createShop({
    bus,
    rng: createRng(seed),
    canChooseCustomer,
    ...(isHot && { isHot }),
    ...(forgives && { forgives }),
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

  it('con el ritmo alto llegan antes, pero solo mientras haya poca cola', () => {
    const { hotQueue, hotArrivalIntervalMs, arrivalIntervalMs, firstArrivalMs } = SHOP;
    const { shop } = setup({ isHot: () => true });
    shop.advance(firstArrivalMs + (hotQueue - 1) * hotArrivalIntervalMs.max);
    expect(shop.customers).toHaveLength(hotQueue);
    shop.advance(arrivalIntervalMs.min - (hotQueue - 1) * hotArrivalIntervalMs.max);
    expect(shop.customers).toHaveLength(hotQueue);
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

describe('tienda: paciencia agotada', () => {
  it('el atendido que se queda sin paciencia en pleno microjuego se va y cancela el tique', () => {
    const { shop, events } = setup();
    fill(shop, 2);
    const [first, second] = ids(shop);
    const attempt = shop.startStep()!;
    advanceUntil(shop, () => !ids(shop).includes(first!));
    expect(events('customerLost')[0]).toMatchObject({
      customer: { id: first, patienceRatio: 0 },
      reason: 'patience',
      cancelledAttemptId: attempt.id,
    });
    expect(shop.attempt).toBeNull();
    expect(events('customerAttended').at(-1)!.customer.id).toBe(second);
  });

  it('el resultado de un cliente que ya se fue no afecta al siguiente', () => {
    const { shop, log } = setup();
    fill(shop, 2);
    const [first] = ids(shop);
    const stale = shop.startStep()!;
    advanceUntil(shop, () => !ids(shop).includes(first!));
    const fresh = shop.startStep()!;
    const count = log.length;
    const before = shop.customers;
    expect(shop.resolveStep(stale.id, false)).toBe(false);
    expect(shop.customers).toEqual(before);
    expect(log).toHaveLength(count);
    expect(shop.attempt).toEqual(fresh);
  });

  it('si se va uno de la cola, el paso en juego sigue', () => {
    // Abuelas y luchadores: el de detrás puede agotarse antes que el atendido.
    const { shop, events } = setup({
      clientTypes: ['abuela', 'luchador'],
      canChooseCustomer: true,
    });
    fill(shop, 2);
    const abuela = shop.customers.find((customer) => customer.type === 'abuela')!;
    shop.choose(abuela.id);
    const attempt = shop.startStep()!;
    advanceUntil(shop, () => events('customerLost').length > 0);
    expect(events('customerLost')[0]).toMatchObject({
      customer: { type: 'luchador' },
      cancelledAttemptId: null,
    });
    expect(shop.attempt).toEqual(attempt);
    expect(shop.resolveStep(attempt.id, true)).toBe(true);
  });
});

describe('tienda: cola elegible', () => {
  it('con la regla apagada no se puede colar a nadie', () => {
    const { shop } = setup({ canChooseCustomer: false });
    fill(shop, 2);
    const before = ids(shop);
    expect(shop.choose(before[1]!)).toBe(false);
    expect(ids(shop)).toEqual(before);
  });

  it('el elegido pasa al mostrador y el anterior queda segundo', () => {
    const { shop, events } = setup();
    fill(shop, 3);
    const [first, second, third] = ids(shop);
    expect(shop.choose(third!)).toBe(true);
    expect(ids(shop)).toEqual([third, first, second]);
    expect(events('customerAttended').at(-1)!.customer.id).toBe(third);
  });

  it('al volver a un cliente, su pedido sigue donde estaba', () => {
    const { shop } = setup();
    fill(shop, 2);
    const [first, second] = ids(shop);
    play(shop, true);
    play(shop, false);
    shop.choose(second!);
    expect(shop.startStep()!.step).toBe('amasar');
    shop.resolveStep(shop.attempt!.id, true);
    shop.choose(first!);
    expect(shop.customers[0]).toMatchObject({
      id: first,
      stepIndex: 1,
      retriesLeft: SHOP.retriesPerOrder - 1,
    });
  });

  it('no se puede cambiar de cliente con un paso en juego', () => {
    const { shop } = setup();
    fill(shop, 2);
    const before = ids(shop);
    shop.startStep();
    expect(shop.choose(before[1]!)).toBe(false);
    expect(ids(shop)).toEqual(before);
  });

  it('elegir a alguien que no está o que ya es el atendido no hace nada', () => {
    const { shop, log } = setup();
    fill(shop, 2);
    const before = ids(shop);
    const count = log.length;
    expect(shop.choose(999)).toBe(false);
    expect(shop.choose(before[0]!)).toBe(false);
    expect(ids(shop)).toEqual(before);
    expect(log).toHaveLength(count);
  });
});

describe('tienda: tiempo y azar', () => {
  /** Lo bastante para que entren varios, se vayan algunos y entren otros. */
  const LONG_MS = 200_000;
  const mixed = { clientTypes: ['abuela', 'monja', 'luchador'] as const };

  const inSmallSteps = (shop: Shop, totalMs: number) => {
    for (let t = 0; t < totalMs; t += STEP_MS) shop.advance(STEP_MS);
  };

  it('un avance grande da el mismo resultado que muchos pequeños', () => {
    const big = setup(mixed);
    const small = setup(mixed);
    big.shop.advance(LONG_MS);
    inSmallSteps(small.shop, LONG_MS);
    expect(big.events('customerLost').length).toBeGreaterThan(1);
    expect(big.names()).toEqual(small.names());
    const summary = (shop: Shop) => shop.customers.map(({ id, type }) => ({ id, type }));
    expect(summary(big.shop)).toEqual(summary(small.shop));
    big.shop.customers.forEach((customer, i) => {
      expect(customer.patienceRatio).toBeCloseTo(small.shop.customers[i]!.patienceRatio);
    });
  });

  it('un dt cero, negativo o no finito se ignora', () => {
    const { shop, log } = setup();
    for (const dt of [0, -100, Number.NaN, Infinity]) shop.advance(dt);
    expect(log).toEqual([]);
    shop.advance(SHOP.firstArrivalMs);
    expect(shop.customers).toHaveLength(1);
  });

  it('la misma semilla y las mismas acciones producen los mismos eventos', () => {
    const run = (seed: string) => {
      const game = setup({ ...mixed, seed, products: ['barra', 'tarta'] });
      for (let i = 0; i < 10; i++) {
        inSmallSteps(game.shop, 10_000);
        if (game.shop.customers.length > 0) play(game.shop, i % 3 !== 0);
      }
      return game.log;
    };
    expect(run('a')).toEqual(run('a'));
    expect(run('a')).not.toEqual(run('b'));
  });
});

describe('tienda: parada en seco', () => {
  it('una tienda parada no avanza ni acepta resultados y devuelve el tique cancelado', () => {
    const { shop, log } = setup();
    fill(shop, 2);
    const attempt = shop.startStep()!;
    const before = shop.customers;
    log.length = 0;
    expect(shop.stop()).toBe(attempt.id);
    expect(shop.attempt).toBeNull();
    shop.advance(10 * SHOP.arrivalIntervalMs.max);
    expect(shop.resolveStep(attempt.id, true)).toBe(false);
    expect(shop.startStep()).toBeNull();
    expect(shop.choose(before[1]!.id)).toBe(false);
    expect(shop.customers).toEqual(before);
    expect(log).toEqual([]);
  });

  it('parar sin ningún paso en juego no devuelve tique', () => {
    const { shop } = setup();
    expect(shop.stop()).toBeNull();
  });
});

describe('tienda: desalojo', () => {
  it('se vacía en silencio, devuelve quién había y el paso que se corta, y ya no avanza', () => {
    const { shop, log } = setup();
    fill(shop, 2);
    const attempt = shop.startStep()!;
    const before = shop.customers;
    const seen = log.length;
    expect(shop.evacuate()).toEqual({ customers: before, cancelledAttemptId: attempt.id });
    expect(shop.customers).toEqual([]);
    expect(shop.attempt).toBeNull();
    expect(shop.resolveStep(attempt.id, true)).toBe(false);
    shop.advance(SHOP.arrivalIntervalMs.max * 3);
    expect(shop.customers).toEqual([]);
    expect(log).toHaveLength(seen);
  });
});

describe('tienda: retener, dar de comer y perdonar (cartas del infinito)', () => {
  it('a quien está retenido no se le acaba la paciencia ni se le puede atender', () => {
    const { shop } = setup();
    fill(shop, 2);
    const { id, patienceRatio } = shop.customers[1]!;
    expect(shop.hold(id, true)).toBe(true);
    shop.advance(5_000);
    expect(shop.customers[1]).toMatchObject({ id, patienceRatio, held: true });
    expect(shop.choose(id)).toBe(false);
    expect(shop.hold(id, false)).toBe(true);
    shop.advance(5_000);
    expect(shop.customers[1]!.patienceRatio).toBeLessThan(patienceRatio);
    expect(shop.customers[1]!.held).toBeUndefined();
  });

  it('no se puede retener al atendido, ni a quien no está', () => {
    const { shop } = setup();
    fill(shop, 2);
    expect(shop.hold(shop.customers[0]!.id, true)).toBe(false);
    expect(shop.hold(999, true)).toBe(false);
  });

  it('si el siguiente está retenido, pasa el primero que esté libre', () => {
    const { shop } = setup();
    fill(shop, 3);
    const [, second, third] = shop.customers;
    shop.hold(second!.id, true);
    shop.resolveStep(shop.startStep()!.id, true);
    while (shop.customers.some(({ id }) => id < second!.id)) {
      shop.resolveStep(shop.startStep()!.id, true);
    }
    expect(shop.customers.slice(0, 2).map(({ id }) => id)).toEqual([third!.id, second!.id]);
  });

  it('si solo queda el retenido, se espera a que vuelva o a que entre otro', () => {
    const { shop } = setup();
    fill(shop, 2);
    const [first, second] = shop.customers;
    shop.hold(second!.id, true);
    while (shop.customers[0]!.id === first!.id) shop.resolveStep(shop.startStep()!.id, true);
    expect(shop.startStep()).toBeNull();
    advanceUntil(shop, () => shop.customers.length === 2);
    expect(shop.customers[0]!.id).not.toBe(second!.id);
    expect(shop.startStep()).not.toBeNull();
  });

  it('dar de comer a alguien lo saca de la cola, y avisa', () => {
    const { shop, bus } = setup();
    fill(shop, 2);
    const fed: number[] = [];
    bus.on('customerFed', ({ customer }) => fed.push(customer.id));
    const { id } = shop.customers[1]!;
    expect(shop.feed(id)).toBe(true);
    expect(fed).toEqual([id]);
    expect(shop.customers).toHaveLength(1);
    expect(shop.feed(id)).toBe(false);
    expect(shop.feed(shop.customers[0]!.id)).toBe(false);
  });

  it('un fallo perdonado no enfada, no gasta intento ni cuenta', () => {
    let pardons = 1;
    const { shop, events } = setup({ forgives: () => pardons-- > 0 });
    fill(shop, 1);
    const [before] = shop.customers;
    shop.resolveStep(shop.startStep()!.id, false);
    expect(shop.customers[0]).toEqual(before);
    expect(events('stepFailed')).toHaveLength(1);
    shop.resolveStep(shop.startStep()!.id, false);
    expect(shop.customers[0]!.retriesLeft).toBe(before!.retriesLeft - 1);
    while (shop.customers.length) shop.resolveStep(shop.startStep()!.id, true);
    expect(events('customerServed')[0]!.failures).toBe(1);
  });
});
