import type { Rng } from '../../core/rng';
import type { Point } from '../pointerGame';
import type { Difficulty, MicrogameResult } from '../types';

/**
 * Reglas del duelo: el jefe anuncia por dónde va a cortar y hay que poner la barra en esa línea antes de que baje.
 * Las posiciones van en medidas de la escena, 1280×720, y no en las de la zona. Sin Phaser ni navegador.
 */
export const SCENE = { width: 1280, height: 720 };
export const LIVES = 5;
/** Los cortes que hay que parar para llegar al choque. */
export const PARRIES = 10;
/** Lo que mide un láser, y lo cerca que hay que estar de la línea para pararlo. */
export const REACH = 430;
export const CLOSE = 88;

/** `enter` → `single` ⇄ `steal` ⇄ `pairs` → `clash` → `won`, o `lost` en cualquier momento. */
export type DuelPhase = 'enter' | 'single' | 'steal' | 'pairs' | 'clash' | 'won' | 'lost';

/** Por dónde baja el láser: de dónde sale y hacia dónde va. */
export interface Line {
  x: number;
  y: number;
  angle: number;
  /** De lado o hacia abajo; `flip`, si el jefe golpea hacia la derecha. */
  side: boolean;
  flip: boolean;
}

export interface Cut {
  line: Line;
  /** La finta: lo que enseña al principio, antes de cambiar. */
  fake?: Line;
  /** Hacia qué lado barre. */
  sweep: 1 | -1;
  /** Desde que se anuncia; negativo, mientras espera su turno. */
  ms: number;
  warnMs: number;
  /** Desde que ha bajado; 0, si aún no. */
  hitMs: number;
  parried: boolean;
}

const line = (x: number, y: number, angle: number): Line => ({
  x,
  y,
  angle,
  side: Math.abs(Math.sin(angle)) < 0.3,
  flip: Math.cos(angle) > 0.1,
});

export const LINES: readonly Line[] = [
  line(210, 420, Math.PI / 2),
  line(560, 420, Math.PI / 2),
  line(910, 420, Math.PI / 2),
  line(452, 470, Math.PI),
  line(668, 470, 0),
  line(330, 400, 1),
  line(790, 400, Math.PI - 1),
];

/** Cómo aprieta cada dificultad: el aviso, el hueco entre dos seguidos, las fintas y lo que empuja él. */
const PLANS: Readonly<
  Record<Difficulty, { warnMs: number; gapMs: number; feints: number; shove: number }>
> = {
  1: { warnMs: 1_250, gapMs: 620, feints: 0, shove: 0.12 },
  2: { warnMs: 1_050, gapMs: 540, feints: 0.15, shove: 0.15 },
  3: { warnMs: 850, gapMs: 450, feints: 0.35, shove: 0.18 },
};
/** Más deprisa no da tiempo a llegar de punta a punta. */
export const MAX_SPEED = 1.25;
/** Con cuántos cortes parados te quita la barra. La segunda variante, antes. */
export const VARIANTS = [{ steals: [4, 7] }, { steals: [2, 6] }] as const;

/**
 * La entrada, en segundos: sale de las sombras, enciende el porro, se lee su nombre, enciendes la tuya y a pelear.
 * No se acelera con el ritmo de la partida.
 */
export const ENTRY = {
  emerge: 0.9,
  breathe: 0.1,
  red: 2,
  name: 2.3,
  /** Desde aquí, un toque salta el nombre. */
  skippable: 2.9,
  nameOut: 4.1,
  blue: 4.2,
  title: 4.35,
  end: 5.3,
};
const REST_MS = { first: 450, next: 300 };
/** La finta cambia a esta altura del aviso. */
const FAKE_SHARE = 0.42;
const STEAL = { graceMs: 350, limitMs: 3_400, reach: 130 };
/** Lo que suma cada golpe al machacar, y lo que se tarda en poder empezar. */
const CLASH = { tap: 0.055, graceMs: 700 };
/** Lo que se ve el final antes de dar el resultado. */
export const ENDING_MS = { won: 5_900, lost: 1_600 };
/** Por dónde se mueve la barra, y lo deprisa que sigue al dedo. */
const RANGE = { left: 130, right: 1_000, top: 250, bottom: 620, follow: 26 };
/** Los golpes se sienten: se para un instante y vuelve despacio. */
const IMPACT = { parryMs: 80, hurtMs: 100, finalMs: 200, slow: 0.22, recover: 9 };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export const pointOn = ({ x, y, angle }: Line, along: number): Point => ({
  x: x + Math.cos(angle) * along,
  y: y + Math.sin(angle) * along,
});

