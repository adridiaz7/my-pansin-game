import { createRng, type Rng } from '../../core/rng';
import type { Point } from '../pointerGame';
import { helmetOf, LIVES, muzzleOf, SCENE, WALL, type Volley, type VolleyEvent } from './logic';

/**
 * Todo lo que se mueve sin contar para nada: los tiros que fallan, las quemaduras, los gritos y la huida. Mira las
 * reglas y no decide nada, así que puede haber todo el caos que se quiera sin que sea más difícil.
 */

/** El final, en segundos: salen corriendo, el último se da con la puerta y se apaga la luz. */
export const ENDING = { run: 0.5, door: 1.35, dark: 2.1, tally: 2.9 };
/** Cuándo gritan el alto, y cuándo se dice qué hay que hacer. */
export const OPENING = { halt: 0.3, order: 1.2, orderLasts: 0.9 };
const SHOUT_S = 0.9;
const MAX_MARKS = 90;
/** Un tiro malo de cada soldado, cada tantos segundos. */
const MISS_S = [0, 0.2, 0.13, 0.1] as const;
const MUG: Point = { x: 984, y: WALL - 58 };

export type Shout = 'hit' | 'friend' | 'halt' | 'retreat' | 'door';
export interface Soldier {
  readonly x: number;
  readonly scale: number;
  readonly sergeant: boolean;
  /** Lo que se ha corrido al huir. */
  shift: number;
  /** De 0, escondido, a 1. */
  up: number;
  turn: number;
  /** Hacia dónde apunta, y segundos desde que disparó. */
  aim: number;
  sinceFire: number;
  /** Segundos que le quedan de ver las estrellas por un tiro de un compañero. */
  bumped: number;
}
interface Miss {
  from: Point;
  to: Point;
  age: number;
  life: number;
  hits: 'wall' | 'sack' | 'mug' | number;
}
interface Spark extends Point {
  vx: number;
  vy: number;
  age: number;
  life: number;
  color: string;
  width: number;
}
export interface Mark extends Point {
  size: number;
  age: number;
  on: 'wall' | 'sack' | 'glass';
}
export interface Sack extends Point {
  turn: number;
  flip: boolean;
  /** Los hay con el rótulo hacia fuera. */
  label: boolean;
}

const SPARKS = ['#fff6d8', '#ffd27a', '#ff8a5c'];
const CRUMBS = ['#c98b3c', '#8a5a2a', '#3a2418'];
const FLOUR = ['#fffaf0', '#f2e8d2', '#e2d3b4'];
const PUFF_S = 0.9;
/** Lo que no brilla. */
export const DULL: readonly string[] = [...CRUMBS, ...FLOUR];
const ICE = ['#9fd0ff', '#fff6d8'];
const CHINA = ['#f4ead8', '#5a3420'];

export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
export const mix = (from: number, to: number, share: number) => from + (to - from) * share;
export const ease = (value: number, from: number, to: number) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};

export class Film {
  time = 0;
  /** Corre también durante la lección. */
  clock = 0;
  readonly soldiers: Soldier[];
  readonly sacks: Sack[] = [];
  misses: Miss[] = [];
  /** Los que se desvían en el último momento. */
  strays: (Point & { vx: number; vy: number })[] = [];
  marks: Mark[] = [];
  sparks: Spark[] = [];
  /** Nubes de harina. */
  puffs: (Point & { age: number; size: number })[] = [];
  shouts: (Point & { kind: Shout; pick: number; age: number })[] = [];
  pan = { x: 696, y: 436, sinceSwing: 9 };
  flash: (Point & { age: number }) | undefined;
  shake = 0;
  sinceHurt = 9;
  sinceThud = 9;
  mugBroken = false;
  /** Los que han fallado. */
  missed = 0;
  /** Lo que ha pasado en el final, para los sonidos. */
  doorHit = false;
  private panTo: Point = { x: 696, y: 436 };
  private missLeft = 0;
  private halted = false;
  /** Los efectos no cambian la partida: azar propio, para no gastar el de las reglas. */
  private readonly rng: Rng = createRng('tropa/efectos');

  constructor(private readonly volley: Volley) {
    this.soldiers = volley.level.soldiers.map(({ x, scale, sergeant = false }) => ({
      x,
      scale,
      sergeant,
      shift: 0,
      up: 0,
      turn: 0,
      aim: 0,
      sinceFire: 9,
      bumped: 0,
    }));
    this.stack();
  }

  /** Los sacos de harina: tres filas y, encima, montones con huecos por donde se asoman. */
  private stack(): void {
    const put = (x: number, y: number) =>
      this.sacks.push({
        x,
        y: y + this.between(-4, 4),
        turn: this.between(-0.07, 0.07),
        flip: this.rng.next() < 0.5,
        label: this.rng.next() < 0.45,
      });
    for (let x = 198; x < SCENE.width; x += 128) {
      if (this.soldiers.some((soldier) => Math.abs(soldier.x - x) <= 108)) continue;
      put(x, 358);
      if (this.rng.next() < 0.5) put(x + 30, 328);
    }
    for (const [y, from] of [
      [394, 10],
      [442, 78],
      [492, 18],
    ] as const) {
      for (let x = from; x < SCENE.width + 90; x += 142) put(x, y);
    }
  }

