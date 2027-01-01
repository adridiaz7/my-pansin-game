import type { Rng } from '../../core/rng';
import type { Point } from '../pointerGame';
import type { Difficulty, MicrogameResult } from '../types';

/**
 * Las reglas de «Pansin gancho»: cuelga del techo como el gancho de una feria y baja a por el bocata sin tocar nada.
 * Las distancias van en medidas de la escena y las velocidades, por segundo. La `y` se cuenta desde el techo.
 */

export const SCENE = { width: 1084, height: 512 };
/** Lo que hay del techo al suelo: se ve por partes, siguiéndolo. */
export const DEPTH = 1_560;
export const LIVES = 3;

interface ShelfPlan {
  kind: 'shelf';
  y: number;
  /** El centro del hueco y su ancho. */
  gap: readonly [number, number];
}
interface LaserPlan {
  kind: 'laser';
  y: number;
}
interface PigeonPlan {
  kind: 'pigeon';
  y: number;
  direction: -1 | 1;
  speed: number;
}
type Plan = ShelfPlan | LaserPlan | PigeonPlan;

/** Un camino por bocata: cada uno trae una regla nueva y conserva las anteriores. De arriba abajo. */
const LEVELS: Readonly<Record<Difficulty, readonly Plan[]>> = {
  1: [
    { kind: 'shelf', y: 330, gap: [306, 330] },
    { kind: 'shelf', y: 590, gap: [756, 320] },
    { kind: 'shelf', y: 850, gap: [376, 310] },
    { kind: 'shelf', y: 1_110, gap: [776, 310] },
  ],
  2: [
    { kind: 'shelf', y: 310, gap: [736, 320] },
    { kind: 'laser', y: 500 },
    { kind: 'shelf', y: 690, gap: [336, 310] },
    { kind: 'laser', y: 870 },
    { kind: 'laser', y: 985 },
    { kind: 'shelf', y: 1_170, gap: [676, 300] },
  ],
  3: [
    { kind: 'shelf', y: 300, gap: [356, 310] },
    { kind: 'pigeon', y: 455, direction: 1, speed: 300 },
    { kind: 'laser', y: 620 },
    { kind: 'shelf', y: 760, gap: [756, 300] },
    { kind: 'pigeon', y: 910, direction: -1, speed: 340 },
    { kind: 'pigeon', y: 1_010, direction: 1, speed: 270 },
    { kind: 'laser', y: 1_170 },
  ],
};
/** El mismo camino, tal cual o en espejo. */
export const VARIANTS = [{ mirrored: false }, { mirrored: true }] as const;

export const BASE_DURATION_MS = 30_000;
/** Más deprisa no da tiempo a ver venir las palomas. */
export const MAX_SPEED = 1.3;
export const ENTER_MS = 1_200;
export const WON_MS = 5_600;
const LOST_MS = 1_500;

/** Desde dónde empieza, y hasta dónde puede subir y bajar. */
const START_Y = 130;
const LIMIT_Y = { top: 120, bottom: DEPTH - 120 };
const SANDWICH: Point = { x: 696, y: DEPTH - 196 };
/** A qué distancia del bocata ya lo agarra. */
const REACH = { x: 92, y: 62 };

/** Lo cerca de la pared que llegan la polea y él. */
const SIDE = { pulley: 96, body: 71 };
/** Lo deprisa que la polea va al dedo, y él a la polea: llega en medio segundo. */
const FOLLOW = { pulley: 18, body: 11.8 };
/** Bajando, y lo pronto que coge velocidad y que frena. */
const DROP = { speed: 235, start: 12, brake: 22 };
/** Tras un golpe, en segundos: retrocede, se queda quieto y, un rato más, nada le hace daño. */
const HIT = { back: 0.25, still: 0.6, safe: 0.9, speed: -170 };

/** Va tumbado, con los brazos abiertos: tres círculos en fila. */
const BODY = [
  { dx: -62, radius: 34 },
  { dx: 0, radius: 42 },
  { dx: 62, radius: 34 },
] as const;
const SHELF_HALF = 9;
const PIGEON = { radius: 26, outside: 160 };
/** El láser, en segundos: encendido, apagado, y lo que parpadea antes de encenderse. */
const LASER = { on: 1.15, off: 1.5, warn: 0.45 };
const LASER_CYCLE = LASER.on + LASER.off;

