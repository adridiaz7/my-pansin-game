import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, STORY_DAYS } from '../config';
import {
  loadSlot,
  RECORDS_SCHEMA,
  SAVE_SCHEMA,
  saveSlot,
  SETTINGS_SCHEMA,
  STORY_FINISHED_DAY,
  type KeyValueStore,
  type RecordsData,
  type SaveData,
  type SaveSchema,
  type SettingsData,
} from './save';

/** Almacén en memoria; con `writable: false` simula que lo escrito no persiste. */
function memoryStore(writable = true): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    get: (key) => data.get(key) ?? null,
    set: (key, value) => {
      data.set(key, value);
      return writable;
    },
  };
}

const game: SaveData = {
  version: 1,
  day: 3,
  pot: 120,
  reputation: 45.5,
  seed: 'semilla',
  upgrades: ['horno'],
  unlocks: ['amasar', 'pirata'],
};
const records: RecordsData = { version: 1 };
const settings: SettingsData = {
  version: 1,
  musicVolume: 0,
  sfxVolume: 0.25,
  voiceVolume: 1,
  language: 'es',
};

/** Deja `raw` en la partida y devuelve el almacén y el resultado de cargarla. */
function loadRaw(raw: string) {
  const store = memoryStore();
  store.data.set('pansin.save', raw);
  return { store, result: loadSlot(store, SAVE_SCHEMA) };
}
const loadGame = (changes: object) => loadRaw(JSON.stringify({ ...game, ...changes }));

describe('cargar y guardar', () => {
  it('usa las claves de la especificación', () => {
    const store = memoryStore();
    saveSlot(store, SAVE_SCHEMA, game);
    saveSlot(store, RECORDS_SCHEMA, records);
    saveSlot(store, SETTINGS_SCHEMA, settings);
    expect([...store.data.keys()]).toEqual(['pansin.save', 'pansin.records', 'pansin.settings']);
  });

  it('cargar y volver a guardar no pierde datos', () => {
    const check = <T>(schema: SaveSchema<T>, data: T) => {
      const store = memoryStore();
      expect(saveSlot(store, schema, data)).toBe('saved');
      const first = loadSlot(store, schema);
      expect(first).toEqual({ status: 'ok', data });
      if (first.status !== 'ok') return;
      saveSlot(store, schema, first.data);
      expect(loadSlot(store, schema)).toEqual({ status: 'ok', data });
    };
    check(SAVE_SCHEMA, game);
    check(RECORDS_SCHEMA, records);
    check(SETTINGS_SCHEMA, settings);
  });

  it('sin nada guardado devuelve "empty"', () => {
    expect(loadSlot(memoryStore(), SAVE_SCHEMA)).toEqual({ status: 'empty' });
  });

  it('descarta los campos que sobran', () => {
    expect(loadGame({ cheat: true }).result).toEqual({ status: 'ok', data: game });
  });

  it('si el almacén no persiste lo escrito, devuelve "memory"', () => {
    expect(saveSlot(memoryStore(false), SAVE_SCHEMA, game)).toBe('memory');
  });

  it('guardar datos inválidos lanza un error y no escribe', () => {
    const store = memoryStore();
    for (const changes of [{ pot: Number.NaN }, { day: 0 }, { version: 2 }]) {
      expect(() => saveSlot(store, SAVE_SCHEMA, { ...game, ...changes })).toThrow();
    }
    expect(store.data.size).toBe(0);
  });
});

describe('partida: valores', () => {
  it('admite todos los días de la historia y el de historia terminada', () => {
    expect(STORY_FINISHED_DAY).toBe(STORY_DAYS + 1);
    for (const day of [1, STORY_DAYS, STORY_FINISHED_DAY]) {
      expect(loadGame({ day }).result).toEqual({ status: 'ok', data: { ...game, day } });
    }
  });

  it('rechaza días fuera de rango o con decimales', () => {
    for (const day of [0, STORY_FINISHED_DAY + 1, 1.5]) {
      expect(loadGame({ day }).result.status).toBe('recovered');
    }
  });

  it('un campo ausente o un valor imposible recupera la partida', () => {
    for (const changes of [
      { day: undefined },
      { day: '3' },
      { pot: -1 },
      { pot: 2.5 },
      { reputation: -1 },
      { reputation: null },
      { seed: '' },
      { seed: 7 },
      { upgrades: 'horno' },
      { unlocks: [1] },
    ]) {
      expect(loadGame(changes).result, JSON.stringify(changes)).toEqual({
        status: 'recovered',
        backupSaved: true,
      });
    }
  });
});

