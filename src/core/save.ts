/**
 * Guardado versionado (ESPECIFICACIONES §4.4): serialización, validación y migraciones.
 * No conoce el navegador: lee y escribe a través de `KeyValueStore`. Los mensajes al jugador los
 * pone la presentación según el estado devuelto.
 */
import { DEFAULT_SETTINGS, STORY_DAYS } from '../config';

/** Valor de `day` cuando ya se han jugado todos los días: permite volver al final. */
export const STORY_FINISHED_DAY = STORY_DAYS + 1;

/** Lo mínimo que necesita el guardado de un almacén de texto. */
export interface KeyValueStore {
  get(key: string): string | null;
  /** Devuelve false si el valor no va a persistir. */
  set(key: string, value: string): boolean;
}

/** Partida del modo historia. */
export interface SaveData {
  version: number;
  /** Siguiente día a jugar, de 1 a `STORY_DAYS`; `STORY_FINISHED_DAY` si ya terminó. */
  day: number;
  /** Monedas del bote. */
  pot: number;
  /** Si los enanos soltaron la pista, que abarata el rescate. */
  clue: boolean;
  reputation: number;
  seed: string;
  /** Ids de las mejoras compradas. */
  upgrades: string[];
  /** Ids de lo desbloqueado. */
  unlocks: string[];
}

/** Récords. Sin campos hasta que se decida qué se puntúa. */
export interface RecordsData {
  version: number;
}

export interface SettingsData {
  version: number;
  /** Volúmenes de 0 a 1. */
  musicVolume: number;
  sfxVolume: number;
  voiceVolume: number;
  language: 'es';
}

/** Convierte los datos de una versión a la siguiente. */
export type Migration = (old: Record<string, unknown>) => Record<string, unknown>;

/** Cómo se guarda una de las claves. */
export interface SaveSchema<T> {
  key: string;
  /** Versión actual. */
  version: number;
  /** `migrations[n]` pasa de la versión n a la n + 1. */
  migrations: Readonly<Record<number, Migration>>;
  /**
   * Valida datos de la versión actual y descarta lo que sobra. Devuelve `null` si no sirven;
   * `repaired` indica que se ha sustituido algún valor.
   */
  parse(raw: Record<string, unknown>): { data: T; repaired: boolean } | null;
}

export type LoadResult<T> =
  /** No hay nada guardado. */
  | { status: 'empty' }
  | { status: 'ok'; data: T }
  /**
   * El guardado estaba dañado y se ha copiado a `<clave>.backup`. Trae `data` si se ha podido
   * reparar; si no, hay que empezar de cero.
   */
  | { status: 'recovered'; data?: T; backupSaved: boolean }
  /** Versión futura (entera y mayor que la actual): no se toca. */
  | { status: 'unsupported'; version: number };

const isCount = (value: unknown): value is number =>
  Number.isSafeInteger(value) && (value as number) >= 0;

const isIdList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

export const SAVE_SCHEMA: SaveSchema<SaveData> = {
  key: 'pansin.save',
  version: 2,
  // La versión 1 no guardaba la pista.
  migrations: { 1: (old) => ({ ...old, clue: false }) },
  parse({ version, day, pot, clue, reputation, seed, upgrades, unlocks }) {
    if (
      !isCount(day) ||
      day < 1 ||
      day > STORY_FINISHED_DAY ||
      !isCount(pot) ||
      typeof clue !== 'boolean' ||
      typeof reputation !== 'number' ||
      !Number.isFinite(reputation) ||
      reputation < 0 ||
      typeof seed !== 'string' ||
      seed === '' ||
      !isIdList(upgrades) ||
      !isIdList(unlocks)
    ) {
      return null;
    }
    return {
      data: { version: Number(version), day, pot, clue, reputation, seed, upgrades, unlocks },
      repaired: false,
    };
  },
};

export const RECORDS_SCHEMA: SaveSchema<RecordsData> = {
  key: 'pansin.records',
  version: 1,
  migrations: {},
  parse: ({ version }) => ({ data: { version: Number(version) }, repaired: false }),
};

