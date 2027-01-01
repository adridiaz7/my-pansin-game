import { describe, expect, it, vi } from 'vitest';
import type { StepRequest } from '../shop/orderRunner';
import { COOK, cookFrame, createForceLauncher } from './forceTimeline';

const order = (customerId: number, kind: StepRequest['kind'] = 'first') => {
  const settle = vi.fn();
  const request = { attempt: { id: 1, customerId }, kind, settle } as unknown as StepRequest;
  return { request, settle };
};
function setUp(forced: number | null) {
  const hands = { busy: false, launch: vi.fn(), abort: vi.fn() };
  return { hands, launcher: createForceLauncher(hands, () => forced) };
}

describe('los pedidos de la Fuerza', () => {
  it('los demás se abren como siempre', () => {
    const { hands, launcher } = setUp(7);
    const { request } = order(3);
    launcher.launch(request);
    expect(hands.launch).toHaveBeenCalledWith(request);
    expect(launcher).toMatchObject({ busy: false, cookingMs: null });
  });

  it('el suyo no abre ningún microjuego, y sale bien al acabar', () => {
    const { hands, launcher } = setUp(7);
    const { request, settle } = order(7);
    launcher.launch(request);
    launcher.tick(COOK.served - 1);
    expect(launcher.busy).toBe(true);
    expect(settle).not.toHaveBeenCalled();
    launcher.tick(1);
    expect(settle).toHaveBeenCalledExactlyOnceWith(true);
    expect(launcher.busy).toBe(false);
    expect(hands.launch).not.toHaveBeenCalled();
  });

  it('si lleva varios pasos, los siguientes se dan por hechos', () => {
    const { launcher } = setUp(7);
    const { request, settle } = order(7, 'next');
    launcher.launch(request);
    launcher.tick(16);
    expect(settle).toHaveBeenCalledWith(true);
  });

  it('si el cliente se harta a medias, se deja sin más', () => {
    const { launcher } = setUp(7);
    const { request, settle } = order(7);
    launcher.launch(request);
    launcher.tick(500);
    launcher.abort();
    launcher.tick(9_000);
    expect(settle).not.toHaveBeenCalled();
    expect(launcher.busy).toBe(false);
  });

  it('primero se hace y luego vuela al cliente', () => {
    expect(cookFrame(COOK.done - 1)).toMatchObject({ done: false, flight: 0 });
    expect(cookFrame(COOK.done)).toMatchObject({ done: true, flight: 0 });
    expect(cookFrame(COOK.served)).toMatchObject({ done: true, flight: 1, hand: 0 });
  });
});
