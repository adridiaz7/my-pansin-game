import { describe, expect, it } from 'vitest';
import { renderLayers } from '../audio/layers';
import { findEffect } from '../audio/sfx';
import {
  AHORA,
  CLAVE_INTRO,
  ESCENAS,
  MUSICA,
  leerMarcas,
  textoMarcas,
  urlTema,
} from './introCatalogo';
import { CAPAS } from './introSonidos';

const elementos = ESCENAS.flatMap((escena) => escena.elementos);

describe('la mesa de la intro', () => {
  it('cada elemento tiene su id, algo que elegir y, si hoy suena, un efecto que existe', () => {
    expect(new Set(elementos.map(({ id }) => id)).size).toBe(elementos.length);
    for (const { id, ahora, capas, voces, reales } of elementos) {
      if (ahora) expect(findEffect(ahora), id).toBeDefined();
      const opciones = [...(capas ?? []), ...(voces ?? []), ...(reales ?? [])].map((o) => o.id);
      expect(opciones.length, id).toBeGreaterThan(0);
      expect(new Set(opciones).size, id).toBe(opciones.length);
    }
  });

  it.each(Object.values(CAPAS).flat())('$id suena, no satura y es corto', ({ sonido }) => {
    const muestras = renderLayers(sonido, 22_050);
    const pico = muestras.reduce((max, v) => Math.max(max, Math.abs(v)), 0);
    expect(muestras.every(Number.isFinite)).toBe(true);
    expect(pico).toBeGreaterThan(0.1);
    expect(pico).toBeLessThanOrEqual(1);
    expect(muestras.length / 22_050).toBeLessThan(4);
  });

  it('los temas salen de la web de su autor y no se repiten', () => {
    const temas = MUSICA.flatMap((momento) => momento.temas);
    expect(new Set(temas.map(urlTema)).size).toBe(temas.length);
    for (const tema of temas) expect(new URL(urlTema(tema)).hostname).toBe('incompetech.com');
  });

  it('el texto recoge lo marcado, con sus notas, y una lectura rota no rompe nada', () => {
    const texto = textoMarcas({
      pedo: { elegido: 'real-518699', nota: 'más largo' },
      noche: { elegido: 'grillo-solo' },
      luz: { elegido: AHORA },
      libro: { nota: 'que cruja' },
      'musica-menu': { elegido: 'Farting Around' },
    });
    expect(texto).toContain('Música, Título y menú (musica-menu): Farting Around');
    expect(texto).toContain('real 518699 («FART - 2», SamuelGremaud). Nota: más largo');
    expect(texto).toContain('sintético grillo-solo');
    expect(texto).toContain('el de ahora (apagon)');
    expect(texto).toContain('(libro): sin elegir. Nota: que cruja');
    expect(textoMarcas({})).toBe('Todavía no has marcado nada.');
    expect(leerMarcas({ getItem: (clave) => (clave === CLAVE_INTRO ? '{roto' : null) })).toEqual(
      {},
    );
  });
});
