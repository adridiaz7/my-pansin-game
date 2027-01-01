import { createRng, type Rng } from '../../core/rng';
import type { Point } from '../pointerGame';
import { DEPTH, SCENE, type Descent, type DescentEvent } from './logic';

/** Lo que se ve y no cuenta: la cámara, los gritos, el polvo y el final. Mira las reglas y no decide nada. */

/** El final, en segundos: muerde, le suenan las tripas, el pedo lo sube y Ventosín se lo traga. */
export const ENDING = { bite: 0.3, belly: 1.35, fart: 2.35, inhale: 3.3, full: 4.7 };
export const BITES = { count: 3, everyS: 0.32 };
const SHOUT_S = 1.05;
/** Lo que se ve por encima de él. */
const HEADROOM = 190;
const RISE_SPEED = -1_500;

export type Shout = 'bump' | 'burn' | 'pigeon' | 'bite' | 'robbed' | 'full';
/** Lo que tiene sonido propio en el final. */
export type Cue = 'bite' | 'belly' | 'fart' | 'inhale' | 'full';
interface Puff extends Point {
  vx: number;
  vy: number;
  size: number;
  age: number;
  life: number;
  kind: 'gas' | 'dust' | 'spark';
  /** Se lo está tragando Ventosín. */
  inhaled: boolean;
}

export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
export const mix = (from: number, to: number, share: number) => from + (to - from) * share;
export const ease = (value: number, from: number, to: number) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};

export class Film {
  time = 0;
  shake = 0;
  camera = 0;
  puffs: Puff[] = [];
  /** La `y`, también desde el techo. */
  shouts: (Point & { kind: Shout; age: number })[] = [];
  /** Dónde se dibuja a Pansin: en el final va por su cuenta. */
  readonly hero: Point;
  /** Dónde se pone Ventosín, y la dueña del bocata. */
  readonly ventosin: Point;
  readonly owner: Point;
  private riseSpeed = 0;
  private cues: Cue[] = [];
  private readonly done = new Set<string>();
  /** Los efectos no cambian la partida: azar propio, para no gastar el de las reglas. */
  private readonly rng: Rng = createRng('gancho/efectos');

  constructor(private readonly descent: Descent) {
    const flip = (x: number) => (descent.mirrored ? SCENE.width - x : x);
    this.hero = { x: descent.x, y: descent.y };
    this.ventosin = { x: flip(276), y: DEPTH - 140 };
    this.owner = { x: flip(456), y: DEPTH - 118 };
  }

  get phaseS(): number {
    return this.descent.phaseMs / 1_000;
  }

  /** Los mordiscos que lleva el bocata. */
  get bites(): number {
    if (this.descent.phase !== 'won' || this.phaseS < ENDING.bite) return 0;
    return Math.min(BITES.count, Math.floor((this.phaseS - ENDING.bite) / BITES.everyS) + 1);
  }

  /** Ya va por el aire, a propulsión. */
  get rising(): boolean {
    return this.descent.phase === 'won' && this.phaseS >= ENDING.fart;
  }

  drain(): Cue[] {
    return this.cues.splice(0);
  }

  react(event: DescentEvent): void {
    if (event.kind === 'phase') {
      if (event.phase === 'lost') this.shake = 14;
      return;
    }
    const { by, at } = event;
    const above = { x: at.x, y: this.descent.y - 110 };
    this.shake = 17;
    if (by === 'laser') {
      this.burst(at, 8, 'spark', 300);
      this.shout('burn', above);
    } else {
      this.burst(at, 9, 'dust', 160);
      this.shout(by === 'pigeon' ? 'pigeon' : 'bump', above);
    }
  }

  advance(dtMs: number): void {
    const dt = dtMs / 1_000;
    const { descent, hero } = this;
    this.time += dt;
    this.shake *= Math.exp(-dt * 8);
    this.movePuffs(dt);
    for (const shout of this.shouts) shout.age += dt;
    this.shouts = this.shouts.filter(({ age }) => age < SHOUT_S);
    if (descent.phase === 'won') this.feast(dt);
    else Object.assign(hero, { x: descent.x, y: descent.y });
    const bottom = DEPTH - SCENE.height;
    const wanted = this.rising ? bottom : clamp(hero.y - HEADROOM, 0, bottom);
    this.camera = mix(this.camera, wanted, 1 - Math.exp(-dt * 7));
  }

