import type { Rng } from '../../core/rng';
import type { Difficulty, MicrogameResult } from '../types';

/**
 * Reglas de "¡Abanica!": del baño sale una nube que avanza hacia los pasteles y hay que echarla por la
 * ventana a barridos. Todo en píxeles de la zona (0,0 arriba a la izquierda). Sin Phaser ni navegador.
 */

export interface Point {
  x: number;
  y: number;
}

/** Comportamiento de cada variante; `ctx.variant` es la posición en la lista. */
export const VARIANTS = [
  /** Una nube que se parte. */
  { secondPuff: false },
  /** A media partida el baño suelta otra nubecita. */
  { secondPuff: true },
] as const;

export const BASE_DURATION_MS = 6000;

/**
 * `arrivalMs`: lo que tarda en llegar a los pasteles si no la tocas, para la duración `durationMs`.
 * `window`: ancho de la ventana como parte del ancho de la zona.
 */
const LEVELS = {
  1: { pieces: 2, window: 420 / 928, arrivalMs: 5000, durationMs: 6000 },
  2: { pieces: 3, window: 350 / 928, arrivalMs: 4500, durationMs: 6000 },
  3: { pieces: 3, window: 290 / 928, arrivalMs: 4000, durationMs: 5400 },
};

export const RADIUS = { big: 72, small: 42 };
/** Lo que abarca el calzoncillo alrededor del dedo: generoso, que el dedo tapa. */
const BRUSH = 46;
/** El baño está en un lado y los pasteles en el otro; fracciones del ancho desde el lado del baño. */
const START_X = 0.17;
export const CAKE_X = 0.83;
/** Altura de salida y alto de la ventana, como parte del alto de la zona. */
const START_Y = 0.66;
const WINDOW_HEIGHT = 0.24;
/** Cuánto recorre una nubecita con un barrido (parte del alto) y con qué rapidez frena. */
const PUSH = { distance: 0.62, tauMs: 140, atSplit: 0.3 };
/** Dónde cae cada trozo al partirse: hacia delante y hacia abajo. */
const PIECES: Record<number, readonly (readonly [number, number])[]> = {
  2: [
    [-70, 14],
    [70, -14],
  ],
  3: [
    [-95, 10],
    [0, -26],
    [95, 16],
  ],
};
/** Un trazo empuja a partir de este recorrido. */
const MIN_STROKE = 40;
/** Entre dos empujones a la misma nube. */
const REARM_MS = 250;
/**
 * Contra el frotar a lo loco: se suma cuánto gira el trazo (cada `step` px) en los últimos `windowMs`.
 * Un barrido no gira, y preparar uno bajando y subiendo gira media vuelta; dos cambios de sentido
 * seguidos o dar círculos pasan de `limit` y el calzoncillo deja de hacer aire.
 */
const RUB = { step: 24, windowMs: 500, limit: Math.PI * 1.75 };
/** Un barrido al aire enreda el calzoncillo este rato: hay que mirar dónde está la nube. */
export const TANGLE_MS = 600;
const PUFF = { atFraction: 0.4, warnMs: 500, soonMs: 300 };
const SCORE = { min: 50, max: 100 };

export interface Cloud extends Point {
  readonly id: number;
  r: number;
  big: boolean;
  /** Velocidad del empujón, en px por ms; se va frenando. */
  vx: number;
  vy: number;
  armed: boolean;
  pushedAtMs: number;
}

export interface FanningOptions {
  difficulty: Difficulty;
  variant: number;
  durationMs: number;
  rng: Rng;
  width: number;
  height: number;
}

