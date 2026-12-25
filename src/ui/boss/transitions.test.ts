import { describe, expect, it } from 'vitest';
import { BOSS_UI } from '../../config';
import { leaveFrame, raiseFrame, revealFrame, riseFrame } from './transitions';

const { leaveMs, leavePx, risePx, revealMs, raiseMs } = BOSS_UI.transition;

describe('el microjuego que corta el jefe', () => {
  it('cae y se desvanece, y después ya no está', () => {
    expect(leaveFrame(0)).toEqual({ offsetY: 0, alpha: 1 });
    const half = leaveFrame(leaveMs / 2)!;
    expect(half.offsetY).toBeGreaterThan(0);
    expect(half.offsetY).toBeLessThan(leavePx);
    expect(half.alpha).toBeCloseTo(0.5);
    expect(leaveFrame(leaveMs)).toBeNull();
  });
});

describe('la mesa del jefe', () => {
  it('sube desde abajo, se pasa un poco y acaba en su sitio exacto', () => {
    expect(riseFrame(0).offsetY).toBeCloseTo(risePx);
    expect(riseFrame(0).alpha).toBe(0);
    const offsets = Array.from({ length: 20 }, (_, i) => riseFrame(i / 20).offsetY);
    expect(Math.min(...offsets)).toBeLessThan(0);
    expect(Math.min(...offsets)).toBeGreaterThan(-risePx / 8);
    expect(riseFrame(1)).toEqual({ offsetY: 0, alpha: 1 });
  });
});

describe('la evaluación', () => {
  it('aparece acercándose y queda a su tamaño', () => {
    expect(revealFrame(0).alpha).toBe(0);
    expect(revealFrame(0).zoom).toBeGreaterThan(1);
    expect(revealFrame(revealMs)).toEqual({ alpha: 1, zoom: 1 });
    expect(revealFrame(revealMs * 4)).toEqual({ alpha: 1, zoom: 1 });
  });
});

describe('la persiana del día siguiente', () => {
  it('empieza cerrada y sube hasta desaparecer', () => {
    expect(raiseFrame(0)).toMatchObject({ down: 1, lift: 0, knocks: 3 });
    expect(raiseFrame(raiseMs - 1)!.lift).toBeGreaterThan(0.99);
    expect(raiseFrame(raiseMs)).toBeNull();
  });
});
