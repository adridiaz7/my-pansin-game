import { describe, expect, it } from 'vitest';
import { CHOICES, resolveSound } from './seleccion';
import { SFX_EFECTOS } from './sfx';

describe('selección de sonidos', () => {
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

  it('puede apuntar a un archivo grabado', () => {
    expect(resolveSound('caja', { caja: { file: 'caja.ogg' } })).toEqual({
      source: { kind: 'file', url: 'caja.ogg' },
      provisional: false,
    });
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