export function distance(point: Point, target: Line): number {
  const { x, y, angle } = target;
  const along = (point.x - x) * Math.cos(angle) + (point.y - y) * Math.sin(angle);
  const near = pointOn(target, clamp(along, 10, REACH));
  return Math.hypot(point.x - near.x, point.y - near.y);
}

/** Lo que se ve en este momento: la finta o el corte de verdad. */
export const shownLine = ({ line, fake, ms, warnMs }: Cut): Line =>
  fake && ms < warnMs * FAKE_SHARE ? fake : line;

type HitKind = 'parry' | 'hurt' | 'recover' | 'shove';
/** Lo que ha pasado, para que la vista y el sonido reaccionen una sola vez. */
export type DuelEvent =
  { [Kind in HitKind]: { kind: Kind; at: Point } }[HitKind] | { kind: 'phase'; phase: DuelPhase };

export interface DuelOptions {
  difficulty: Difficulty;
  speed: number;
  variant: number;
  durationMs: number;
  rng: Rng;
}

export interface Duel {
  readonly phase: DuelPhase;
  readonly phaseMs: number;
  readonly life: number;
  readonly parries: number;
  readonly cuts: readonly Cut[];
  /** El centro de tu barra. */
  readonly bar: Point;
  /** Dónde está mientras te la quita. */
  readonly stolen: Point;
  /** El choque: 0 gana él, 1 ganas tú. */
  readonly push: number;
  readonly locked: Point;
  /** Lo que ha avanzado de verdad el último paso, con la cámara lenta ya contada. */
  readonly stepMs: number;
  readonly result: MicrogameResult | undefined;
  aim(at: Point): void;
  press(at: Point): void;
  update(dtMs: number): void;
  /** Lo que ha pasado desde la última vez. */
  drain(): DuelEvent[];
}