  private between(min: number, max: number): number {
    return min + this.rng.next() * (max - min);
  }

  get phaseS(): number {
    return this.volley.phaseMs / 1_000;
  }

  /** El jugador mueve la sartén, aunque no golpee. */
  aim(at: Point): void {
    this.panTo = at;
  }

  react(event: VolleyEvent): void {
    switch (event.kind) {
      case 'fire':
        this.recoil(event.soldier);
        break;
      case 'swing':
        this.panTo = event.at;
        Object.assign(this.pan, event.at, { sinceSwing: 0 });
        break;
      case 'return':
        this.flash = { ...event.at, age: 0 };
        this.shake = 7;
        this.burst(event.at, 14, 520, ICE);
        break;
      case 'clang':
        this.shake = 9;
        this.burst(event.at, 22, 620, SPARKS);
        this.shout('hit', { x: event.at.x, y: event.at.y - 90 });
        break;
      case 'dodge':
        this.missed++;
        this.strays.push({ ...event.at, vx: event.side * 300, vy: -60 });
        break;
      case 'hurt':
        this.sinceHurt = 0;
        this.shake = 20;
        this.burst(event.at, 34, 760, CRUMBS);
        this.marks.push({ ...event.at, size: 46, age: 0, on: 'glass' });
        break;
      case 'phase':
        if (event.phase !== 'won') break;
        this.misses = [];
        this.shout('retreat', { x: 542, y: 130 });
    }
  }

  /** `dtMs`: el tiempo de verdad; la lección solo para lo demás. */
  advance(dtMs: number): void {
    const real = dtMs / 1_000;
    const dt = this.volley.stepMs / 1_000;
    this.clock += real;
    this.shake *= Math.exp(-real * 8);
    this.pan.sinceSwing += real;
    const follow = 1 - Math.exp(-real * 22);
    this.pan.x = mix(this.pan.x, this.panTo.x, follow);
    this.pan.y = mix(this.pan.y, this.panTo.y, follow);
    if (this.flash) this.flash.age += real;
    if (dt === 0) return;
    this.time += dt;
    this.sinceHurt += dt;
    this.sinceThud += dt;
    const { phase } = this.volley;
    if (phase === 'enter' && !this.halted && this.phaseS > OPENING.halt) {
      this.halted = true;
      const [middle] = this.soldiers.slice(this.soldiers.length >> 1);
      this.shout('halt', { x: middle!.x, y: 138 });
    }
    this.moveSoldiers(dt);
    if (phase === 'fight') this.miss(dt);
    this.moveMisses(dt);
    this.moveEffects(dt);
    if (phase === 'won') this.flee(dt);
  }

  dazed(index: number): boolean {
    return this.volley.soldiers[index]!.dazedMs > 0 || this.soldiers[index]!.bumped > 0;
  }

  private moveSoldiers(dt: number): void {
    const { phase } = this.volley;
    this.soldiers.forEach((soldier, i) => {
      soldier.sinceFire += dt;
      soldier.bumped = Math.max(0, soldier.bumped - dt);
      if (phase === 'won') return;
      const dazed = this.dazed(i);
      const waiting = phase === 'enter' && this.phaseS < i * 0.18;
      const up = waiting ? 0 : dazed ? 0.52 : 1;
      soldier.up = mix(soldier.up, up, 1 - Math.exp(-dt * 11));
      const turn = dazed ? Math.sin(this.time * 22) * 0.16 : 0;
      soldier.turn = mix(soldier.turn, turn, 1 - Math.exp(-dt * 14));
    });
  }

  /** Huyen hacia la derecha, y el último se da con el marco de la puerta. */
  private flee(dt: number): void {
    const s = this.phaseS;
    if (s < ENDING.run) return;
    const last = this.soldiers.at(-1)!;
    for (const soldier of this.soldiers) {
      if (soldier !== last) {
        soldier.shift += dt * 1_100;
        soldier.turn = Math.sin(s * 24) * 0.13;
      } else if (s < ENDING.door) {
        soldier.up = 1;
        soldier.shift = mix(soldier.shift, 1_006 - soldier.x, 1 - Math.exp(-dt * 7));
        soldier.turn = Math.sin(s * 24) * 0.13;
      } else {
        if (!this.doorHit) {
          this.doorHit = true;
          this.shake = 14;
          this.burst({ x: 1_050, y: 230 }, 20, 500, SPARKS);
          this.shout('door', { x: 936, y: 116 });
        }
        soldier.turn = mix(soldier.turn, -1.5, 1 - Math.exp(-dt * 8));
        soldier.up = mix(soldier.up, -0.5, 1 - Math.exp(-dt * 9));
      }
    }
  }

