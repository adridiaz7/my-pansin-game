/**
 * Por dónde va el menú principal (GDD §2.3): qué momento se ve y qué hace cada toque. No pinta, no
 * suena ni guarda: devuelve lo que hay que hacer.
 */
import { ANOCHE, DAY_UI, MENU } from '../../config';
import { signItems, type SignId } from './menuLayout';
import { titleReadyMs } from './titleDrop';

export type MenuPhase =
  | 'toca'
  | 'pan'
  | 'anoche'
  | 'drop'
  | 'menu'
  | 'confirm'
  | 'settings'
  | 'credits'
  | 'dawn'
  | 'leaving';

export type MenuButton =
  SignId | 'settings' | 'skip' | 'erase' | 'cancel' | 'sound' | 'replay' | 'credits' | 'back';

export type MenuEffect =
  | 'button'
  | 'continue'
  | 'erase'
  /** Ha amanecido: a la intro. */
  | 'start'
  | 'wobble'
  | 'toggleSound';

export interface MenuFlowOptions {
  /** Sin «Anoche» al abrir: solo para las direcciones de prueba. */
  skipAnoche?: boolean;
  /** Hay partida guardada. */
  saved: boolean;
  /** Entra ya en el menú, con todo caído: las direcciones de prueba con partida guardada. */
  settled: boolean;
}

export interface MenuFlow {
  readonly phase: MenuPhase;
  /** Lo que lleva el momento actual. */
  readonly phaseMs: number;
  /** Si al bajar del cielo espera el título y no «Anoche». */
  readonly toTitle: boolean;
  /** El tiempo del guion del título; sigue corriendo en el menú, así el clavo se balancea. */
  readonly dropMs: number;
  /** Lo que hace que tocaron «Infinito», mientras se menea. */
  readonly wobbleMs: number | null;
  advance(dtMs: number): MenuEffect[];
  /** Un toque: en un botón, o fuera de todos (`null`). */
  press(button: MenuButton | null): MenuEffect[];
  /** El Espacio: nunca borra ni elige lo que pierde algo. */
  action(): MenuEffect[];
}

export function createMenuFlow({ skipAnoche = false, saved, settled }: MenuFlowOptions): MenuFlow {
  const signs = signItems(saved);
  const ready = titleReadyMs(signs.length);
  /** Al abrir, directo al título: sin «Anoche». */
  const toTitle = saved || skipAnoche;
  let phase: MenuPhase = settled ? 'menu' : 'toca';
  let phaseMs = 0;
  let dropMs = settled ? ready : 0;
  let wobbleMs: number | null = null;
  /** Ya ha salido desde que se abrió el juego: una partida nueva no la repite. */
  let anocheShown = false;
  /** Tras «Anoche» empieza la partida, sin volver al título. */
  let starting = false;
  /** Cuánto se ignoran los toques desde que empezó este momento. */
  let guardMs = settled ? 0 : MENU.tapGuardMs;

  const go = (next: MenuPhase, guard = 0) => {
    phase = next;
    phaseMs = 0;
    guardMs = guard;
  };
  const startDrop = () => {
    dropMs = 0;
    go('drop', MENU.tapGuardMs);
  };
  const playAnoche = () => {
    anocheShown = true;
    go('anoche');
  };
  const endAnoche = () => {
    if (starting) go('dawn');
    else startDrop();
  };
  /** Entre pantallas del menú, la guarda contra el doble toque de siempre. */
  const open = (next: MenuPhase) => go(next, DAY_UI.pressGuardMs);

  function choose(button: MenuButton | null): MenuEffect[] {
    if (phase === 'menu') {
      if (button !== 'settings' && !signs.includes(button as SignId)) return [];
      if (button === 'infinite') {
        wobbleMs = 0;
        return ['wobble'];
      }
      if (button === 'continue') {
        go('leaving');
        return ['button', 'continue'];
      }
      if (button === 'story') go('dawn');
      else open(button === 'newGame' ? 'confirm' : 'settings');
      return ['button'];
    }
    if (phase === 'confirm') {
      if (button === 'erase') {
        starting = true;
        if (anocheShown) go('dawn');
        else playAnoche();
        return ['button', 'erase'];
      }
      if (button !== 'cancel') return [];
      open('menu');
      return ['button'];
    }
    if (phase === 'credits') {
      open('settings');
      return ['button'];
    }
    if (phase === 'settings') {
      if (button === 'sound') return ['button', 'toggleSound'];
      if (button === 'replay') playAnoche();
      else if (button === 'credits') open('credits');
      else if (button === 'back') open('menu');
      else return [];
      return ['button'];
    }
    return [];
  }

  function press(button: MenuButton | null): MenuEffect[] {
    if (phase === 'anoche') {
      if (button !== 'skip') return [];
      endAnoche();
      return ['button'];
    }
    if (phaseMs < guardMs) return [];
    if (phase === 'toca') {
      go('pan');
      return [];
    }
    if (phase === 'drop') {
      dropMs = Math.max(dropMs, ready);
      open('menu');
      return [];
    }
    return choose(button);
  }

  return {
    get phase() {
      return phase;
    },
    get phaseMs() {
      return phaseMs;
    },
    toTitle,
    get dropMs() {
      return dropMs;
    },
    get wobbleMs() {
      return wobbleMs;
    },
    advance(dtMs) {
      if (!Number.isFinite(dtMs) || dtMs <= 0) return [];
      phaseMs += dtMs;
      if (wobbleMs !== null) {
        wobbleMs += dtMs;
        if (wobbleMs >= MENU.wobbleMs) wobbleMs = null;
      }
      if (phase === 'pan') {
        if (phaseMs < MENU.panMs) return [];
        // Con partida guardada ya se conoce «Anoche»; sin ella, empieza la historia.
        if (toTitle) startDrop();
        else playAnoche();
        return [];
      }
      if (phase === 'anoche') {
        if (phaseMs >= ANOCHE.at.end) endAnoche();
        return [];
      }
      if (phase !== 'toca') dropMs += dtMs;
      if (phase === 'drop' && dropMs >= ready) go('menu', MENU.tapGuardMs);
      if (phase === 'dawn' && phaseMs >= MENU.dawnMs + MENU.fadeMs) {
        go('leaving');
        return ['start'];
      }
      return [];
    },
    press,
    action() {
      if (phase === 'toca' || phase === 'drop') return press(null);
      if (phase === 'menu') return press(signs[0]!);
      if (phase === 'confirm') return press('cancel');
      if (phase === 'settings') return press('back');
      if (phase === 'credits') return press(null);
      return [];
    },
  };
}
