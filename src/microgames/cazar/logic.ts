import type { Rng } from '../../core/rng';
import type { Point } from '../pointerGame';
import type { Difficulty, MicrogameResult } from '../types';

/**
 * Reglas de los bollos sin gravedad: flotan, rebotan y hay que cazarlos con el dedo. Tocar un váter suelta uno de
 * los cazados, y tocar el vacío empuja lo que haya cerca. Las posiciones van en píxeles de la zona. Las usa
 * también el miniboss (`bombardeo`), que en vez de repartirlos por la zona los lanza y da golpes que lo dispersan todo.
 */

export type Kind = 'bun' | 'toilet';

export interface Plan {
  buns: number;
  toilets: number;
  /** Píxeles por segundo con la duración de referencia. */
  speed: number;
  /** Cada cuánto uno cambia de rumbo de golpe. */
  dashMs?: number;
  /** Los lanza el miniboss; sin esto, ya están todos desde el principio. */
  attack?: {
    /** Fracción del tiempo en la que reparte todos sus ataques. */
    over: number;
    /** Golpes al mostrador, intercalados entre los lanzamientos. */
    slams: number;
  };
}

/** El ataque que está preparando el miniboss. */
export interface WindUp {
  kind: 'throw' | 'slam';
  /** Con qué puño lanza: 0, el izquierdo. En un golpe levanta los dos. */
  side: 0 | 1;
  /** De 0 a 1: al llegar a 1, ataca. */
  progress: number;
}

export const LEVELS: Readonly<Record<Difficulty, Plan>> = {
  1: { buns: 4, toilets: 0, speed: 70 },
  2: { buns: 5, toilets: 2, speed: 100 },
  3: { buns: 6, toilets: 3, speed: 125, dashMs: 1_100 },
};

/** Comportamiento de cada variante; `ctx.variant` es la posición en la lista. */
export const VARIANTS = [
  /** Van rectos y rebotan. */
  { turn: 0 },
  /** Trazan curvas, como si orbitaran. */
  { turn: 1.1 },
] as const;

export const BASE_DURATION_MS = 9_000;
/** Lo que ocupa cada cosa, y lo que perdona el dedo. */
export const RADIUS = 34;
const TOUCH = 50;
const PUSH = { reach: 150, force: 2.4 };
/** Cuánto se le ve preparar un ataque, como mucho. */
const WIND_UP_MS = 420;
/** Lo que tarda un empujón en quedarse en la mitad. */
const CALM_MS = 700;
const SCORE = { slow: 50, fast: 100 };

export interface Floater extends Point {
  readonly id: number;
  readonly kind: Kind;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
}

export interface FloatersOptions {
  plan: Plan;
  variant: number;
  durationMs: number;
  rng: Rng;
  width: number;
  height: number;
}

export interface Floaters {
  /** Lo que flota ahora mismo. */
  readonly items: readonly Floater[];
  readonly total: number;
  readonly caught: number;
  readonly mistakes: number;
  /** Toques al vacío. */
  readonly pushes: number;
  /** Lo que lleva lanzado y golpeado el miniboss, y lo que prepara. */
  readonly thrown: number;
  readonly slams: number;
  readonly windUp: WindUp | undefined;
  readonly result: MicrogameResult | undefined;
  update(dtMs: number): void;
  press(at: Point): void;
}

