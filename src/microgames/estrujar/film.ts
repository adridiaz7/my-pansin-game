import { createRng, type Rng } from '../../core/rng';
import type { Point } from '../pointerGame';
import { NEEDED, type Hug, type HugShot } from './logic';

/** Lo que salta por los aires durante el abrazo: el gas, los gritos, el botón y los temblores. No decide nada. */

/** Los planos de la escena de antes y después, que no se juegan. */
export type TalkShot = 'wide' | 'pansin' | 'eloise' | 'grab' | 'misfire' | 'tooPretty' | 'door';
export type Shot = HugShot | TalkShot;

export type HugShout =
  'puff1' | 'puff2' | 'puff3' | 'weak' | 'burst' | 'clonk' | 'zas' | 'bell' | 'ay';
interface Cloud extends Point {
  vx: number;
  vy: number;
  size: number;
  turn: number;
  age: number;
  life: number;
  brown: boolean;
}
/** Donde se entrelazan las manos. */
export const HANDS: Point = { x: 640, y: 540 };

export class HugFilm {
  time = 0;
  shake = 0;
  flash = 0;
  clouds: Cloud[] = [];
  shouts: { kind: HugShout; age: number }[] = [];
  /** El botón del chaleco que ha saltado. */
  button: (Point & { vx: number; vy: number; age: number }) | undefined;
  private heard = 0;
  private shot: Shot | undefined;
  /** Los efectos no gastan el azar de las reglas. */
  private readonly rng: Rng = createRng('abrazo/efectos');

  /** Segundos desde que se gritó algo; infinito, si no. */
  since(kind: HugShout): number {
    return this.shouts.find((shout) => shout.kind === kind)?.age ?? Infinity;
  }

  shout(kind: HugShout, shake = 0): void {
    this.shouts.push({ kind, age: 0 });
    this.shake = Math.max(this.shake, shake);
  }

  advance(dtMs: number): void {
    const dt = dtMs / 1_000;
    this.time += dt;
    this.shake *= Math.exp(-dt * 5);
    this.flash = Math.max(0, this.flash - dt * 1.5);
    for (const shout of this.shouts) shout.age += dt;
    this.shouts = this.shouts.filter(({ age }) => age < 2.6);
    const drag = Math.exp(-dt * 1.9);
    for (const cloud of this.clouds) {
      cloud.age += dt;
      cloud.x += cloud.vx * dt;
      cloud.y += cloud.vy * dt;
      cloud.vx *= drag;
      cloud.vy *= drag;
    }
    this.clouds = this.clouds.filter(({ age, life }) => age < life);
    const { button } = this;
    if (!button) return;
    button.age += dt;
    button.x += button.vx * dt;
    button.y += button.vy * dt;
    button.vy += 2_200 * dt;
    if (button.y > 900) this.button = undefined;
  }

  /** Mira cómo va el juego y reacciona. */
  follow(hug: Hug, dtMs: number): void {
    const { last, done, shot, shotMs } = hug;
    if (last && last.count !== this.heard) {
      this.heard = last.count;
      if (last.kind === 'weak') this.shout('weak');
      else if (last.kind === 'burst') this.shout('burst', 16);
      else if (done < NEEDED) this.release(done);
    }
    if (shot !== this.shot) {
      this.shot = shot;
      // Lo de un plano no se ve en el siguiente.
      this.clouds = [];
      if (shot === 'kick') this.gas({ x: 430, y: 560 }, 16, 420);
      if (shot === 'face') this.shout('ay');
      if (shot === 'fart') {
        this.flash = 1;
        this.shout('puff3', 80);
      }
    }
    if (shot !== 'fart') return;
    if (shotMs < 1_900) this.shake = Math.max(this.shake, 30);
    if (this.rng.next() < dtMs / 9) {
      this.gas({ x: 640 + (this.rng.next() - 0.5) * 500, y: 430 }, 2, 900);
    }
  }

  private release(done: number): void {
    this.shout(done === 1 ? 'puff1' : 'puff2', 4 + done * 10);
    this.gas(HANDS, 14 + done * 10, 500 + done * 220);
    const first = done === 1;
    const from = first ? { x: 470, y: 364 } : { x: 640, y: 600 };
    this.button = { ...from, vx: first ? -700 : 620, vy: -900, age: 0 };
  }

  private gas(at: Point, count: number, force: number): void {
    const { rng } = this;
    for (let i = 0; i < count; i++) {
      const turn = rng.next() * Math.PI * 2;
      const speed = force * (0.3 + rng.next());
      this.clouds.push({
        ...at,
        vx: Math.cos(turn) * speed,
        vy: Math.sin(turn) * speed - force * 0.3,
        size: 100 + rng.next() * 180,
        turn,
        age: 0,
        life: 0.8 + rng.next(),
        brown: rng.next() < 0.15,
      });
    }
  }
}
