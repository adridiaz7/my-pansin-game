import type * as Phaser from 'phaser';
import { BOSS_UI, COLORS } from '../../config';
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
  /** Lo que lleva pegado y se mueve con ella (una cerradura...). Se repinta en cada fotograma. */
  dress?(g: Phaser.GameObjects.Graphics, progress: number): void;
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

/** La cerradura, abajo y en el centro: ahí mira todo el mundo. */
const LOCK = { x: 480, y: 420, radius: 46 };
/** La llave entra, gira y, tras una pausa muy digna, la persiana sube sin prisa. */
const KEY = { inAt: 0.16, turnAt: 0.22, turnedAt: 0.4, riseAt: 0.5 };

function drawLock(g: Phaser.GameObjects.Graphics, progress: number): void {
  const { x, y, radius } = LOCK;
  g.fillStyle(COLORS.ink).fillCircle(x, y, radius + 4);
  g.fillStyle(COLORS.counterEdge).fillCircle(x, y, radius);
  g.lineStyle(3, COLORS.ink).strokeCircle(x, y, radius - 9);
  g.fillStyle(COLORS.ink)
    .fillCircle(x, y - 6, 9)
    .fillTriangle(x - 7, y - 2, x + 7, y - 2, x, y + 22);

  if (progress <= 0) return;
  // La llave llega desde abajo y, metida, se ve su cabeza: gira de tumbada a de pie.
  const enter = ease(progress, 0, KEY.inAt);
  const turn = ease(progress, KEY.turnAt, KEY.turnedAt);
  g.save();
  g.translateCanvas(x + (1 - enter) * 190, y + (1 - enter) * 70);
  g.rotateCanvas((turn * Math.PI) / 2);
  const ring = (side: number) => {
    g.fillStyle(COLORS.ink).fillCircle(side * 36, 0, 27);
    g.fillStyle(COLORS.coin).fillCircle(side * 36, 0, 22);
    g.fillStyle(COLORS.ink).fillCircle(side * 36, 0, 10);
    g.fillStyle(COLORS.counterEdge).fillCircle(side * 36, 0, 7);
  };
  ring(-1);
  ring(1);
  g.fillStyle(COLORS.ink).fillRoundedRect(-26, -15, 52, 30, 8);
  g.fillStyle(COLORS.coin).fillRoundedRect(-23, -11, 46, 22, 6);
  g.fillStyle(COLORS.bubble, 0.7).fillRect(-18, -8, 36, 4);
  g.restore();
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
  dress: drawLock,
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