  private feast(dt: number): void {
    const { hero, ventosin, phaseS: s } = this;
    const { sandwich } = this.descent;
    hero.x = mix(hero.x, sandwich.x, 1 - Math.exp(-dt * 8));
    if (!this.rising) hero.y = mix(hero.y, sandwich.y - 46, 1 - Math.exp(-dt * 8));
    for (let i = 0; i < BITES.count; i++) {
      this.once(`bite${i}`, ENDING.bite + i * BITES.everyS, () => {
        this.cues.push('bite');
        this.shout('bite', { x: hero.x - 150 + i * 120, y: hero.y - 120 - i * 20 });
      });
    }
    this.once('belly', ENDING.belly, () => this.cues.push('belly'));
    this.once('fart', ENDING.fart, () => {
      this.cues.push('fart');
      this.shake = 34;
      this.burst({ x: hero.x, y: hero.y + 40 }, 46, 'gas', 560);
      this.shout('robbed', { x: this.owner.x, y: DEPTH - 136 });
    });
    if (this.rising) {
      this.riseSpeed = mix(this.riseSpeed, RISE_SPEED, 1 - Math.exp(-dt * 4));
      hero.y += this.riseSpeed * dt;
      const seen = hero.y > this.camera - 200;
      if (seen && this.rng.next() < dt * 60) {
        this.burst({ x: hero.x, y: hero.y + 50 }, 1, 'gas', 120);
      }
    }
    this.once('inhale', ENDING.inhale, () => this.cues.push('inhale'));
    if (s > ENDING.inhale && s < ENDING.full - 0.45 && this.rng.next() < dt * 36) {
      const from = {
        x: sandwich.x + this.between(-160, 160),
        y: DEPTH - 200 + this.between(-120, 60),
      };
      const size = this.between(12, 28);
      this.puffs.push({
        ...from,
        vx: 0,
        vy: 0,
        size,
        age: 0,
        life: 0.7,
        kind: 'gas',
        inhaled: true,
      });
    }
    this.once('full', ENDING.full, () => {
      this.cues.push('full');
      this.puffs = [];
      this.shake = 10;
      this.shout('full', { x: ventosin.x + (ventosin.x < 542 ? 80 : -80), y: DEPTH - 468 });
    });
  }

  private once(name: string, atS: number, act: () => void): void {
    if (this.phaseS < atS || this.done.has(name)) return;
    this.done.add(name);
    act();
  }

  private movePuffs(dt: number): void {
    const mouth = { x: this.ventosin.x, y: this.ventosin.y - 150 };
    for (const puff of this.puffs) {
      puff.age += dt;
      puff.x += puff.vx * dt;
      puff.y += puff.vy * dt;
      const drag = Math.exp(-dt * 2);
      puff.vx *= drag;
      puff.vy *= drag;
      if (!puff.inhaled) continue;
      const pull = 1 - Math.exp(-dt * 5);
      puff.x = mix(puff.x, mouth.x, pull);
      puff.y = mix(puff.y, mouth.y, pull);
    }
    this.puffs = this.puffs.filter(({ age, life }) => age < life);
  }

  private between(min: number, max: number): number {
    return min + this.rng.next() * (max - min);
  }

  private shout(kind: Shout, { x, y }: Point): void {
    this.shouts.push({ kind, x: clamp(x, 150, SCENE.width - 150), y, age: 0 });
  }

  private burst(at: Point, count: number, kind: Puff['kind'], force: number): void {
    for (let i = 0; i < count; i++) {
      this.puffs.push({
        x: at.x + this.between(-20, 20),
        y: at.y + this.between(-20, 20),
        vx: this.between(-1, 1) * force,
        vy: this.between(-1, 0.6) * force,
        size: this.between(14, 32),
        age: 0,
        life: this.between(0.5, 1.1),
        kind,
        inhaled: false,
      });
    }
  }
}
