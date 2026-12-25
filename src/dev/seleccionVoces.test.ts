import { describe, expect, it } from 'vitest';
import { AJUSTE_INICIAL, CLAVE, guardar, leer, textoParaElChat } from './seleccionVoces';
import { CLAVE_SELECCION as CLAVE_SONIDOS } from './seleccionSonidos';

function almacen(inicial?: string) {
  const datos = new Map<string, string>(inicial === undefined ? [] : [[CLAVE, inicial]]);
  return {
    getItem: (clave: string) => datos.get(clave) ?? null,
    setItem: (clave: string, valor: string) => void datos.set(clave, valor),
  };
}

describe('selección de la mesa de voces', () => {
  it('no usa el sitio de las otras mesas', () => {
    expect(CLAVE).not.toBe(CLAVE_SONIDOS);
  });

  it('guarda y vuelve a leer', () => {
    const sitio = almacen();
    const elegido = { abuela: { ...AJUSTE_INICIAL, opcion: 'A' as const, velocidad: 1.2 } };
    guardar(sitio, elegido);
    expect(leer(sitio)).toEqual(elegido);
  });

  it('lo roto se lee como vacío', () => {
    for (const roto of ['{', 'null', '[1]', '{"abuela":3}']) {
      expect(leer(almacen(roto))).toEqual({});
    }
  });

  it('escribe una línea por personaje tocado, en el orden de la mesa', () => {
    const texto = textoParaElChat(
      {
        abuela: { opcion: 'B', velocidad: 1.1, tono: 0.95 },
        alcalde: { opcion: 'ahora', velocidad: 1, tono: 1 },
        dormilon: { velocidad: 1.3, tono: 1 },
      },
      [
        ['alcalde', 'Alcalde'],
        ['abuela', 'Abuela'],
        ['dormilon', 'Dormilón'],
        ['pansin', 'Pansin'],
      ],
    );
    expect(texto.split('\n')).toEqual([
      'Voces elegidas:',
      '- Alcalde (alcalde): la de ahora, velocidad x1.00, tono x1.00',
      '- Abuela (abuela): opción B, velocidad x1.10, tono x0.95',
      '- Dormilón (dormilon): sin elegir, velocidad x1.30, tono x1.00',
    ]);
  });

  it('sin nada tocado lo dice', () => {
    expect(textoParaElChat({}, [['abuela', 'Abuela']])).toContain('Todavía');
  });
});
