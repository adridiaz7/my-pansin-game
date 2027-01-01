import { plantilla } from './_plantilla';
import { abanicar } from './abanicar';
import { aguantar } from './aguantar';
import { alimentar } from './alimentar';
import { amasar } from './amasar';
import { buscar } from './buscar';
import { clasificar } from './clasificar';
import { cobrar } from './cobrar';
import { cortar } from './cortar';
import { decorar } from './decorar';
import { empaquetar } from './empaquetar';
import { ensartar } from './ensartar';
import { equilibrar } from './equilibrar';
import { esconder } from './esconder';
import { espantar } from './espantar';
import { espolvorear } from './espolvorear';
import { esquivar } from './esquivar';
import { hornear } from './hornear';
import { proteger } from './proteger';
import { pilotar } from './pilotar';
import { saltar } from './saltar';
import { servir } from './servir';
import { trile } from './trile';
import { desenrollar } from './desenrollar';
import { afeitar } from './afeitar';
import { desatascar } from './desatascar';
import { conectar } from './conectar';
import { ordenar } from './ordenar';
import { repetir } from './repetir';
import { foto } from './foto';
import { cazar } from './cazar';
import { bombardeo } from './bombardeo';
import { duelo } from './duelo';
import { devolver } from './devolver';
import { estrujar } from './estrujar';
import { gancho } from './gancho';
import type { MicrogameDefinition } from './types';

/** Los que lanza la tienda. Cada uno se registra con una línea. */
export const microgames: readonly MicrogameDefinition[] = [
  abanicar,
  aguantar,
  alimentar,
  amasar,
  cortar,
  hornear,
  pilotar,
  decorar,
  empaquetar,
  ensartar,
  equilibrar,
  esconder,
  espantar,
  espolvorear,
  esquivar,
  buscar,
  cobrar,
  clasificar,
  proteger,
  servir,
  trile,
  saltar,
  desenrollar,
  afeitar,
  desatascar,
  conectar,
  ordenar,
  repetir,
  foto,
  cazar,
  bombardeo,
  duelo,
  devolver,
  estrujar,
  gancho,
];

/** Solo en desarrollo: se pueden jugar por URL y pasan el test de contrato, pero no salen en la tienda. */
export const devMicrogames: readonly MicrogameDefinition[] = import.meta.env.DEV ? [plantilla] : [];

export const allMicrogames = [...microgames, ...devMicrogames];
