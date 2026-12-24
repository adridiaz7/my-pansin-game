import { describe, expect, it } from 'vitest';
import {
  CLAVE_SELECCION,
  NINGUNA,
  anotar,
  contarElegidos,
  guardarSeleccion,
  leerSeleccion,
  marcarFavorita,
  seleccionVacia,
  textoSeleccion,
  type GrupoElegible,
} from './seleccionSonidos';

/** Almacén en memoria con la misma forma que localStorage. */
function almacenFalso(inicial: Record<string, string> = {}) {
  const datos = new Map(Object.entries(inicial));
  return {
    getItem: (clave: string) => datos.get(clave) ?? null,
    setItem: (clave: string, valor: string) => void datos.set(clave, valor),
  };
}

const GRUPOS: readonly GrupoElegible[] = [
  {
    tipo: 'efectos',
    id: 'acierto',
    nombre: 'Acierto',
    opciones: [
      { id: 'acierto-1', nombre: 'Ding de dos notas' },
      { id: 'acierto-2', nombre: 'Arpegio subiendo' },
    ],
  },
  {
    tipo: 'voces',
    id: 'abuela',
    nombre: 'Abuela',
    opciones: [{ id: 'abuela-1', nombre: 'Abuela aguda y lenta' }],
  },
];

describe('selección de la mesa de sonidos', () => {
  it('sin nada guardado, empieza vacía', () => {
    expect(leerSeleccion(almacenFalso())).toEqual(seleccionVacia());
  });

  it('la clave es pansin.dev.sonidos y nunca pansin.save', () => {
    expect(CLAVE_SELECCION).toBe('pansin.dev.sonidos');
    const almacen = almacenFalso();
    guardarSeleccion(almacen, seleccionVacia());
    expect(almacen.getItem('pansin.save')).toBeNull();
  });

  it('lo que se guarda se lee igual al recargar', () => {
    const almacen = almacenFalso();
    const elegida = anotar(
      marcarFavorita(seleccionVacia(), 'efectos', 'acierto', 'acierto-2'),
      'efectos',
      'acierto',
      'más agudo',
    );
    guardarSeleccion(almacen, elegida);
    expect(leerSeleccion(almacen)).toEqual(elegida);
  });

  it('un dato roto o de otra forma se ignora sin lanzar error', () => {
    expect(leerSeleccion(almacenFalso({ [CLAVE_SELECCION]: '{no es json' }))).toEqual(
      seleccionVacia(),
    );
    expect(leerSeleccion(almacenFalso({ [CLAVE_SELECCION]: '"texto"' }))).toEqual(seleccionVacia());
    const mezclado = almacenFalso({
      [CLAVE_SELECCION]: JSON.stringify({
        efectos: { acierto: { favorita: 'acierto-1', nota: '' }, malo: 3 },
      }),
    });
    expect(leerSeleccion(mezclado).efectos).toEqual({
      acierto: { favorita: 'acierto-1', nota: '' },
    });
  });

  it('marcar «ninguna» cuenta como elegido, y quitar la marca no', () => {
    const conNinguna = marcarFavorita(seleccionVacia(), 'voces', 'abuela', NINGUNA);
    expect(contarElegidos(conNinguna, GRUPOS)).toEqual({ elegidos: 1, total: 2 });
    const quitada = marcarFavorita(conNinguna, 'voces', 'abuela', null);
    expect(contarElegidos(quitada, GRUPOS)).toEqual({ elegidos: 0, total: 2 });
  });

  it('marcar no cambia la selección anterior', () => {
    const antes = seleccionVacia();
    marcarFavorita(antes, 'efectos', 'acierto', 'acierto-1');
    expect(antes.efectos).toEqual({});
  });

  it('el texto copiado nombra cada grupo, su elección y su nota', () => {
    let seleccion = marcarFavorita(seleccionVacia(), 'efectos', 'acierto', 'acierto-2');
    seleccion = anotar(seleccion, 'efectos', 'acierto', 'más alegre');
    seleccion = marcarFavorita(seleccion, 'voces', 'abuela', NINGUNA);
    const texto = textoSeleccion(seleccion, GRUPOS);
    expect(texto).toContain('- Acierto: "Arpegio subiendo" (acierto-2). Nota: más alegre');
    expect(texto).toContain('- Abuela: ninguna me gusta.');
    expect(texto.endsWith('\n')).toBe(true);
  });

  it('un grupo sin elegir aparece como «sin elegir»', () => {
    expect(textoSeleccion(seleccionVacia(), GRUPOS)).toContain('- Acierto: sin elegir.');
  });
});
