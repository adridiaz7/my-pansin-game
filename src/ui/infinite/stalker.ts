import { createRng, type Rng } from '../../core/rng';
import type { Point } from '../coords';

/**
 * El jefe espacial acechando: con los tres desatascadores se encienden los avisos y su sombra ronda la cola hasta que
 * salta. Solo decide dónde está y qué se ve; el dibujo está en `StalkView.ts`. No cambia la partida.
 */

/** El momento del aviso, en milisegundos: respira, se empañan, se enciende la brasa y baja. */
export const OMEN = { breath: 500, fog: 900, ember: 2_200, calmsDown: 2_800, roams: 3_400 };
/** La brasa, al fondo del cielo. */
export const SKY: Point = { x: 501, y: 48 };
const FORM_MS = 1_800;
const FADE_MS = 500;
/** Cuanto más cerca está de saltar, más grande y más deprisa: el alto, lo que asoma y los píxeles por segundo. */
const PACES = [
  { height: 300, top: 20, speed: 71 },
  { height: 352, top: 3, speed: 98 },
  { height: 420, top: -20, speed: 139 },
] as const;
/** Dónde se para: entre cliente y cliente. */
const STOPS = [172, 315, 495, 645, 735];
/** Detrás del primero, para saltar. */
export const PREY_X = 188;
const HUNT_SPEED = 420;
/** Hasta dónde llega su aliento, y lo que empaña: poco, para que se siga viendo el color de la cara. */
const BREATH = { reach: 98, fog: 0.5 };

export type StalkCue = 'breath' | 'ember' | 'step';
export interface StalkInput {
  /** Ya están los tres desatascadores y aún no ha llegado. */
  stalked: boolean;
  /** Lo cerca que está, de 0 a 1. */
  dread: number;
  /** Se acabó la espera: va a por el primero. */
  hunting: boolean;
}

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const towards = (from: number, to: number, rate: number, dtMs: number) =>
  from + (to - from) * (1 - Math.exp((-rate * dtMs) / 1_000));

export class Stalker {
  /** Tiempo desde el aviso; parado, sin aviso. */
  private omenMs: number | undefined;
  private formed = 0;
  private shown = 0;
  private dread = 0;
  private waitMs = 0;
  private goal = STOPS[3]!;
  private huntMs: number | undefined;
  private cues: StalkCue[] = [];
  /** Los efectos no gastan el azar de la partida. */
  private readonly rng: Rng = createRng('acecho/efectos');
  x = SKY.x;
  height: number = PACES[0].height;
  top: number = PACES[0].top;
  facing: -1 | 1 = 1;
  /** Lo que lleva andado, para el vaivén. */
  walkedMs = 0;

  /** Cuánto se ha formado la sombra alrededor de la brasa, de 0 a 1. */
  get body(): number {
    return this.formed;
  }
  /** Cuánto se ve todo: baja si se gasta un desatascador. */
  get visible(): number {
    return this.shown;
  }
  /** Lo encendida que está la brasa, de 0 a 1. */
  get ember(): number {
    return this.omenMs === undefined ? 0 : clamp((this.omenMs - OMEN.ember) / 700) * this.shown;
  }
  /** La calada de antes de saltar, de 0 a 1. */
  get drag(): number {
    return this.huntMs === undefined ? 0 : Math.sin(clamp((this.huntMs - 400) / 1_200) * Math.PI);
  }
  /** La tienda, en silencio y apagada mientras dura el aviso. */
  get hush(): number {
    const ms = this.omenMs;
    if (ms === undefined) return 0;
    return clamp(ms / 200) * clamp((OMEN.calmsDown - ms) / 400) * this.shown;
  }
  /** Ventosín está blanco del susto. */
  get scary(): boolean {
    return this.omenMs !== undefined && this.omenMs > 250 && this.shown > 0.5;
  }

  /** Lo empañada que está la pecera de quien esté ahí, de 0 a 1. */
  fogAt(x: number): number {
    const ms = this.omenMs;
    if (ms === undefined) return 0;
    const all = ms > OMEN.fog && ms < OMEN.ember + 300 ? 0.95 : 0;
    return Math.max(all, this.nearness(x) * (this.huntMs === undefined ? BREATH.fog : 0.7));
  }
  /** Lo cerca que lo tiene, de 0 a 1: es lo que tiembla. */
  nearness(x: number): number {
    return clamp(1 - Math.abs(x - this.x) / BREATH.reach) * this.formed * this.shown;
  }

  drain(): StalkCue[] {
    return this.cues.splice(0);
  }

  update(dtMs: number, { stalked, dread, hunting }: StalkInput): void {
    const on = stalked || hunting;
    this.shown = clamp(this.shown + (on ? dtMs : -dtMs) / FADE_MS);
    if (!on) {
      this.dread = 0;
      if (this.shown === 0) this.rest();
      return;
    }
    const before = this.omenMs ?? -1;
    this.omenMs = (this.omenMs ?? 0) + dtMs;
    for (const [at, cue] of [
      [OMEN.breath, 'breath'],
      [OMEN.ember, 'ember'],
    ] as const) {
      if (before < at && this.omenMs >= at) this.cues.push(cue);
    }
    if (dread > this.dread && dread < 1) this.cues.push('breath', 'step');
    this.dread = dread;
    if (this.omenMs < OMEN.roams && !hunting) return;
    this.formed = clamp(this.formed + dtMs / FORM_MS);
    const pace = PACES[Math.min(PACES.length - 1, Math.floor(dread * PACES.length))]!;
    this.height = towards(this.height, pace.height, 1.6, dtMs);
    this.top = towards(this.top, pace.top, 1.6, dtMs);
    if (hunting) this.hunt(dtMs);
    else this.roam(dtMs, pace.speed);
  }

  private hunt(dtMs: number): void {
    if (this.huntMs === undefined) this.cues.push('breath');
    this.huntMs = (this.huntMs ?? 0) + dtMs;
    this.walk(PREY_X, HUNT_SPEED, dtMs);
  }

  /** Anda, se para detrás de alguien, mira y cambia de idea. */
  private roam(dtMs: number, speed: number): void {
    if (this.waitMs > 0) {
      this.waitMs -= dtMs;
      return;
    }
    if (!this.walk(this.goal, speed * this.formed, dtMs)) return;
    this.waitMs = 700 + this.rng.next() * 900;
    const others = STOPS.filter((stop) => Math.abs(stop - this.x) > 110);
    this.goal = others[Math.floor(this.rng.next() * others.length)]!;
  }

  /** `true` si ya ha llegado. */
  private walk(to: number, speed: number, dtMs: number): boolean {
    const left = to - this.x;
    const step = Math.min(Math.abs(left), (speed * dtMs) / 1_000);
    if (step > 0) {
      this.x += Math.sign(left) * step;
      this.facing = left < 0 ? -1 : 1;
      this.walkedMs += dtMs;
    }
    return Math.abs(to - this.x) < 1;
  }

  private rest(): void {
    this.omenMs = this.huntMs = undefined;
    this.formed = this.waitMs = 0;
    this.x = SKY.x;
    this.goal = STOPS[3]!;
    this.height = PACES[0].height;
    this.top = PACES[0].top;
  }
}
