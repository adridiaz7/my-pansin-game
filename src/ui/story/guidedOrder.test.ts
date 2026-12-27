import { describe, expect, it } from 'vitest';
import { SHOP } from '../../config';
import { createEventBus } from '../../core/events';
import { createRng } from '../../core/rng';
import { createShop, type ShopEvents } from '../../core/shop';
import { createOrderRunner, type StepRequest } from '../shop/orderRunner';
import { createGuidedOrder } from './guidedOrder';

/** La tienda y el camarero de verdad; el lanzador solo apunta lo que se le pide. */
function setup(customers = 1) {
  const bus = createEventBus<ShopEvents>();
  const shop = createShop({
    bus,
    rng: createRng('guiado'),
    canChooseCustomer: false,
    clientTypes: customers === 1 ? ['abuela'] : ['monja', 'luchador'],
    products: ['pan_rebanadas'],
  });
  const guided = createGuidedOrder(shop, bus, customers);
  const launched: StepRequest[] = [];
  const launcher = {
    busy: false,
    launch(request: StepRequest) {
      launched.push(request);
      launcher.busy = true;
    },
    abort() {
      launcher.busy = false;
    },
  };
  const runner = createOrderRunner({ ...guided, bus, launcher, guardMs: 0 });
  const served: number[] = [];
  bus.on('customerServed', ({ customer }) => served.push(customer.id));
  const finish = (success: boolean) => {
    const outcome = launched.at(-1)!.settle(success);
    launcher.busy = false;
    runner.tick(16);
    return outcome;
  };
  const start = () => {
    runner.start();
    runner.tick(16);
  };
  return { shop, guided, runner, launched, served, finish, start };
}

describe('el pedido guiado', () => {
  it('la abuela ya está pidiendo pan en rebanadas', () => {
    const t = setup();
    expect(t.shop.customers).toEqual([
      expect.objectContaining({ type: 'abuela', product: 'pan_rebanadas', patienceRatio: 1 }),
    ]);
  });

  it('por mucho que pase el tiempo, no pierde paciencia ni entra nadie más', () => {
    const t = setup();
    t.runner.tick(10 * 60_000);
    expect(t.shop.customers).toHaveLength(1);
    expect(t.shop.customers[0]!.patienceRatio).toBe(1);
  });

  it('al fallar se repite, avisando de que es un reintento', () => {
    const t = setup();
    t.start();
    expect(t.launched[0]!.kind).toBe('first');
    expect(t.finish(false)).toBe('retry');
    expect(t.launched).toHaveLength(2);
    expect(t.launched[1]!.kind).toBe('retry');
    expect(t.launched[1]!.attempt).toEqual(t.launched[0]!.attempt);
  });

  it('se puede fallar sin límite: ni se va ni gasta reintentos ni paciencia', () => {
    const t = setup();
    t.start();
    for (let i = 0; i < SHOP.retriesPerOrder + 10; i++) expect(t.finish(false)).toBe('retry');
    expect(t.shop.customers[0]).toMatchObject({
      patienceRatio: 1,
      retriesLeft: SHOP.retriesPerOrder,
      mood: 'calm',
    });
  });

  it('al acertar, aun después de fallar, queda servida', () => {
    const t = setup();
    t.start();
    t.finish(false);
    expect(t.finish(true)).toBe('done');
    expect(t.served).toHaveLength(1);
    expect(t.shop.customers).toEqual([]);
    expect(t.runner.activeCustomerId).toBeNull();
  });

  it('un resultado de otro intento se ignora', () => {
    const t = setup();
    t.start();
    expect(t.guided.resolveStep(999, false)).toBe(false);
    expect(t.finish(true)).toBe('done');
  });
});

describe('la práctica, con dos clientes', () => {
  const pair = () => {
    const t = setup(2);
    t.start();
    return t;
  };

  it('ya están los dos y no entra nadie más', () => {
    const t = pair();
    expect(t.shop.customers.map(({ type }) => type).sort()).toEqual(['luchador', 'monja']);
    t.runner.tick(60_000);
    expect(t.shop.customers).toHaveLength(2);
  });

  it('se les agria la cara, pero nunca se van', () => {
    const t = pair();
    expect(t.shop.customers.every(({ mood }) => mood === 'calm')).toBe(true);
    t.runner.tick(10 * 60_000);
    expect(t.shop.customers.some(({ mood }) => mood === 'angry')).toBe(true);
    expect(t.shop.customers.every(({ patienceRatio }) => patienceRatio > 0.1)).toBe(true);
  });

  it('servido el primero, pasa el segundo; y con él se acaba', () => {
    const t = pair();
    t.runner.tick(60_000);
    expect(t.finish(false)).toBe('retry');
    expect(t.finish(true)).toBe('done');
    expect(t.shop.customers).toHaveLength(1);
    t.start();
    expect(t.finish(true)).toBe('done');
    expect(t.served).toHaveLength(2);
    expect(t.shop.customers).toEqual([]);
  });
});
