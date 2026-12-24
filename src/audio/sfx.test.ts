import { beforeAll, describe, expect, it, vi } from 'vitest';
import { createRng } from '../core/rng';
import {
  PITCH_VARIATION,
  SFX_EFECTOS,
  findEffect,
  pitchVariation,
  toZzfxArray,
  type SfxVariant,
} from './sfx';

// ZzFX crea un AudioContext al cargarse. En Node no existe: se simula antes de importarlo.
let renderSamples: (params: Parameters<typeof toZzfxArray>[0]) => Float32Array<ArrayBuffer>;
beforeAll(async () => {
  vi.stubGlobal('AudioContext', class {});
  ({ renderSamples } = await import('./zzfxRender'));
});

const SAMPLE_RATE = 44100;
const MAX_DURATION_S = 1.5;

function peak(samples: Float32Array): number {
  let max = 0;
  for (const s of samples) max = Math.max(max, Math.abs(s));
  return max;
}

function rms(samples: Float32Array): number {
  let sum = 0;
  for (const s of samples) sum += s * s;
  return Math.sqrt(sum / Math.max(1, samples.length));
}

/** Cuenta las muestras que difieren de forma apreciable: distinguir ondas, no solo volúmenes. */
function differentSamples(a: Float32Array, b: Float32Array): number {
  const n = Math.min(a.length, b.length);
  let count = Math.abs(a.length - b.length);
  for (let i = 0; i < n; i++) if (Math.abs((a[i] ?? 0) - (b[i] ?? 0)) > 1e-3) count++;
  return count;
}

describe('catálogo de efectos (sfx.ts)', () => {
  it('los ids de efecto son únicos', () => {
    const ids = SFX_EFECTOS.map((effect) => effect.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('los ids de variante son únicos en todo el catálogo', () => {
    const ids = SFX_EFECTOS.flatMap((effect) => effect.variantes.map((v) => v.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(SFX_EFECTOS.map((effect) => [effect.id, effect] as const))(
    '%s tiene de 3 a 4 variantes con descripción',
    (_id, effect) => {
      expect(effect.variantes.length).toBeGreaterThanOrEqual(3);
      expect(effect.variantes.length).toBeLessThanOrEqual(4);
      for (const variant of effect.variantes) {
        expect(variant.descripcion.trim().length).toBeGreaterThan(0);
      }
    },
  );

  it('findEffect encuentra un efecto por su id', () => {
    expect(findEffect('acierto')?.nombre).toBe('Acierto');
    expect(findEffect('no-existe')).toBeUndefined();
  });

  it('toZzfxArray da 21 valores, con la aleatoriedad de ZzFX a 0 y los valores por defecto', () => {
    const list = toZzfxArray({ frequency: 440 });
    expect(list).toHaveLength(21);
    expect(list[0]).toBe(1); // volumen por defecto
    expect(list[1]).toBe(0); // aleatoriedad de ZzFX fijada a 0 (usa Math.random)
    expect(list[2]).toBe(440);
    expect(list[7]).toBe(1); // curva de forma por defecto
    expect(list[17]).toBe(1); // volumen del mantenimiento por defecto
  });

  it('la variación de tono está dentro de ±PITCH_VARIATION y es reproducible', () => {
    const a = createRng('semilla');
    const b = createRng('semilla');
    for (let i = 0; i < 50; i++) {
      const rate = pitchVariation(a);
      expect(rate).toBeGreaterThanOrEqual(1 - PITCH_VARIATION);
      expect(rate).toBeLessThanOrEqual(1 + PITCH_VARIATION);
      expect(rate).toBe(pitchVariation(b));
    }
  });

  it('todos los volúmenes están entre 0 y 1', () => {
    for (const effect of SFX_EFECTOS) {
      for (const variant of effect.variantes) {
        const volume = variant.params.volume ?? 1;
        expect(volume).toBeGreaterThan(0);
        expect(volume).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe('sonido generado por ZzFX', () => {
  const cases = SFX_EFECTOS.flatMap((effect) =>
    effect.variantes.map((variant) => [variant.id, variant] as const),
  );

  it.each(cases)(
    '%s: dura entre 0,02 y 1,5 s, no es silencio y no recorta',
    (_id, variant: SfxVariant) => {
      const samples = renderSamples(variant.params);
      const seconds = samples.length / SAMPLE_RATE;
      expect(seconds).toBeGreaterThan(0.02);
      expect(seconds).toBeLessThanOrEqual(MAX_DURATION_S);
      expect(peak(samples)).toBeGreaterThan(0.05);
      expect(peak(samples)).toBeLessThanOrEqual(1);
      expect(rms(samples)).toBeGreaterThan(0.005);
    },
  );

  it.each(SFX_EFECTOS.map((effect) => [effect.id, effect] as const))(
    '%s: sus variantes suenan distintas entre sí (no solo otro tono)',
    (_id, effect) => {
      const rendered = effect.variantes.map((variant) => renderSamples(variant.params));
      for (let i = 0; i < rendered.length; i++) {
        for (let j = i + 1; j < rendered.length; j++) {
          const a = rendered[i];
          const b = rendered[j];
          if (!a || !b) throw new Error('variante sin muestras');
          const total = Math.max(a.length, b.length);
          expect(differentSamples(a, b) / total).toBeGreaterThan(0.2);
        }
      }
    },
  );
});