export const SETTINGS_SCHEMA: SaveSchema<SettingsData> = {
  key: 'pansin.settings',
  version: 1,
  migrations: {},
  // Campo a campo: un valor malo no hace perder los demás ajustes.
  parse(raw) {
    let repaired = false;
    const fallback = <V>(value: V): V => {
      repaired = true;
      return value;
    };
    const volume = (key: 'musicVolume' | 'sfxVolume' | 'voiceVolume'): number => {
      const value = raw[key];
      return typeof value === 'number' && value >= 0 && value <= 1
        ? value
        : fallback(DEFAULT_SETTINGS[key]);
    };
    const data: SettingsData = {
      version: Number(raw.version),
      musicVolume: volume('musicVolume'),
      sfxVolume: volume('sfxVolume'),
      voiceVolume: volume('voiceVolume'),
      language: raw.language === 'es' ? 'es' : fallback(DEFAULT_SETTINGS.language),
    };
    return { data, repaired };
  },
};

/** El objeto guardado, o `null` si el texto no es un objeto JSON con un número de versión. */
function readVersioned(text: string): (Record<string, unknown> & { version: number }) | null {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof value !== 'object' || value === null) return null;
  const record = value as Record<string, unknown>;
  return typeof record.version === 'number' ? { ...record, version: record.version } : null;
}

/** Escrita por un juego más nuevo: entera y mayor que la actual. */
const isFutureVersion = (version: number, current: number): boolean =>
  Number.isInteger(version) && version > current;

/** Aplica las migraciones en orden; `null` si falta alguna o falla. */
function migrate<T>(
  stored: Record<string, unknown> & { version: number },
  schema: SaveSchema<T>,
): Record<string, unknown> | null {
  // Una versión 0, negativa, con decimales o no finita es un guardado dañado.
  if (!Number.isInteger(stored.version) || stored.version < 1) return null;
  let data: Record<string, unknown> = stored;
  for (let version = stored.version; version < schema.version; version++) {
    const step = schema.migrations[version];
    if (!step) return null;
    try {
      data = { ...step(data), version: version + 1 };
    } catch {
      return null;
    }
  }
  return data;
}

/**
 * Lee una clave. No modifica el original; si está dañado, deja una copia en `<clave>.backup`.
 */
export function loadSlot<T>(store: KeyValueStore, schema: SaveSchema<T>): LoadResult<T> {
  const text = store.get(schema.key);
  if (text === null) return { status: 'empty' };

  const stored = readVersioned(text);
  if (stored && isFutureVersion(stored.version, schema.version)) {
    return { status: 'unsupported', version: stored.version };
  }
  const current = stored && migrate(stored, schema);
  const parsed = current && schema.parse(current);
  if (parsed && !parsed.repaired) return { status: 'ok', data: parsed.data };

  const backupSaved = store.set(`${schema.key}.backup`, text);
  return parsed
    ? { status: 'recovered', data: parsed.data, backupSaved }
    : { status: 'recovered', backupSaved };
}

/**
 * Escribe una clave. Devuelve `'memory'` si el almacén no va a conservarla y `'blocked'` si lo que
 * hay es de una versión futura. Lanza un error si los datos no son válidos.
 */
export function saveSlot<T>(
  store: KeyValueStore,
  schema: SaveSchema<T>,
  data: T,
): 'saved' | 'memory' | 'blocked' {
  const raw = data as Record<string, unknown>;
  const parsed = raw.version === schema.version ? schema.parse(raw) : null;
  if (!parsed || parsed.repaired) {
    throw new Error(`Datos no válidos para "${schema.key}"`);
  }

  const text = store.get(schema.key);
  const stored = text === null ? null : readVersioned(text);
  if (stored && isFutureVersion(stored.version, schema.version)) return 'blocked';

  return store.set(schema.key, JSON.stringify(parsed.data)) ? 'saved' : 'memory';
}
