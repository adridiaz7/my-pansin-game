/**
 * Imprevistos (GDD §6.7): microjuegos que no son pasos de una receta e irrumpen en mitad de un pedido.
 * Aquí solo se decide cuándo sale cada uno; lo que pasa al jugarlo es cosa de la tienda.
 */
import { INCIDENTS } from '../config';
import { pick, randomInt, type Rng } from './rng';

export const INCIDENT_IDS = [
  'espantar',
  'buscar',
  'cobrar',
  'aguantar',
  'clasificar',
  'alimentar',
  'abanicar',
  'proteger',
  'esconder',
  'esquivar',
  'pilotar',
  'trile',
  'saltar',
  'desenrollar',
  'afeitar',
  'desatascar',
  'conectar',
  'ordenar',
  'repetir',
  'foto',
] as const;
export type IncidentId = (typeof INCIDENT_IDS)[number];

export interface Incident {
  readonly id: IncidentId;
  /** Sale justo antes de este paso de la receta, contando desde 0. */
  readonly beforeStep: number;
}

export interface Incidents {
  /** Se pregunta una vez por pedido, al empezarlo; `null` si va sin sobresaltos. */
  next(stepCount: number): Incident | null;
}

export interface IncidentsOptions {
  /** Un flujo propio: así los imprevistos no cambian qué clientes vienen. */
  rng: Rng;
  /** Los que se pueden jugar. */
  ids: readonly IncidentId[];
  /** Los que se estrenan: salen antes que los demás. En un día caben 4 o 5, y podrían no verse. */
  fresh?: readonly IncidentId[];
  /** Solo para probarlos: uno en cada pedido, también en el primero. */
  everyOrder?: boolean;
}

export function createIncidents(options: IncidentsOptions): Incidents {
  const { rng, ids, fresh = [], everyOrder = false } = options;
  let bag: IncidentId[] = [];
  /** El primer pedido y el que sigue a un imprevisto van siempre tranquilos. */
  let rest = true;

  return {
    next(stepCount) {
      if (ids.length === 0) return null;
      if (!everyOrder) {
        if (rest) {
          rest = false;
          return null;
        }
        if (rng.next() >= INCIDENTS.chance) return null;
        rest = true;
      }
      if (bag.length === 0) bag = [...ids];
      const first = bag.filter((id) => fresh.includes(id));
      const id = pick(rng, first.length > 0 ? first : bag);
      bag.splice(bag.indexOf(id), 1);
      return { id, beforeStep: randomInt(rng, 0, stepCount - 1) };
    },
  };
}
