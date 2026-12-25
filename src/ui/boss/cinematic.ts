import { BOSS_UI } from '../../config';
import type { ShutterOpening } from './openings';

/**
 * El guion de la entrada y la despedida del jefe: qué se ve y qué suena en cada momento. Sin Phaser, solo
 * tiempos; dibujarlo es cosa de `CinematicView` y `ShutterView`.
 */

/**
 * Quietos, huida, la persiana cae, silencio, tres golpes y la abre; detrás, él sale en grande, se aparta
 * hasta su sitio y se explican las reglas.
 */
export type IntroStage =
  'freeze' | 'flee' | 'drop' | 'silence' | 'knocks' | 'open' | 'big' | 'shrink' | 'rules';

/** La persiana en un instante; dónde se dibuja con ello lo decide `ShutterView`. */
export interface ShutterFrame {
  /** Cuánto ha caído, de 0 (fuera) a 1 (cerrada). */
  down: number;
  /** Lo que hace que llegó abajo; negativo mientras cae. */
  sinceLandMs: number;
  /** Golpes que lleva. */
  knocks: number;
  sinceKnockMs: number;
  /** Cuánto lleva la apertura, de 0 a 1, y cuánto ha subido. */
  open: number;
  lift: number;
}

export interface CinematicFrame {
  /** Oscuridad tras el jefe, de 0 a 1. */
  shade: number;
  /** Cuánto ha entrado el dibujo grande, de 0 (fuera) a 1. */
  enter: number;
  /** Cuánto se ha apartado hacia su sitio, de 0 a 1. */
  shrink: number;
  talking: boolean;
  /** `null`: no se ve. */
  curtain: ShutterFrame | null;
  /** Sacudida del suelo en este instante, en píxeles. */
  shake: number;
}

export interface IntroFrame extends CinematicFrame {
  stage: IntroStage;
  /** Lo que llevan huyendo los clientes; 0 mientras están quietos. */
  fleeMs: number;
  /** Ya está en su sitio, a la izquierda. */
  seated: boolean;
}

export interface BossIntro {
  readonly frame: IntroFrame;
  readonly done: boolean;
  /** Devuelve los sonidos de lo que ha pasado en este tramo. */
  advance(dtMs: number): string[];
  /**
   * Un toque: lleva a su presentación, de ahí a las reglas y de ahí a la pelea. Recién llegado a cada
   * sitio no hace caso, porque se llega machacando.
   */
  skip(): void;
}

const KNOCKS = 3;

/** Parte de un tramo que ha pasado, de 0 a 1. */
const part = (ms: number, from: number, lasts: number) =>
  Math.min(1, Math.max(0, (ms - from) / lasts));

/** Vaivén que se apaga. */
function tremor(sinceMs: number): number {
  const { shakeMs, shakePx } = BOSS_UI.curtain;
  if (sinceMs < 0 || sinceMs >= shakeMs) return 0;
  return Math.sin(sinceMs / 17 + 1) * shakePx * (1 - sinceMs / shakeMs);
}

