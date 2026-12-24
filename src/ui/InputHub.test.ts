import { describe, expect, it, vi } from 'vitest';
import { InputHub } from './InputHub';

const at = (pointerId: number, x = 1, y = 2) => ({ pointerId, x, y });

describe('InputHub', () => {
  it('avisa a los suscritos y deja de hacerlo al cancelar', () => {
    const hub = new InputHub();
    const handler = vi.fn();
    const off = hub.on('action', handler);
    hub.action();
    off();
    hub.action();
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('la dirección solo avisa cuando cambia, y se suelta con lo demás', () => {
    const hub = new InputHub();
    const steer = vi.fn();
    hub.on('steer', steer);
    hub.steer(-1);
    hub.steer(-1);
    hub.steer(1);
    hub.releaseAll();
    hub.releaseAll();
    expect(steer.mock.calls.map(([data]) => data)).toEqual([
      { direction: -1 },
      { direction: 1 },
      { direction: 0 },
    ]);
  });

  it('suelta como cancelados todos los punteros pulsados, una sola vez', () => {
    const hub = new InputHub();
    const up = vi.fn();
    hub.on('pointerUp', up);
    hub.pointerDown(at(1));
    hub.pointerDown(at(2));
    hub.pointerMove(at(2, 30, 40));
    hub.releaseAll();
    hub.releaseAll();
    expect(up.mock.calls).toEqual([
      [{ ...at(1), cancelled: true }],
      [{ ...at(2, 30, 40), cancelled: true }],
    ]);
  });

  it('una suelta normal no va marcada como cancelada', () => {
    const hub = new InputHub();
    const up = vi.fn();
    hub.on('pointerUp', up);
    hub.pointerDown(at(1));
    hub.pointerUp(at(1));
    expect(up).toHaveBeenCalledWith(at(1));
    expect(hub.isDown(1)).toBe(false);
  });
});
