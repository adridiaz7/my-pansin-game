import type { es } from '../../i18n/es';
import { SHOUT } from '../../ui/fonts';
import { glow, INK, lit, oval, saved, segment, stroke, type Pen } from '../pen';
import type { Point } from '../pointerGame';
import { BITES, clamp, ease, ENDING, type Film, mix, type Shout } from './film';
import { DEPTH, LIVES, SCENE, type Descent, type Laser, type Pigeon, type Shelf } from './logic';

/** La pintura de «Pansin gancho», sobre un lienzo 2D. Casi todo va en medidas del mundo, con la cámara ya puesta. */

type Picture = CanvasImageSource & { width: number; height: number };
const CLUTTER = ['tetera', 'queso', 'cactus', 'tarro', 'pan', 'cubo'] as const;
export const ART_NAMES = [
  'cuelga',
  'hinchado',
  'bocata',
  'dormida',
  'furiosa',
  'paloma1',
  'paloma2',
  ...CLUTTER,
  'vacio',
  'carga',
  'lleno',
  'gas',
  'tienda',
] as const;
export type HookArt = Readonly<Record<(typeof ART_NAMES)[number], Picture>>;
type Words = (typeof es)['gancho'];

const ENTER_SHOUT_S = 1.15;
const GOLD = '#e0c060';
const CREAM = '#fff6d8';
const PINK = '#ff9b7a';
const RED = '#ff3b30';
const MIDDLE = SCENE.width / 2;
const LEFT = -20;
const WIDE = SCENE.width + 40;
const COUNTER = DEPTH - 118;
const SHOUTS: Readonly<Record<Shout, readonly [size: number, color: string]>> = {
  bump: [50, GOLD],
  burn: [50, PINK],
  pigeon: [50, GOLD],
  bite: [48, GOLD],
  robbed: [50, PINK],
  full: [56, '#d6f04e'],
};
/** Ventosín, según el bocata: con qué cara aspira, con cuál se queda y su tamaño. */
const GENIE = {
  1: ['vacio', 'carga', 200],
  2: ['carga', 'carga', 250],
  3: ['carga', 'lleno', 300],
} as const;

export class HookPainter {
  private c!: Pen;
  private film!: Film;
  private readonly frame = new Path2D();

  constructor(
    private readonly art: HookArt,
    private readonly descent: Descent,
    private readonly words: Words,
  ) {
    this.frame.roundRect(3, 3, SCENE.width - 6, SCENE.height - 6, 18);
  }

  /** Pinta un fotograma. El lienzo ya viene en medidas de la escena. */
  paint(c: Pen, film: Film): void {
    this.c = c;
    this.film = film;
    c.clearRect(0, 0, SCENE.width, SCENE.height);
    saved(c, () => {
      c.clip(this.frame);
      saved(c, () => {
        const sway = film.shake * 0.6;
        c.translate(Math.sin(film.time * 91) * sway, Math.cos(film.time * 77) * sway);
        c.translate(0, -film.camera);
        this.world();
      });
      this.overlay();
    });
    stroke(c, this.frame, 6, INK);
  }

  private world(): void {
    const { descent } = this;
    this.wall();
    const won = descent.phase === 'won';
    for (const [i, each] of descent.obstacles.entries()) {
      if (!this.visible(each.y)) continue;
      if (each.kind === 'shelf') this.shelf(each, i);
      else if (won) continue;
      else if (each.kind === 'laser') this.laser(each);
      else this.pigeon(each);
    }
    if (this.visible(DEPTH - 200, 260)) this.owner();
    this.pansin();
    if (won) this.genie();
    this.puffs();
  }

  private visible(y: number, margin = 120): boolean {
    const { camera } = this.film;
    return y > camera - margin && y < camera + SCENE.height + margin;
  }

  private rect(color: string, x: number, y: number, width: number, height: number): void {
    this.c.fillStyle = color;
    this.c.fillRect(x, y, width, height);
  }

