import { describe, expect, it } from 'vitest';
import { ANOCHE, DAY_UI, MENU } from '../../config';
import { createMenuFlow, type MenuFlowOptions } from './menuFlow';
import { titleReadyMs } from './titleDrop';

const GUARD = Math.max(MENU.tapGuardMs, DAY_UI.pressGuardMs);
const flow = (options: Partial<MenuFlowOptions> = {}) =>
  createMenuFlow({ saved: false, settled: false, ...options });
/** En el menú, ya sin guarda. */
const atMenu = (options: Partial<MenuFlowOptions> = {}) => {
  const menu = flow({ settled: true, ...options });
  menu.advance(GUARD);
  return menu;
};

/** El primer toque, y la cámara ya abajo. */
const comeDown = (menu: ReturnType<typeof flow>) => {
  menu.advance(GUARD);
  menu.press(null);
  expect(menu.phase).toBe('pan');
  // Mientras baja, los toques no se saltan nada.
  expect(menu.press(null)).toEqual([]);
  menu.advance(MENU.panMs);
};

describe('cuándo sale cada cosa', () => {
  it('sin partida guardada: «Toca», «Anoche» entera, título y menú', () => {
    const menu = flow();
    expect(menu.phase).toBe('toca');
    comeDown(menu);
    expect(menu.phase).toBe('anoche');
    expect(menu.advance(ANOCHE.at.end - 1)).toEqual([]);
    expect(menu.phase).toBe('anoche');
    expect(menu.advance(1)).toEqual([]);
    expect(menu.phase).toBe('drop');
    menu.advance(titleReadyMs(2));
    expect(menu.phase).toBe('menu');
  });

  it('con partida guardada: «Toca» y cae el título, sin «Anoche»', () => {
    const menu = flow({ saved: true });
    comeDown(menu);
    expect(menu.phase).toBe('drop');
  });

  it('un toque nada más abrir no cuenta', () => {
    const menu = flow();
    menu.press(null);
    expect(menu.phase).toBe('toca');
  });

  it('en «Anoche» solo SALTAR pasa: al título, y otro toque completa la caída', () => {
    const menu = flow();
    comeDown(menu);
    menu.press(null);
    expect(menu.action()).toEqual([]);
    expect(menu.phase).toBe('anoche');
    expect(menu.press('skip')).toEqual(['button']);
    expect(menu.phase).toBe('drop');
    // El doble toque sobre SALTAR no se come la caída.
    menu.press(null);
    expect(menu.phase).toBe('drop');
    menu.advance(MENU.tapGuardMs);
    menu.press(null);
    expect(menu.phase).toBe('menu');
    expect(menu.dropMs).toBeGreaterThanOrEqual(titleReadyMs(2));
  });

  it('el doble toque que completa la caída no pulsa ningún cartel', () => {
    const menu = flow({ skipAnoche: true });
    comeDown(menu);
    menu.advance(MENU.tapGuardMs);
    menu.press(null);
    expect(menu.press('story')).toEqual([]);
    expect(menu.phase).toBe('menu');
  });

  it('asentado (direcciones que no piden el menú pero hay partida) entra ya en el menú', () => {
    const menu = flow({ settled: true, saved: true });
    expect(menu.phase).toBe('menu');
    expect(menu.action()).toContain('continue');
  });
});

