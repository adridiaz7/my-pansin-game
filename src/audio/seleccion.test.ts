import { describe, expect, it } from 'vitest';
import { CHOICES, VOICE_CHOICES, resolveSound } from './seleccion';
import { SFX_EFECTOS } from './sfx';
import { VOICES, type VoiceId } from './voices';

describe('selección de voces', () => {
  it('cada voz elegida existe entre las propuestas de su personaje', () => {
    for (const [voiceId, choice] of Object.entries(VOICE_CHOICES)) {
      const propuestas = VOICES[voiceId as VoiceId];
      expect(
        propuestas.some((p) => p.id === choice),
        `${voiceId}: ${String(choice)}`,
      ).toBe(true);
    }
  });

  it('el luchador no tiene voz elegida', () => {
    expect(VOICE_CHOICES.luchador).toBeUndefined();
  });
});

describe('selección de sonidos', () => {
  it('todos los efectos del catálogo tienen uno elegido', () => {
    expect(Object.keys(CHOICES).sort()).toEqual(SFX_EFECTOS.map(({ id }) => id).sort());
  });

  it('uno de dibujos animados suena por capas, con el sintético de siempre por si aún se prepara', () => {
    const resolved = resolveSound('acierto', { acierto: 'acierto-goofy-2' });
    expect(resolved).toMatchObject({
      source: {
        kind: 'recorded',
        name: 'acierto',
        sound: { kind: 'layered', sound: { volume: 0.6 } },
        fallback: { id: 'acierto-1' },
      },
      provisional: false,
    });
  });

  it('sin elección, cada efecto usa su primera variante y queda como provisional', () => {
    for (const effect of SFX_EFECTOS) {
      expect(resolveSound(effect.id, {})).toEqual({
        source: { kind: 'zzfx', variant: effect.variantes[0] },
        provisional: true,
      });
    }
  });

  it('una variante elegida sustituye a la provisional', () => {
    const resolved = resolveSound('acierto', { acierto: 'acierto-3' });
    expect(resolved?.provisional).toBe(false);
    expect(resolved?.source).toMatchObject({ variant: { id: 'acierto-3' } });
  });

  it('una grabación lleva su sustituto; una receta por capas no lo necesita', () => {
    expect(resolveSound('intro.zapato', {})?.source).toMatchObject({
      kind: 'recorded',
      sound: { kind: 'clip', id: '411198' },
      fallback: { id: 'plop-1' },
    });
    expect(resolveSound('intro.chichon', {})?.source).not.toHaveProperty('fallback');
  });

  it('un nombre sin efecto no resuelve, ni aunque sea una propiedad de cualquier objeto', () => {
    expect(resolveSound('no_existe', {})).toBeUndefined();
    expect(resolveSound('toString', {})).toBeUndefined();
  });

  it('una variante que no es de ese efecto cae en la primera, como provisional', () => {
    const resolved = resolveSound('acierto', { acierto: 'fallo-2' });
    expect(resolved?.provisional).toBe(true);
    expect(resolved?.source).toMatchObject({ variant: { id: 'acierto-1' } });
  });

  it('lo elegido en el archivo existe en el catálogo', () => {
    for (const [name, choice] of Object.entries(CHOICES)) {
      expect(resolveSound(name, CHOICES)?.provisional, `${name}: ${String(choice)}`).toBe(false);
    }
  });
});
