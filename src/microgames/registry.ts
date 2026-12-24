import { plantilla } from './_plantilla';
import { aguantar } from './aguantar';
import { alimentar } from './alimentar';
import { amasar } from './amasar';
import { buscar } from './buscar';
import { cobrar } from './cobrar';
import { cortar } from './cortar';
import { decorar } from './decorar';
import { empaquetar } from './empaquetar';
import { equilibrar } from './equilibrar';
import { espantar } from './espantar';
import { espolvorear } from './espolvorear';
import { hornear } from './hornear';
import { servir } from './servir';
import type { MicrogameDefinition } from './types';

/** Los que lanza la tienda. Cada uno se registra con una línea. */
export const microgames: readonly MicrogameDefinition[] = [
  aguantar,
  alimentar,
  amasar,
  cortar,
  hornear,
  decorar,
  empaquetar,
  equilibrar,
  espantar,
  espolvorear,
  buscar,
  cobrar,
  servir,
];

/** Solo en desarrollo: se pueden jugar por URL y pasan el test de contrato, pero no salen en la tienda. */
export const devMicrogames: readonly MicrogameDefinition[] = import.meta.env.DEV ? [plantilla] : [];

export const allMicrogames = [...microgames, ...devMicrogames];
