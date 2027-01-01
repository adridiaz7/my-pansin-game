import { randomInt, type Rng } from '../../core/rng';
import type { Point } from '../pointerGame';
import type { Difficulty, MicrogameResult } from '../types';

/**
 * Las reglas de «¡Devuélvelos!»: la tropa dispara y el jugador devuelve de un sartenazo los tiros que vienen hacia él.
 * Aquí solo están esos: los que fallan son decorado (`film.ts`). Medidas de la escena y milisegundos.
 */

export const SCENE = { width: 1084, height: 512 };
/** Donde empieza la trinchera. */
export const WALL = 376;
export const LIVES = 3;

interface Level {
  /** Dónde se asoma cada soldado, y su tamaño. */
  soldiers: readonly { x: number; scale: number; sergeant?: boolean }[];
  /** Tiros que hay que devolver. */
  goal: number;
  /** Lo que tarda en llegar uno, y cuánto pasa entre uno y el siguiente. */
  warnMs: number;
  everyMs: number;
  burst: number;
  /** Parte de los que se desvían solos en el último momento. */
  fakes: number;
}
const PRIVATE = 0.86;
/** El recluta, la pareja y el sargento. */
export const LEVELS: Readonly<Record<Difficulty, Level>> = {
  1: {
    soldiers: [{ x: 542, scale: PRIVATE }],
    goal: 4,
    warnMs: 1_550,
    everyMs: 1_300,
    burst: 1,
    fakes: 0,
  },
  2: {
    soldiers: [336, 748].map((x) => ({ x, scale: PRIVATE })),
    goal: 6,
    warnMs: 1_300,
    everyMs: 1_000,
    burst: 1,
    fakes: 0,
  },
  3: {
    soldiers: [
      { x: 286, scale: PRIVATE },
      { x: 556, scale: 1, sergeant: true },
      { x: 826, scale: PRIVATE },
    ],
    goal: 8,
    warnMs: 1_100,
    everyMs: 1_250,
    burst: 2,
    fakes: 0.3,
  },
};
/** Con lección, el primer tiro se queda quieto delante del jugador hasta que le da. */
export const VARIANTS = [{ lesson: true }, { lesson: false }] as const;

export const BASE_DURATION_MS = 32_000;
/** Más deprisa no da tiempo a verlos venir. */
export const MAX_SPEED = 1.25;
const ENTER_MS = 2_100;
export const WON_MS = 4_200;
const LOST_MS = 1_400;
const RETURN_MS = 200;
export const DAZED_MS = 1_100;
const BURST_GAP_MS = 320;
const FIRST_MS = 700;
/** Si nadie puede disparar, se vuelve a mirar enseguida. */
const RETRY_MS = 200;
/** La lección: a qué altura del camino se para, y lo que espera como mucho. */
const LESSON = { at: 0.5, maxMs: 5_000 };
/** A qué altura se desvían los falsos. */
const DODGE_AT = 0.6;
/** Desde cuándo se puede tocar uno, y con cuánto margen. */
const TAP = { from: 0.12, min: 85, margin: 45 };
const RADIUS = { from: 7, to: 54 };
/** Dónde pueden caer, y lo separados que van. */
const LANDING = { side: 130, top: 150, bottom: 90, apart: 210 };

export type VolleyPhase = 'enter' | 'fight' | 'won' | 'lost';
export interface Shot {
  readonly soldier: number;
  from: Point;
  to: Point;
  /** Negativo: aún no ha salido. */
  ms: number;
  lastsMs: number;
  /** Ya va de vuelta. */
  returned: boolean;
  /** Hacia qué lado se desvía; 0, no se desvía. */
  readonly dodge: -1 | 0 | 1;
}
export type VolleyEvent =
  | { kind: 'fire'; soldier: number }
  | { kind: 'swing'; at: Point }
  | { kind: 'return'; at: Point }
  | { kind: 'clang'; soldier: number; at: Point }
  | { kind: 'dodge'; at: Point; side: -1 | 1 }
  | { kind: 'hurt'; at: Point }
  | { kind: 'lesson' }
  | { kind: 'phase'; phase: VolleyPhase };

