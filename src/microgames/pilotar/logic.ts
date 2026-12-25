import type { Rng } from '../../core/rng';
import type { Difficulty, MicrogameResult } from '../types';

/**
 * Reglas de "¡Pilótalo!": Pansin sale propulsado hacia el dedo y hay que meterlo por la puerta del baño,
 * que tiene patas y huye de él. Todo en píxeles, contados desde la esquina de la zona. Sin Phaser.
 */

/** Comportamiento de cada variante; `ctx.variant` es la posición en la lista. */
export const VARIANTS = [
  /** Corredora: huye por el suelo y, arrinconada, se queda jadeando. */
  { jumps: false },
  /** Saltarina: la primera vez que la arrinconan, salta por encima al otro lado. */
  { jumps: true },
] as const;

export const BASE_DURATION_MS = 7000;

/** `hole`: el hueco por el que hay que entrar. `fleeRadius`: a qué distancia echa a correr. */
export const LEVELS = {
  1: { hole: { width: 150, height: 180 }, doorSpeed: 150, fleeRadius: 220, pantMs: 800 },
  2: { hole: { width: 130, height: 170 }, doorSpeed: 210, fleeRadius: 260, pantMs: 600 },
  3: { hole: { width: 110, height: 160 }, doorSpeed: 270, fleeRadius: 300, pantMs: 400 },
};

/**
 * `thrust` es la aceleración y `drag` el freno (por segundo): la velocidad máxima es una entre el otro y,
 * al soltar, planea `maxSpeed / drag`. A menos de `slowRadius` del dedo empuja menos, para no dar vueltas.
 */
export const PANSIN = {
  radius: 56,
  thrust: 1500,
  drag: 3,
  maxSpeed: 500,
  slowRadius: 80,
  restitution: 0.5,
};

/** Grosor del marco y hueco que ocupan las patas, debajo de la puerta. */
export const DOOR_FRAME = 16;
export const LEGS = 30;
/** Lo que corre seguido antes de tener que jadear. */
const STAMINA_MS = 1100;
/**
 * Los saltos. Se agacha (`crouchMs`), vuela (`airMs`) y cae en la otra punta. `dodge` es el regate: la
 * primera vez que Pansin se le echa encima (a menos de `distance` y acercándose a más de `closing` px/s).
 * Sin él, como es más lenta, bastaba con dejar el dedo quieto más allá de ella para atravesarla.
 */
const JUMP = { crouchMs: 400, airMs: 600, height: 110 };
const DODGE = { crouchMs: 120, distance: 250, closing: 150 };
/** Golpe mínimo contra la pared para que deje mancha, y cuántas se conservan. */
const SPLAT = { minSpeed: 120, max: 8 };
const SCORE = { last: 50, instant: 100 };
/** La física avanza siempre en pasos iguales: da lo mismo a 30 que a 144 fotogramas. */
const STEP_MS = 1000 / 120;

export type DoorState = 'waiting' | 'running' | 'panting' | 'crouching' | 'jumping';

export interface Point {
  x: number;
  y: number;
}

export interface Splat extends Point {
  wall: 'left' | 'right' | 'top' | 'bottom';
}

export interface RocketOptions {
  difficulty: Difficulty;
  variant: number;
  durationMs: number;
  rng: Rng;
  width: number;
  height: number;
}

