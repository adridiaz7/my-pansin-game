import { describe, expect, it } from 'vitest';
import { findEffect } from '../audio/sfx';
import {
  ENLACE_PROPIO,
  SONIDOS_REALES,
  analizarEnlace,
  anotarReal,
  contarElegidosReales,
  guardarSeleccionReal,
  leerSeleccionReal,
  marcarConfirmada,
  marcarFavoritaReal,
  ponerEnlacePropio,
  seleccionRealVacia,
  textoSeleccionReal,
  urlBuscarMas,
  urlFicha,
  urlReproductor,
  CLAVE_SONIDOS_REALES,
} from './sonidosReales';
import { NINGUNA } from './seleccionSonidos';

class AlmacenFalso implements Pick<Storage, 'getItem' | 'setItem'> {
  private readonly datos = new Map<string, string>();
  getItem(clave: string): string | null {
    return this.datos.get(clave) ?? null;
  }
  setItem(clave: string, valor: string): void {
    this.datos.set(clave, valor);
  }
}

describe('catálogo de sonidos reales', () => {
  it('cada sonido apunta a un id que existe en SFX_EFECTOS', () => {
    for (const sonido of SONIDOS_REALES) {
      expect(findEffect(sonido.idSfx), sonido.idSfx).toBeDefined();
    }
  });

  it('ningún sonido aparece dos veces y sus candidatos no se repiten dentro del mismo', () => {
    const idsSfx = SONIDOS_REALES.map((s) => s.idSfx);
    expect(new Set(idsSfx).size).toBe(idsSfx.length);
    for (const sonido of SONIDOS_REALES) {
      const ids = sonido.candidatos.map((c) => c.id);
      expect(new Set(ids).size, sonido.idSfx).toBe(ids.length);
    }
  });

  it('todos los candidatos llevan licencia CC0 según el buscador y sin comprobar', () => {
    for (const sonido of SONIDOS_REALES) {
      for (const cand of sonido.candidatos) {
        expect(cand.licencia).toBe('CC0');
        expect(cand.comprobada).toBe(false);
      }
    }
  });

  it('las fichas y los reproductores son enlaces de freesound.org bien formados', () => {
    for (const sonido of SONIDOS_REALES) {
      for (const cand of sonido.candidatos) {
        const ficha = new URL(urlFicha(cand));
        expect(ficha.protocol).toBe('https:');
        expect(ficha.hostname).toBe('freesound.org');
        expect(ficha.pathname).toBe(`/people/${encodeURIComponent(cand.autor)}/sounds/${cand.id}/`);
        expect(new URL(urlReproductor(cand.id)).hostname).toBe('freesound.org');
      }
    }
  });

  it('«Buscar más» lleva el filtro CC0 con la forma ya comprobada', () => {
    const enlace = new URL(urlBuscarMas('door slam'));
    expect(enlace.hostname).toBe('freesound.org');
    expect(enlace.pathname).toBe('/search/');
    expect(enlace.searchParams.get('q')).toBe('door slam');
    expect(enlace.searchParams.get('f')).toBe('license:"Creative Commons 0"');
  });

  it('las duraciones no inventan datos: null cuando no constan', () => {
    const sinDato = SONIDOS_REALES.flatMap((s) => s.candidatos).filter((c) => c.duracion === null);
    expect(sinDato.length).toBeGreaterThan(0);
  });
});

describe('analizarEnlace', () => {
  it('acepta https de freesound.org', () => {
    expect(analizarEnlace('https://freesound.org/people/x/sounds/1/')).toEqual({
      tipo: 'freesound',
      url: 'https://freesound.org/people/x/sounds/1/',
    });
  });

  it('acepta otro host, pero como externo para avisar de la licencia', () => {
    expect(analizarEnlace('https://ejemplo.com/sonido.wav').tipo).toBe('externo');
  });

  it('rechaza lo que no es una web https', () => {
    expect(analizarEnlace('').tipo).toBe('no-valido');
    expect(analizarEnlace('no es un enlace').tipo).toBe('no-valido');
    expect(analizarEnlace('javascript:alert(1)').tipo).toBe('no-valido');
    expect(analizarEnlace('http://freesound.org/s/1/').tipo).toBe('no-valido');
  });
});

describe('selección real', () => {
  const primero = SONIDOS_REALES.find((s) => s.candidatos.length > 0);
  if (!primero) throw new Error('El catálogo no tiene candidatos');
  const cand = primero.candidatos[0];
  if (!cand) throw new Error('Sin candidato');

  it('empieza vacía y cuenta cero elegidos', () => {
    expect(contarElegidosReales(seleccionRealVacia())).toEqual({
      elegidos: 0,
      total: SONIDOS_REALES.length,
    });
  });

  it('marcar una favorita, una nota, un enlace propio y una confirmación se conserva al guardar', () => {
    let s = marcarFavoritaReal(seleccionRealVacia(), primero.idSfx, String(cand.id));
    s = anotarReal(s, primero.idSfx, 'suena a cuento');
    s = ponerEnlacePropio(s, primero.idSfx, 'https://freesound.org/s/9/');
    s = marcarConfirmada(s, cand.id, true);
    const almacen = new AlmacenFalso();
    guardarSeleccionReal(almacen, s);
    const leida = leerSeleccionReal(almacen);
    expect(leida.seleccion.efectos[primero.idSfx]).toEqual({
      favorita: String(cand.id),
      nota: 'suena a cuento',
    });
    expect(leida.enlaces[primero.idSfx]).toBe('https://freesound.org/s/9/');
    expect(leida.confirmadas).toEqual([cand.id]);
    expect(contarElegidosReales(leida).elegidos).toBe(1);
  });

  it('usa su propia clave, distinta de la de la mesa principal', () => {
    expect(CLAVE_SONIDOS_REALES).toBe('pansin.dev.sonidosReales');
    expect(CLAVE_SONIDOS_REALES).not.toBe('pansin.dev.sonidos');
  });

  it('una lectura rota devuelve selección vacía y no lanza', () => {
    const almacen = new AlmacenFalso();
    almacen.setItem(CLAVE_SONIDOS_REALES, '{no es json');
    expect(leerSeleccionReal(almacen)).toEqual(seleccionRealVacia());
  });

  it('el texto para el chat recoge la elección, el enlace y la confirmación', () => {
    let s = marcarFavoritaReal(seleccionRealVacia(), primero.idSfx, String(cand.id));
    s = marcarConfirmada(s, cand.id, false);
    const texto = textoSeleccionReal(s);
    expect(texto).toContain(`"${cand.titulo}" (${cand.id})`);
    expect(texto).toContain(urlFicha(cand));
    expect(texto).toContain('CC0 según el buscador, sin confirmar');
  });

  it('«ninguna» y «mi enlace» salen como tales en el texto', () => {
    let s = marcarFavoritaReal(seleccionRealVacia(), primero.idSfx, NINGUNA);
    expect(textoSeleccionReal(s)).toContain('ninguna me gusta');
    s = marcarFavoritaReal(s, primero.idSfx, ENLACE_PROPIO);
    s = ponerEnlacePropio(s, primero.idSfx, 'https://ejemplo.com/a.wav');
    expect(textoSeleccionReal(s)).toContain('revisar la licencia');
  });
});
