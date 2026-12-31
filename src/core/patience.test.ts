import { describe, expect, it } from 'vitest';
import { PATIENCE_THRESHOLDS } from '../config';
import { createPatience } from './patience';

const { calmAbove, angryBelow } = PATIENCE_THRESHOLDS;
const DURATION = 10_000;
const make = () => createPatience({ durationMs: DURATION });
/** Tiempo que hay que esperar para que quede esa fracción de la barra. */
const until = (ratio: number) => DURATION * (1 - ratio);

describe('paciencia', () => {
  it('empieza llena y tranquila', () => {
    const patience = make();
    expect(patience.ratio).toBe(1);
    expect(patience.state).toBe('calm');
    expect(patience.depleted).toBe(false);
  });

  it('baja en proporción al tiempo y a su duración', () => {
    const short = make();
    const long = createPatience({ durationMs: DURATION * 2 });
    short.advance(DURATION / 4);
    long.advance(DURATION / 4);
    expect(short.ratio).toBeCloseTo(0.75);
    expect(long.ratio).toBeCloseTo(0.875);
  });

  it('justo en los dos umbrales está alterado; por encima tranquilo y por debajo enfadado', () => {
    const at = (ratio: number) => {
      const patience = make();
      patience.advance(until(ratio));
      return patience.state;
    };
    expect(at(calmAbove + 0.001)).toBe('calm');
    expect(at(calmAbove)).toBe('upset');
    expect(at(angryBelow)).toBe('upset');
    expect(at(angryBelow - 0.001)).toBe('angry');
  });

  it('los umbrales no se desvían al sumar muchos fotogramas', () => {
    // 16 ms, 1000/60 y décimas acumulan errores de coma flotante distintos.
    for (const [steps, dt] of [
      [1000, 16],
      [960, 1000 / 60],
      [160_000, 0.1],
    ] as const) {
      for (const threshold of [calmAbove, angryBelow]) {
        // La duración se elige para que tras `steps` fotogramas quede justo el umbral.
        const patience = createPatience({ durationMs: (steps * dt) / (1 - threshold) });
        for (let i = 0; i < steps; i++) patience.advance(dt);
        expect(patience.state).toBe('upset');
      }
    }
  });

  it('muchos fotogramas que suman la duración exacta la agotan', () => {
    const patience = createPatience({ durationMs: 16_000 });
    for (let i = 0; i < 960; i++) patience.advance(1000 / 60);
    expect(patience.depleted).toBe(true);
    expect(patience.ratio).toBe(0);
  });

  it('cada tipo puede traer sus propios umbrales', () => {
    const touchy = createPatience({
      durationMs: DURATION,
      thresholds: { calmAbove: 0.9, angryBelow: 0.8 },
    });
    touchy.advance(until(0.85));
    expect(touchy.state).toBe('upset');
    touchy.advance(DURATION * 0.1);
    expect(touchy.state).toBe('angry');
  });

  it('avisa del cambio de estado solo cuando ocurre', () => {
    const patience = make();
    expect(patience.advance(until(0.8))).toEqual([]);
    expect(patience.advance(DURATION * 0.3)).toEqual([
      { type: 'state', from: 'calm', to: 'upset' },
    ]);
    expect(patience.advance(1)).toEqual([]);
  });

  it('un avance grande avisa en orden: alterado, enfadado y agotada', () => {
    expect(make().advance(DURATION * 3)).toEqual([
      { type: 'state', from: 'calm', to: 'upset' },
      { type: 'state', from: 'upset', to: 'angry' },
      { type: 'depleted' },
    ]);
  });

  it('"agotada" sale una sola vez y la barra no baja de cero', () => {
    const patience = make();
    patience.advance(DURATION);
    expect(patience.depleted).toBe(true);
    expect(patience.advance(100)).toEqual([]);
    expect(patience.penalize(0.5)).toEqual([]);
    expect(patience.ratio).toBe(0);
    expect(patience.state).toBe('angry');
  });

  it('penalizar resta de golpe y avisa igual que el tiempo', () => {
    const patience = make();
    expect(patience.penalize(0.5)).toEqual([{ type: 'state', from: 'calm', to: 'upset' }]);
    expect(patience.ratio).toBeCloseTo(0.5);
    expect(patience.penalize(1)).toEqual([
      { type: 'state', from: 'upset', to: 'angry' },
      { type: 'depleted' },
    ]);
  });

  it('ignora un dt cero, negativo o no finito', () => {
    const patience = make();
    for (const dt of [0, -100, Number.NaN, Infinity]) {
      expect(patience.advance(dt)).toEqual([]);
    }
    expect(patience.ratio).toBe(1);
  });

  it('rechaza una penalización negativa o no finita', () => {
    for (const fraction of [-0.1, Number.NaN, Infinity]) {
      expect(() => make().penalize(fraction)).toThrow(RangeError);
    }
  });

  it('rechaza una duración imposible', () => {
    for (const durationMs of [0, -1, Number.NaN, Infinity]) {
      expect(() => createPatience({ durationMs })).toThrow(RangeError);
    }
  });

  it('rechaza umbrales imposibles', () => {
    for (const thresholds of [
      { calmAbove: 0.3, angryBelow: 0.6 },
      { calmAbove: 1, angryBelow: 0.3 },
      { calmAbove: 0.6, angryBelow: 0 },
      { calmAbove: Number.NaN, angryBelow: 0.3 },
    ]) {
      expect(() => createPatience({ durationMs: DURATION, thresholds })).toThrow(RangeError);
    }
  });
});

describe('tiempo que queda', () => {
  it('el tiempo que queda baja con el tiempo y con las penalizaciones', () => {
    const patience = make();
    expect(patience.remainingMs).toBe(DURATION);
    patience.advance(DURATION / 4);
    expect(patience.remainingMs).toBeCloseTo(DURATION * 0.75);
    patience.penalize(0.25);
    expect(patience.remainingMs).toBeCloseTo(DURATION * 0.5);
    patience.advance(DURATION);
    expect(patience.remainingMs).toBe(0);
  });
});

describe('recuperar paciencia', () => {
  it('devuelve una parte de la barra y avisa de la cara nueva, sin pasarse del máximo', () => {
    const patience = make();
    patience.penalize(0.8);
    expect(patience.state).toBe('angry');
    expect(patience.restore(0.25)).toEqual([{ type: 'state', from: 'angry', to: 'upset' }]);
    expect(patience.ratio).toBeCloseTo(0.45);
    patience.restore(1);
    expect(patience.ratio).toBe(1);
    expect(patience.state).toBe('calm');
  });

  it('a quien ya se le agotó no le devuelve nada', () => {
    const patience = make();
    patience.advance(DURATION);
    expect(patience.restore(0.5)).toEqual([]);
    expect(patience.depleted).toBe(true);
  });
});
