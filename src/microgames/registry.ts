import { plantilla } from './_plantilla';
import { amasar } from './amasar';
import { cortar } from './cortar';
import type { MicrogameDefinition } from './types';

/** Microjuegos que se sortean en la tienda. Cada uno se registra con una línea. */
export const microgames: readonly MicrogameDefinition[] = [amasar, cortar];

/** Solo en desarrollo: se pueden jugar por URL y pasan el test de contrato, pero no salen en la tienda. */
export const devMicrogames: readonly MicrogameDefinition[] = import.meta.env.DEV ? [plantilla] : [];

export const allMicrogames = [...microgames, ...devMicrogames];