export function createDuel(options: DuelOptions): Duel {
  const { difficulty, variant, durationMs, rng } = options;
  const plan = PLANS[difficulty];
  const tempo = Math.min(MAX_SPEED, options.speed);
  const { steals } = VARIANTS[variant]!;

  let phase: DuelPhase = 'enter';
  let phaseMs = 0;
  let elapsedMs = 0;
  let life = LIVES;
  let parries = 0;
  let stolenTimes = 0;
  let cuts: Cut[] = [];
  let restMs = 0;
  let bar: Point = { x: 560, y: 520 };
  let target: Point = bar;
  let push = 0.5;
  let sweep: 1 | -1 = 1;
  let last = -1;
  let freezeMs = 0;
  let slow = 1;
  let stepMs = 0;
  let result: MicrogameResult | undefined;
  let events: DuelEvent[] = [];

  const go = (next: DuelPhase) => {
    phase = next;
    phaseMs = 0;
    cuts = [];
    restMs = REST_MS.first;
    events.push({ kind: 'phase', phase });
  };
  /** Cualquiera que no repita el último ni pase por donde ya está la barra: siempre hay que moverse. */
  const choose = (avoid: number): number => {
    const free = LINES.map((_, i) => i).filter(
      (i) => i !== last && i !== avoid && distance(bar, LINES[i]!) > CLOSE * 1.25,
    );
    return free[Math.floor(rng.next() * free.length)]!;
  };
  const launch = (count: number) => {
    for (let i = 0; i < count; i++) {
      const chosen = choose(-1);
      last = chosen;
      sweep = sweep === 1 ? -1 : 1;
      const feint = count === 1 && rng.next() < plan.feints;
      cuts.push({
        line: LINES[chosen]!,
        ...(feint && { fake: LINES[choose(chosen)]! }),
        sweep,
        ms: (-i * plan.gapMs) / tempo,
        warnMs: (plan.warnMs + (i > 0 ? 100 : 0)) / tempo,
        hitMs: 0,
        parried: false,
      });
    }
  };
  const hurt = (at: Point) => {
    life--;
    freezeMs = IMPACT.hurtMs;
    events.push({ kind: 'hurt', at });
    if (life <= 0) go('lost');
  };
  const land = (cut: Cut) => {
    cut.hitMs = 1;
    cut.parried = distance(bar, cut.line) < CLOSE;
    if (!cut.parried) return hurt(bar);
    parries++;
    freezeMs = IMPACT.parryMs;
    slow = IMPACT.slow;
    const { x, y, angle } = cut.line;
    const along = (bar.x - x) * Math.cos(angle) + (bar.y - y) * Math.sin(angle);
    events.push({ kind: 'parry', at: pointOn(cut.line, clamp(along, 20, REACH - 20)) });
  };
  const stolenAt = (): Point => {
    const s = phaseMs / 1_000;
    const blend = clamp(s / 0.5, 0, 1);
    const ease = blend * blend * (3 - 2 * blend);
    const to = { x: 400 + Math.sin(s * 2.3) * 190, y: 420 + Math.sin(s * 3.7) * 70 };
    return { x: bar.x + (to.x - bar.x) * ease, y: bar.y + (to.y - bar.y) * ease };
  };
  const locked = (): Point => ({ x: 440 - 40 * push, y: 455 - 90 * push });

  const fight = (dtMs: number) => {
    for (const cut of cuts) {
      cut.ms += dtMs;
      if (cut.hitMs > 0) cut.hitMs += dtMs;
      else if (cut.ms >= cut.warnMs) land(cut);
      if (phase === 'lost') return;
    }
    cuts = cuts.filter(({ hitMs }) => hitMs < 350);
    if (cuts.length > 0) return;
    restMs -= dtMs;
    if (restMs > 0) return;
    if (parries >= PARRIES) {
      push = 0.5;
      go('clash');
    } else if (stolenTimes < steals.length && parries >= steals[stolenTimes]!) {
      stolenTimes++;
      go('steal');
    } else {
      launch(phase === 'pairs' ? 2 : 1);
      restMs = REST_MS.next;
    }
  };
  const shove = (dtMs: number) => {
    if (phaseMs < CLASH.graceMs) return;
    push -= (plan.shove * tempo * dtMs) / 1_000;
    if (push > 0) return;
    push = 0;
    hurt(locked());
    push = 0.5;
    if (life > 0) phaseMs = 0;
  };

  return {
    get phase() {
      return phase;
    },
    get phaseMs() {
      return phaseMs;
    },
    get life() {
      return life;
    },
    get parries() {
      return parries;
    },
    get cuts() {
      return cuts;
    },
    get bar() {
      return bar;
    },
    get stolen() {
      return stolenAt();
    },
    get push() {
      return push;
    },
    get locked() {
      return locked();
    },
    get stepMs() {
      return stepMs;
    },
    get result() {
      return result;
    },
    aim(at) {
      target = at;
    },
    press(at) {
      target = at;
      if (phase === 'enter' && phaseMs > ENTRY.skippable * 1_000) {
        phaseMs = Math.max(phaseMs, ENTRY.nameOut * 1_000);
      } else if (phase === 'steal' && phaseMs > STEAL.graceMs) {
        const there = stolenAt();
        if (Math.hypot(at.x - there.x, at.y - there.y) > STEAL.reach) return;
        bar = there;
        events.push({ kind: 'recover', at: there });
        go('pairs');
      } else if (phase === 'clash' && phaseMs > CLASH.graceMs) {
        push = Math.min(1, push + CLASH.tap);
        events.push({ kind: 'shove', at: locked() });
        if (push < 1) return;
        freezeMs = IMPACT.finalMs;
        slow = IMPACT.slow;
        go('won');
      }
    },
    update(dtMs) {
      if (result) return;
      elapsedMs += dtMs;
      stepMs = 0;
      const timeLeftMs = Math.max(0, durationMs - elapsedMs);
      if (timeLeftMs === 0) {
        // Con el jefe ya vencido, solo quedaba verlo.
        result = { success: phase === 'won', score: phase === 'won' ? 50 : 0, timeLeftMs };
        return;
      }
      if (freezeMs > 0) {
        freezeMs -= dtMs;
        return;
      }
      slow += (1 - slow) * (1 - Math.exp((-IMPACT.recover * dtMs) / 1_000));
      stepMs = dtMs * slow;
      phaseMs += stepMs;
      if (phase === 'enter') {
        if (phaseMs >= ENTRY.end * 1_000) go('single');
      } else if (phase === 'single' || phase === 'pairs') {
        const ease = 1 - Math.exp((-RANGE.follow * stepMs) / 1_000);
        const x = clamp(target.x, RANGE.left, RANGE.right);
        const y = clamp(target.y, RANGE.top, RANGE.bottom);
        bar = { x: bar.x + (x - bar.x) * ease, y: bar.y + (y - bar.y) * ease };
        fight(stepMs);
      } else if (phase === 'steal') {
        if (phaseMs < STEAL.limitMs) return;
        bar = stolenAt();
        hurt(bar);
        if (life > 0) go('pairs');
      } else if (phase === 'clash') shove(stepMs);
      else if (phaseMs >= ENDING_MS[phase]) {
        const success = phase === 'won';
        const score = success ? 50 + Math.round((50 * life) / LIVES) : 0;
        result = { success, score, timeLeftMs };
      }
    },
    drain() {
      const drained = events;
      events = [];
      return drained;
    },
  };
}