export interface Shelf {
  readonly kind: 'shelf';
  readonly y: number;
  /** De dónde a dónde va el hueco. */
  readonly from: number;
  readonly to: number;
}
export interface Laser {
  readonly kind: 'laser';
  readonly y: number;
  readonly offsetS: number;
}
export interface Pigeon {
  readonly kind: 'pigeon';
  readonly y: number;
  readonly direction: -1 | 1;
  readonly speed: number;
  readonly offset: number;
}
export type Obstacle = Shelf | Laser | Pigeon;

export type DescentPhase = 'enter' | 'descend' | 'won' | 'lost';
export type DescentEvent =
  { kind: 'hit'; by: Obstacle['kind']; at: Point } | { kind: 'phase'; phase: DescentPhase };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
/** Qué parte del camino que queda se recorre en `dt`, sin depender de los fotogramas por segundo. */
const share = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

export interface DescentOptions {
  difficulty: Difficulty;
  speed: number;
  variant: number;
  durationMs: number;
  rng: Rng;
}
export type Descent = ReturnType<typeof createDescent>;

export function createDescent({ difficulty, speed, variant, durationMs, rng }: DescentOptions) {
  const tempo = Math.min(speed, MAX_SPEED);
  const mirrored = VARIANTS[variant]?.mirrored ?? false;
  const flip = (x: number) => (mirrored ? SCENE.width - x : x);
  const sandwich: Point = { x: flip(SANDWICH.x), y: SANDWICH.y };
  const lap = SCENE.width + 2 * PIGEON.outside;

  const obstacles: readonly Obstacle[] = LEVELS[difficulty].map((plan): Obstacle => {
    const { kind, y } = plan;
    if (kind === 'laser') return { kind, y, offsetS: rng.next() * LASER_CYCLE };
    if (kind === 'pigeon') {
      const direction = mirrored ? (-plan.direction as -1 | 1) : plan.direction;
      return { kind, y, direction, speed: plan.speed, offset: rng.next() * lap };
    }
    const [center, width] = plan.gap;
    return { kind, y, from: flip(center) - width / 2, to: flip(center) + width / 2 };
  });

  let phase: DescentPhase = 'enter';
  let phaseMs = 0;
  let elapsedMs = 0;
  /** El reloj de los obstáculos, que también se acelera. */
  let clockS = 0;
  let lives = LIVES;
  let sinceHit = Infinity;
  let cause: 'time' | 'alarm' | undefined;
  let result: MicrogameResult | undefined;
  let events: DescentEvent[] = [];
  let finger = SCENE.width / 2;
  let holding = false;
  let pulley = finger;
  let [x, vx, y, vy] = [finger, 0, START_Y, 0];

  function go(to: DescentPhase): void {
    phase = to;
    phaseMs = 0;
    events.push({ kind: 'phase', phase: to });
  }

  /** Lo de `aheadS`: cómo estará dentro de un rato. Lo usa el bot para no lanzarse a lo loco. */
  function laserState({ offsetS }: Laser, aheadS = 0): 'on' | 'warn' | 'off' {
    const at = (clockS + aheadS * tempo + offsetS) % LASER_CYCLE;
    if (at < LASER.on) return 'on';
    return at > LASER_CYCLE - LASER.warn ? 'warn' : 'off';
  }
  function pigeonX(pigeon: Pigeon, aheadS = 0): number {
    const flown = (pigeon.offset + pigeon.speed * (clockS + aheadS * tempo)) % lap;
    return pigeon.direction > 0 ? flown - PIGEON.outside : SCENE.width + PIGEON.outside - flown;
  }
  function touches(obstacle: Obstacle, at: Point, aheadS = 0): boolean {
    const far = Math.abs(obstacle.y - at.y);
    switch (obstacle.kind) {
      case 'shelf':
        return BODY.some(({ dx, radius }) => {
          const [left, right] = [at.x + dx - radius * 0.75, at.x + dx + radius * 0.75];
          return far < radius + SHELF_HALF && (left < obstacle.from || right > obstacle.to);
        });
      case 'laser':
        return (
          laserState(obstacle, aheadS) === 'on' && BODY.some(({ radius }) => far < radius * 0.72)
        );
      case 'pigeon': {
        const bird = pigeonX(obstacle, aheadS);
        return BODY.some(
          ({ dx, radius }) => Math.hypot(at.x + dx - bird, far) < radius + PIGEON.radius,
        );
      }
    }
  }

  /**
   * Cuelga de un muelle con el freno justo (amortiguamiento crítico): llega lo antes posible sin pasarse. Es la
   * solución exacta, así que no depende de los fotogramas por segundo.
   */
  function swing(dt: number): void {
    pulley += (finger - pulley) * share(FOLLOW.pulley, dt);
    const away = x - pulley;
    const push = (vx + FOLLOW.body * away) * dt;
    const fade = Math.exp(-FOLLOW.body * dt);
    vx = (vx - FOLLOW.body * push) * fade;
    x = clamp(pulley + (away + push) * fade, SIDE.body, SCENE.width - SIDE.body);
  }

  function descend(dt: number): void {
    const wanted =
      sinceHit < HIT.back ? HIT.speed : holding && sinceHit >= HIT.still ? DROP.speed * tempo : 0;
    vy += (wanted - vy) * share(wanted > 0 ? DROP.start : DROP.brake, dt);
    y = clamp(y + vy * dt, LIMIT_Y.top, LIMIT_Y.bottom);
    const hit = sinceHit > HIT.safe && obstacles.find((each) => touches(each, { x, y }));
    if (hit) {
      sinceHit = 0;
      lives--;
      events.push({ kind: 'hit', by: hit.kind, at: { x, y: hit.y } });
      if (lives > 0) return;
      cause = 'alarm';
      go('lost');
    } else if (Math.abs(x - sandwich.x) < REACH.x && Math.abs(y - sandwich.y) < REACH.y) {
      go('won');
    }
  }

  const finish = (): MicrogameResult => {
    const success = phase === 'won';
    return {
      success,
      score: success ? 50 + Math.round((50 * lives) / LIVES) : 0,
      timeLeftMs: Math.max(0, durationMs - elapsedMs),
    };
  };

  return {
    obstacles,
    sandwich,
    mirrored,
    level: difficulty,
    tempo,
    laserState,
    pigeonX,
    touches,
    get phase() {
      return phase;
    },
    get phaseMs() {
      return phaseMs;
    },
    get lives() {
      return lives;
    },
    /** Segundos desde el último golpe. */
    get sinceHit() {
      return sinceHit;
    },
    get hurt() {
      return sinceHit < HIT.safe;
    },
    get holding() {
      return holding;
    },
    get leftMs() {
      return Math.max(0, durationMs - elapsedMs);
    },
    /** Por qué se ha perdido. */
    get cause() {
      return cause;
    },
    get pulley() {
      return pulley;
    },
    get x() {
      return x;
    },
    get y() {
      return y;
    },
    get vx() {
      return vx;
    },
    get result() {
      return result;
    },
    /** Dónde está el dedo, en horizontal. */
    aim(to: number): void {
      finger = clamp(to, SIDE.pulley, SCENE.width - SIDE.pulley);
    },
    /** Mantener pulsado, baja; soltar, frena. */
    hold(down: boolean): void {
      holding = down;
    },
    update(dtMs: number): void {
      if (result) return;
      const dt = dtMs / 1_000;
      elapsedMs += dtMs;
      phaseMs += dtMs;
      clockS += dt * tempo;
      sinceHit += dt;
      if (phase === 'enter' || phase === 'descend') swing(dt);
      if (phase === 'enter' && phaseMs >= ENTER_MS) go('descend');
      else if (phase === 'descend') descend(dt);
      if (elapsedMs >= durationMs) {
        // Con el bocata ya en la boca, solo quedaba verlo.
        if (phase !== 'won' && phase !== 'lost') {
          cause = 'time';
          go('lost');
        }
        result = finish();
      } else if (phaseMs >= (phase === 'won' ? WON_MS : LOST_MS)) {
        if (phase === 'won' || phase === 'lost') result = finish();
      }
    },
    drain(): DescentEvent[] {
      const drained = events;
      events = [];
      return drained;
    },
  };
}
