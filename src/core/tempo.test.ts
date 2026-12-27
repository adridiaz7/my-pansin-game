import { describe, expect, it } from 'vitest';
import { TEMPO } from '../config';
import { createEventBus } from './events';
import type { Customer, ShopEvents } from './shop';
import { createTempo } from './tempo';

const customer = { id: 1 } as Customer;

function setup(from = 1, to = 1.5) {
  const bus = createEventBus<ShopEvents>();
  const tempo = createTempo({ bus, from, to });
  const serve = (times: number, failures = 0) => {
    for (let i = 0; i < times; i++) {
      bus.emit('customerServed', { customer, failures, incidentsSolved: 0 });
    }
  };
  const failStep = () => bus.emit('stepFailed', { customer, step: 'amasar' });
  return { bus, tempo, serve, failStep };
}

describe('el ritmo de la jornada', () => {
  it('empieza en el del día y no sube hasta los pedidos perfectos que hacen falta', () => {
    const { tempo, serve } = setup(1.1);
    serve(TEMPO.hotFrom - 1);
    expect(tempo.speed).toBe(1.1);
    expect(tempo.hot).toBe(false);
    serve(1);
    expect(tempo.speed).toBeGreaterThan(1.1);
    expect(tempo.hot).toBe(true);
  });

  it('sube con cada pedido perfecto hasta el tope del día', () => {
    const { tempo, serve } = setup();
    let before = tempo.speed;
    for (let i = 0; i < TEMPO.fullAt; i++) {
      serve(1);
      expect(tempo.speed).toBeGreaterThanOrEqual(before);
      before = tempo.speed;
    }
    expect(tempo.speed).toBeCloseTo(1.5);
    serve(10);
    expect(tempo.speed).toBeCloseTo(1.5);
  });

  it('un fallo lo baja a la mitad, por mucho que se hubiera acumulado', () => {
    const { tempo, serve, failStep } = setup();
    serve(TEMPO.fullAt + 20);
    failStep();
    expect(tempo.speed).toBeLessThan(1.5);
    expect(tempo.hot).toBe(true);
    failStep();
    failStep();
    expect(tempo.speed).toBe(1);
    expect(tempo.hot).toBe(false);
  });

  it('un pedido con fallos no lo sube', () => {
    const { tempo, serve } = setup();
    serve(TEMPO.fullAt, 1);
    expect(tempo.speed).toBe(1);
  });

  it('lo frena perder por impaciencia al del mostrador, no al que esperaba', () => {
    const { bus, tempo, serve } = setup();
    serve(TEMPO.fullAt);
    const lost = { customer, reason: 'patience', cancelledAttemptId: null } as const;
    bus.emit('customerLost', { ...lost, attended: false });
    expect(tempo.speed).toBeCloseTo(1.5);
    bus.emit('customerLost', { ...lost, attended: true });
    expect(tempo.speed).toBeLessThan(1.5);
  });
});