  private wall(): void {
    const { c, art, descent } = this;
    this.rect('#2a2140', LEFT, -60, WIDE, DEPTH + 120);
    for (let i = 0; i < 15; i++) {
      this.rect(i % 2 ? '#31274a' : '#2b2242', i * 76 - 10, -60, 74, DEPTH);
    }
    for (let y = 60; y < DEPTH - 400; y += 300) {
      this.rect('#1f1833', LEFT, y, WIDE, 26);
      this.rect('#3a2f58', LEFT, y, WIDE, 5);
    }
    // Abajo, la tienda de noche, con una luz sobre el bocata.
    const tall = (WIDE * art.tienda.height) / art.tienda.width;
    const top = DEPTH - tall + 20;
    if (this.visible(top, tall)) {
      c.drawImage(art.tienda, LEFT, top, WIDE, tall);
      const fade = c.createLinearGradient(0, top - 10, 0, top + 150);
      fade.addColorStop(0, '#2b2242');
      fade.addColorStop(1, 'rgba(43,34,66,0)');
      c.fillStyle = fade;
      c.fillRect(LEFT, top - 10, WIDE, 170);
      this.rect('rgba(16,12,52,.5)', LEFT, top, WIDE, tall);
      const { x, y } = descent.sandwich;
      lit(c, () => glow(c, { x, y: y + 20 }, 260, '255,225,120', 0.5));
    }
    this.rect('#171028', LEFT, -60, WIDE, 84);
    this.rect('#54486e', LEFT, 20, WIDE, 7);
  }

  private shelf({ y, from, to }: Shelf, index: number): void {
    const { c, art } = this;
    const planks = [
      [LEFT, from, 0],
      [to, SCENE.width - LEFT, 1],
    ] as const;
    for (const [left, right, side] of planks) {
      const room = Math.floor((right - left - 30) / 96);
      for (let i = 0; i < room; i++) {
        const thing = (i * 2 + side + index) % CLUTTER.length;
        const picture = art[CLUTTER[thing]!];
        const tall = 66 + 22 * (((index * 37 + thing * 53) % 100) / 100);
        const wide = (tall * picture.width) / picture.height;
        c.drawImage(picture, left + 22 + i * 96, y - 8 - tall, wide, tall);
      }
      const inner = left + (side ? 5 : 0);
      this.rect(INK, left, y - 13, right - left, 30);
      this.rect('#9a6a3c', inner, y - 8, right - left - 5, 20);
      this.rect('#c08a52', inner, y - 8, right - left - 5, 6);
    }
  }

  private laser(laser: Laser): void {
    const { c, film } = this;
    const { y } = laser;
    const state = this.descent.laserState(laser);
    for (const x of [4, SCENE.width - 4]) {
      oval(c, { x, y }, 27, 27, INK);
      oval(c, { x, y }, 21, 21, '#4b4f5c');
      oval(c, { x, y }, 11, 11, state === 'off' ? '#5a2020' : '#ff5a48');
    }
    const beam = segment({ x: 26, y }, { x: SCENE.width - 26, y });
    if (state === 'on') {
      lit(c, () => {
        c.globalAlpha = 0.4 + Math.sin(film.time * 50) * 0.08;
        stroke(c, beam, 26, RED);
      });
      stroke(c, beam, 9, RED);
      stroke(c, beam, 3.5, '#ffffff');
      return;
    }
    saved(c, () => {
      const warn = state === 'warn';
      c.globalAlpha = warn ? 0.5 + 0.5 * Math.sin(film.time * 40) : 0.16;
      c.setLineDash([10, 18]);
      stroke(c, beam, warn ? 4 : 3, RED);
    });
  }

  private pigeon(pigeon: Pigeon): void {
    const { c, film, art, descent } = this;
    const picture = Math.floor(film.time * 9) % 2 ? art.paloma1 : art.paloma2;
    saved(c, () => {
      c.translate(descent.pigeonX(pigeon), pigeon.y + Math.sin(film.time * 9) * 5);
      c.scale(-pigeon.direction, 1);
      c.drawImage(picture, -58, -45, 116, (116 * picture.height) / picture.width);
    });
  }

  /** De pie en `at`, centrado. */
  private stand(picture: Picture, { x, y }: Point, tall: number): void {
    const wide = (tall * picture.width) / picture.height;
    this.c.drawImage(picture, x - wide / 2, y - tall, wide, tall);
  }

  /** La dueña del bocata, dormida sobre el mostrador. Se entera cuando ya no queda. */
  private owner(): void {
    const { c, film, art, descent } = this;
    const { x } = film.owner;
    const awake = film.rising || descent.phase === 'lost';
    this.stand(awake ? art.furiosa : art.dormida, { x, y: COUNTER + 4 }, 230);
    if (!awake) this.sleepMask(x);
    this.rect(INK, LEFT, COUNTER - 4, WIDE, 140);
    this.rect('#6b4a30', LEFT, COUNTER, WIDE, 136);
    this.rect('#8a6240', LEFT, COUNTER, WIDE, 16);
    for (let i = 0; i < 8; i++) this.rect('#53371f', i * 146, COUNTER + 20, 5, 116);
    const eaten = film.bites / BITES.count;
    if (eaten >= 1) return;
    const { bocata } = art;
    const { x: center, y } = descent.sandwich;
    c.drawImage(
      bocata,
      bocata.width * eaten,
      0,
      bocata.width * (1 - eaten),
      bocata.height,
      center - 74 + 148 * eaten,
      y - 40,
      148 * (1 - eaten),
      118,
    );
  }

