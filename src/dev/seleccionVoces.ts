/**
 * Lo que el autor marca en `mesa-voces.html`: se guarda en el navegador, aparte de las otras mesas,
 * y se convierte en un texto para pegar en el chat. Puro: el almacén se le pasa.
 */
import type { Manner } from '../audio/textVoice';

export const CLAVE = 'pansin.mesaVoces';

export interface Ajuste {
  readonly opcion?: Manner | 'ahora';
  readonly velocidad: number;
  readonly tono: number;
}
export type Elegido = Readonly<Record<string, Ajuste>>;

export const AJUSTE_INICIAL: Ajuste = { velocidad: 1, tono: 1 };

export interface Almacen {
  getItem(clave: string): string | null;
  setItem(clave: string, valor: string): void;
}

const esAjuste = (valor: unknown): valor is Ajuste =>
  typeof valor === 'object' &&
  valor !== null &&
  typeof (valor as Ajuste).velocidad === 'number' &&
  typeof (valor as Ajuste).tono === 'number';

export function leer(almacen: Almacen): Elegido {
  try {
    const datos: unknown = JSON.parse(almacen.getItem(CLAVE) ?? '{}');
    if (typeof datos !== 'object' || datos === null || Array.isArray(datos)) return {};
    return Object.fromEntries(Object.entries(datos).filter(([, valor]) => esAjuste(valor)));
  } catch {
    return {};
  }
}

export function guardar(almacen: Almacen, elegido: Elegido): void {
  almacen.setItem(CLAVE, JSON.stringify(elegido));
}

/** `personajes`: [id, nombre] en el orden de la mesa. */
export function textoParaElChat(
  elegido: Elegido,
  personajes: readonly (readonly [string, string])[],
): string {
  const lineas = personajes.flatMap(([id, nombre]) => {
    const ajuste = elegido[id];
    if (!ajuste) return [];
    const { opcion, velocidad, tono } = ajuste;
    if (!opcion && velocidad === 1 && tono === 1) return [];
    let que = 'sin elegir';
    if (opcion) que = opcion === 'ahora' ? 'la de ahora' : `opción ${opcion}`;
    return [
      `- ${nombre} (${id}): ${que}, velocidad x${velocidad.toFixed(2)}, tono x${tono.toFixed(2)}`,
    ];
  });
  if (lineas.length === 0) return 'Todavía no has marcado ninguna voz.';
  return ['Voces elegidas:', ...lineas].join('\n');
}
