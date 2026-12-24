import { SAVE_SCHEMA, type SaveData } from '../../core/save';
import type { Campaign } from '../day/campaign';

/**
 * Traduce entre la semana que se juega (`Campaign`) y lo que se guarda (`SaveData`). El intento no se
 * guarda: al volver, el día se repite desde el principio (ESPECIFICACIONES §4.4).
 */
export const toSaveData = ({ day, pot, clue, reputation, seed }: Campaign): SaveData => ({
  version: SAVE_SCHEMA.version,
  day,
  pot,
  clue,
  reputation,
  seed,
  // Aún no hay mejoras ni desbloqueos.
  upgrades: [],
  unlocks: [],
});

export const toCampaign = ({ day, pot, clue, reputation, seed }: SaveData): Campaign => ({
  day,
  pot,
  clue,
  reputation,
  seed,
  attempt: 1,
});
