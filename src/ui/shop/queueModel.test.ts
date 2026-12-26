import { describe, expect, it } from 'vitest';
import { CLIENT_SPRITE } from '../client/clientArt';
import { BUBBLE, SLOT_X, slotRect } from './queueLayout';
import { createQueueModel } from './queueModel';

const customer = (id: number) => ({ id, type: 'abuela' as const, mood: 'calm' as const });

/** Avanza a saltos de un fotograma y devuelve lo más alto que ha estado alguien. */
function run(model: ReturnType<typeof createQueueModel>, ms: number) {
  let lowestDrop = 0;
  for (let left = ms; left > 0; left -= 16) {
    model.advance(Math.min(16, left));
    for (const actor of model.actors) lowestDrop = Math.min(lowestDrop, actor.drop);
  }
  return lowestDrop;
}

const actor = (model: ReturnType<typeof createQueueModel>, id: number) =>
  model.actors.find((item) => item.id === id);

describe('huecos de la cola', () => {
  it('el atendido va a la izquierda y los demás en orden de llegada', () => {
    expect([...SLOT_X].sort((a, b) => a - b)).toEqual([...SLOT_X]);
  });

  it('las zonas tocables miden al menos 80×80 y no se pisan', () => {
    const rects = SLOT_X.map((_, i) => slotRect(i));
    for (const [i, rect] of rects.entries()) {
      expect(rect.width).toBeGreaterThanOrEqual(80);
      expect(rect.height).toBeGreaterThanOrEqual(80);
      const next = rects[i + 1];
      if (next) expect(rect.x + rect.width).toBeLessThanOrEqual(next.x);
    }
  });

  it('el bocadillo cabe entre el atendido y el segundo', () => {
    expect(BUBBLE.x).toBeGreaterThanOrEqual(SLOT_X[0]! + CLIENT_SPRITE.width / 2);
    expect(BUBBLE.x + BUBBLE.width).toBeLessThanOrEqual(SLOT_X[1]! - CLIENT_SPRITE.width / 2);
  });
});

describe('movimiento de la cola', () => {
  it('quien llega entra andando por la derecha hasta su hueco', () => {
    const model = createQueueModel();
    model.sync([customer(1)]);
    expect(actor(model, 1)!.x).toBeGreaterThan(1000);
    expect(model.hasArrived(1)).toBe(false);
    run(model, 3000);
    expect(actor(model, 1)).toMatchObject({ x: SLOT_X[0], drop: 0, swayX: 0 });
    expect(model.hasArrived(1)).toBe(true);
  });

  it('al avanzar la cola se desliza hacia la izquierda', () => {
    const model = createQueueModel();
    model.sync([customer(1), customer(2)]);
    run(model, 3000);
    model.leave(1, 'served');
    model.sync([customer(2)]);
    // Primero deja celebrar al servido.
    run(model, 350);
    expect(actor(model, 2)!.x).toBeLessThan(SLOT_X[1]!);
    expect(actor(model, 2)!.x).toBeGreaterThan(SLOT_X[0]!);
  });

  it('el servido celebra en su sitio medio segundo, y la cola le deja un momento', () => {
    const model = createQueueModel();
    model.sync([customer(1), customer(2)]);
    run(model, 3000);
    model.leave(1, 'served');
    model.sync([customer(2)]);
    run(model, 200);
    expect(actor(model, 2)!.x).toBe(SLOT_X[1]);
    run(model, 300);
    expect(actor(model, 1)!.x).toBe(SLOT_X[0]);
    expect(actor(model, 2)!.x).toBeLessThan(SLOT_X[1]!);
  });

  it('el servido se va contento por la izquierda y desaparece', () => {
    const model = createQueueModel();
    model.sync([customer(1)]);
    run(model, 3000);
    model.leave(1, 'served');
    model.sync([]);
    run(model, 800);
    expect(actor(model, 1)).toMatchObject({ leaving: 'served', mood: 'calm' });
    expect(actor(model, 1)!.x).toBeLessThan(SLOT_X[0]!);
    run(model, 3000);
    expect(model.actors).toEqual([]);
  });

  it('el que se pierde se enfada, se hunde tras el mostrador y desaparece', () => {
    const model = createQueueModel();
    model.sync([customer(1)]);
    run(model, 3000);
    model.leave(1, 'lost');
    model.sync([]);
    run(model, 600);
    expect(actor(model, 1)).toMatchObject({ x: SLOT_X[0], mood: 'angry' });
    expect(actor(model, 1)!.drop).toBeGreaterThan(0.1);
    run(model, 600);
    expect(model.actors).toEqual([]);
  });

  it('nadie sube nunca: no asoma hueco bajo el sprite', () => {
    const model = createQueueModel();
    model.sync([customer(1), customer(2)]);
    const first = run(model, 3000);
    model.leave(1, 'served');
    model.leave(2, 'lost');
    expect(Math.min(first, run(model, 3000))).toBe(0);
  });

  it('al negarse menea y vuelve a su sitio', () => {
    const model = createQueueModel();
    model.sync([customer(1)]);
    run(model, 3000);
    model.refuse(1);
    run(model, 100);
    expect(actor(model, 1)!.swayX).not.toBe(0);
    run(model, 600);
    expect(actor(model, 1)!.swayX).toBe(0);
  });
});
