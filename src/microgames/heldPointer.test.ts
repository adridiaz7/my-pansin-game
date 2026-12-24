import { describe, expect, it } from 'vitest';
import { InputHub } from '../ui/InputHub';
import { trackHeld } from './heldPointer';

describe('el dedo puesto antes de empezar', () => {
  it('se recoge al empezar, donde está ahora', () => {
    const input = new InputHub();
    const held = trackHeld(input);
    input.pointerDown({ x: 10, y: 20, pointerId: 3 });
    input.pointerMove({ x: 50, y: 60, pointerId: 3 });
    expect(held.take()).toMatchObject({ x: 50, y: 60, pointerId: 3 });
  });

  it('si se levanta antes, o si nadie toca, no hay nada que recoger', () => {
    const input = new InputHub();
    const held = trackHeld(input);
    // Un ratón que se mueve sin pulsar no es un dedo puesto.
    input.pointerMove({ x: 1, y: 1, pointerId: 1 });
    expect(held.take()).toBeUndefined();
    const again = trackHeld(input);
    input.pointerDown({ x: 10, y: 20, pointerId: 1 });
    input.pointerUp({ x: 10, y: 20, pointerId: 1 });
    expect(again.take()).toBeUndefined();
  });

  it('con dos dedos manda el primero, y otro que se levante no lo suelta', () => {
    const input = new InputHub();
    const held = trackHeld(input);
    input.pointerDown({ x: 10, y: 20, pointerId: 1 });
    input.pointerDown({ x: 90, y: 90, pointerId: 2 });
    input.pointerUp({ x: 90, y: 90, pointerId: 2 });
    expect(held.take()).toMatchObject({ x: 10, y: 20, pointerId: 1 });
  });

  it('al recogerlo deja de escuchar', () => {
    const input = new InputHub();
    const held = trackHeld(input);
    held.take();
    input.pointerDown({ x: 10, y: 20, pointerId: 1 });
    expect(held.take()).toBeUndefined();
  });
});
