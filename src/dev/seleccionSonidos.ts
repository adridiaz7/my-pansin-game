/**
 * Lógica pura de la mesa de sonidos: qué ha elegido el autor, cómo se guarda y cómo se copia.
 * No toca el DOM ni el audio. Se guarda en localStorage con la clave `pansin.dev.sonidos`
 * (nunca `pansin.save`, que es la partida).
 */

export const CLAVE_SELECCION = 'pansin.dev.sonidos';
/** Valor de «ninguna me gusta». */
export const NINGUNA = 'ninguna';

/** Lo que se marca de un grupo: una variante o propuesta, «ninguna» o nada todavía. */
export interface Eleccion {
  readonly favorita: string | null;
  readonly nota: string;
}

export interface Seleccion {
  readonly efectos: Readonly<Record<string, Eleccion>>;
  readonly voces: Readonly<Record<string, Eleccion>>;
}

export type TipoGrupo = 'efectos' | 'voces';

export interface OpcionElegible {
  readonly id: string;
  readonly nombre: string;
}

/** Un sonido o una voz que se puede elegir (una fila de la mesa). */
export interface GrupoElegible {
  readonly tipo: TipoGrupo;
  readonly id: string;
  readonly nombre: string;
  readonly opciones: readonly OpcionElegible[];
}

const SIN_ELEGIR: Eleccion = { favorita: null, nota: '' };

export function seleccionVacia(): Seleccion {
  return { efectos: {}, voces: {} };
}

function esEleccion(valor: unknown): valor is Eleccion {
  if (typeof valor !== 'object' || valor === null) return false;
  const { favorita, nota } = valor as Record<string, unknown>;
  return (favorita === null || typeof favorita === 'string') && typeof nota === 'string';
}

function leerGrupo(valor: unknown): Record<string, Eleccion> {
  if (typeof valor !== 'object' || valor === null) return {};
  const limpio: Record<string, Eleccion> = {};
  for (const [id, eleccion] of Object.entries(valor)) {
    if (esEleccion(eleccion)) limpio[id] = { favorita: eleccion.favorita, nota: eleccion.nota };
  }
  return limpio;
}

/**
 * Lee la selección guardada. Si no hay nada o está rota, devuelve una vacía (nunca lanza).
 * `clave` por defecto es la de la mesa principal; la mesa de sonidos reales usa la suya.
 */
export function leerSeleccion(
  almacen: Pick<Storage, 'getItem'>,
  clave: string = CLAVE_SELECCION,
): Seleccion {
  let bruto: string | null;
  try {
    bruto = almacen.getItem(clave);
  } catch {
    return seleccionVacia();
  }
  if (!bruto) return seleccionVacia();
  try {
    const datos = JSON.parse(bruto) as Record<string, unknown>;
    return { efectos: leerGrupo(datos['efectos']), voces: leerGrupo(datos['voces']) };
  } catch {
    return seleccionVacia();
  }
}

export function guardarSeleccion(almacen: Pick<Storage, 'setItem'>, seleccion: Seleccion): void {
  almacen.setItem(CLAVE_SELECCION, JSON.stringify(seleccion));
}

/** Marca la favorita de un grupo (o `null` para quitarla). Devuelve una selección nueva. */
export function marcarFavorita(
  seleccion: Seleccion,
  tipo: TipoGrupo,
  grupoId: string,
  favorita: string | null,
): Seleccion {
  const actual = seleccion[tipo][grupoId] ?? SIN_ELEGIR;
  return {
    ...seleccion,
    [tipo]: { ...seleccion[tipo], [grupoId]: { ...actual, favorita } },
  };
}

/** Cambia la nota de un grupo. Devuelve una selección nueva. */
export function anotar(
  seleccion: Seleccion,
  tipo: TipoGrupo,
  grupoId: string,
  nota: string,
): Seleccion {
  const actual = seleccion[tipo][grupoId] ?? SIN_ELEGIR;
  return {
    ...seleccion,
    [tipo]: { ...seleccion[tipo], [grupoId]: { ...actual, nota } },
  };
}

/** Cuántos grupos tienen algo elegido (una favorita o «ninguna»), y cuántos hay en total. */
export function contarElegidos(
  seleccion: Seleccion,
  grupos: readonly GrupoElegible[],
): { readonly elegidos: number; readonly total: number } {
  const elegidos = grupos.filter((grupo) => {
    const favorita = seleccion[grupo.tipo][grupo.id]?.favorita;
    return favorita !== null && favorita !== undefined;
  }).length;
  return { elegidos, total: grupos.length };
}

/** Texto para pegar en el chat: un renglón por grupo, con la elección y la nota si la hay. */
export function textoSeleccion(seleccion: Seleccion, grupos: readonly GrupoElegible[]): string {
  const lineas: string[] = ['Mi selección de sonidos de Pansin', ''];
  for (const tipo of ['efectos', 'voces'] as const) {
    lineas.push(tipo === 'efectos' ? 'EFECTOS' : 'VOCES');
    for (const grupo of grupos.filter((g) => g.tipo === tipo)) {
      const eleccion = seleccion[tipo][grupo.id] ?? SIN_ELEGIR;
      let elegido: string;
      if (eleccion.favorita === null) {
        elegido = 'sin elegir';
      } else if (eleccion.favorita === NINGUNA) {
        elegido = 'ninguna me gusta';
      } else {
        const opcion = grupo.opciones.find((o) => o.id === eleccion.favorita);
        elegido = opcion ? `"${opcion.nombre}" (${opcion.id})` : `${eleccion.favorita} (no existe)`;
      }
      const nota = eleccion.nota.trim() ? ` Nota: ${eleccion.nota.trim()}` : '';
      lineas.push(`- ${grupo.nombre}: ${elegido}.${nota}`);
    }
    lineas.push('');
  }
  return lineas.join('\n').trimEnd() + '\n';
}
