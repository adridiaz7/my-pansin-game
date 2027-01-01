import { createRng, type Rng } from '../../core/rng';
import type { Point } from '../pointerGame';
import {
  ENTRY,
  LIVES,
  PARRIES,
  REACH,
  shownLine,
  type Cut,
  type Duel,
  type DuelEvent,
} from './logic';
import { mouthOf, pin, strikeOf, turn, type Aim, type Body, type Stance } from './stance';

/**
 * El movimiento del duelo: lo que va entre golpe y golpe para que parezca una película. Mira las reglas y no decide
 * nada. Todo en medidas de la escena y en segundos.
 */

export const FLOOR = 612;
/** Tu mano: a qué tamaño se dibuja, y de ella a donde empieza la luz. */
export const HAND = { scale: 0.6, grip: 62 };
/** La entrada, en segundos: a oscuras respira, prende su porro y luego tu barra. */
export { ENTRY } from './logic';
/** La derrota del jefe, en segundos. */
export const FALL = { pose: 0.55, burn: 1.5, ash: 5 };
/** Lo que tarda en bajar el tajo. */
const SLASH_S = 0.16;
const TRAIL_S = 0.13;
const GHOST_S = 0.14;
/** Lo que dura su rebote tras un golpe; más corto si ya viene otro, para que le dé tiempo a armarlo. */
const RECOIL_MS = { alone: 350, pressed: 130 };
/** Lo más que se separa la hoja de su mango al cambiar de pose. */
const MAX_LAG = 0.45;
export const FLASH_S = 0.4;

export interface Blade extends Aim {
  length: number;
}
interface Trail {
  near: Point;
  far: Point;
  age: number;
}
interface Spark extends Point {
  vx: number;
  vy: number;
  age: number;
  life: number;
  color: string;
  width: number;
}
export interface Flake extends Point {
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  ember: boolean;
  phase: number;
}

const SPARKS = ['#fff6d8', '#ffd27a', '#ff8a5c', '#9fd0ff'];
const CRUMBS = ['#f3d9a0', '#c98b3c', '#ff6a55'];

export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
export const mix = (from: number, to: number, share: number) => from + (to - from) * share;
export const ease = (value: number, from: number, to: number) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const along = ({ x, y, angle }: Aim, length: number): Point => ({
  x: x + Math.cos(angle) * length,
  y: y + Math.sin(angle) * length,
});
export const middleOf = (blade: Blade): Point => along(blade, blade.length / 2);
export const tipOf = (blade: Blade): Point => along(blade, blade.length);

/** Cuándo se aleja la cámara del primer plano. */
const PULL_BACK = { from: 1.3, to: 3.5 };
/** El primer plano con que se abre, a oscuras. La llegada del jefe (`ui/infinite/arrivalTimeline.ts`) acaba justo aquí. */
export const OPENING = {
  body: { x: 600, y: FLOOR, scale: 0.92 },
  camera: { x: 560, y: 190, zoom: 1.9 },
};

export class Film {
  time = 0;
  readonly body: Body = {
    stance: 'guardia',
    flip: false,
    ...OPENING.body,
    rotation: 0,
  };
  /** Lo deprisa que va, para la capa. */
  drift = 0;
  ghosts: (Body & { age: number })[] = [];
  /** Su láser, desde la boca del mango. */
  red: Blade = { x: 690, y: 420, angle: -1.1, length: 0 };
  /** Tu mano, y hacia dónde apunta. */
  hand: Blade = { x: 560, y: 700, angle: -Math.PI / 2, length: 0 };
  /** Con qué lado de la mano se ve: el brazo siempre sale por abajo. */
  handFlip: 1 | -1 = 1;
  trails: { red: Trail[]; blue: Trail[] } = { red: [], blue: [] };
  sparks: Spark[] = [];
  smoke: (Point & { age: number; size: number; phase: number })[] = [];
  flashes: (Point & { age: number; size: number })[] = [];
  flakes: Flake[] = [];
  /** La olla, desde que se queda sin cabeza debajo. */
  pot: (Point & { vy: number; rotation: number; spin: number; bounces: number }) | undefined;
  /** Cuánto se ha consumido, de 0 a 1. */
  burnt = 0;
  camera = { ...OPENING.camera };
  shake = 0;
  /** Segundos desde la última parada y desde el último golpe recibido. */
  sinceParry = 9;
  sinceHurt = 9;
  private knock: Point = { x: 0, y: 0 };
  private slash: { cut: Cut; from: Body; angle: number; sweep: number } | undefined;
  /** Cómo estaba inclinado al dar el último golpe. */
  private hitRotation = 0;
  /** Los efectos no cambian la partida: azar propio, para no gastar el de las reglas. */
  private readonly rng: Rng = createRng('duelo/efectos');

