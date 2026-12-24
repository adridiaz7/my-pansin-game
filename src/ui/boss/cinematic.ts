import { BOSS_UI } from '../../config';

/**
 * El guion de la entrada y la despedida del jefe: qué se ve en cada momento. Sin Phaser, solo tiempos;
 * dibujarlo es cosa de `CinematicView`.
 */

/** Se oscurece, sale en grande, se encoge hasta el mostrador y se explican las reglas. */
export type IntroStage = 'dark' | 'big' | 'shrink' | 'rules';

export interface CinematicFrame {
  /** Oscuridad de la tienda, de 0 a 1. */
  shade: number;
  /** Cuánto ha entrado el dibujo grande, de 0 (fuera) a 1. */
  enter: number;
  /** Cuánto se ha encogido hacia su sitio, de 0 a 1. */
  shrink: number;
  talking: boolean;
}

export interface IntroFrame extends CinematicFrame {
  stage: IntroStage;
  /** Ya está en su sitio, tras el mostrador. */
  seated: boolean;
}

export interface BossIntro {
  readonly frame: IntroFrame;
  readonly done: boolean;
  advance(dtMs: number): void;
  /** Un toque: de la entrada pasa a las reglas y, de las reglas, a la pelea. */
  skip(): void;
}

/** Parte de un tramo que ha pasado, de 0 a 1. */
const part = (ms: number, from: number, lasts: number) =>
  Math.min(1, Math.max(0, (ms - from) / lasts));

export function createBossIntro(): BossIntro {
  const { darkMs, enterMs, talkMs, shrinkMs, rulesMs } = BOSS_UI.intro;
  const talkAt = darkMs + enterMs;
  const shrinkAt = talkAt + talkMs;
  const rulesAt = shrinkAt + shrinkMs;
  const endAt = rulesAt + rulesMs;
  let ms = 0;

  const stage = (): IntroStage =>
    ms < darkMs ? 'dark' : ms < shrinkAt ? 'big' : ms < rulesAt ? 'shrink' : 'rules';

  return {
    get frame() {
      const now = stage();
      return {
        stage: now,
        // Oscurece rápido, para que la campanilla suene ya a oscuras; al explicar las reglas se aclara.
        shade: part(ms, 0, darkMs / 2) * (1 - part(ms, shrinkAt, shrinkMs)),
        enter: part(ms, darkMs, enterMs),
        shrink: part(ms, shrinkAt, shrinkMs),
        talking: now === 'big' && ms >= talkAt,
        seated: now === 'rules',
      };
    },
    get done() {
      return ms >= endAt;
    },
    advance(dtMs) {
      ms += dtMs;
    },
    skip() {
      ms = Math.max(ms, stage() === 'rules' ? endAt : rulesAt);
    },
  };
}

/** `ms`: desde que se cierra el último microjuego. */
export function outroFrame(ms: number): CinematicFrame {
  const { lookMs, enterMs } = BOSS_UI.outro;
  const enter = part(ms, lookMs, enterMs);
  return { shade: enter, enter, shrink: 0, talking: enter === 1 };
}