describe('guardado dañado', () => {
  it('deja una copia en <clave>.backup y no toca el original', () => {
    for (const raw of ['{roto', '', 'null', '[]', '7', '{}', '{"version":"1"}']) {
      const { store, result } = loadRaw(raw);
      expect(result, raw).toEqual({ status: 'recovered', backupSaved: true });
      expect(store.data.get('pansin.save.backup')).toBe(raw);
      expect(store.data.get('pansin.save')).toBe(raw);
    }
  });

  it('cada clave tiene su propia copia', () => {
    const store = memoryStore();
    store.data.set('pansin.records', 'a');
    store.data.set('pansin.settings', 'b');
    loadSlot(store, RECORDS_SCHEMA);
    loadSlot(store, SETTINGS_SCHEMA);
    expect(store.data.get('pansin.records.backup')).toBe('a');
    expect(store.data.get('pansin.settings.backup')).toBe('b');
  });

  it('indica si la copia solo ha quedado en memoria', () => {
    const store = memoryStore(false);
    store.data.set('pansin.save', '{roto');
    expect(loadSlot(store, SAVE_SCHEMA)).toEqual({ status: 'recovered', backupSaved: false });
  });
});

describe('versiones desconocidas o futuras', () => {
  it('no se cargan ni se copian', () => {
    for (const version of [2, 99, 0, -1, 1.5]) {
      const { store, result } = loadGame({ version });
      expect(result).toEqual({ status: 'unsupported', version });
      expect(store.data.size).toBe(1);
    }
  });

  it('guardar encima queda bloqueado aunque no se haya cargado antes', () => {
    const store = memoryStore();
    const future = '{"version":2,"algo":"nuevo"}';
    store.data.set('pansin.save', future);
    expect(saveSlot(store, SAVE_SCHEMA, game)).toBe('blocked');
    expect(store.data.get('pansin.save')).toBe(future);
  });

  it('guardar encima de un guardado dañado sí está permitido', () => {
    const { store } = loadRaw('{roto');
    expect(saveSlot(store, SAVE_SCHEMA, game)).toBe('saved');
    expect(loadSlot(store, SAVE_SCHEMA)).toEqual({ status: 'ok', data: game });
  });
});

describe('ajustes', () => {
  const loadSettings = (changes: object) => {
    const store = memoryStore();
    store.data.set('pansin.settings', JSON.stringify({ ...settings, ...changes }));
    return { store, result: loadSlot(store, SETTINGS_SCHEMA) };
  };

  it('se reparan campo a campo, conservando lo válido y dejando copia', () => {
    const { store, result } = loadSettings({
      musicVolume: 2,
      sfxVolume: undefined,
      language: 'xx',
    });
    expect(result).toEqual({
      status: 'recovered',
      backupSaved: true,
      data: {
        ...settings,
        musicVolume: DEFAULT_SETTINGS.musicVolume,
        sfxVolume: DEFAULT_SETTINGS.sfxVolume,
        language: DEFAULT_SETTINGS.language,
      },
    });
    expect(store.data.has('pansin.settings.backup')).toBe(true);
  });

  it('un volumen negativo o que no es un número vuelve al valor por defecto', () => {
    for (const voiceVolume of [-0.1, '1', null]) {
      expect(loadSettings({ voiceVolume }).result).toMatchObject({
        data: { voiceVolume: DEFAULT_SETTINGS.voiceVolume },
      });
    }
  });
});

/** Esquema inventado solo para los tests: en producción aún no hay migraciones. */
interface Toy {
  version: number;
  trail: string;
}
const step =
  (letter: string) =>
  (old: Record<string, unknown>): Record<string, unknown> => ({
    ...old,
    trail: `${String(old.trail)}${letter}`,
  });
const toy: SaveSchema<Toy> = {
  key: 'toy',
  version: 3,
  migrations: { 1: step('a'), 2: step('b') },
  parse: (raw) =>
    typeof raw.trail === 'string'
      ? { data: { version: Number(raw.version), trail: raw.trail }, repaired: false }
      : null,
};

describe('migraciones', () => {
  const load = (version: number, schema = toy) => {
    const store = memoryStore();
    store.data.set('toy', JSON.stringify({ version, trail: '' }));
    return { store, result: loadSlot(store, schema) };
  };

  it('se encadenan en orden desde la versión guardada', () => {
    expect(load(1).result).toEqual({ status: 'ok', data: { version: 3, trail: 'ab' } });
    expect(load(2).result).toEqual({ status: 'ok', data: { version: 3, trail: 'b' } });
  });

  it('cargar no reescribe el original', () => {
    expect(load(1).store.data.get('toy')).toBe('{"version":1,"trail":""}');
  });

  it('si falta un paso o una migración falla, se recupera con copia', () => {
    const broken = () => {
      throw new Error('migración rota');
    };
    const cases: SaveSchema<Toy>['migrations'][] = [{ 1: step('a') }, { 1: broken, 2: step('b') }];
    for (const migrations of cases) {
      const { store, result } = load(1, { ...toy, migrations });
      expect(result).toEqual({ status: 'recovered', backupSaved: true });
      expect(store.data.has('toy.backup')).toBe(true);
    }
  });
});
