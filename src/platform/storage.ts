/** Adaptador de almacenamiento (ESPECIFICACIONES §4.4). Guarda texto; el JSON es cosa de core/save.ts. */
export interface Storage {
  get(key: string): string | null;
  /** Devuelve false si el valor solo ha quedado en memoria. */
  set(key: string, value: string): boolean;
  remove(key: string): void;
  /** false si lo que se escribe se perderá al cerrar: el juego debe indicarlo. */
  readonly persistent: boolean;
}

export type StorageBackend = Pick<globalThis.Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function createMemoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get: (key) => data.get(key) ?? null,
    set: (key, value) => {
      data.set(key, value);
      return false;
    },
    remove: (key) => void data.delete(key),
    persistent: false,
  };
}

const PROBE_KEY = 'pansin.probe';

/** Sobre localStorage; si no está disponible o está lleno, sigue funcionando en memoria. */
export function createStorage(
  getBackend: () => StorageBackend = () => window.localStorage,
): Storage {
  let backend: StorageBackend | undefined;
  /** false si la prueba inicial o la última escritura han fallado. */
  let writable = false;
  try {
    // En modo privado, el simple acceso a localStorage puede lanzar un error.
    backend = getBackend();
    backend.setItem(PROBE_KEY, '1');
    backend.removeItem(PROBE_KEY);
    writable = true;
  } catch {
    // Puede que esté lleno: aun así se intentará leer de él.
  }

  // Lo que no se ha podido escribir de verdad (null = borrado).
  const pending = new Map<string, string | null>();

  return {
    get(key) {
      if (pending.has(key)) return pending.get(key) ?? null;
      try {
        return backend?.getItem(key) ?? null;
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        if (backend) {
          backend.setItem(key, value);
          pending.delete(key);
          writable = true;
          return true;
        }
      } catch {
        writable = false;
      }
      pending.set(key, value);
      return false;
    },
    remove(key) {
      try {
        backend?.removeItem(key);
        pending.delete(key);
      } catch {
        pending.set(key, null);
      }
    },
    get persistent() {
      // Con algo aún solo en memoria, se sigue avisando aunque otras escrituras funcionen.
      return writable && pending.size === 0;
    },
  };
}