export interface Fanning {
  /** Las que siguen dentro de la tienda. */
  readonly clouds: readonly Cloud[];
  /** true si el baño está a la derecha y los pasteles a la izquierda. */
  readonly mirrored: boolean;
  readonly width: number;
  readonly height: number;
  /** El hueco de la ventana, arriba en el centro. */
  readonly window: { x: number; y: number; width: number; height: number };
  /** La coordenada x donde empiezan los pasteles. */
  readonly cakeX: number;
  readonly doorX: number;
  readonly pushes: number;
  readonly splits: number;
  readonly escaped: number;
  /** Segundas bocanadas soltadas. */
  readonly puffs: number;
  /** La puerta tiembla: viene otra. */
  readonly warning: boolean;
  /** Está hecho un gurruño, por frotar o por barrer al aire: no hace aire. */
  readonly rubbing: boolean;
  /** true si una nube ha llegado a los pasteles. */
  readonly spoiled: boolean;
  readonly activePointer: number | undefined;
  readonly elapsedMs: number;
  readonly result: MicrogameResult | undefined;
  press(pointerId: number, point: Point): void;
  drag(pointerId: number, point: Point): void;
  release(pointerId: number): void;
  update(dtMs: number): void;
}

export function createFanning(options: FanningOptions): Fanning {
  const { difficulty, variant, durationMs, rng, width, height } = options;
  const level = LEVELS[difficulty];
  const mirrored = rng.next() < 0.5;
  /** Sentido hacia los pasteles. */
  const forward = mirrored ? -1 : 1;
  const fromDoor = (fraction: number) => (mirrored ? 1 - fraction : fraction) * width;
  const windowRect = {
    x: (width * (1 - level.window)) / 2,
    y: 0,
    width: width * level.window,
    height: height * WINDOW_HEIGHT,
  };
  const cakeX = fromDoor(CAKE_X);
  const startY = height * (START_Y + (rng.next() - 0.5) * 0.08);
  const arrivalMs = level.arrivalMs * (durationMs / level.durationMs);
  const drift = (width * (CAKE_X - START_X) - RADIUS.big * 0.6) / arrivalMs;
  const { secondPuff } = VARIANTS[variant]!;

  let nextId = 0;
  const spawn = (x: number, y: number, big: boolean): Cloud => ({
    id: nextId++,
    x,
    y,
    r: big ? RADIUS.big : RADIUS.small,
    big,
    vx: 0,
    vy: 0,
    armed: true,
    pushedAtMs: -Infinity,
  });
  const clouds: Cloud[] = [spawn(fromDoor(START_X), startY, true)];

  let elapsedMs = 0;
  let result: MicrogameResult | undefined;
  let pushes = 0;
  let splits = 0;
  let escaped = 0;
  let puffs = 0;
  let puffAtMs = secondPuff ? durationMs * PUFF.atFraction : Infinity;
  let spoiled = false;

  // El trazo en curso.
  let pointer: number | undefined;
  /** Puntos desde que se apoyó o desde el último cambio de sentido. */
  let trail: Point[] = [];
  let start: Point = { x: 0, y: 0 };
  let mark: Point = { x: 0, y: 0 };
  let heading: number | undefined;
  let turns: { atMs: number; angle: number }[] = [];

  const turned = () => {
    turns = turns.filter(({ atMs }) => elapsedMs - atMs < RUB.windowMs);
    return turns.reduce((sum, { angle }) => sum + angle, 0);
  };
  /** El trazo en curso: lo más lejos que ha llegado y si ha tocado alguna nube. */
  let reach = 0;
  let touched = false;
  let tangledUntilMs = 0;
  const rubbing = () => elapsedMs < tangledUntilMs || turned() > RUB.limit;

  /** Apunta por dónde va el trazo y cuánto ha girado. */
  function follow(point: Point): void {
    const previous = trail.at(-1)!;
    trail.push(point);
    const dx = point.x - mark.x;
    const dy = point.y - mark.y;
    if (Math.hypot(dx, dy) < RUB.step) return;
    const angle = Math.atan2(dy, dx);
    if (heading !== undefined) {
      const turn = Math.abs(Math.atan2(Math.sin(angle - heading), Math.cos(angle - heading)));
      turns.push({ atMs: elapsedMs, angle: turn });
      // Al volver sobre sus pasos, el barrido empieza de nuevo en la esquina.
      if (turn > (Math.PI * 2) / 3) trail = [previous, point];
    }
    heading = angle;
    mark = point;
  }

  /** Hacia dónde barre: desde el último punto que queda a `MIN_STROKE` o más. */
  function direction(): Point | undefined {
    const end = trail.at(-1)!;
    for (let i = trail.length - 2; i >= 0; i--) {
      const dx = end.x - trail[i]!.x;
      const dy = end.y - trail[i]!.y;
      const length = Math.hypot(dx, dy);
      if (length >= MIN_STROKE) return { x: dx / length, y: dy / length };
    }
    return undefined;
  }

  function fling(cloud: Cloud, dir: Point, strength: number): void {
    const speed = ((height * PUSH.distance) / PUSH.tauMs) * strength;
    cloud.vx = dir.x * speed;
    cloud.vy = dir.y * speed;
    cloud.armed = false;
    cloud.pushedAtMs = elapsedMs;
  }

  function split(cloud: Cloud, dir: Point): void {
    clouds.splice(clouds.indexOf(cloud), 1);
    for (const [ahead, down] of PIECES[level.pieces]!) {
      const piece = spawn(cloud.x + ahead * forward, cloud.y + down, false);
      contain(piece);
      fling(piece, dir, PUSH.atSplit);
      clouds.push(piece);
    }
    splits++;
  }

  /** ¿Toca el segmento recorrido a la nube? */
  const touches = (cloud: Cloud, from: Point, to: Point) => {
    const [dx, dy] = [to.x - from.x, to.y - from.y];
    const length = dx * dx + dy * dy;
    const t = length
      ? Math.min(1, Math.max(0, ((cloud.x - from.x) * dx + (cloud.y - from.y) * dy) / length))
      : 0;
    return Math.hypot(from.x + dx * t - cloud.x, from.y + dy * t - cloud.y) <= cloud.r + BRUSH;
  };

  /** Paredes: la de arriba solo tiene el hueco de la ventana. */
  function contain(cloud: Cloud): void {
    const { r } = cloud;
    const underWindow = Math.abs(cloud.x - width / 2) <= windowRect.width / 2;
    const ceiling = underWindow ? r * 0.5 : windowRect.height + r * 0.5 + 6;
    if (cloud.x < r || cloud.x > width - r) {
      cloud.x = Math.min(width - r, Math.max(r, cloud.x));
      cloud.vx *= -0.5;
    }
    if (cloud.y < ceiling || cloud.y > height - r) {
      cloud.y = Math.min(height - r, Math.max(ceiling, cloud.y));
      cloud.vy *= -0.5;
    }
  }

  const outside = (cloud: Cloud) =>
    cloud.y <= windowRect.height + cloud.r * 0.5 &&
    Math.abs(cloud.x - width / 2) <= windowRect.width / 2;

  function move(cloud: Cloud, dtMs: number): void {
    const decay = Math.exp(-dtMs / PUSH.tauMs);
    const glide = PUSH.tauMs * (1 - decay);
    cloud.x += cloud.vx * glide + forward * drift * dtMs;
    // Primero se mira la ventana: así las paredes no la paran a la entrada.
    cloud.y += cloud.vy * glide;
    cloud.vx *= decay;
    cloud.vy *= decay;
  }

  return {
    clouds,
    mirrored,
    width,
    height,
    window: windowRect,
    cakeX,
    doorX: fromDoor(0),
    get pushes() {
      return pushes;
    },
    get splits() {
      return splits;
    },
    get escaped() {
      return escaped;
    },
    get puffs() {
      return puffs;
    },
    get warning() {
      return !result && puffAtMs - elapsedMs <= PUFF.warnMs;
    },
    get rubbing() {
      return rubbing();
    },
    get spoiled() {
      return spoiled;
    },
    get activePointer() {
      return pointer;
    },
    get elapsedMs() {
      return elapsedMs;
    },
    get result() {
      return result;
    },
    press(pointerId, point) {
      if (result || pointer !== undefined) return;
      pointer = pointerId;
      trail = [point];
      mark = point;
      heading = undefined;
      turns = [];
      start = point;
      reach = 0;
      touched = false;
      for (const cloud of clouds) cloud.armed = true;
    },
    drag(pointerId, point) {
      if (result || pointer !== pointerId) return;
      const from = trail.at(-1)!;
      follow(point);
      reach = Math.max(reach, Math.hypot(point.x - start.x, point.y - start.y));
      const dir = direction();
      for (const cloud of [...clouds]) {
        if (!touches(cloud, from, point)) {
          cloud.armed = true;
          continue;
        }
        touched = true;
        if (!cloud.armed || !dir || rubbing()) continue;
        if (elapsedMs - cloud.pushedAtMs < REARM_MS) continue;
        pushes++;
        if (cloud.big) split(cloud, dir);
        else fling(cloud, dir, 1);
      }
    },
    release(pointerId) {
      if (pointer !== pointerId) return;
      pointer = undefined;
      // Sin nubes a la vista (esperando la segunda bocanada) no se castiga.
      if (!touched && reach >= MIN_STROKE && clouds.length > 0) {
        tangledUntilMs = elapsedMs + TANGLE_MS;
      }
    },
    update(dtMs) {
      if (result) return;
      const step = Math.min(dtMs, durationMs - elapsedMs);
      elapsedMs += step;
      for (const cloud of [...clouds]) {
        move(cloud, step);
        if (outside(cloud)) {
          clouds.splice(clouds.indexOf(cloud), 1);
          escaped++;
          continue;
        }
        contain(cloud);
        if (forward * (cloud.x + forward * cloud.r * 0.6 - cakeX) >= 0) spoiled = true;
      }
      // Si no queda ninguna, la segunda bocanada no se hace esperar.
      if (clouds.length === 0 && puffAtMs < Infinity) {
        puffAtMs = Math.min(puffAtMs, elapsedMs + PUFF.soonMs);
      }
      if (elapsedMs >= puffAtMs) {
        puffAtMs = Infinity;
        clouds.push(spawn(fromDoor(START_X), startY, false));
        puffs++;
      }
      const timeLeftMs = durationMs - elapsedMs;
      if (!spoiled && clouds.length === 0 && puffAtMs === Infinity) {
        const score = Math.round(SCORE.min + (SCORE.max - SCORE.min) * (timeLeftMs / durationMs));
        result = { success: true, score, timeLeftMs };
      } else if (spoiled || timeLeftMs <= 0) {
        result = { success: false, score: 0, timeLeftMs };
      }
    },
  };
}

/**
 * El barrido que haría alguien que apunta: coge la nube más cercana a los pasteles y pasa por ella desde el
 * lado contrario a la ventana. Lo usan el bot y los tests, por la misma entrada que el jugador.
 */
export function planSweep(game: Fanning): Point[] | undefined {
  const toCakes = (cloud: Cloud) => Math.abs(game.cakeX - cloud.x);
  const cloud = [...game.clouds].sort((a, b) => toCakes(a) - toCakes(b))[0];
  if (!cloud || game.result) return undefined;
  const margin = 40;
  const x = Math.min(
    game.window.x + game.window.width - margin,
    Math.max(game.window.x + margin, cloud.x),
  );
  const [dx, dy] = [x - cloud.x, -cloud.y];
  const length = Math.hypot(dx, dy);
  const at = (d: number) => ({
    x: Math.min(game.width - 2, Math.max(2, cloud.x + (dx / length) * d)),
    y: Math.min(game.height - 2, Math.max(2, cloud.y + (dy / length) * d)),
  });
  return [at(-110), at(-70), at(-35), at(0), at(30)];
}
