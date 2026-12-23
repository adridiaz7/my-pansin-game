import { describe, expect, it } from 'vitest';
import { DAY, MONEY, REPUTATION, SHOP } from '../config';
import { createDay, type DayEvents } from './day';
import { createEventBus } from './events';
import type { Incident } from './incidents';
import type { ProductId } from './recipes';
import { createRng } from './rng';
import { createShop, type ShopEvents } from './shop';

type Events = ShopEvents & DayEvents;

/** Un día con una abuela esperando y los imprevistos que diga el test, uno por pedido. */
function setup(planned: (Incident | null)[], product: ProductId = 'barra') {
  const bus = createEventBus<Events>();
  const asked: number[] = [];
  const shop = createShop({
    bus,
    rng: createRng('imprevistos'),
    canChooseCustomer: true,
    clientTypes: ['abuela'],
    products: [product],
    incidents: {
      next(stepCount) {
        asked.push(stepCount);
        return planned[asked.length - 1] ?? null;
      },
    },
  });
  const day = createDay({ bus, shop, pot: 0, reputation: REPUTATION.start });
  const log: string[] = [];
  const sales: Events['moneyEarned'][] = [];
  for (const name of [
    'incidentSolved',
    'incidentFailed',
    'stepCompleted',
    'stepFailed',
    'customerServed',
    'customerLost',
    'reputationChanged',
  ] as const) {
    bus.on(name, () => log.push(name));
  }
  bus.on('moneyEarned', (sale) => sales.push(sale));
  day.advance(SHOP.firstArrivalMs);
  /** Juega lo que toque y dice qué era. */
  const play = (success: boolean) => {
    const attempt = shop.startStep()!;
    day.resolveStep(attempt.id, success);
    return attempt.step;
  };
  return { shop, day, asked, log, sales, play };
}

const espantar = (beforeStep: number): Incident => ({ id: 'espantar', beforeStep });

describe('tienda: imprevistos', () => {
  it('irrumpe antes del paso que le toca y después sigue la receta', () => {
    const t = setup([espantar(1)]);
    expect([t.play(true), t.play(true), t.play(true)]).toEqual(['amasar', 'espantar', 'hornear']);
    expect(t.log).toEqual([
      'stepCompleted',
      'incidentSolved',
      'reputationChanged',
      'customerServed',
    ]);
  });

  it('también puede salir antes de empezar', () => {
    const t = setup([espantar(0)], 'pan_rebanadas');
    expect(t.shop.startStep()).toMatchObject({ incident: true, step: 'espantar' });
  });

  it('se sortea una vez por pedido, al empezarlo y no al llegar', () => {
    const t = setup([null]);
    expect(t.asked).toEqual([]);
    t.play(false);
    t.play(true);
    t.play(true);
    expect(t.asked).toEqual([2]);
  });

  it('fallarlo quita algo de paciencia, pero ni reintentos ni reputación, y no se repite', () => {
    const t = setup([espantar(0)]);
    expect(t.play(false)).toBe('espantar');
    expect(t.shop.customers[0]).toMatchObject({
      stepIndex: 0,
      retriesLeft: SHOP.retriesPerOrder,
      patienceRatio: 1 - SHOP.incidentPenalty,
    });
    expect(t.day.reputation).toBe(REPUTATION.start);
    expect(t.log).toEqual(['incidentFailed']);
    expect(t.play(true)).toBe('amasar');
  });

  it('tampoco vuelve a salir si se falla el paso que iba detrás', () => {
    const t = setup([espantar(0)]);
    t.play(true);
    expect([t.play(false), t.play(true)]).toEqual(['amasar', 'amasar']);
  });

  it('un pedido con el imprevisto fallado sigue siendo perfecto', () => {
    const t = setup([espantar(0)], 'pan_rebanadas');
    t.play(false);
    t.play(true);
    expect(t.sales[0]!.perfectTip).toBeGreaterThan(0);
    expect(t.sales[0]!.incidentTip).toBe(0);
  });

  it('resolverlo da propina al servir, y no antes', () => {
    const t = setup([espantar(0)], 'pan_rebanadas');
    t.play(true);
    expect(t.day.earned).toBe(0);
    t.play(true);
    const sale = t.sales[0]!;
    expect(sale.incidentTip).toBe(MONEY.incidentTip);
    expect(t.day.earned).toBe(sale.total);
  });

  it('si con el fallo se agota la paciencia, el cliente se va', () => {
    const t = setup([espantar(0)]);
    const attempt = t.shop.startStep()!;
    while (t.shop.customers[0]!.patienceRatio > SHOP.incidentPenalty) t.day.advance(100);
    t.day.resolveStep(attempt.id, false);
    expect(t.log).toContain('customerLost');
    expect(t.shop.customers.some(({ id }) => id === attempt.customerId)).toBe(false);
  });

  it('la paciencia sigue bajando mientras se juega, y puede cortarlo', () => {
    const t = setup([espantar(0)]);
    const attempt = t.shop.startStep()!;
    t.day.advance(DAY.durationMs / 3);
    expect(t.shop.attempt?.id).not.toBe(attempt.id);
    expect(t.day.resolveStep(attempt.id, true)).toBe(false);
  });

  it('sin imprevistos la tienda funciona como siempre', () => {
    const t = setup([]);
    expect([t.play(true), t.play(true)]).toEqual(['amasar', 'hornear']);
    expect(t.sales[0]!.incidentTip).toBe(0);
  });
});
