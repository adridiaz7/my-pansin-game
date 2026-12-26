import type * as Phaser from 'phaser';
import { BOSS_UI } from '../../config';
import type { BossId } from '../../core/bosses';

/**
 * Cómo abre cada jefe la persiana (GDD §6.3). Todo lo propio de un jefe está aquí: cuánto tarda, cuándo
 * suena, cómo sube y lo que pone encima. La vista y el guion no saben quién la está abriendo.
 */
export interface ShutterOpening {
  ms: number;
  /** `at`: en qué punto de la apertura suena, de 0 a 1. */
  cues: readonly { at: number; sound: string }[];
  /** Cuánto ha subido, de 0 a 1. */
  lift(progress: number): number;
  /** Si al subir se enrolla arriba. */
  rolls: boolean;
  /** La imagen que cuelga de ella (un candado): `x`, `y` es el ojo de la cerradura. */
  lock?: { x: number; y: number };
  /** Coloca la llave en cada fotograma; quien no la trae, abre sin ella. */
  turnKey?(key: Phaser.GameObjects.Image, progress: number): void;
  /** La onomatopeya que sale en un punto: clave de `es.boss.shutter`. */
  word?: { at: number; key: 'clack'; x: number; y: number };
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));
/** Tramo de `from` a `to`, de 0 a 1, suave en los extremos. */
const ease = (value: number, from: number, to: number) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};

/** La de quien aún no tiene la suya: la sube de un tirón. */
const COMMON: ShutterOpening = {
  ms: BOSS_UI.openMs.common,
  cues: [{ at: 0.05, sound: 'puertaBano' }],
  lift: (progress) => ease(progress, 0.1, 1),
  rolls: false,
};

/** La cerradura del candado, abajo y en el centro: ahí mira todo el mundo. */
const LOCK = { x: 480, y: 420 };
/** La llave entra, gira y, tras una pausa muy digna, la persiana sube sin prisa. */
const KEY = { inAt: 0.16, turnAt: 0.22, turnedAt: 0.4, riseAt: 0.5, tilt: 2.3 };

function turnKey(key: Phaser.GameObjects.Image, progress: number): void {
  // Llega en diagonal desde abajo hasta meter la punta y gira sobre su eje: de perfil a perfil contrario.
  const enter = ease(progress, 0, KEY.inAt);
  const turn = ease(progress, KEY.turnAt, KEY.turnedAt);
  key
    .setPosition(LOCK.x + (1 - enter) * 190, LOCK.y + (1 - enter) * 70)
    .setRotation(KEY.tilt)
    .setScale(0.5 * Math.cos(turn * Math.PI), 0.5);
}

/** El alcalde: con su llave, despacio y muy digno. */
const WITH_KEY: ShutterOpening = {
  ms: BOSS_UI.openMs.key,
  cues: [
    { at: KEY.inAt, sound: 'tocarBoton' },
    { at: KEY.turnedAt, sound: 'pestillo' },
    { at: KEY.riseAt, sound: 'puertaBano' },
  ],
  // Sube a tirones regulares, como quien tira de la cinta con mucha ceremonia.
  lift: (progress) => {
    const t = clamp((progress - KEY.riseAt) / (1 - KEY.riseAt));
    return t - Math.sin(t * Math.PI * 8) / 55;
  },
  rolls: true,
  lock: LOCK,
  turnKey,
  word: { at: KEY.turnedAt, key: 'clack', x: 590, y: 372 },
};

export const OPENINGS: Record<BossId, ShutterOpening> = {
  alcalde: WITH_KEY,
  bohemio: COMMON,
  escritor: COMMON,
  gigante: COMMON,
  pirata: COMMON,
  informatico: COMMON,
  dormilon: COMMON,
};
