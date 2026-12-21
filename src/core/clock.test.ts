import { describe, expect, it } from 'vitest';
import { CLOCK_MAX_STEP_MS } from '../config';
import { createClock } from './clock';

/** Reloj sin recorte, para avanzar mucho tiempo de golpe. */
const unlimited = () => createClock({ maxStepMs: Infinity });

describe('reloj simulado', () => {
  it('avanzar suma tiempo y devuelve el delta simulado', () => {
    const clock = unlimited();
    expect(clock.nowMs).toBe(0);
    expect(clock.advance(16)).toBe(16);
    expect(clock.advance(30_000)).toBe(30_000);
    expect(clock.nowMs).toBe(30_016);
  });

  it('la escala de tiempo multiplica el delta', () => {
    const clock = unlimited();
    clock.setTimeScale(0.5);
    expect(clock.timeScale).toBe(0.5);
    expect(clock.advance(100)).toBe(50);
    clock.setTimeScale(2);
    expect(clock.advance(100)).toBe(200);
    expect(clock.nowMs).toBe(250);
  });

  it('un dt cero, negativo o no finito no hace avanzar el reloj', () => {
    const clock = createClock();
    for (const dt of [0, -16, Number.NaN, Infinity, -Infinity]) {
      expect(clock.advance(dt)).toBe(0);
    }
    expect(clock.nowMs).toBe(0);
  });

  it('un dt enorme (pestaña oculta) se recorta al máximo y el exceso se descarta', () => {
    const clock = createClock();
    expect(clock.advance(60_000)).toBe(CLOCK_MAX_STEP_MS);
    expect(clock.advance(1)).toBe(1);
    expect(clock.nowMs).toBe(CLOCK_MAX_STEP_MS + 1);
  });

  it('el recorte se aplica al tiempo real, antes de la escala', () => {
    const clock = createClock();
    clock.setTimeScale(2);
    expect(clock.advance(60_000)).toBe(CLOCK_MAX_STEP_MS * 2);
  });

  it('en pausa no avanza', () => {
    const clock = createClock();
    expect(clock.paused).toBe(false);
    clock.pause('menu');
    expect(clock.paused).toBe(true);
    expect(clock.advance(16)).toBe(0);
    expect(clock.nowMs).toBe(0);
  });

  it('solo se reanuda al quitar todos los motivos de pausa', () => {
    const clock = createClock();
    clock.pause('menu');
    clock.pause('hidden');
    clock.resume('hidden');
    expect(clock.paused).toBe(true);
    clock.resume('menu');
    expect(clock.paused).toBe(false);
    expect(clock.advance(16)).toBe(16);
  });

  it('repetir un motivo o quitar uno ausente no estropea nada', () => {
    const clock = createClock();
    clock.resume('menu');
    clock.pause('hidden');
    clock.pause('hidden');
    clock.resume('menu');
    expect(clock.paused).toBe(true);
    clock.resume('hidden');
    expect(clock.paused).toBe(false);
  });

  it('una escala cero, negativa o no finita lanza error y conserva la anterior', () => {
    const clock = createClock();
    clock.setTimeScale(0.5);
    for (const scale of [0, -1, Number.NaN, Infinity]) {
      expect(() => clock.setTimeScale(scale)).toThrow(RangeError);
    }
    expect(clock.timeScale).toBe(0.5);
  });
});

describe('pausa por girar el móvil', () => {
  it('es independiente de la pestaña oculta: quitar una no reanuda si sigue la otra', () => {
    const clock = createClock();
    clock.pause('rotate');
    clock.pause('hidden');
    clock.resume('rotate');
    expect(clock.advance(16)).toBe(0);
    clock.pause('rotate');
    clock.resume('hidden');
    expect(clock.advance(16)).toBe(0);
    clock.resume('rotate');
    expect(clock.advance(16)).toBe(16);
  });
});
