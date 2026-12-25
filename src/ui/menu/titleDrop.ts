/**
 * El guion de la caída del título y de los carteles (GDD §2.3): dónde está cada tablón en cada instante
 * y qué suena entre dos. Sin Phaser; los tiempos están en `config.ts` y dibujarlo es cosa de `TitleView`.
 */
import { TITLE_DROP } from '../../config';
import type { Point } from '../coords';
import { NAIL, PLANKS, type PlankId } from './menuLayout';

export interface PlankPose {
  /** Su centro. */
  x: number;
  y: number;
  /** En grados, horario en positivo. */
  angle: number;
  scaleX: number;
  scaleY: number;
}

export interface TitleDropFrame {
  planks: Record<PlankId, PlankPose | null>;
  /** El polvo de cada golpe, con lo que hace que dio. */
  dust: { plank: PlankId; ms: number }[];
  shake: Point;
  /** La cisterna escrita, de 0 a 1, y el pedo de SHITTY. */
  flush: number;
  fart: number;
  /** Lo que le falta a cada cartel para llegar a su sitio (negativo: por encima); `null`, aún no. */
  signs: (number | null)[];
}

const { at, fallMs, bounceMs, bouncePx, squashMs, shakeMs, shakePx, dustMs } = TITLE_DROP;
const { signStepMs, signFallMs, signBounceMs, signBouncePx, swing } = TITLE_DROP;
/** Desde esta altura caen los tablones y los carteles. */
const FROM_Y = -140;
const SIGN_FROM = -600;
const PLANK_IDS: readonly PlankId[] = ['pansin', 'bakery', 'shitty'];
const WORD_MS = 700;
const POP_MS = 150;

const part = (ms: number, from: number, lasts: number) =>
  Math.min(1, Math.max(0, (ms - from) / lasts));
const shown = (ms: number, from: number) =>
  part(ms, from, POP_MS) * (1 - part(ms, from + WORD_MS - POP_MS, POP_MS));
const landOf = (plank: PlankId) => at[plank] + fallMs;
const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** Un punto del tablón, dado desde su centro, ya en la pantalla. */
export function plankPoint(pose: PlankPose, local: Point): Point {
  const [cos, sin] = [Math.cos(radians(pose.angle)), Math.sin(radians(pose.angle))];
  return { x: pose.x + local.x * cos - local.y * sin, y: pose.y + local.x * sin + local.y * cos };
}

/** Cae cada vez más deprisa y da un bote. */
function drop(ms: number, plank: PlankId, to: number): number {
  const y = FROM_Y + (to - FROM_Y) * part(ms, at[plank], fallMs) ** 2;
  const since = ms - landOf(plank);
  const bouncing = since > 0 && since < bounceMs;
  return y - (bouncing ? Math.sin((since / bounceMs) * Math.PI) * bouncePx : 0);
}

function squash(ms: number, since: number): { scaleX: number; scaleY: number } {
  const amount = ms >= since ? 1 - part(ms, since, squashMs) : 0;
  return { scaleX: 1 + 0.1 * amount, scaleY: 1 - 0.22 * amount };
}

/** PANSIN'S y BAKERY: caen rectos y, cuando llega SHITTY, quedan aplastados y torcidos. */
function flat(ms: number, plank: PlankId): PlankPose {
  const { x, y, crushY, tilt } = PLANKS[plank];
  const crush = landOf('shitty');
  const pushed = part(ms, crush, 90);
  const own = squash(ms, landOf(plank));
  const hit = squash(ms, crush);
  return {
    x,
    y: drop(ms, plank, y) + (crushY - y) * pushed,
    angle: tilt * pushed,
    scaleX: own.scaleX * hit.scaleX,
    scaleY: own.scaleY * hit.scaleY,
  };
}

/** El balanceo desde que se engancha: grande al principio y, al final, apenas. */
function swingAngle(since: number): number {
  const fading = Math.exp(-since / swing.dampMs);
  const main =
    (swing.entry - swing.rest) * fading * Math.cos((since / swing.periodMs) * 2 * Math.PI);
  const idle = swing.idle * (1 - fading) * Math.sin((since / swing.idlePeriodMs) * 2 * Math.PI);
  return swing.rest + main + idle;
}

/** SHITTY: entra torcido y, desde que golpea, gira alrededor del clavo. */
function hanging(ms: number): PlankPose {
  const since = Math.max(0, ms - landOf('shitty'));
  const angle = swingAngle(since);
  const { x, y } = NAIL.local;
  const [cos, sin] = [Math.cos(radians(angle)), Math.sin(radians(angle))];
  const fall = part(ms, at.shitty, fallMs) ** 2;
  return {
    x: NAIL.x - (x * cos - y * sin),
    y: NAIL.y - (x * sin + y * cos) + (FROM_Y - NAIL.y) * (1 - fall),
    angle,
    scaleX: 1,
    scaleY: 1,
  };
}

function shakeAt(ms: number): Point {
  for (const plank of PLANK_IDS) {
    const since = ms - landOf(plank);
    if (since < 0 || since >= shakeMs) continue;
    // El último golpe, el que más.
    const left = (1 - since / shakeMs) * shakePx * (plank === 'shitty' ? 1.3 : 1);
    return { x: Math.sin(since / 13 + 2) * left * 0.6, y: Math.sin(since / 17 + 1) * left };
  }
  return { x: 0, y: 0 };
}

function signOffset(ms: number, index: number): number | null {
  const start = at.signs + index * signStepMs;
  if (ms < start) return null;
  const since = ms - start - signFallMs;
  if (since < 0) return SIGN_FROM * (1 - part(ms, start, signFallMs) ** 2);
  return since < signBounceMs ? -Math.sin((since / signBounceMs) * Math.PI) * signBouncePx : 0;
}

export function titleDropFrame(ms: number, signs: number): TitleDropFrame {
  return {
    planks: {
      pansin: ms < at.pansin ? null : flat(ms, 'pansin'),
      bakery: ms < at.bakery ? null : flat(ms, 'bakery'),
      shitty: ms < at.shitty ? null : hanging(ms),
    },
    dust: PLANK_IDS.map((plank) => ({ plank, ms: ms - landOf(plank) })).filter(
      (cloud) => cloud.ms >= 0 && cloud.ms < dustMs,
    ),
    shake: shakeAt(ms),
    flush: shown(ms, at.flush),
    fart: shown(ms, landOf('shitty')),
    signs: Array.from({ length: signs }, (_, i) => signOffset(ms, i)),
  };
}

/** La sintonía entra con el golpe de SHITTY. */
export const TITLE_MUSIC_MS = landOf('shitty');

/** Cuando ya está todo en su sitio. */
export const titleReadyMs = (signs: number): number =>
  at.signs + (signs - 1) * signStepMs + signFallMs + signBounceMs;

/** Lo que suena después de `fromMs` y hasta `toMs`, incluido. */
export function titleSounds(fromMs: number, toMs: number, signs: number): string[] {
  const cues = [
    { at: landOf('pansin'), sound: 'intro.tablon' },
    { at: landOf('bakery'), sound: 'intro.tablon' },
    { at: at.flush, sound: 'intro.cisterna' },
    { at: landOf('shitty'), sound: 'intro.shitty' },
    // Se queda colgando del clavo.
    { at: landOf('shitty') + shakeMs, sound: 'intro.balanceo' },
    // Las cadenas, una sola vez para todos los carteles.
    ...(signs > 0 ? [{ at: at.signs + signFallMs, sound: 'intro.carteles' }] : []),
  ];
  return cues.filter((cue) => cue.at > fromMs && cue.at <= toMs).map(({ sound }) => sound);
}