export function createFloaters(options: FloatersOptions): Floaters {
  const { plan, variant, durationMs, rng, width, height } = options;
  const { turn } = VARIANTS[variant]!;
  // Con menos tiempo todo va más deprisa, en la misma proporción.
  const speed = plan.speed * (BASE_DURATION_MS / Math.min(durationMs, BASE_DURATION_MS));
  const between = (min: number, max: number) => min + rng.next() * (max - min);
  let items: Floater[] = [];
  let nextId = 0;
  let elapsedMs = 0;
  let caught = 0;
  let mistakes = 0;
  let pushes = 0;
  let thrown = 0;
  let slams = 0;
  let dashLeftMs = plan.dashMs ?? Infinity;
  let result: MicrogameResult | undefined;

  const add = (kind: Kind, at: Point, direction: number, fast = 1) => {
    items.push({
      ...at,
      id: nextId++,
      kind,
      vx: Math.cos(direction) * speed * fast,
      vy: Math.sin(direction) * speed * fast,
      angle: between(0, Math.PI * 2),
      spin: between(-1.4, 1.4),
    });
  };
  const anywhere = (): Point => ({
    x: between(RADIUS, width - RADIUS),
    y: between(RADIUS, height - RADIUS),
  });

  // Los váteres se reparten entre los bollos, nunca el primero.
  const order: Kind[] = Array.from({ length: plan.buns }, () => 'bun' as const);
  for (let i = 0; i < plan.toilets; i++) {
    order.splice(Math.round(((i + 1) * order.length) / (plan.toilets + 1)) + 1, 0, 'toilet');
  }
  /** Los ataques del miniboss, en orden y a un ritmo fijo. */
  const attacks: (Kind | 'slam')[] = [];
  if (plan.attack) {
    attacks.push(...order);
    const { slams: count } = plan.attack;
    for (let i = 0; i < count; i++) {
      attacks.splice(Math.round(((i + 1) * attacks.length) / (count + 1)), 0, 'slam');
    }
  } else for (const kind of order) add(kind, anywhere(), between(0, Math.PI * 2));
  const everyMs = plan.attack ? (durationMs * plan.attack.over) / attacks.length : 0;
  const windUpMs = Math.min(WIND_UP_MS, everyMs);
  let attacked = 0;
  const nextSide = () => (thrown % 2) as 0 | 1;

  /** Sale disparado de un puño, a su altura y hacia dentro. */
  const throwOne = (kind: Kind) => {
    const left = nextSide() === 0;
    const at = { x: left ? RADIUS : width - RADIUS, y: height * between(0.15, 0.3) };
    add(kind, at, (left ? 0 : Math.PI) + between(-0.5, 0.5), 2);
    thrown++;
  };
  /** Lo que flota sale despedido, cada cosa hacia un lado. */
  const slam = () => {
    for (const item of items) {
      const direction = between(0, Math.PI * 2);
      item.vx = Math.cos(direction) * speed * PUSH.force;
      item.vy = Math.sin(direction) * speed * PUSH.force;
    }
    slams++;
  };

  const move = (item: Floater, dt: number) => {
    const angle = turn * dt * (item.id % 2 === 0 ? 1 : -1);
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    [item.vx, item.vy] = [item.vx * cos - item.vy * sin, item.vx * sin + item.vy * cos];
    // Lo empujado vuelve poco a poco a su velocidad: en el vacío nada se para del todo.
    const now = Math.hypot(item.vx, item.vy) || 1;
    const wanted = speed + (now - speed) * 0.5 ** ((dt * 1000) / CALM_MS);
    item.vx *= wanted / now;
    item.vy *= wanted / now;
    item.x += item.vx * dt;
    item.y += item.vy * dt;
    if (item.x < RADIUS || item.x > width - RADIUS) {
      item.x = Math.min(width - RADIUS, Math.max(RADIUS, item.x));
      item.vx = Math.abs(item.vx) * (item.x === RADIUS ? 1 : -1);
    }
    if (item.y < RADIUS || item.y > height - RADIUS) {
      item.y = Math.min(height - RADIUS, Math.max(RADIUS, item.y));
      item.vy = Math.abs(item.vy) * (item.y === RADIUS ? 1 : -1);
    }
    item.angle += item.spin * dt;
  };

  const push = (at: Point, except?: Floater) => {
    for (const item of items) {
      const distance = Math.hypot(item.x - at.x, item.y - at.y);
      if (item === except || distance === 0 || distance > PUSH.reach) continue;
      item.vx = ((item.x - at.x) / distance) * speed * PUSH.force;
      item.vy = ((item.y - at.y) / distance) * speed * PUSH.force;
    }
  };

  return {
    get items() {
      return items;
    },
    total: plan.buns,
    get caught() {
      return caught;
    },
    get mistakes() {
      return mistakes;
    },
    get pushes() {
      return pushes;
    },
    get thrown() {
      return thrown;
    },
    get slams() {
      return slams;
    },
    get windUp() {
      const next = attacks[attacked];
      const leftMs = everyMs * (attacked + 1) - elapsedMs;
      if (result || !next || leftMs > windUpMs) return undefined;
      const kind: WindUp['kind'] = next === 'slam' ? 'slam' : 'throw';
      return { kind, side: nextSide(), progress: 1 - Math.max(0, leftMs) / windUpMs };
    },
    get result() {
      return result;
    },
    update(dtMs) {
      if (result) return;
      elapsedMs = Math.min(durationMs, elapsedMs + dtMs);
      while (attacked < attacks.length && elapsedMs >= everyMs * (attacked + 1)) {
        const next = attacks[attacked++]!;
        if (next === 'slam') slam();
        else throwOne(next);
      }
      dashLeftMs -= dtMs;
      if (dashLeftMs <= 0 && items.length > 0) {
        dashLeftMs = plan.dashMs!;
        const item = items[Math.floor(rng.next() * items.length)]!;
        const direction = between(0, Math.PI * 2);
        item.vx = Math.cos(direction) * speed * PUSH.force;
        item.vy = Math.sin(direction) * speed * PUSH.force;
      }
      for (const item of items) move(item, dtMs / 1000);
      if (elapsedMs === durationMs) result = { success: false, score: 0, timeLeftMs: 0 };
    },
    press(at) {
      if (result) return;
      let hit: Floater | undefined;
      let best = TOUCH;
      for (const item of items) {
        const distance = Math.hypot(item.x - at.x, item.y - at.y);
        // A la misma distancia se prefiere el bollo: un váter pegado no debe ser una trampa invisible.
        const felt = item.kind === 'bun' ? distance : distance + 12;
        if (felt >= best) continue;
        best = felt;
        hit = item;
      }
      if (!hit) {
        pushes++;
        push(at);
        return;
      }
      if (hit.kind === 'toilet') {
        mistakes++;
        if (caught > 0) {
          caught--;
          add('bun', { x: hit.x, y: hit.y }, between(0, Math.PI * 2), PUSH.force);
        }
        push(at, hit);
        return;
      }
      items = items.filter((item) => item !== hit);
      caught++;
      if (caught < plan.buns) return;
      const timeLeftMs = durationMs - elapsedMs;
      const score = Math.round(SCORE.slow + (SCORE.fast - SCORE.slow) * (timeLeftMs / durationMs));
      result = { success: true, score, timeLeftMs };
    },
  };
}
