import { describe, expect, it } from 'vitest';
import { AUDIO, DEFAULT_SETTINGS } from '../config';
import { loudness, mixGain, roleOf } from './mix';

const tone = (volume: number, length = 4410) =>
  Float32Array.from({ length }, (_, i) => volume * Math.sin(i / 5));

describe('la mezcla', () => {
  it('mide la energía, no el pico: un chasquido suena menos que un tono', () => {
    const click = new Float32Array(4410);
    click[100] = 1;
    expect(loudness(tone(0.5), 44_100)).toBeCloseTo(0.5 / Math.SQRT2, 1);
    expect(loudness(click, 44_100)).toBeLessThan(0.05);
    expect(loudness([], 44_100)).toBe(0);
  });

  it('iguala las acciones: la floja sube más, y nunca se dispara', () => {
    const { actionLoudness, actionGain } = AUDIO.mix;
    // Lo medido el 2026-12-26: «coger» y «estornudo», la más floja y la más fuerte.
    const [soft, strong] = [0.163, 0.491].map((loud) => loud * mixGain('action', loud));
    expect(soft).toBeCloseTo(actionLoudness);
    expect(strong! / soft!).toBeLessThan(1.4);
    expect(mixGain('action', 0.001)).toBe(actionGain.max);
    expect(mixGain('action', 0)).toBe(1);
  });

  it('una acción se oye más que un aviso, y un aviso más que una voz mientras se juega', () => {
    const usual = 0.27;
    const action = usual * mixGain('action', usual);
    const event = usual * mixGain('event', usual);
    const voice =
      (usual * AUDIO.mix.voiceWhilePlaying * DEFAULT_SETTINGS.voiceVolume) /
      DEFAULT_SETTINGS.sfxVolume;
    expect(action).toBeGreaterThan(event * 1.4);
    expect(event).toBeGreaterThan(voice * 1.4);
  });

  it('las escenas se quedan como las aprobó el autor', () => {
    expect(roleOf('intro.pedo')).toBe('scene');
    expect(roleOf('final.lluvia')).toBe('scene');
    expect(roleOf('moneda')).toBe('event');
    expect(mixGain('scene', 0.1)).toBe(1);
  });
});