  /** `burnPoint`: dónde está ahora mismo un trozo al azar de lo que se acaba de consumir. */
  constructor(
    private readonly duel: Duel,
    private readonly burnPoint: (from: number, to: number, roll: number) => Point | undefined,
    private readonly potAt: Point,
  ) {}

  /** Tu láser, desde donde empieza la luz. */
  get blue(): Blade {
    return { ...this.hand, ...along(this.hand, HAND.grip) };
  }

  get phaseS(): number {
    return this.duel.phaseMs / 1_000;
  }

  react(event: DuelEvent): void {
    if (event.kind === 'parry') {
      this.sinceParry = 0;
      this.shake = 16;
      this.flash(event.at, 1);
      this.burst(event.at, 34, 900, SPARKS);
      const cut = this.duel.cuts.find(({ hitMs }) => hitMs > 0);
      if (cut) {
        const push = cut.line.angle + (cut.sweep * Math.PI) / 2;
        this.knock = { x: Math.cos(push) * 46, y: Math.sin(push) * 46 + 18 };
      }
    } else if (event.kind === 'hurt') {
      this.sinceHurt = 0;
      this.shake = 20;
      this.burst(event.at, 22, 520, CRUMBS);
    } else if (event.kind === 'recover') this.burst(event.at, 20, 500, ['#9fd0ff', '#fff6d8']);
    else if (event.kind === 'shove') {
      this.shake = 7;
      this.burst(event.at, 9, 760, SPARKS);
    } else if (event.phase === 'clash') this.flash(this.duel.locked, 1.5);
    else if (event.phase === 'won') {
      this.shake = 30;
      this.flash(this.duel.locked, 2.4);
    }
  }

  /** `realMs`: sin la cámara lenta, para lo que no la nota. */
  advance(realMs: number): void {
    const real = realMs / 1_000;
    const dt = this.duel.stepMs / 1_000;
    this.shake *= Math.exp(-real * 8);
    this.moveCamera(real);
    if (dt === 0) return;
    this.time += dt;
    this.sinceParry += dt;
    this.sinceHurt += dt;
    this.knock = { x: this.knock.x * Math.exp(-real * 7), y: this.knock.y * Math.exp(-real * 7) };
    this.moveHand(dt);
    this.moveBoss(dt);
    this.moveEffects(dt);
    if (this.duel.phase === 'won') this.burn(dt);
  }

  private next(cuts: readonly Cut[]): Cut | undefined {
    return cuts.find(({ hitMs, ms }) => hitMs === 0 && ms > 0);
  }

