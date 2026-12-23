import { describe, expect, it } from 'vitest';
import { CLIENT_PATIENCE_MS, SHOP } from '../../config';
import { createEventBus } from '../../core/events';
import { createRng } from '../../core/rng';
import { createShop, type ShopEvents, type ShopOptions } from '../../core/shop';
import { createOrderRunner, type StepRequest } from './orderRunner';

const GUARD_MS = 300;

/** Una tienda de verdad y un lanzador falso que solo apunta lo que se le pide. */
function setup(options: Partial<ShopOptions> = {}) {
  const bus = createEventBus<ShopEvents>();
  const shop = createShop({
    bus,
    rng: createRng('camarero'),
    canChooseCustomer: true,
    clientTypes: ['abuela'],
    products: ['tarta'],
    ...options,
  });
  const launched: StepRequest[] = [];
  const resolved: [number, boolean][] = [];
  const launcher = {
    busy: false,
    aborted: 0,
    launch(request: StepRequest) {
      launched.push(request);
      launcher.busy = true;
    },
    abort() {
      launcher.aborted++;
      launcher.busy = false;
    },
  };
  const runner = createOrderRunner({
    shop,
    advance: (ms) => shop.advance(ms),
    resolveStep: (id, success) => {
      resolved.push([id, success]);
      return shop.resolveStep(id, success);
    },
    bus,
    launcher,
    guardMs: GUARD_MS,
  });
  /** Da el resultado del último microjuego lanzado y lo cierra, como haría la escena. */
  const finish = (success: boolean) => {
    const outcome = launched.at(-1)!.settle(success);
    launcher.busy = false;
    runner.tick(16);
    return outcome;
  };
  return { shop, runner, launcher, launched, resolved, finish };
}

const arrive = (t: ReturnType<typeof setup>) => t.runner.tick(SHOP.firstArrivalMs);

describe('el pedido', () => {
  it('no empieza solo: hace falta tocar', () => {
    const t = setup();
    arrive(t);
    t.runner.tick(2000);
    expect(t.launched).toEqual([]);
  });

  it('no se puede empezar sin nadie en el mostrador', () => {
    const t = setup();
    expect(t.runner.start()).toBe(false);
  });

  it('encadena los pasos de la receta sin volver a tocar', () => {
    const t = setup();
    arrive(t);
    expect(t.runner.start()).toBe(true);
    t.runner.tick(16);
    expect(t.finish(true)).toBe('next');
    expect(t.finish(true)).toBe('next');
    expect(t.finish(true)).toBe('done');
    expect(t.launched.map((r) => [r.attempt.step, r.kind])).toEqual([
      ['amasar', 'first'],
      ['hornear', 'next'],
      ['decorar', 'next'],
    ]);
    expect(t.runner.activeCustomerId).toBeNull();
    expect(t.shop.customers).toHaveLength(0);
  });

  it('al fallar repite solo ese paso', () => {
    const t = setup();
    arrive(t);
    t.runner.start();
    t.runner.tick(16);
    t.finish(true);
    expect(t.finish(false)).toBe('retry');
    expect(t.launched.map((r) => [r.attempt.step, r.kind]).slice(1)).toEqual([
      ['hornear', 'next'],
      ['hornear', 'retry'],
    ]);
  });

  it.each([true, false])('tras un imprevisto el pedido sigue, se acierte o no (%s)', (success) => {
    const t = setup({ incidents: { next: () => ({ id: 'espantar', beforeStep: 1 }) } });
    arrive(t);
    t.runner.start();
    t.runner.tick(16);
    t.finish(true);
    expect(t.finish(success)).toBe('next');
    expect(t.launched.map((r) => [r.attempt.step, r.kind])).toEqual([
      ['amasar', 'first'],
      ['espantar', 'next'],
      ['hornear', 'next'],
    ]);
  });

  it('sin reintentos el cliente se pierde y no se lanza nada más', () => {
    const t = setup();
    arrive(t);
    t.runner.start();
    t.runner.tick(16);
    for (let i = 0; i < SHOP.retriesPerOrder; i++) t.finish(false);
    expect(t.finish(false)).toBe('lost');
    expect(t.launched).toHaveLength(SHOP.retriesPerOrder + 1);
    expect(t.runner.activeCustomerId).toBeNull();
  });

  it('el paso siguiente espera a que el anterior se haya cerrado', () => {
    const t = setup();
    arrive(t);
    t.runner.start();
    t.runner.tick(16);
    t.launched[0]!.settle(true);
    t.runner.tick(16);
    expect(t.launched).toHaveLength(1);
    t.launcher.busy = false;
    t.runner.tick(16);
    expect(t.launched).toHaveLength(2);
  });

  it('cada paso se resuelve una sola vez, aunque avise dos', () => {
    const t = setup();
    arrive(t);
    t.runner.start();
    t.runner.tick(16);
    t.launched[0]!.settle(true);
    t.launched[0]!.settle(false);
    expect(t.resolved).toEqual([[t.launched[0]!.attempt.id, true]]);
  });

  it('si la paciencia se agota, cierra el microjuego en marcha y no resuelve ese tique', () => {
    const t = setup();
    arrive(t);
    t.runner.start();
    t.runner.tick(16);
    t.runner.tick(CLIENT_PATIENCE_MS.abuela);
    expect(t.launcher.aborted).toBe(1);
    expect(t.runner.activeCustomerId).toBeNull();
    t.launched[0]!.settle(false);
    expect(t.resolved).toEqual([]);
  });

  it('se puede abortar desde fuera y la cola no queda bloqueada', () => {
    const t = setup();
    arrive(t);
    t.runner.start();
    t.runner.tick(16);
    t.runner.abort();
    expect(t.launcher.aborted).toBe(1);
    expect(t.shop.attempt).toBeNull();
    expect(t.runner.activeCustomerId).toBeNull();
    t.runner.tick(16);
    expect(t.launched).toHaveLength(1);
  });

  it('justo al acabar un pedido ignora los toques, para no empezar otro sin querer', () => {
    const t = setup({ products: ['pan_rebanadas'] });
    arrive(t);
    t.runner.tick(SHOP.arrivalIntervalMs.max);
    t.runner.start();
    t.runner.tick(16);
    t.finish(true);
    expect(t.shop.customers.length).toBeGreaterThan(0);
    expect(t.runner.start()).toBe(false);
    t.runner.tick(GUARD_MS);
    expect(t.runner.start()).toBe(true);
  });
});

describe('cola elegible', () => {
  const queued = () => {
    const t = setup();
    arrive(t);
    t.runner.tick(SHOP.arrivalIntervalMs.max);
    return { ...t, second: t.shop.customers[1]!.id };
  };

  it('entre pedidos se puede pasar a otro al mostrador', () => {
    const t = queued();
    expect(t.runner.choose(t.second)).toBe(true);
    expect(t.shop.customers[0]!.id).toBe(t.second);
  });

  it('con un pedido a medias no, ni siquiera entre un paso y el siguiente', () => {
    const t = queued();
    t.runner.start();
    t.runner.tick(16);
    expect(t.runner.choose(t.second)).toBe(false);
    t.launched[0]!.settle(true);
    expect(t.runner.choose(t.second)).toBe(false);
  });
});