  private sleepMask(x: number): void {
    const { c, film } = this;
    const y = COUNTER - 146;
    stroke(c, new Path2D(`M${x - 40} ${y} Q${x + 4} ${y - 12} ${x + 44} ${y}`), 7, INK);
    for (const side of [-17, 17]) {
      oval(c, { x: x + 4 + side, y: y + 2 }, 22.5, 15.5, INK);
      oval(c, { x: x + 4 + side, y: y + 2 }, 17.5, 10.5, '#8f6bb8');
    }
    oval(c, { x: x + 4, y }, 9, 7, '#8f6bb8');
    for (let i = 0; i < 3; i++) {
      const t = (film.time * 0.45 + i / 3) % 1;
      saved(c, () => {
        c.globalAlpha = 1 - t;
        this.say('Z', { x: x + 60 + t * 44, y: y - 54 - t * 56 }, 20 + t * 22, '#d6e0ff');
      });
    }
  }

  /** Cuelga tumbado, boca abajo y con los brazos abiertos. */
  private pansin(): void {
    const { c, film, art, descent } = this;
    const { hero, time, rising, phaseS: s } = film;
    const won = descent.phase === 'won';
    const queasy = won && s > ENDING.belly;
    if (rising && hero.y < film.camera - 260) return;
    if (!rising) this.rope();
    this.winch();
    const lean = won ? 0 : clamp(descent.vx / 3_000, -0.18, 0.18);
    const kick = Math.sin(time * (descent.holding ? 9 : 4)) * 0.04;
    const shiver = queasy && !rising ? Math.sin(time * 60) * 5 : 0;
    saved(c, () => {
      c.translate(hero.x + shiver, hero.y);
      c.rotate(lean + kick + (rising ? -0.2 : Math.PI / 2));
      if (descent.hurt && !won && Math.sin(descent.sinceHit * 40) > 0) c.globalAlpha = 0.45;
      const picture = queasy ? art.hinchado : art.cuelga;
      const tall = 218;
      const wide = (tall * picture.width) / picture.height;
      c.drawImage(picture, -wide / 2, -tall / 2, wide, tall);
    });
    if (won) return;
    const drop = (time * 0.8) % 1;
    const sweat = { x: hero.x + 70, y: hero.y + 46 + drop * drop * 130 };
    oval(c, sweat, 5, 7, `rgba(160,215,255,${1 - drop})`);
  }

  private rope(): void {
    const { c, film, descent } = this;
    const { x, y } = film.hero;
    const { pulley } = descent;
    const bend = { x: mix(pulley, x, 0.5) + (pulley - x) * 0.25, y: mix(30, y, 0.5) };
    const rope = new Path2D(`M${pulley} 30 Q${bend.x} ${bend.y} ${x} ${y - 30}`);
    stroke(c, rope, 13, INK);
    stroke(c, rope, 6, '#d9c08c');
  }

  private winch(): void {
    const { pulley } = this.descent;
    this.rect(INK, pulley - 36, 18, 72, 24);
    this.rect('#8b8fa0', pulley - 31, 22, 62, 15);
    oval(this.c, { x: pulley, y: 42 }, 15.5, 15.5, INK);
    oval(this.c, { x: pulley, y: 42 }, 10.5, 10.5, '#4b4f5c');
  }

  /** Aparece Ventosín y se traga el pedo. */
  private genie(): void {
    const { c, film, art, descent } = this;
    const s = film.phaseS;
    const shown = ease(s, ENDING.inhale - 0.3, ENDING.inhale + 0.1);
    if (shown === 0) return;
    const filled = ease(s, ENDING.inhale, ENDING.full);
    const [before, after, size] = GENIE[descent.level];
    const pop = s > ENDING.full ? 1 + 0.12 * Math.exp(-(s - ENDING.full) * 5) : 1;
    const { x, y } = film.ventosin;
    lit(c, () => glow(c, { x, y: y - 150 }, 260, '200,240,70', 0.35 * filled));
    saved(c, () => {
      c.globalAlpha = shown;
      const at = { x: x + (filled < 1 ? Math.sin(film.time * 40) * 3 * filled : 0), y };
      this.stand(filled < 1 ? art[before] : art[after], at, size * mix(0.72, 1, filled) * pop);
    });
  }