  private moveHand(dt: number): void {
    const { duel, hand, time, phaseS: s } = this;
    const { phase, bar, life } = duel;
    const follow = (rate: number) => 1 - Math.exp(-dt * rate);
    let angle = -Math.PI / 2 + ((bar.x - 560) / 560) * 0.55;
    let center: Point = { x: bar.x + this.knock.x, y: bar.y + this.knock.y };
    const cut = this.next(duel.cuts);
    if (cut) {
      // Se cruza sola con el láser que viene: el jugador solo piensa en dónde.
      const across = shownLine(cut).angle + Math.PI / 2;
      angle = Math.sin(across) < Math.sin(across + Math.PI) ? across : across + Math.PI;
      if (Math.abs(Math.sin(angle)) < 0.35) angle = bar.x < 560 ? Math.PI + 0.35 : -0.35;
    }
    if (phase === 'steal') {
      center = duel.stolen;
      hand.angle += dt * 9;
    } else hand.angle += turn(hand.angle, angle) * follow(17);

    const full = REACH * mix(0.45, 1, life / LIVES);
    const off =
      phase === 'lost' || (phase === 'enter' && s < ENTRY.blue) || (phase === 'won' && s > 1.3);
    hand.length = mix(hand.length, off ? 0 : full, follow(14));
    const reach = full * 0.45 + HAND.grip;
    Object.assign(hand, {
      x: center.x - Math.cos(hand.angle) * reach,
      y: center.y - Math.sin(hand.angle) * reach,
    });
    if (phase === 'clash') {
      hand.angle = -1.02 + Math.sin(time * 64) * 0.012;
      Object.assign(hand, along({ ...duel.locked, angle: hand.angle + Math.PI }, 290));
    } else if (phase === 'won') {
      const t = ease(s, 0, 0.3);
      hand.angle = mix(-2.3, 0.35, t);
      hand.x = mix(480, 420, t);
      hand.y = mix(560, 500, t) + ease(s, 0.9, 1.6) * 420;
    } else if (phase === 'lost') hand.y = 560 + s * s * 500;
    const side = Math.cos(hand.angle);
    if (side < -0.3) this.handFlip = -1;
    else if (side > -0.1) this.handFlip = 1;
  }

  private take(stance: Stance, flip: boolean): void {
    const { body } = this;
    if (body.stance === stance && body.flip === flip) return;
    // El rastro de la pose anterior es lo que da la sensación de movimiento.
    this.ghosts.push({ ...body, age: 0 });
    body.stance = stance;
    body.flip = flip;
  }

  private moveBoss(dt: number): void {
    const { duel, body, red, phaseS: s } = this;
    const { phase, parries } = duel;
    const before = body.x;
    const cut = this.next(duel.cuts);
    const landed = duel.cuts.find(({ hitMs }) => hitMs > 0);
    let angle: number;
    if (cut && cut.ms > cut.warnMs - SLASH_S * 1_000) {
      angle = this.strike(cut);
      this.hitRotation = body.rotation;
    } else if (landed && landed.hitMs < (cut ? RECOIL_MS.pressed : RECOIL_MS.alone)) {
      // Si lo paras, sale despedido hacia atrás, cuerpo incluido; si entra, sigue de largo.
      const kick = landed.parried ? -0.5 * (1 - Math.exp((-landed.hitMs / 1_000) * 28)) : 0.12;
      body.rotation = this.hitRotation + landed.sweep * kick * 0.4;
      angle = landed.line.angle + landed.sweep * kick;
    } else {
      const { stance, flip } = body;
      // Mientras sale de las sombras no se mueve: es la misma silueta de antes. Después se coloca con la cámara.
      const emerging = phase === 'enter' && this.phaseS < PULL_BACK.from;
      const rate = phase === 'clash' ? 16 : cut ? 11 : phase === 'enter' ? 3 : 9;
      if (!emerging) this.glide(this.wanted(cut), rate, dt);
      // Al cambiar de pose el mango salta: sin esto, el rastro cruzaría la pantalla.
      if (body.stance !== stance || body.flip !== flip) this.trails.red = [];
      // La hoja va siempre con su mango; al cambiar de pose llega una pizca tarde.
      const along = mouthOf(body).angle;
      const lag = turn(along, red.angle) * Math.exp(-dt * 24);
      angle = along + clamp(lag, -MAX_LAG, MAX_LAG);
    }
    const mouth = mouthOf(body);
    const off = (phase === 'enter' && s < ENTRY.red) || (phase === 'won' && s > 0.25);
    const full = REACH * mix(1, 0.55, clamp(parries / PARRIES));
    red.length = mix(red.length, off ? 0 : full, 1 - Math.exp(-dt * 14));
    Object.assign(red, { x: mouth.x, y: mouth.y, angle });
    this.drift = mix(this.drift, (body.x - before) / dt, 0.2);
    for (const ghost of this.ghosts) ghost.age += dt;
    this.ghosts = this.ghosts.filter(({ age }) => age < GHOST_S);
  }

