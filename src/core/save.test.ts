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
  version: 2,
  day: 3,
  pot: 120,
  clue: true,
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
    for (const changes of [{ pot: Number.NaN }, { day: 0 }, { version: 3 }]) {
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
      { clue: undefined },
      { clue: 'true' },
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

describe('versiones futuras', () => {
  it('no se cargan ni se copian', () => {
    for (const version of [3, 99]) {
      const { store, result } = loadGame({ version });
      expect(result).toEqual({ status: 'unsupported', version });
      expect(store.data.size).toBe(1);
    }
  });

  it('guardar encima queda bloqueado aunque no se haya cargado antes', () => {
    const store = memoryStore();
    const future = '{"version":3,"algo":"nuevo"}';
    store.data.set('pansin.save', future);
    expect(saveSlot(store, SAVE_SCHEMA, game)).toBe('blocked');
    expect(store.data.get('pansin.save')).toBe(future);
  });
});

describe('versiones imposibles (guardado dañado)', () => {
  const impossible = ['0', '-1', '1.5', '2.5', '1e999', '-1e999'];
  const withVersion = (version: string) =>
    JSON.stringify(game).replace('"version":2', `"version":${version}`);

  it('se copian y se recuperan', () => {
    for (const version of impossible) {
      const raw = withVersion(version);
      const { store, result } = loadRaw(raw);
      expect(result, version).toEqual({ status: 'recovered', backupSaved: true });
      expect(store.data.get('pansin.save.backup')).toBe(raw);
    }
  });

  it('se puede guardar encima', () => {
    for (const version of impossible) {
      const store = memoryStore();
      store.data.set('pansin.save', withVersion(version));
      expect(saveSlot(store, SAVE_SCHEMA, game), version).toBe('saved');
      expect(loadSlot(store, SAVE_SCHEMA)).toEqual({ status: 'ok', data: game });
    }
  });

  it('guardar encima de un JSON roto también está permitido', () => {
    const { store } = loadRaw('{roto');
    expect(saveSlot(store, SAVE_SCHEMA, game)).toBe('saved');
    expect(loadSlot(store, SAVE_SCHEMA)).toEqual({ status: 'ok', data: game });
  });
});

describe('contenido malicioso o desbordado', () => {
  it('una clave __proto__ no contamina el prototipo ni llega a los datos', () => {
    const raw = JSON.stringify(game).replace('{', '{"__proto__":{"polluted":true},');
    const { result } = loadRaw(raw);
    expect(result).toEqual({ status: 'ok', data: game });
    if (result.status !== 'ok') return;
    expect(Object.getPrototypeOf(result.data)).toBe(Object.prototype);
    expect('polluted' in result.data).toBe(false);
    expect('polluted' in {}).toBe(false);
  });

  it('1e999 en un campo numérico de la partida la da por dañada', () => {
    for (const field of ['day', 'pot', 'reputation'] as const) {
      const raw = JSON.stringify(game).replace(`"${field}":${game[field]}`, `"${field}":1e999`);
      expect(raw).toContain('1e999');
      expect(loadRaw(raw).result, field).toEqual({ status: 'recovered', backupSaved: true });
    }
  });

  it('1e999 en un volumen se repara con el valor por defecto', () => {
    const store = memoryStore();
    const raw = JSON.stringify(settings).replace('"sfxVolume":0.25', '"sfxVolume":1e999');
    store.data.set('pansin.settings', raw);
    expect(loadSlot(store, SETTINGS_SCHEMA)).toMatchObject({
      status: 'recovered',
      data: { sfxVolume: DEFAULT_SETTINGS.sfxVolume },
    });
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

describe('partida de la versión 1', () => {
  // Sin `clue`: undefined no llega al JSON.
  const old = { ...game, clue: undefined };

  it('se carga sin la pista de los enanos', () => {
    const { result } = loadRaw(JSON.stringify({ ...old, version: 1 }));
    expect(result).toEqual({ status: 'ok', data: { ...game, clue: false } });
  });

  it('no inventa la pista aunque el texto antiguo trajera una', () => {
    const { result } = loadRaw(JSON.stringify({ ...old, version: 1, clue: true }));
    expect(result).toEqual({ status: 'ok', data: { ...game, clue: false } });
  });
});

/** Esquema inventado solo para los tests, con dos pasos seguidos. */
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
