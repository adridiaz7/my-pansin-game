import { describe, expect, it } from 'vitest';
import { createMemoryStorage, createStorage, type StorageBackend } from './storage';

function fakeBackend(): StorageBackend & { full: boolean } {
  const data = new Map<string, string>();
  return {
    full: false,
    getItem: (key) => data.get(key) ?? null,
    setItem(key, value) {
      if (this.full) throw new Error('QuotaExceededError');
      data.set(key, value);
    },
    removeItem: (key) => void data.delete(key),
  };
}

describe('storage', () => {
  it('la versión en memoria lee, escribe y borra', () => {
    const storage = createMemoryStorage();
    expect(storage.get('a')).toBeNull();
    // Nada de lo guardado en memoria sobrevive al cerrar.
    expect(storage.set('a', '1')).toBe(false);
    expect(storage.get('a')).toBe('1');
    storage.remove('a');
    expect(storage.get('a')).toBeNull();
  });

  it('guarda en el almacenamiento del navegador', () => {
    const backend = fakeBackend();
    const storage = createStorage(() => backend);
    expect(storage.set('a', '1')).toBe(true);
    expect(backend.getItem('a')).toBe('1');
    expect(storage.persistent).toBe(true);
  });

  it('funciona en memoria si ni siquiera se puede acceder', () => {
    const storage = createStorage(() => {
      throw new Error('SecurityError');
    });
    expect(storage.persistent).toBe(false);
    expect(storage.set('a', '1')).toBe(false);
    expect(storage.get('a')).toBe('1');
  });

  it('si se llena, conserva lo nuevo en memoria y sigue leyendo lo guardado', () => {
    const backend = fakeBackend();
    backend.setItem('viejo', 'v');
    backend.full = true;
    const storage = createStorage(() => backend);
    expect(storage.persistent).toBe(false);
    expect(storage.get('viejo')).toBe('v');
    expect(storage.set('viejo', 'nuevo')).toBe(false);
    expect(storage.get('viejo')).toBe('nuevo');
    storage.remove('viejo');
    expect(storage.get('viejo')).toBeNull();
  });

  it('si vuelve a haber sitio, deja de avisar cuando no queda nada sin guardar', () => {
    const backend = fakeBackend();
    backend.full = true;
    const storage = createStorage(() => backend);
    expect(storage.persistent).toBe(false);

    backend.full = false;
    expect(storage.set('a', '1')).toBe(true);
    expect(storage.persistent).toBe(true);

    backend.full = true;
    expect(storage.set('b', '2')).toBe(false);
    backend.full = false;
    // 'b' sigue solo en memoria aunque otras escrituras funcionen.
    expect(storage.set('a', '3')).toBe(true);
    expect(storage.persistent).toBe(false);
    expect(storage.set('b', '4')).toBe(true);
    expect(storage.persistent).toBe(true);
  });
});
