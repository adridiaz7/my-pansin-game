import { describe, expect, it } from 'vitest';
import { InputHub } from './InputHub';
import type { PointerPosition } from '../core/input';
import { createScopedInput, viewedInput } from './scopedInput';

const area = { x: 100, y: 100, width: 200, height: 100 };
const inside = { x: 150, y: 150, pointerId: 1 };
const outside = { x: 10, y: 10, pointerId: 1 };

function setup() {
  const hub = new InputHub();
  const scoped = createScopedInput(hub, area);
  const log: string[] = [];
  for (const event of ['pointerDown', 'pointerMove', 'pointerUp', 'action'] as const) {
    scoped.on(event, () => log.push(event));
  }
  return { hub, scoped, log };
}

describe('entrada de un microjuego', () => {
  it('recibe lo que empieza dentro de su zona, aunque se suelte fuera', () => {
    const { hub, log } = setup();
    hub.pointerDown(inside);
    hub.pointerMove(outside);
    hub.pointerUp(outside);
    expect(log).toEqual(['pointerDown', 'pointerMove', 'pointerUp']);
  });

  it('no recibe la pulsación que empieza fuera, ni su arrastre ni su suelta', () => {
    const { hub, log } = setup();
    hub.pointerDown(outside);
    hub.pointerMove(inside);
    hub.pointerUp(inside);
    expect(log).toEqual([]);
  });

  it('tras soltar una pulsación de fuera, vuelve a recibir el movimiento del ratón', () => {
    const { hub, log } = setup();
    hub.pointerDown(outside);
    hub.pointerUp(outside);
    hub.pointerMove(inside);
    expect(log).toEqual(['pointerMove']);
  });

  it('recibe la dirección del teclado, aunque haya una pulsación de fuera', () => {
    const { hub, scoped } = setup();
    const seen: number[] = [];
    scoped.on('steer', ({ direction }) => seen.push(direction));
    hub.pointerDown(outside);
    hub.steer(1);
    expect(seen).toEqual([1]);
  });

  it('recibe el movimiento sin pulsar y la acción', () => {
    const { hub, log } = setup();
    hub.pointerMove(inside);
    hub.action();
    expect(log).toEqual(['pointerMove', 'action']);
  });

  it('cuenta las suscripciones vivas y las corta todas al cerrar', () => {
    const { hub, scoped, log } = setup();
    expect(scoped.liveCount).toBe(4);
    const off = scoped.on('action', () => {});
    off();
    off();
    expect(scoped.liveCount).toBe(4);
    scoped.close();
    expect(scoped.liveCount).toBe(0);
    hub.pointerDown(inside);
    hub.action();
    expect(log).toEqual([]);
  });
});

describe('entrada de un microjuego encogido', () => {
  // A la mitad: su zona de 200 × 100 en (100, 100) se ve de 100 × 50 en (400, 300).
  const view = { scale: 0.5, world: { x: 100, y: 100 }, screen: { x: 400, y: 300 } };
  const listen = () => {
    const hub = new InputHub();
    const got: PointerPosition[] = [];
    createScopedInput(hub, area, view).on('pointerDown', (data) => got.push(data));
    return { hub, got };
  };

  it('los toques le llegan en las medidas de su dibujo, y lo de fuera sigue sin ser suyo', () => {
    const { hub, got } = listen();
    hub.pointerDown({ x: 450, y: 325, pointerId: 1 });
    hub.pointerDown({ x: 510, y: 325, pointerId: 2 });
    expect(got).toEqual([{ x: 200, y: 150, pointerId: 1 }]);
  });

  it('el bot señala en su dibujo y acierta en pantalla', () => {
    const { hub, got } = listen();
    viewedInput(hub, view).pointerDown(inside);
    expect(got).toEqual([inside]);
  });
});
