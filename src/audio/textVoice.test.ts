import { describe, expect, it } from 'vitest';
import { renderLayers } from './layers';
import { SPEECH_STYLES } from './speechStyles';
import { MANNERS, speakText, type Manner } from './textVoice';
import { MOODS, VOICES, type VoiceId } from './voices';

const SAMPLE_RATE = 22_050;
const PHRASE = '¿Vecinos? ¡Mi estatua!';

const samples = (id: VoiceId, manner: Manner, text = PHRASE) =>
  renderLayers(speakText(SPEECH_STYLES[id], manner, text, 'tranquilo').sound, SAMPLE_RATE);
const peak = (data: Float32Array) => data.reduce((max, s) => Math.max(max, Math.abs(s)), 0);
/** Cuánto cambia la señal de una muestra a otra: mide lo agudo que es. */
const brightness = (data: Float32Array) => {
  let change = 0;
  let energy = 0;
  for (let i = 1; i < data.length; i++) {
    change += (data[i]! - data[i - 1]!) ** 2;
    energy += data[i]! ** 2;
  }
  return change / energy;
};

describe('decir una frase', () => {
  it('cada voz tiene su estilo', () => {
    expect(Object.keys(SPEECH_STYLES).sort()).toEqual(Object.keys(VOICES).sort());
  });

  it.each(MANNERS)('manera %s: suena en los tres estados sin saturar', (manner) => {
    for (const mood of MOODS) {
      const spoken = speakText(SPEECH_STYLES.abuela, manner, PHRASE, mood);
      const data = renderLayers(spoken.sound, SAMPLE_RATE);
      expect(data.every(Number.isFinite), mood).toBe(true);
      expect(peak(data), mood).toBeGreaterThan(0.3);
      expect(peak(data), mood).toBeLessThanOrEqual(1);
    }
  });

  it('las sílabas van entre 6 y 9 por segundo, y alterado corre más', () => {
    const text = 'Joven, vengo a por mi estatua de tamaño natural.';
    const calm = speakText(SPEECH_STYLES.alcalde, 'A', text, 'tranquilo');
    const rate = calm.units / calm.speechS;
    expect(rate).toBeGreaterThan(6);
    expect(rate).toBeLessThan(9);
    expect(speakText(SPEECH_STYLES.alcalde, 'A', text, 'alterado').totalS).toBeLessThan(
      calm.totalS,
    );
  });

  it('los ajustes de velocidad y tono se notan', () => {
    const style = SPEECH_STYLES.alcalde;
    const base = speakText(style, 'A', PHRASE, 'tranquilo');
    const fast = speakText(style, 'A', PHRASE, 'tranquilo', { velocidad: 1.5, tono: 2 });
    expect(fast.totalS).toBeLessThan(base.totalS * 0.75);
    expect(fast.hz).toBeCloseTo(base.hz * 2);
  });

  it('las marcas van en orden y señalan trozos de la frase', () => {
    for (const manner of MANNERS) {
      const { marks } = speakText(SPEECH_STYLES.dormilon, manner, PHRASE, 'tranquilo');
      expect(marks.length).toBeGreaterThan(3);
      marks.forEach((mark, i) => {
        expect(mark.atS).toBeGreaterThanOrEqual(marks[i - 1]?.atS ?? 0);
        expect(PHRASE.slice(mark.from, mark.to)).toMatch(/\p{L}/u);
      });
    }
  });

  it('la misma frase suena igual cada vez y las vocales cambian el sonido', () => {
    expect(samples('alcalde', 'A')).toEqual(samples('alcalde', 'A'));
    expect(samples('alcalde', 'A', 'aaaa')).not.toEqual(samples('alcalde', 'A', 'iiii'));
  });

  it('una «s» mete ruido agudo que una «m» no tiene', () => {
    expect(brightness(samples('alcalde', 'A', 'sasasa'))).toBeGreaterThan(
      2 * brightness(samples('alcalde', 'A', 'mamama')),
    );
  });

  it('sin letras que decir, silencio sin romperse', () => {
    for (const manner of MANNERS) {
      for (const text of ['', '¡¿…?!', '🍞 +€']) {
        const spoken = speakText(SPEECH_STYLES.abuela, manner, text, 'tranquilo');
        expect(renderLayers(spoken.sound, SAMPLE_RATE).every(Number.isFinite)).toBe(true);
        expect(spoken.units).toBe(0);
      }
    }
  });
});