  private recoil(index: number): void {
    const soldier = this.soldiers[index]!;
    soldier.sinceFire = 0;
    soldier.aim = this.between(-0.25, 0.5);
  }

  /** Uno malo: al techo, a la pared, a los sacos, a la taza o a un compañero. */
  private miss(dt: number): void {
    this.missLeft -= dt;
    if (this.missLeft > 0) return;
    this.missLeft = MISS_S[this.soldiers.length]! * this.between(0.5, 1.6);
    const able = this.soldiers.flatMap(({ up }, i) => (up > 0.9 && !this.dazed(i) ? [i] : []));
    if (able.length === 0) return;
    const index = able[Math.floor(this.rng.next() * able.length)]!;
    const friends = able.filter((i) => i !== index);
    const luck = this.rng.next();
    this.recoil(index);
    this.missed++;
    const from = muzzleOf(this.soldiers[index]!);
    const send = (to: Point, life: number, hits: Miss['hits']) =>
      this.misses.push({ from, to, age: 0, life, hits });
    if (friends.length > 0 && luck < 0.07) {
      const friend = friends[Math.floor(this.rng.next() * friends.length)]!;
      send(helmetOf(this.soldiers[friend]!), 0.2, friend);
    } else if (!this.mugBroken && luck < 0.11) send(MUG, 0.24, 'mug');
    else if (luck < 0.3) {
      const to = { x: this.between(30, SCENE.width - 30), y: this.between(WALL - 10, WALL + 70) };
      send(to, 0.2, 'sack');
    } else {
      const edge = this.rng.next();
      const x = this.between(edge < 0.33 ? 884 : 0, edge > 0.66 ? 200 : SCENE.width);
      send({ x, y: this.between(4, WALL - 140) }, this.between(0.18, 0.34), 'wall');
    }
  }

  private moveMisses(dt: number): void {
    for (const miss of this.misses) {
      miss.age += dt;
      if (miss.age >= miss.life) this.land(miss);
    }
    this.misses = this.misses.filter(({ age, life }) => age < life);
  }

  private land({ to, hits }: Miss): void {
    this.burst(to, hits === 'sack' ? 10 : 5, 260, hits === 'sack' ? FLOUR : SPARKS);
    if (typeof hits === 'number') {
      this.soldiers[hits]!.bumped = 0.7;
      this.shout('friend', { x: to.x, y: to.y - 80 });
    } else if (hits === 'mug') {
      this.mugBroken = true;
      this.burst(to, 16, 420, CHINA);
    } else {
      if (hits === 'sack') {
        this.sinceThud = 0;
        for (let i = 0; i < 4; i++) {
          const at = { x: to.x + this.between(-22, 22), y: to.y + this.between(-14, 10) };
          this.puffs.push({ ...at, age: this.between(-0.1, 0), size: this.between(16, 30) });
        }
      }
      this.marks.push({ ...to, size: this.between(6, 11), age: 0, on: hits });
      if (this.marks.length > MAX_MARKS) this.marks.shift();
    }
  }

  private moveEffects(dt: number): void {
    for (const stray of this.strays) {
      stray.vx *= 1 + dt * 9;
      stray.x += stray.vx * dt;
      stray.y += stray.vy * dt;
    }
    this.strays = this.strays.filter(({ x }) => x > -80 && x < SCENE.width + 80);
    for (const spark of this.sparks) {
      spark.age += dt;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      spark.vy += 900 * dt;
    }
    this.sparks = this.sparks.filter(({ age, life }) => age < life);
    for (const puff of this.puffs) {
      puff.age += dt;
      puff.y -= 42 * dt;
    }
    this.puffs = this.puffs.filter(({ age }) => age < PUFF_S);
    for (const mark of this.marks) mark.age += dt;
    this.marks = this.marks.filter(({ on, age }) => on !== 'glass' || age < 1.6);
    for (const shout of this.shouts) shout.age += dt;
    this.shouts = this.shouts.filter(({ age }) => age < SHOUT_S);
  }

  private shout(kind: Shout, { x, y }: Point): void {
    const pick = this.rng.next();
    this.shouts.push({
      kind,
      pick,
      x: clamp(x, 130, SCENE.width - 130),
      y: Math.max(40, y),
      age: 0,
    });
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
        life: 0.3 + rng.next() * 0.4,
        color: colors[i % colors.length]!,
        width: 2 + rng.next() * 4,
      });
    }
  }

  /** Lo que se ve de una nube, de 0 a 1. */
  static puffAlpha = (age: number) => clamp(1 - age / PUFF_S);

  /** Cuántos tiros han disparado en total, y cuántos han dado. */
  get tally(): { shots: number; hits: number } {
    const hits = LIVES - this.volley.lives;
    return { shots: this.missed + this.volley.returned + hits, hits };
  }
}
