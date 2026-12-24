/**
 * La partida guardada tal como la usa el juego: qué había al abrir, cuándo se escribe y qué hay que
 * avisar. No conoce Phaser; las reglas del formato son de `core/save.ts`.
 */
import { loadSlot, SAVE_SCHEMA, saveSlot } from '../../core/save';
import type { DaySummary } from '../../core/day';
import type { Storage } from '../../platform/storage';
import { nextDay, type Campaign } from '../day/campaign';
import { toCampaign, toSaveData } from './saveData';

export type SaveNotice = 'damaged' | 'damagedNoBackup' | 'future' | 'noStorage';

export interface GameSave {
  /** false en las páginas de prueba: no se lee ni se escribe. */
  readonly enabled: boolean;
  /** La partida que había al abrir el juego. */
  readonly saved: Campaign | null;
  /** El siguiente aviso pendiente, que deja de estarlo. */
  takeNotice(): SaveNotice | null;
  /** Al cerrar el día, antes de que se elija nada: cerrar la página aquí no pierde un día superado. */
  dayEnded(
    campaign: Campaign,
    summary: Pick<DaySummary, 'outcome' | 'potEnd' | 'reputationEnd' | 'clue'>,
  ): void;
  /** El día con el que se sigue. */
  store(campaign: Campaign): void;
  /** Partida nueva: fuera la guardada. */
  erase(): void;
}

/** `storage` es `null` en las páginas de prueba. */
export function createGameSave(storage: Storage | null): GameSave {
  const notices: SaveNotice[] = [];
  let warnedStorage = false;
  const warnStorage = () => {
    if (warnedStorage) return;
    warnedStorage = true;
    notices.push('noStorage');
  };

  let saved: Campaign | null = null;
  if (storage) {
    const result = loadSlot(storage, SAVE_SCHEMA);
    if (result.status === 'ok') saved = toCampaign(result.data);
    else if (result.status === 'unsupported') notices.push('future');
    else if (result.status === 'recovered') {
      notices.push(result.backupSaved ? 'damaged' : 'damagedNoBackup');
    }
    if (!storage.persistent) warnStorage();
  }

  const store = (campaign: Campaign): void => {
    if (!storage) return;
    try {
      // 'blocked' (versión futura) ya se avisó al abrir.
      if (saveSlot(storage, SAVE_SCHEMA, toSaveData(campaign)) === 'memory') warnStorage();
    } catch (error) {
      // Sería un fallo del juego, pero nunca debe cortar la partida.
      console.error(error);
      warnStorage();
    }
  };

  return {
    enabled: storage !== null,
    saved,
    takeNotice: () => notices.shift() ?? null,
    // Sin superar el día se guarda ese mismo: se puede repetir.
    dayEnded: (campaign, summary) =>
      store(summary.outcome === 'passed' ? nextDay(campaign, summary) : campaign),
    store,
    erase() {
      if (!storage || loadSlot(storage, SAVE_SCHEMA).status === 'unsupported') return;
      storage.remove(SAVE_SCHEMA.key);
      if (!storage.persistent) warnStorage();
    },
  };
}
