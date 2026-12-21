import { describe, expect, it } from 'vitest';
import { createEventBus } from './events';

interface TestEvents {
  coin: number;
  bell: undefined;
}

describe('bus de eventos', () => {
  it('cada suscriptor recibe los datos de su evento en orden de suscripción', () => {
    const bus = createEventBus<TestEvents>();
    const calls: string[] = [];
    bus.on('coin', (value) => calls.push(`a${value}`));
    bus.on('coin', (value) => calls.push(`b${value}`));
    bus.on('bell', () => calls.push('bell'));
    bus.emit('coin', 5);
    expect(calls).toEqual(['a5', 'b5']);
  });

  it('emitir sin suscriptores no hace nada', () => {
    expect(() => createEventBus<TestEvents>().emit('bell', undefined)).not.toThrow();
  });

  it('cancelar deja de avisar, y cancelar dos veces no afecta a otros', () => {
    const bus = createEventBus<TestEvents>();
    let calls = 0;
    const handler = () => calls++;
    const off = bus.on('coin', handler);
    bus.on('coin', handler);
    off();
    off();
    bus.emit('coin', 1);
    expect(calls).toBe(1);
  });

  it('quien se suscribe durante una emisión no recibe esa emisión', () => {
    const bus = createEventBus<TestEvents>();
    const late: number[] = [];
    const off = bus.on('coin', () => {
      off();
      bus.on('coin', (value) => late.push(value));
    });
    bus.emit('coin', 1);
    expect(late).toEqual([]);
    bus.emit('coin', 2);
    expect(late).toEqual([2]);
  });

  it('quien es cancelado durante una emisión ya no se ejecuta', () => {
    const bus = createEventBus<TestEvents>();
    let calls = 0;
    bus.on('coin', () => offSecond());
    const offSecond = bus.on('coin', () => calls++);
    bus.emit('coin', 1);
    expect(calls).toBe(0);
  });

  it('se puede emitir dentro de un manejador', () => {
    const bus = createEventBus<TestEvents>();
    const calls: string[] = [];
    bus.on('coin', () => {
      bus.emit('bell', undefined);
      calls.push('coin');
    });
    bus.on('bell', () => calls.push('bell'));
    bus.emit('coin', 1);
    expect(calls).toEqual(['bell', 'coin']);
  });

  it('si un manejador lanza un error, los demás se ejecutan y el error sale al final', () => {
    const bus = createEventBus<TestEvents>();
    const failure = new Error('roto');
    let calls = 0;
    bus.on('coin', () => {
      throw failure;
    });
    bus.on('coin', () => calls++);
    expect(() => bus.emit('coin', 1)).toThrow(failure);
    expect(calls).toBe(1);
  });

  it('si lanzan varios manejadores, salen juntos en un AggregateError', () => {
    const bus = createEventBus<TestEvents>();
    const failures = [new Error('uno'), new Error('dos')];
    for (const failure of failures) {
      bus.on('coin', () => {
        throw failure;
      });
    }
    let caught: unknown;
    try {
      bus.emit('coin', 1);
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(AggregateError);
    expect((caught as AggregateError).errors).toEqual(failures);
  });
});