export function createBossIntro(opening: ShutterOpening, pressGuardMs: number): BossIntro {
  const { freezeMs, fleeMs, dropMs, silenceMs, knockMs, enterMs, talkMs, shrinkMs, rulesMs } =
    BOSS_UI.intro;
  const dropAt = freezeMs + fleeMs;
  const landedAt = dropAt + dropMs;
  const knocksAt = landedAt + silenceMs;
  const openAt = knocksAt + KNOCKS * knockMs;
  const bigAt = openAt + opening.ms;
  const talkAt = bigAt + enterMs;
  const shrinkAt = talkAt + talkMs;
  const rulesAt = shrinkAt + shrinkMs;
  const endAt = rulesAt + rulesMs;

  const cues = [
    { at: freezeMs, sound: 'empujon' },
    { at: freezeMs, sound: 'pasos' },
    { at: landedAt, sound: 'portazo' },
    ...Array.from({ length: KNOCKS }, (_, i) => ({
      at: knocksAt + i * knockMs,
      sound: 'embestida',
    })),
    ...opening.cues.map(({ at, sound }) => ({ at: openAt + at * opening.ms, sound })),
  ];
  let ms = 0;

  const stage = (): IntroStage => {
    if (ms < freezeMs) return 'freeze';
    if (ms < dropAt) return 'flee';
    if (ms < landedAt) return 'drop';
    if (ms < knocksAt) return 'silence';
    if (ms < openAt) return 'knocks';
    if (ms < bigAt) return 'open';
    if (ms < shrinkAt) return 'big';
    return ms < rulesAt ? 'shrink' : 'rules';
  };

  const curtain = (): ShutterFrame | null => {
    if (ms < dropAt || ms >= bigAt) return null;
    const knocks = ms < knocksAt ? 0 : Math.min(KNOCKS, 1 + Math.floor((ms - knocksAt) / knockMs));
    const open = part(ms, openAt, opening.ms);
    return {
      // Cae como un peso: cada vez más deprisa.
      down: part(ms, dropAt, dropMs) ** 2,
      sinceLandMs: ms - landedAt,
      knocks,
      sinceKnockMs: knocks === 0 ? Infinity : ms - knocksAt - (knocks - 1) * knockMs,
      open,
      lift: opening.lift(open),
    };
  };

  return {
    get frame() {
      const now = stage();
      const shutter = curtain();
      const trembling = now === 'flee' ? tremor((ms - freezeMs) % BOSS_UI.curtain.shakeMs) : 0;
      return {
        stage: now,
        fleeMs: Math.max(0, ms - freezeMs),
        curtain: shutter,
        shake: shutter ? tremor(shutter.sinceLandMs) + tremor(shutter.sinceKnockMs) : trembling,
        shade: 0,
        enter: part(ms, bigAt, enterMs),
        shrink: part(ms, shrinkAt, shrinkMs),
        talking: now === 'big' && ms >= talkAt,
        seated: now === 'rules',
      };
    },
    get done() {
      return ms >= endAt;
    },
    advance(dtMs) {
      const from = ms;
      ms += dtMs;
      return cues.filter(({ at }) => at > from && at <= ms).map(({ sound }) => sound);
    },
    skip() {
      const reached = [rulesAt, bigAt, 0].find((point) => ms >= point)!;
      if (ms - reached < pressGuardMs) return;
      ms = [bigAt, rulesAt, endAt].find((point) => point > ms) ?? ms;
    },
  };
}

/** Cuándo empieza a caer la persiana en la despedida. */
export const outroCloseAt = () => {
  const { lookMs, enterMs, talkMs } = BOSS_UI.outro;
  return lookMs + enterMs + talkMs;
};

/** `ms`: desde que se cierra el último microjuego. */
export function outroFrame(ms: number): CinematicFrame {
  const { lookMs, enterMs } = BOSS_UI.outro;
  const { dropMs } = BOSS_UI.intro;
  const enter = part(ms, lookMs, enterMs);
  const closeAt = outroCloseAt();
  const sinceLandMs = ms - closeAt - dropMs;
  return {
    shade: enter,
    enter,
    shrink: 0,
    talking: enter === 1,
    // La misma persiana, con sus bollos.
    curtain:
      ms < closeAt
        ? null
        : {
            down: part(ms, closeAt, dropMs) ** 2,
            sinceLandMs,
            knocks: KNOCKS,
            sinceKnockMs: Infinity,
            open: 0,
            lift: 0,
          },
    shake: tremor(sinceLandMs),
  };
}

/** Lo que suena en la despedida entre un instante y otro. */
export function outroSounds(fromMs: number, toMs: number): string[] {
  const landedAt = outroCloseAt() + BOSS_UI.intro.dropMs;
  return fromMs < landedAt && toMs >= landedAt ? ['portazo'] : [];
}