/** La boca del rodillo y el casco de un soldado asomado. */
export const muzzleOf = ({ x, scale }: Level['soldiers'][number]): Point => ({
  x: x - 89 * scale,
  y: WALL - 20 - 194 * scale,
});
export const helmetOf = ({ x, scale }: Level['soldiers'][number]): Point => ({
  x,
  y: WALL - 20 - 138 * scale,
});

/** Cuánto lleva recorrido, de 0 a 1. */
export const progressOf = ({ ms, lastsMs }: Shot) => Math.min(1, Math.max(0, ms / lastsMs));
/** Los que vienen empiezan despacio y se echan encima. */
export function placeOf(shot: Shot): Point & { radius: number } {
  const share = shot.returned ? progressOf(shot) : progressOf(shot) ** 1.7;
  const { from, to } = shot;
  return {
    x: from.x + (to.x - from.x) * share,
    y: from.y + (to.y - from.y) * share,
    radius: shot.returned ? RADIUS.from : RADIUS.from + (RADIUS.to - RADIUS.from) * share,
  };
}

export interface VolleyOptions {
  difficulty: Difficulty;
  speed: number;
  variant: number;
  durationMs: number;
  rng: Rng;
}
export type Volley = ReturnType<typeof createVolley>;

export function createVolley({ difficulty, speed, variant, durationMs, rng }: VolleyOptions) {
  const level = LEVELS[difficulty];
  const tempo = Math.min(speed, MAX_SPEED);
  const soldiers = level.soldiers.map(() => ({ dazedMs: 0 }));
  let phase: VolleyPhase = 'enter';
  let phaseMs = 0;
  let elapsedMs = 0;
  let stepMs = 0;
  let nextMs = FIRST_MS;
  let lives = LIVES;
  let returned = 0;
  let shots: Shot[] = [];
  let events: VolleyEvent[] = [];
  let lessonLeft: boolean = VARIANTS[variant]?.lesson ?? false;
  let lesson: { shot: Shot; ms: number } | undefined;
  let result: MicrogameResult | undefined;

  function go(to: VolleyPhase): void {
    phase = to;
    phaseMs = 0;
    events.push({ kind: 'phase', phase: to });
  }

  /** Un sitio que no pise a los que ya vienen. */
  function landing(): Point {
    let at: Point = { x: 0, y: 0 };
    for (let tries = 0; tries < 30; tries++) {
      at = {
        x: randomInt(rng, LANDING.side, SCENE.width - LANDING.side),
        y: randomInt(rng, LANDING.top, SCENE.height - LANDING.bottom),
      };
      const { x, y } = at;
      const clear = shots.every(
        ({ to, returned: back }) => back || Math.hypot(to.x - x, to.y - y) >= LANDING.apart,
      );
      if (clear) break;
    }
    return at;
  }

  function fire(delayMs: number): boolean {
    const able = soldiers.flatMap(({ dazedMs }, i) => (dazedMs > 0 ? [] : [i]));
    if (able.length === 0) return false;
    const soldier = able[randomInt(rng, 0, able.length - 1)]!;
    const fake = rng.next() < level.fakes;
    shots.push({
      soldier,
      from: muzzleOf(level.soldiers[soldier]!),
      to: landing(),
      ms: -delayMs,
      lastsMs: level.warnMs / tempo,
      returned: false,
      dodge: fake ? (rng.next() < 0.5 ? -1 : 1) : 0,
    });
    return true;
  }

  function fight(dtMs: number): void {
    const onTheWay = shots.filter((shot) => shot.returned).length;
    const missing = level.goal - returned - onTheWay;
    nextMs -= dtMs;
    if (nextMs > 0 || missing <= 0) return;
    nextMs = level.everyMs / tempo;
    for (let i = 0; i < Math.min(level.burst, missing); i++) {
      if (!fire((i * BURST_GAP_MS) / tempo)) nextMs = RETRY_MS;
    }
  }

  function arrive(shot: Shot): void {
    const at = shot.to;
    if (shot.returned) {
      returned++;
      soldiers[shot.soldier]!.dazedMs = DAZED_MS;
      events.push({ kind: 'clang', soldier: shot.soldier, at });
    } else {
      lives--;
      events.push({ kind: 'hurt', at });
    }
  }

  function moveShots(dtMs: number): void {
    const kept: Shot[] = [];
    for (const shot of shots) {
      const waiting = shot.ms < 0;
      shot.ms += dtMs;
      if (shot.ms < 0) {
        kept.push(shot);
        continue;
      }
      if (!shot.returned && (waiting || shot.ms === dtMs)) {
        events.push({ kind: 'fire', soldier: shot.soldier });
      }
      const share = progressOf(shot);
      if (!shot.returned && lessonLeft && share >= LESSON.at) {
        lessonLeft = false;
        lesson = { shot, ms: 0 };
        events.push({ kind: 'lesson' });
      }
      if (!shot.returned && shot.dodge !== 0 && share >= DODGE_AT) {
        events.push({ kind: 'dodge', at: placeOf(shot), side: shot.dodge });
      } else if (share >= 1) arrive(shot);
      else kept.push(shot);
    }
    shots = kept;
  }

  return {
    level,
    get phase() {
      return phase;
    },
    get phaseMs() {
      return phaseMs;
    },
    get lives() {
      return lives;
    },
    /** Los que ya se han devuelto. */
    get returned() {
      return returned;
    },
    get shots(): readonly Shot[] {
      return shots;
    },
    get soldiers(): readonly { readonly dazedMs: number }[] {
      return soldiers;
    },
    /** El tiro que espera quieto a que le den. */
    get lesson(): Shot | undefined {
      return lesson?.shot;
    },
    /** Lo que ha avanzado la escena en el último paso: nada, mientras dura la lección. */
    get stepMs() {
      return stepMs;
    },
    get result() {
      return result;
    },
    press(at: Point): void {
      if (result || phase === 'won' || phase === 'lost') return;
      events.push({ kind: 'swing', at });
      const [hit] = shots
        .filter((shot) => {
          const { x, y, radius } = placeOf(shot);
          const reach = Math.max(TAP.min, radius + TAP.margin);
          const near = Math.hypot(x - at.x, y - at.y) < reach;
          return !shot.returned && progressOf(shot) > TAP.from && near;
        })
        .sort((a, b) => progressOf(b) - progressOf(a));
      if (!hit) return;
      const from = placeOf(hit);
      events.push({ kind: 'return', at: { x: from.x, y: from.y } });
      Object.assign(hit, {
        returned: true,
        from: { x: from.x, y: from.y },
        to: helmetOf(level.soldiers[hit.soldier]!),
        ms: 0,
        lastsMs: RETURN_MS,
      });
      // Quien ya sabe hacerlo no necesita la lección.
      lessonLeft = false;
      if (lesson?.shot === hit) lesson = undefined;
    },
    update(dtMs: number): void {
      if (result) return;
      elapsedMs += dtMs;
      stepMs = 0;
      const timeLeftMs = Math.max(0, durationMs - elapsedMs);
      const score = phase === 'won' ? 50 + Math.round((50 * lives) / LIVES) : 0;
      if (timeLeftMs === 0) {
        // Con la tropa ya vencida, solo quedaba verlo.
        result = { success: phase === 'won', score, timeLeftMs };
        return;
      }
      if (lesson) {
        lesson.ms += dtMs;
        if (lesson.ms < LESSON.maxMs) return;
        lesson = undefined;
      }
      stepMs = dtMs;
      phaseMs += dtMs;
      for (const soldier of soldiers) soldier.dazedMs = Math.max(0, soldier.dazedMs - dtMs);
      if (phase === 'enter') {
        if (phaseMs >= ENTER_MS) go('fight');
      } else if (phase === 'fight') {
        fight(dtMs);
        moveShots(dtMs);
        if (lives <= 0) go('lost');
        else if (returned >= level.goal) go('won');
        if (phase !== 'fight') shots = [];
      } else if (phaseMs >= (phase === 'won' ? WON_MS : LOST_MS)) {
        result = { success: phase === 'won', score, timeLeftMs };
      }
    },
    drain(): VolleyEvent[] {
      const drained = events;
      events = [];
      return drained;
    },
  };
}