  /** Cómo de transparente queda el rastro de una pose. */
  static ghostAlpha = (age: number) => 0.4 * (1 - age / GHOST_S);
  static trailAlpha = (age: number) => 0.42 * (1 - age / TRAIL_S);

  /** El tajo: del sable en alto a la línea, en arco. Devuelve hacia dónde apunta la hoja. */
  private strike(cut: Cut): number {
    const { body, red } = this;
    if (this.slash?.cut !== cut) {
      const sweep = turn(red.angle, cut.line.angle);
      this.slash = { cut, from: { ...body }, angle: red.angle, sweep };
    }
    const { from, angle, sweep } = this.slash;
    const t = clamp((cut.ms - cut.warnMs) / (SLASH_S * 1_000) + 1);
    const t2 = t ** 1.8;
    const to = strikeOf(cut.line, 0.9);
    const turned = t > 0.3;
    if (turned) this.take(to.stance, to.flip);
    body.x = mix(from.x, to.x, t2);
    body.y = mix(from.y, to.y, t2);
    body.scale = mix(from.scale, to.scale, t2);
    body.rotation = mix(turned ? to.rotation * 0.4 : from.rotation, to.rotation, t2);
    return angle + sweep * t ** 1.5;
  }

  private wanted(cut: Cut | undefined): Body {
    const { duel, body, time } = this;
    switch (duel.phase) {
      case 'clash': {
        const { x, y } = duel.locked;
        const mouth = { x: x + 120 + Math.sin(time * 70) * 2, y: y + 34, angle: -2.87 };
        return pin('lado', false, mouth, 1.02);
      }
      case 'steal': {
        const rotation = Math.sin(time * 7) * 0.008;
        return { stance: 'fuerza', flip: false, x: 800, y: FLOOR, scale: 0.95, rotation };
      }
      case 'lost':
        return { stance: 'guardia', flip: false, x: 600, y: FLOOR + 60, scale: 1.08, rotation: 0 };
      case 'won':
        return body;
    }
    if (!cut) {
      const rotation = -0.16 + Math.sin(time * 1.1) * 0.02;
      const x = 610 + Math.sin(time * 1.3) * 14;
      return { stance: 'guardia', flip: false, x, y: FLOOR + 12, scale: 0.82, rotation };
    }
    // Arma el golpe hacia el lado contrario.
    const line = shownLine(cut);
    const flip = line.x < 560;
    const ready = clamp(cut.ms / cut.warnMs);
    return {
      stance: 'arma',
      flip,
      x: 560 + (line.x - 560) * 0.42,
      y: FLOOR + 18 - 14 * Math.sin(Math.PI * ready),
      scale: 0.8,
      rotation: (flip ? -1 : 1) * 0.34 * ease(ready, 0, 0.8),
    };
  }

  private glide(to: Body, rate: number, dt: number): void {
    const { body } = this;
    this.take(to.stance, to.flip);
    const share = 1 - Math.exp(-dt * rate);
    for (const key of ['x', 'y', 'scale', 'rotation'] as const) {
      body[key] = mix(body[key], to[key], share);
    }
  }

  private moveEffects(dt: number): void {
    const { rng, red } = this;
    for (const [trail, blade] of [
      [this.trails.red, red],
      [this.trails.blue, this.blue],
    ] as const) {
      trail.push({ near: along(blade, 30), far: tipOf(blade), age: 0 });
      for (const step of trail) step.age += dt;
      while (trail.length > 0 && trail[0]!.age > TRAIL_S) trail.shift();
    }
    if (red.length > 60 && rng.next() < dt * 26) {
      this.smoke.push({ ...tipOf(red), age: 0, size: 7 + rng.next() * 7, phase: rng.next() * 6 });
    }
    if (this.duel.phase === 'clash' && rng.next() < dt * 45) {
      this.burst(this.duel.locked, 2, 620, SPARKS);
    }
    for (const spark of this.sparks) {
      spark.age += dt;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      spark.vy += 900 * dt;
      spark.vx *= 1 - dt * 1.5;
    }
    this.sparks = this.sparks.filter(({ age, life }) => age < life);
    for (const puff of this.smoke) {
      puff.age += dt;
      puff.y -= 46 * dt;
      puff.x += Math.sin(puff.phase + puff.age * 4) * 16 * dt;
    }
    this.smoke = this.smoke.filter(({ age }) => age < 1.5);
    for (const flash of this.flashes) flash.age += dt;
    this.flashes = this.flashes.filter(({ age }) => age < FLASH_S);
  }