export interface Rocket {
  readonly width: number;
  readonly height: number;
  readonly pansin: Readonly<Point & { vx: number; vy: number }>;
  /** `x` e `y` son el centro del hueco; `direction`, hacia dónde mira al correr. */
  readonly door: Readonly<
    Point & { state: DoorState; direction: number; stateMs: number; closed: boolean }
  >;
  readonly hole: Readonly<{ width: number; height: number }>;
  readonly aim: Readonly<Point>;
  readonly thrusting: boolean;
  /** Cuántos golpes ha dado; las manchas que dejan, las últimas. */
  readonly bounces: number;
  readonly splats: readonly Splat[];
  readonly result: MicrogameResult | undefined;
  press(pointerId: number, x: number, y: number): void;
  drag(pointerId: number, x: number, y: number): void;
  release(pointerId: number): void;
  update(dtMs: number): void;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function createRocket(options: RocketOptions): Rocket {
  const { difficulty, variant, durationMs, rng, width, height } = options;
  const { hole, doorSpeed, fleeRadius, pantMs } = LEVELS[difficulty];
  const { jumps } = VARIANTS[variant]!;
  const radius = PANSIN.radius;
  const margin = hole.width / 2 + DOOR_FRAME + 4;
  const holeY = height - LEGS - hole.height / 2;
  const jumpHeight = Math.min(JUMP.height, holeY - hole.height / 2 - DOOR_FRAME - 4);

  const pansin = { x: radius + 20, y: height - radius, vx: 0, vy: 0 };
  const door = {
    x: width * (0.54 + rng.next() * 0.1),
    y: holeY,
    state: 'waiting' as DoorState,
    direction: 1,
    stateMs: 0,
    /** Agachada o en el aire: por ahí no entra nadie. */
    get closed() {
      return this.state === 'crouching' || this.state === 'jumping';
    },
  };
  const aim = { x: 0, y: 0 };
  const splats: Splat[] = [];
  let finger: number | undefined;
  let bounces = 0;
  let elapsedMs = 0;
  let pendingMs = 0;
  let runMs = 0;
  let jumped = false;
  let dodged = false;
  let crouchMs = JUMP.crouchMs;
  let leap = { from: 0, to: 0 };
  let result: MicrogameResult | undefined;

  const enter = (state: DoorState) => {
    door.state = state;
    door.stateMs = 0;
  };

  const hit = (wall: Splat['wall'], impact: number) => {
    if (impact < SPLAT.minSpeed) return;
    bounces++;
    splats.push({ x: pansin.x, y: pansin.y, wall });
    if (splats.length > SPLAT.max) splats.shift();
  };

  const movePansin = (seconds: number) => {
    if (finger !== undefined) {
      const [dx, dy] = [aim.x - pansin.x, aim.y - pansin.y];
      const distance = Math.hypot(dx, dy);
      if (distance > 1) {
        const push = PANSIN.thrust * Math.min(1, distance / PANSIN.slowRadius) * seconds;
        pansin.vx += (dx / distance) * push;
        pansin.vy += (dy / distance) * push;
      }
    }
    const kept = Math.exp(-PANSIN.drag * seconds);
    pansin.vx *= kept;
    pansin.vy *= kept;
    pansin.x += pansin.vx * seconds;
    pansin.y += pansin.vy * seconds;

    const bounce = PANSIN.restitution;
    if (pansin.x < radius || pansin.x > width - radius) {
      const wall = pansin.x < radius ? 'left' : 'right';
      pansin.x = clamp(pansin.x, radius, width - radius);
      hit(wall, Math.abs(pansin.vx));
      pansin.vx *= -bounce;
    }
    if (pansin.y < radius || pansin.y > height - radius) {
      const wall = pansin.y < radius ? 'top' : 'bottom';
      pansin.y = clamp(pansin.y, radius, height - radius);
      hit(wall, Math.abs(pansin.vy));
      pansin.vy *= -bounce;
    }
  };

  /** Salta hasta la punta del lado `side` (-1 izquierda, 1 derecha). */
  const jump = (side: number, ms: number) => {
    door.direction = side;
    leap = { from: door.x, to: side < 0 ? margin : width - margin };
    crouchMs = ms;
    runMs = 0;
    enter('crouching');
  };

  const isCharging = () => {
    const [dx, dy] = [door.x - pansin.x, door.y - pansin.y];
    const distance = Math.hypot(dx, dy);
    return distance < DODGE.distance && dx * pansin.vx + dy * pansin.vy > DODGE.closing * distance;
  };

  const moveDoor = (ms: number) => {
    door.stateMs += ms;
    if (door.state === 'crouching') {
      if (door.stateMs >= crouchMs) enter('jumping');
      return;
    }
    if (door.state === 'jumping') {
      const t = Math.min(1, door.stateMs / JUMP.airMs);
      door.x = leap.from + (leap.to - leap.from) * t;
      door.y = holeY - jumpHeight * 4 * t * (1 - t);
      // Cae sin aliento: es el momento de ir a por ella.
      if (t === 1) enter('panting');
      return;
    }
    if (!dodged && isCharging()) {
      dodged = true;
      // Al lado contrario del que lleva él: cae a su espalda.
      return jump(pansin.vx > 0 ? -1 : 1, DODGE.crouchMs);
    }
    if (door.state === 'panting' && door.stateMs < pantMs) return;

    const near = Math.hypot(door.x - pansin.x, door.y - pansin.y) < fleeRadius;
    if (!near) {
      enter('waiting');
      runMs = 0;
      return;
    }
    door.direction = door.x >= pansin.x ? 1 : -1;
    const next = clamp(door.x + (door.direction * doorSpeed * ms) / 1000, margin, width - margin);
    const cornered = next === door.x;
    if (cornered && jumps && !jumped) {
      jumped = true;
      return jump(-door.direction, JUMP.crouchMs);
    }
    if (cornered || runMs >= STAMINA_MS) {
      runMs = 0;
      enter('panting');
      return;
    }
    if (door.state !== 'running') enter('running');
    door.x = next;
    runMs += ms;
  };

  const isInside = () =>
    !door.closed &&
    Math.abs(pansin.x - door.x) <= hole.width / 2 &&
    Math.abs(pansin.y - door.y) <= hole.height / 2;

  const point = (x: number, y: number) => {
    aim.x = clamp(x, 0, width);
    aim.y = clamp(y, 0, height);
  };

  return {
    width,
    height,
    pansin,
    door,
    hole,
    aim,
    splats,
    get thrusting() {
      return finger !== undefined;
    },
    get bounces() {
      return bounces;
    },
    get result() {
      return result;
    },
    press(pointerId, x, y) {
      if (result || finger !== undefined) return;
      finger = pointerId;
      point(x, y);
    },
    drag(pointerId, x, y) {
      if (!result && pointerId === finger) point(x, y);
    },
    release(pointerId) {
      if (pointerId === finger) finger = undefined;
    },
    update(dtMs) {
      pendingMs += dtMs;
      // El margen absorbe los restos de sumar decimales.
      while (!result && pendingMs >= STEP_MS - 1e-6) {
        pendingMs -= STEP_MS;
        elapsedMs += STEP_MS;
        movePansin(STEP_MS / 1000);
        moveDoor(STEP_MS);
        const timeLeftMs = Math.max(0, durationMs - elapsedMs);
        if (isInside()) {
          const share = timeLeftMs / durationMs;
          const score = Math.round(SCORE.last + (SCORE.instant - SCORE.last) * share);
          result = { success: true, score, timeLeftMs };
        } else if (timeLeftMs < 1e-6) {
          result = { success: false, score: 0, timeLeftMs: 0 };
        }
      }
    },
  };
}

/** Cuánto se apunta más allá de la puerta y cuánto se corrige la inercia. */
const PILOT = { beyond: 60, brake: 0.15 };

/** El bot: apunta algo más allá de la puerta, para no quedarse corto, y contrarresta su propia inercia. */
export function createPilot(rocket: Rocket): { aim(): Point } {
  return {
    aim() {
      const { pansin, door, width, height } = rocket;
      const [dx, dy] = [door.x - pansin.x, door.y - pansin.y];
      const distance = Math.hypot(dx, dy) || 1;
      return {
        x: clamp(door.x + (dx / distance) * PILOT.beyond - pansin.vx * PILOT.brake, 0, width),
        y: clamp(door.y + (dy / distance) * PILOT.beyond - pansin.vy * PILOT.brake, 0, height),
      };
    },
  };
}