describe('las opciones', () => {
  it('Historia, sin partida: amanece, funde y empieza, una sola vez', () => {
    const menu = atMenu();
    expect(menu.press('story')).toEqual(['button']);
    expect(menu.phase).toBe('dawn');
    expect(menu.press('story')).toEqual([]);
    expect(menu.advance(MENU.dawnMs + MENU.fadeMs - 1)).toEqual([]);
    expect(menu.advance(1)).toEqual(['start']);
    expect(menu.advance(1000)).toEqual([]);
  });

  it('continuar entra directo y no atiende a nada más', () => {
    const menu = atMenu({ saved: true });
    expect(menu.press('continue')).toEqual(['button', 'continue']);
    expect(menu.press('newGame')).toEqual([]);
    expect(menu.action()).toEqual([]);
  });

  it('partida nueva pide confirmación y el Espacio vuelve atrás sin borrar', () => {
    const menu = atMenu({ saved: true });
    expect(menu.press('newGame')).toEqual(['button']);
    expect(menu.phase).toBe('confirm');
    // La guarda contra el doble toque.
    expect(menu.press('erase')).toEqual([]);
    menu.advance(GUARD);
    expect(menu.action()).toEqual(['button']);
    expect(menu.phase).toBe('menu');
    menu.advance(GUARD);
    menu.press('newGame');
    menu.advance(GUARD);
    expect(menu.press('erase')).toEqual(['button', 'erase']);
    expect(menu.phase).toBe('anoche');
  });

  it('una partida nueva empieza por «Anoche», entera o saltada, y de ahí a la intro', () => {
    for (const skipped of [false, true]) {
      const menu = atMenu({ saved: true });
      menu.press('newGame');
      menu.advance(GUARD);
      menu.press('erase');
      if (skipped) menu.press('skip');
      else menu.advance(ANOCHE.at.end);
      expect(menu.phase).toBe('dawn');
      expect(menu.advance(MENU.dawnMs + MENU.fadeMs)).toEqual(['start']);
    }
  });

  it('si se acaba de ver desde los ajustes, la partida nueva no la repite', () => {
    const menu = atMenu({ saved: true });
    menu.press('settings');
    menu.advance(GUARD);
    menu.press('replay');
    menu.advance(ANOCHE.at.end);
    menu.advance(titleReadyMs(3) + GUARD);
    menu.advance(GUARD);
    menu.press('newGame');
    menu.advance(GUARD);
    menu.press('erase');
    expect(menu.phase).toBe('dawn');
  });

  it('infinito se mueve y suena, sin entrar', () => {
    const menu = atMenu();
    expect(menu.press('infinite')).toEqual(['wobble']);
    expect(menu.phase).toBe('menu');
    expect(menu.wobbleMs).toBe(0);
    menu.advance(100);
    expect(menu.wobbleMs).toBe(100);
    menu.advance(MENU.wobbleMs);
    expect(menu.wobbleMs).toBeNull();
  });

  it('ajustes: silenciar, volver a ver «Anoche» y volver', () => {
    const menu = atMenu();
    menu.press('settings');
    menu.advance(GUARD);
    expect(menu.press('sound')).toEqual(['button', 'toggleSound']);
    expect(menu.phase).toBe('settings');
    menu.press('back');
    expect(menu.phase).toBe('menu');
    menu.advance(GUARD);
    menu.press('settings');
    menu.advance(GUARD);
    menu.press('replay');
    expect(menu.phase).toBe('anoche');
    expect(menu.phaseMs).toBe(0);
    menu.press('skip');
    expect(menu.phase).toBe('drop');
    expect(menu.dropMs).toBe(0);
  });

  it('los créditos se abren desde los ajustes, y cualquier toque o el Espacio vuelve a ellos', () => {
    for (const leave of ['press', 'action'] as const) {
      const menu = atMenu();
      menu.press('settings');
      menu.advance(GUARD);
      menu.press('credits');
      expect(menu.phase).toBe('credits');
      // La guarda contra el doble toque.
      expect(menu.press(null)).toEqual([]);
      menu.advance(GUARD);
      expect(leave === 'press' ? menu.press(null) : menu.action()).toEqual(['button']);
      expect(menu.phase).toBe('settings');
    }
  });

  it('los botones de otra pantalla no hacen nada', () => {
    const menu = atMenu();
    expect(menu.press('erase')).toEqual([]);
    expect(menu.press('continue')).toEqual([]);
    expect(menu.phase).toBe('menu');
  });
});