  private flash(at: Point, size: number): void {
    this.flashes.push({ x: at.x, y: at.y, age: 0, size });
  }

  private burst(at: Point, count: number, force: number, colors: readonly string[]): void {
    const { rng } = this;
    for (let i = 0; i < count; i++) {
      const angle = rng.next() * 2 * Math.PI;
      const speed = force * (0.3 + rng.next());
      this.sparks.push({
        x: at.x,
        y: at.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 120,
        age: 0,
        life: 0.25 + rng.next() * 0.45,
        color: colors[i % colors.length]!,
        width: 2 + rng.next() * 4,
      });
    }
  }

  /** Se consume desde los pies hacia la mano tendida, y la olla se queda sin cabeza. */
  private burn(dt: number): void {
    const { rng } = this;
    const before = this.burnt;
    this.burnt = clamp((this.phaseS - FALL.burn) / (FALL.ash - FALL.burn));
    for (let i = 0; i < 40 && this.burnt > before; i++) {
      const at = this.burnPoint(before, this.burnt, rng.next());
      if (!at) continue;
      this.flakes.push({
        ...at,
        vx: 30 + rng.next() * 120,
        vy: -20 - rng.next() * 110,
        age: 0,
        life: 0.9 + rng.next() * 1.5,
        size: 1.5 + rng.next() * 4.5,
        ember: rng.next() < 0.13,
        phase: rng.next() * 9,
      });
    }
    for (const flake of this.flakes) {
      flake.age += dt;
      flake.x += (flake.vx + Math.sin(flake.phase + flake.age * 5) * 40) * dt;
      flake.y += flake.vy * dt;
    }
    this.flakes = this.flakes.filter(({ age, life }) => age < life);
    if (!this.pot && this.burnt > 0.66) {
      this.pot = { ...this.potAt, vy: -60, rotation: -0.18, spin: 1.3, bounces: 0 };
    }
    const { pot } = this;
    if (!pot || pot.bounces >= 4) return;
    pot.vy += 1_700 * dt;
    pot.y += pot.vy * dt;
    pot.x -= 26 * dt;
    pot.rotation += pot.spin * dt;
    if (pot.y <= FLOOR - 34) return;
    pot.y = FLOOR - 34;
    pot.vy *= -0.42;
    pot.spin *= -0.6;
    pot.bounces++;
    this.shake = 9 / pot.bounces;
    if (pot.bounces === 4) pot.rotation = 0;
  }

  private moveCamera(real: number): void {
    const { duel, camera, phaseS: s } = this;
    const { phase, push } = duel;
    let to = { x: 640, y: 360, zoom: 1 };
    if (phase === 'clash') to = { x: 610, y: 345, zoom: 1.06 + push * 0.1 };
    else if (phase === 'won' && s < FALL.ash) to = { x: 630, y: 352, zoom: 1.05 };
    else if (phase === 'enter') {
      const t = ease(s, PULL_BACK.from, PULL_BACK.to);
      const { x, y, zoom } = OPENING.camera;
      to = { x: mix(x, 640, t), y: mix(y, 360, t), zoom: mix(zoom, 1, t) };
    }
    const rate = phase === 'clash' ? 7 : 3.2;
    // Al saltarse la entrada, la cámara llega enseguida, pero no da un tirón.
    const share = 1 - Math.exp(-real * (phase === 'enter' ? 16 : rate));
    for (const key of ['x', 'y', 'zoom'] as const) {
      camera[key] = mix(camera[key], to[key], share);
    }
  }
}