  private puffs(): void {
    const { c, film, art } = this;
    for (const { kind, age, life, size, x, y } of film.puffs) {
      c.globalAlpha = 0.85 * (1 - age / life);
      if (kind === 'gas') {
        const radius = size * (1.6 + age * 2);
        c.drawImage(art.gas, x - radius, y - radius, radius * 2, radius * 2);
      } else if (kind === 'spark') oval(c, { x, y }, 6, 6, '#ffb06a');
      else oval(c, { x, y }, size, size * 0.8, '#cfc8d8');
    }
    c.globalAlpha = 1;
  }

  // --- Por encima, en medidas de la pantalla ---

  private overlay(): void {
    const { film, descent, words } = this;
    const { phase, level } = descent;
    const s = film.phaseS;
    const alarm = phase === 'lost' && descent.cause === 'alarm';
    if (alarm || (phase === 'descend' && descent.sinceHit < 0.4)) {
      const beat = 0.22 + 0.16 * Math.sin(film.time * 14);
      this.rect(`rgba(255,40,30,${beat})`, 0, 0, SCENE.width, SCENE.height);
    }
    if (phase === 'enter' || phase === 'descend') {
      this.meters();
      if (phase === 'enter' || s < 3.5) {
        this.say(words.hints[level], { x: MIDDLE, y: 478 }, 32);
      }
    }
    if (phase === 'enter') {
      this.shout(words.orders[level], s, ENTER_SHOUT_S, { x: MIDDLE, y: 236 }, 74, GOLD);
    }
    for (const { kind, age, x, y } of film.shouts) {
      const [size, color] = SHOUTS[kind];
      const text = kind === 'full' ? words.full[level] : words.shouts[kind];
      const at = { x, y: clamp(y - film.camera, 50, SCENE.height - 40) };
      this.shout(text, age, 1.05, at, size, color);
    }
    if (phase !== 'lost') return;
    // Si se acaba el tiempo, el resultado llega en ese mismo momento.
    const shown = descent.cause === 'time' ? 1 : ease(s, 0.5, 0.9);
    this.rect(`rgba(10,4,18,${0.55 * shown})`, 0, 0, SCENE.width, SCENE.height);
    if (shown > 0.3) {
      this.say(words.lost[descent.cause ?? 'alarm'], { x: MIDDLE, y: 250 }, 70, PINK);
    }
  }

  /** Las luces de la alarma y lo que falta para llegar. */
  private meters(): void {
    const { c, descent, art } = this;
    for (let i = 0; i < LIVES; i++) {
      const at = { x: 38 + i * 40, y: 38 };
      oval(c, at, 15.5, 15.5, INK);
      oval(c, at, 10.5, 10.5, i < descent.lives ? '#7ad06a' : '#ff5a48');
    }
    const done = clamp((descent.y - 120) / (descent.sandwich.y - 120));
    this.rect(INK, 1_046, 42, 12, 420);
    this.rect('#54486e', 1_049, 45, 6, 414);
    const at = { x: 1_052, y: 48 + 395 * done };
    oval(c, at, 15.5, 15.5, INK);
    oval(c, at, 10.5, 10.5, '#c9843c');
    c.drawImage(art.bocata, 1_024, 444, 56, 45);
  }

  private say(text: string, { x, y }: Point, size: number, color = CREAM): void {
    const { c } = this;
    c.font = `${size}px ${SHOUT.fontFamily}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.lineWidth = size * 0.22;
    c.strokeStyle = INK;
    c.strokeText(text, x, y);
    c.fillStyle = color;
    c.fillText(text, x, y);
  }

  /** Entra de golpe y se va. */
  private shout(text: string, age: number, lasts: number, at: Point, size: number, color: string) {
    if (age < 0 || age > lasts) return;
    const { c } = this;
    saved(c, () => {
      c.globalAlpha = clamp((lasts - age) * 4);
      c.translate(at.x, at.y);
      const scale = 1 + 0.6 * Math.exp(-age * 14);
      c.scale(scale, scale);
      this.say(text, { x: 0, y: 0 }, size, color);
    });
  }
}
