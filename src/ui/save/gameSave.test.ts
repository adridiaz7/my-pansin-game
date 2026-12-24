import { describe, expect, it, vi } from 'vitest';
import { STORY_FINISHED_DAY } from '../../core/save';
import { createMemoryStorage, createStorage, type StorageBackend } from '../../platform/storage';
import { nextDay, repeatDay, startCampaign } from '../day/campaign';
import { createGameSave } from './gameSave';

/** Un localStorage de mentira que sí persiste; con `full`, deja de admitir escrituras. */
function browser(initial?: string) {
  const data = new Map<string, string>(initial === undefined ? [] : [['pansin.save', initial]]);
  const state = { full: false };
  const backend: StorageBackend = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      if (state.full) throw new Error('lleno');
      data.set(key, value);
    },
    removeItem: (key) => void data.delete(key),
  };
  return { data, state, open: () => createGameSave(createStorage(() => backend)) };
}

const monday = startCampaign('a');
const passed = { outcome: 'passed', potEnd: 250, reputationEnd: 90, clue: false } as const;
const failed = { ...passed, outcome: 'failed', potEnd: 40 } as const;

describe('autoguardado', () => {
  it('sin partida guardada no hay nada que continuar ni que avisar', () => {
    const save = browser().open();
    expect(save.saved).toBeNull();
    expect(save.takeNotice()).toBeNull();
  });

  it('un día superado deja guardado el siguiente, antes de pulsar nada', () => {
    const page = browser();
    page.open().dayEnded(monday, passed);
    expect(page.open().saved).toEqual(nextDay(monday, passed));
  });

  it('un día fallido deja guardado ese mismo día', () => {
    const page = browser();
    page.open().dayEnded(repeatDay(monday), failed);
    expect(page.open().saved).toEqual(monday);
  });

  it('lo que se elige después manda', () => {
    const page = browser();
    const save = page.open();
    save.dayEnded(monday, passed);
    save.store(repeatDay(monday));
    expect(page.open().saved).toEqual(monday);
  });

  it('el último día superado deja la semana terminada', () => {
    const page = browser();
    page.open().dayEnded({ ...monday, day: STORY_FINISHED_DAY - 1 }, passed);
    expect(page.open().saved!.day).toBe(STORY_FINISHED_DAY);
  });

  it('borrar deja el navegador sin partida', () => {
    const page = browser();
    const save = page.open();
    save.dayEnded(monday, passed);
    save.erase();
    expect(page.open().saved).toBeNull();
  });
});

describe('avisos', () => {
  it('un guardado dañado se copia, se avisa una vez y se empieza de nuevo', () => {
    const page = browser('{roto');
    const save = page.open();
    expect(save.saved).toBeNull();
    expect(save.takeNotice()).toBe('damaged');
    expect(save.takeNotice()).toBeNull();
    expect(page.data.get('pansin.save.backup')).toBe('{roto');
  });

  it('si además no se puede copiar, se dice', () => {
    const page = browser('{roto');
    page.state.full = true;
    const save = page.open();
    expect([save.takeNotice(), save.takeNotice()]).toContain('damagedNoBackup');
  });

  it('un guardado de una versión futura no se toca ni se borra', () => {
    const future = '{"version":99}';
    const page = browser(future);
    const save = page.open();
    expect(save.takeNotice()).toBe('future');
    save.dayEnded(monday, passed);
    save.store(monday);
    save.erase();
    expect(page.data.get('pansin.save')).toBe(future);
  });

  it('sin almacenamiento se avisa una sola vez y se sigue jugando', () => {
    const save = createGameSave(createMemoryStorage());
    expect(save.takeNotice()).toBe('noStorage');
    save.dayEnded(monday, passed);
    save.store(monday);
    expect(save.takeNotice()).toBeNull();
  });

  it('si deja de poder guardarse a media partida, se avisa entonces', () => {
    const page = browser();
    const save = page.open();
    expect(save.takeNotice()).toBeNull();
    page.state.full = true;
    save.dayEnded(monday, passed);
    expect(save.takeNotice()).toBe('noStorage');
  });

  it('unos datos imposibles no rompen el juego', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const save = browser().open();
    expect(() => save.store({ ...monday, pot: -5 })).not.toThrow();
    expect(save.takeNotice()).toBe('noStorage');
    expect(error).toHaveBeenCalled();
    error.mockRestore();
  });
});

describe('páginas de prueba', () => {
  it('ni leen ni escriben', () => {
    const save = createGameSave(null);
    expect(save.enabled).toBe(false);
    save.dayEnded(monday, passed);
    save.erase();
    expect([save.saved, save.takeNotice()]).toEqual([null, null]);
  });
});
