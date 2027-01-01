import { es } from '../../i18n/es';
import { SHOUT, TEXT } from '../../ui/fonts';
import { glow, INK, lit, oval, saved, stroke, type Pen } from '../pen';
import type { Point } from '../pointerGame';
import type { HugArt } from './art';
import { type HugFilm, type HugShout, type Shot } from './film';
import { NEEDED, POINT } from './logic';
import type { LipsName } from './mouths';
import { cutMustache, paintLips, paintMustache } from './talking';

/**
 * La pintura del abrazo, a pantalla completa y con planos, como la intro del infinito. La usan el microjuego y la
 * escena de antes y después, para que no se note dónde se empieza a jugar.
 */

export const SCREEN = { width: 1280, height: 720 };
const MIDDLE = SCREEN.width / 2;
const GOLD = '#e0c060';
const CREAM = '#fff6d8';
const LIME = '#b6ff3a';
const GREEN = '120,255,60';
/** Dónde pisan, y lo que mide cada uno de cuerpo entero. */
const FLOOR = 690;
const HEIGHT = { agarra: 560, estruja: 535, suelta: 542, eloise: 540, pansin: 430, dePie: 430 };
type Figure = keyof typeof HEIGHT | 'hinchado';
const SPEAKS: Partial<Record<Shot, 'eloise' | 'pansin' | 'hamster'>> = {
  wide: 'eloise',
  pansin: 'pansin',
  eloise: 'eloise',
  grab: 'eloise',
  misfire: 'eloise',
  tooPretty: 'pansin',
  door: 'hamster',
};
const isLips = (name: Figure): name is Figure & LipsName =>
  name === 'eloise' || name === 'agarra' || name === 'suelta';
/** El indicador, alrededor de la barriga. */
const DIAL = { x: MIDDLE, y: 262, radius: 178, from: -Math.PI * 1.25, sweep: Math.PI * 1.5 };
/** El botón grande del chaleco, que salta con el primer apretón, y la tela con que se tapa su hueco. */
const BUTTON = { x: 494, y: 364, size: 84, cloth: 92 };
/** Cuándo pasa cada cosa al agarrarlo, en segundos: cae de pie, y de golpe ya lo tiene. */
export const GRAB = { turn: 0.3, lands: 0.75, pounce: 1.38, held: 1.5 };
/** En la puerta: suena la campanilla, entra el hámster y se escapa la nube. */
export const DOOR = { bell: 0.5, enters: 1.3, escapes: 2.2, ends: 3.9 };
const SHOUTS: Readonly<
  Record<HugShout, readonly [x: number, y: number, size: number, color: string, lasts: number]>
> = {
  puff1: [MIDDLE, 190, 116, '#d6f04e', 1.1],
  puff2: [MIDDLE, 190, 142, '#d6f04e', 1.1],
  puff3: [MIDDLE, 300, 190, CREAM, 2.4],
  weak: [MIDDLE, 170, 54, '#cdd8ff', 1.1],
  burst: [MIDDLE, 170, 70, '#ff9b7a', 1.1],
  clonk: [330, 560, 60, GOLD, 1.1],
  zas: [1_010, 250, 96, GOLD, 0.9],
  bell: [930, 180, 70, '#ffe9b0', 1.3],
  ay: [940, 200, 64, '#d6f04e', 1.3],
};

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const mix = (from: number, to: number, share: number) => from + (to - from) * share;
const ease = (value: number, from: number, to: number) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const noise = (i: number) => Math.sin(i * 91.7) * 0.5 + 0.5;

function canvasOf(width: number, height: number, draw: (c: Pen) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width, height });
  draw(canvas.getContext('2d')!);
  return canvas;
}
/** El primer plano sin el botón grande: se tapa con un trozo de tela de al lado, difuminado. */
const withoutButton = (close: HugArt['flojo']) =>
  canvasOf(SCREEN.width, SCREEN.height, (c) => {
    const { x, y, size, cloth } = BUTTON;
    const half = size / 2;
    c.drawImage(close, 0, 0, SCREEN.width, SCREEN.height);
    const patch = canvasOf(size, size, (p) => {
      p.drawImage(close, x - half - cloth, y - half, size, size, 0, 0, size, size);
      p.globalCompositeOperation = 'destination-in';
      const soft = p.createRadialGradient(half, half, 24, half, half, half);
      soft.addColorStop(0, '#000');
      soft.addColorStop(1, 'rgba(0,0,0,0)');
      p.fillStyle = soft;
      p.fillRect(0, 0, size, size);
    });
    c.drawImage(patch, x - half, y - half);
  });

/** Lo que hace falta saber del juego para pintar la barriga. */
export interface BellyState {
  squeeze: number;
  ready: boolean;
  held: boolean;
  busy: boolean;
  done: number;
}
export interface HugFrame {
  shot: Shot;
  /** Segundos que lleva este plano. */
  s: number;
  film: HugFilm;
  belly?: BellyState;
  /** Lo que dice alguien, y cuánto lleva leyéndose. */
  subtitle?: { text: string; s: number } | undefined;
  /** La boca de quien habla: de 0 a 1, y lo que lleva hablando. */
  mouth?: { open: number; ms: number } | null;
}

export class HugPainter {
  private c!: Pen;
  private film!: HugFilm;
  private s = 0;
  private mouth: { open: number; ms: number } = { open: 0, ms: 0 };
  /** Flojo y apretando, con el botón y sin él. */
  private readonly closeUps: readonly (readonly [HugArt['flojo'], HugArt['flojo']])[];
  private readonly blend = canvasOf(SCREEN.width, SCREEN.height, () => {});

  /** El bigote de Pansin, aparte, para que lo mueva al hablar. */
  private readonly mustaches;

  constructor(private readonly art: HugArt) {
    const { flojo, apretado } = art;
    this.mustaches = {
      pansin: cutMustache(art.pansin, 'pansin'),
      suelta: cutMustache(art.suelta, 'suelta'),
    };
    this.closeUps = [
      [flojo, apretado],
      [withoutButton(flojo), withoutButton(apretado)],
    ];
  }

  paint(c: Pen, { shot, s, film, belly, subtitle, mouth }: HugFrame): void {
    this.c = c;
    this.film = film;
    this.s = s;
    this.mouth = mouth ?? { open: 0, ms: 0 };
    this.speaking = SPEAKS[shot];
    c.fillStyle = '#120c18';
    c.fillRect(0, 0, SCREEN.width, SCREEN.height);
    saved(c, () => {
      const sway = film.shake * 0.5;
      const at = {
        x: MIDDLE + Math.sin(film.time * 91) * sway,
        y: 360 + Math.cos(film.time * 77) * sway,
      };
      this.camera(at, 1 + film.shake * 0.0012);
      this.shot(shot, belly);
    });
    this.clouds();
    this.button();
    for (const { kind, age } of film.shouts) this.shout(kind, age);
    if (subtitle) this.subtitle(subtitle.text, subtitle.s);
    if (film.flash > 0) {
      c.fillStyle = `rgba(240,255,200,${film.flash})`;
      c.fillRect(0, 0, SCREEN.width, SCREEN.height);
    }
  }

  private shot(shot: Shot, belly: BellyState | undefined): void {
    switch (shot) {
      case 'wide':
        return this.wide();
      case 'pansin':
        return this.upsideDown();
      case 'eloise':
        return this.eloise();
      case 'grab':
        return this.grab();
      case 'belly':
        return belly && this.belly(belly);
      case 'kick':
        return this.kick();
      case 'face':
        return this.face();
      case 'eyes':
        return this.eyes();
      case 'fart':
        return this.fart();
      case 'smoke':
        return this.smoke();
      case 'misfire':
        return this.embrace({ x: 648, y: 292 }, 2.1);
      case 'tooPretty':
        return this.tooPretty();
      case 'door':
        return this.door();
    }
  }

  // --- Piezas ---

  private camera(at: Point, zoom: number, turn = 0): void {
    const { c } = this;
    c.translate(MIDDLE, 360);
    c.rotate(turn);
    c.scale(zoom, zoom);
    c.translate(-at.x, -at.y);
  }

  private person(
    name: Figure,
    at: Point,
    height: number,
    turn = 0,
    squash: Point = { x: 1, y: 1 },
  ): void {
    const { c, art } = this;
    const picture = art[name];
    const width = (height * picture.width) / picture.height;
    saved(c, () => {
      c.translate(at.x, at.y);
      c.rotate(turn);
      c.scale(squash.x, squash.y);
      c.translate(-width / 2, -height);
      c.scale(height / picture.height, height / picture.height);
      this.talk(name, picture);
    });
  }

  /** Lo dibuja, y si este plano es suyo, hablando. Ya en píxeles del dibujo. */
  private talk(name: Figure, picture: HugArt['flojo']): void {
    const { c, mouth } = this;
    const { open, ms } = mouth;
    const shot = this.speaking;
    if (shot === 'pansin' && (name === 'pansin' || name === 'suelta')) {
      c.drawImage(picture, 0, 0);
      paintLips(c, picture, name === 'pansin' ? 'pansin' : 'pansinSuelta', open);
      paintMustache(c, this.mustaches[name], open, ms);
      return;
    }
    c.drawImage(picture, 0, 0);
    if (shot === 'eloise' && isLips(name)) paintLips(c, picture, name, open);
  }

  /** De quién es la frase de este plano. */
  private speaking: 'eloise' | 'pansin' | 'hamster' | undefined;

  /** La tienda de la intro, torcida y morada, con los bollos flotando. `swept`: lo que se los ha llevado el pedo. */
  private room(swept = 0, blur = 0): void {
    const { c, art, film } = this;
    saved(c, () => {
      if (blur) c.filter = `blur(${blur}px)`;
      c.drawImage(art.tienda, -180, -40, 1_680, 771);
      c.fillStyle = 'rgba(64,58,140,.42)';
      c.fillRect(-400, -300, 2_100, 1_400);
      for (let i = 0; i < 11; i++) {
        const x = 90 + i * 118 + Math.sin(film.time * 0.8 + i) * 18;
        const y = 150 + noise(i) * 330 + Math.cos(film.time * 0.9 + i * 2) * 22;
        const away = Math.atan2(y - 420, x - 560);
        const picture = [art.barra, art.magdalena, art.cafe][i % 3]!;
        saved(c, () => {
          c.translate(x + Math.cos(away) * swept * 1_500, y + Math.sin(away) * swept * 1_200);
          c.rotate(film.time * 0.35 * (i % 2 ? 1 : -1) + i + swept * 9);
          const height = (88 * picture.height) / picture.width;
          c.drawImage(picture, -44, -height / 2, 88, height);
        });
      }
    });
  }

  private glow(at: Point, radius: number, rgb: string, alpha: number): void {
    lit(this.c, () => glow(this.c, at, radius, rgb, alpha));
  }

  // --- Antes de jugar ---

  private wide(): void {
    const { c, s } = this;
    const { time } = this.film;
    const near = ease(s, 0, 4);
    saved(c, () => {
      this.camera({ x: mix(560, 600, near), y: 380 }, mix(1.04, 1.12, near), 0.02);
      this.room();
      const floating = { x: 300 + Math.sin(time) * 6, y: 215 + Math.sin(time * 1.3) * 14 };
      this.person('pansin', floating, HEIGHT.pansin, Math.PI + 0.16 + Math.sin(time) * 0.06);
      const rage = s < 3 ? Math.sin(time * 55) * 2 : 0;
      this.person('eloise', { x: 700 + rage, y: 682 }, HEIGHT.eloise, -0.03);
    });
  }

  /** Él sigue boca abajo: su primer plano, también. */
  private upsideDown(): void {
    const { c, s } = this;
    const { time } = this.film;
    saved(c, () => {
      this.camera({ x: MIDDLE, y: 372 }, 1.05 + s * 0.012, Math.sin(time * 0.8) * 0.02);
      this.room(0, 5);
      const at = { x: MIDDLE + Math.sin(time) * 8, y: -340 + Math.sin(time * 1.3) * 10 };
      this.person('pansin', at, 1_000, Math.PI + 0.05);
    });
  }

  private eloise(): void {
    const { c, s } = this;
    saved(c, () => {
      this.camera({ x: MIDDLE, y: 360 }, 1.05 + s * 0.014);
      this.room(0, 5);
      this.person('eloise', { x: 690 + Math.sin(this.film.time * 50) * 1.5, y: 1_290 }, 1_180);
    });
  }

  /** Lo pone derecho de un tirón y, entre la polvareda, ya lo tiene agarrado. */
  private grab(): void {
    const { c, s } = this;
    const turned = ease(s, GRAB.turn, GRAB.lands);
    const held = s > GRAB.held;
    const near = ease(s, GRAB.held, 4.5);
    saved(c, () => {
      this.camera({ x: mix(600, MIDDLE, near), y: mix(380, 400, near) }, mix(1.04, 1.3, near));
      this.room();
      if (held) {
        const jolt = Math.exp(-(s - GRAB.held) * 7);
        const squash = { x: 1 + jolt * 0.12, y: 1 - jolt * 0.1 };
        this.person('agarra', { x: MIDDLE, y: FLOOR }, HEIGHT.agarra, 0, squash);
      } else {
        const leap = ease(s, 1.2, GRAB.held);
        this.person('eloise', { x: mix(790, 660, leap), y: 688 }, HEIGHT.eloise, -0.1 * leap);
        const at = { x: mix(330, 470, leap), y: mix(215, FLOOR, turned) };
        const figure = turned < 1 ? 'pansin' : 'dePie';
        this.person(figure, at, HEIGHT[figure], mix(Math.PI, 0, turned));
      }
      this.dust(s - GRAB.pounce, { x: 620, y: 470 });
    });
  }

  /** La nube de dibujos animados que tapa el instante en que lo agarra. */
  private dust(s: number, { x, y }: Point): void {
    if (s < 0 || s > 0.6) return;
    const { c } = this;
    saved(c, () => {
      c.globalAlpha = 1 - s / 0.6;
      for (let i = 0; i < 9; i++) {
        const turn = i * 0.7;
        const far = (60 + s * 420) * 1.3;
        const at = {
          x: x + Math.cos(turn) * far * (0.5 + noise(i) * 0.7),
          y: y + Math.sin(turn) * far * 0.7,
        };
        const size = (80 - s * 50) * 1.3;
        oval(c, at, size + 4, size * 0.88 + 4, INK);
        oval(c, at, size, size * 0.88, '#d9cfe0');
      }
    });
  }

  // --- Donde se juega ---

  /** Los dos dibujos están calcados: se funden y se deforman como uno solo, tela y brazos a la vez. */
  private belly({ squeeze, ready, held, busy, done }: BellyState): void {
    const { c, film } = this;
    const { time } = film;
    const a = clamp(squeeze, 0, 1.05);
    const tremble = a > POINT.from ? (a - POINT.from) * 14 : 0;
    const [loose, tight] = this.closeUps[Math.min(1, done)]!;
    const q = this.blend.getContext('2d')!;
    q.globalAlpha = 1;
    q.drawImage(loose, 0, 0, SCREEN.width, SCREEN.height);
    q.globalAlpha = ease(a, 0.1, 0.75);
    q.drawImage(tight, 0, 0, SCREEN.width, SCREEN.height);
    saved(c, () => {
      c.translate(Math.sin(time * 70) * tremble, Math.cos(time * 61) * tremble);
      this.camera({ x: MIDDLE, y: 372 }, 1.1 + done * 0.07 + a * 0.07);
      // Por los brazos se estrecha y sube; por encima, la barriga se infla.
      for (let y = 0; y < SCREEN.height; y += 2) {
        const arms = Math.exp(-(((y - 500) / 120) ** 2));
        const above = Math.exp(-(((y - 215) / 150) ** 2));
        const breath = Math.sin(time * 2.3) * (1 - Math.min(1, a)) * 0.006 * above;
        const wide = 1.03 - a * 0.13 * arms + a * 0.1 * above + breath;
        const top = y - a * 22 * arms - a * 14 * above;
        const tall = Math.min(4, SCREEN.height - y);
        const left = MIDDLE - MIDDLE * wide;
        c.drawImage(
          this.blend,
          0,
          y,
          SCREEN.width,
          tall,
          left,
          top,
          SCREEN.width * wide,
          tall * 1.12,
        );
      }
      this.glow({ x: MIDDLE, y: 250 }, 480, GREEN, 0.05 + done * 0.1 + a * 0.28);
    });
    this.dial(a, ready, done);
    const words = es.estrujar;
    const idle = Math.min(film.since('weak'), film.since('burst')) > 0.6;
    if (held && ready) {
      this.say(words.release, { x: MIDDLE, y: 664 }, 78 + Math.sin(time * 30) * 5, LIME);
    } else if (held) this.say(words.squeeze, { x: MIDDLE, y: 664 }, 54);
    else if (idle && !busy && a < 0.08) {
      const text = done > 0 ? words.again : words.hold;
      this.say(text, { x: MIDDLE, y: 664 + Math.sin(time * 6) * 4 }, 54);
    }
  }

  private dial(a: number, ready: boolean, done: number): void {
    const { c } = this;
    const { x, y, from, sweep } = DIAL;
    const arc = (start: number, end: number, width: number, color: string) => {
      c.beginPath();
      c.arc(x, y, DIAL.radius - a * 14, from + sweep * start, from + sweep * end);
      c.lineWidth = width;
      c.lineCap = 'butt';
      c.strokeStyle = color;
      c.stroke();
    };
    arc(-0.014, 1.014, 38, INK);
    arc(0, 1, 26, '#4a2a20');
    arc(POINT.from, POINT.to, 26, ready ? LIME : '#5f9a2c');
    arc(0, Math.min(1, a), 13, ready ? CREAM : GOLD);
    if (ready) {
      saved(c, () => {
        c.globalAlpha = 0.5 + 0.5 * Math.sin(this.film.time * 24);
        arc(POINT.from, POINT.to, 48, 'rgba(182,255,58,.35)');
      });
    }
    for (let i = 0; i < NEEDED; i++) {
      const at = { x: x + (i - (NEEDED - 1) / 2) * 50, y: 40 };
      oval(c, at, 18, 18, INK);
      oval(c, at, 12, 12, i < done ? LIME : '#3a2620');
    }
  }

  // --- Cómo le sienta ---

  private kick(): void {
    const { c, s } = this;
    const { time } = this.film;
    const jolt = Math.exp(-s * 4);
    saved(c, () => {
      this.camera({ x: MIDDLE, y: 420 }, 1.3 - s * 0.05);
      this.room();
      const at = { x: MIDDLE + Math.sin(time * 40) * 5 * jolt, y: FLOOR };
      const squash = { x: 1 - jolt * 0.08, y: 1 + jolt * 0.07 };
      this.person('estruja', at, HEIGHT.estruja, Math.sin(time * 9) * 0.02, squash);
    });
  }

  private face(): void {
    const { c, s } = this;
    saved(c, () => {
      this.camera({ x: MIDDLE, y: 360 }, 1.08 + s * 0.03);
      this.room(0, 5);
      this.glow({ x: MIDDLE, y: 420 }, 620, GREEN, 0.3);
      const at = { x: MIDDLE + Math.sin(this.film.time * 46) * 4, y: 1_510 };
      this.person('hinchado', at, 1_400);
    });
  }

  /** Silencio. Solo sus ojos. */
  private eyes(): void {
    const { c, s, art } = this;
    const { time } = this.film;
    const near = ease(s, 0, 2.6);
    const beat = Math.max(0, Math.sin(s * (5 + near * 7))) ** 8;
    saved(c, () => {
      const at = {
        x: MIDDLE + Math.sin(time * 63) * near * 9,
        y: 350 + Math.cos(time * 71) * near * 9,
      };
      this.camera(at, mix(1.25, 1.75, near) * (1 + beat * 0.02));
      c.drawImage(art.ojos, 0, 0, SCREEN.width, SCREEN.height);
    });
    this.glow({ x: MIDDLE, y: 400 }, 700, GREEN, 0.25 * near + 0.2 * beat);
    const shade = c.createRadialGradient(MIDDLE, 360, 260, MIDDLE, 360, 800);
    shade.addColorStop(0, 'rgba(0,0,0,0)');
    shade.addColorStop(1, `rgba(0,0,0,${0.5 + near * 0.45})`);
    c.fillStyle = shade;
    c.fillRect(-60, -60, SCREEN.width + 120, SCREEN.height + 120);
  }

  private fart(): void {
    const { c, s } = this;
    const { time } = this.film;
    const calm = ease(s, 0, 2.6);
    const wild = 1 - calm;
    saved(c, () => {
      this.camera({ x: 620, y: 430 }, mix(1.6, 1, calm), Math.sin(time * 21) * 0.03 * wild);
      this.room(calm);
      this.glow({ x: 600, y: 520 }, 900, '150,255,70', 0.7 * (1 - calm * 0.6));
      const at = { x: MIDDLE + Math.sin(time * 50) * 8 * wild, y: FLOOR };
      const squash = { x: 1 + 0.1 * wild, y: 1 - 0.06 * wild };
      this.person('estruja', at, HEIGHT.estruja, Math.sin(time * 23) * 0.05 * wild, squash);
    });
    saved(c, () => {
      c.globalAlpha = 0.5 * wild;
      c.translate(600, 470);
      for (let i = 0; i < 18; i++) {
        c.rotate(Math.PI / 9);
        c.fillStyle = i % 2 ? '#eaffb0' : '#7dff3a';
        c.fill(new Path2D('M0 0 L-60 -1500 L60 -1500 Z'));
      }
    });
  }

  private smoke(): void {
    const { c, s, art } = this;
    saved(c, () => {
      this.camera({ x: MIDDLE, y: 400 }, 1.02);
      this.room(1);
      this.person('suelta', { x: MIDDLE, y: FLOOR }, HEIGHT.suelta);
    });
    saved(c, () => {
      c.globalAlpha = (1 - ease(s, 0.3, 1.7)) * 0.9;
      for (let i = 0; i < 16; i++) {
        const size = 380 + noise(i) * 300;
        const x = 60 + (i % 6) * 220 + Math.sin(this.film.time + i) * 30;
        const y = 130 + Math.floor(i / 6) * 230 - s * 60;
        c.drawImage(art.green, x - size / 2, y - size / 2, size, size);
      }
    });
  }

  // --- Después ---

  /** Siguen abrazados, y la cámara busca a quien habla. */
  private embrace(at: Point, zoom: number, blush = 0): void {
    const { c, s } = this;
    saved(c, () => {
      this.camera(at, zoom + s * 0.03);
      this.room(1, 3);
      if (blush > 0) this.glow({ x: 600, y: 380 }, 260, '255,120,150', 0.3 * blush);
      const breath = { x: 1, y: 1 + Math.sin(this.film.time * 2) * 0.004 };
      this.person('suelta', { x: MIDDLE, y: FLOOR }, HEIGHT.suelta, 0, breath);
    });
  }

  private tooPretty(): void {
    const { c, s } = this;
    const down = ease(s, 0, 0.7);
    this.embrace({ x: mix(648, 606, down), y: mix(292, 362, down) }, 2.15, down);
    for (let i = 0; i < 5; i++) {
      const t = (this.film.time * 0.35 + i / 5) % 1;
      saved(c, () => {
        c.globalAlpha = Math.sin(t * Math.PI) * ease(s, 0.5, 0.9);
        c.translate(330 + Math.sin(t * 6 + i) * 26 - i * 20, 430 - t * 260);
        const size = 0.5 + noise(i) * 0.5;
        c.scale(size, size);
        const heart = new Path2D('M0 30 C-50 -6 -30 -44 0 -18 C30 -44 50 -6 0 30 Z');
        c.fillStyle = '#ff6a7a';
        c.fill(heart);
        stroke(c, heart, 6, INK);
      });
    }
  }

  /** La campanilla, el hámster con su pecera y, por abajo, la nube que se escapa. */
  private door(): void {
    const { c, s, art } = this;
    const { time } = this.film;
    const near = ease(s, DOOR.enters, DOOR.enters + 0.6);
    saved(c, () => {
      this.camera({ x: mix(620, 690, near), y: 390 }, mix(1.02, 1.1, near));
      this.room(1);
      this.person('suelta', { x: 560, y: FLOOR }, HEIGHT.suelta);
      const k = 1.25;
      const at = { x: mix(1_500, 1_090, near), y: 560 + Math.sin(time * 1.8) * 8 };
      saved(c, () => {
        c.translate(at.x - 132 * k, at.y - 108 * k);
        c.scale(k, k);
        c.drawImage(art.hamster, 0, 0);
        paintLips(c, art.hamster, 'hamster', this.mouth.open);
      });
      // La misma que llevará en la cola (`ui/infinite/fishbowl.ts`).
      const bowl = (86 / 125) * k;
      const corner = { x: at.x + 3 * k - 145 * bowl, y: at.y - 20 * k - 168 * bowl };
      c.drawImage(art.pecera, corner.x, corner.y, 290 * bowl, 339 * bowl);
    });
    const t = clamp((s - DOOR.escapes) / (DOOR.ends - DOOR.escapes));
    if (t === 0) return;
    const wave = (lag: number) => Math.sin(t * 9 - lag) * 40;
    const at = { x: mix(560, ESCAPE.x, t), y: mix(640, ESCAPE.y, t) };
    saved(c, () => {
      const shown = clamp(t * 5);
      c.globalAlpha = 0.25 * shown;
      for (let i = 1; i < 4; i++) {
        c.drawImage(art.greenCurl, at.x + i * 46, at.y + wave(i * 0.6) * 0.5, 44, 44);
      }
      c.globalAlpha = shown;
      c.drawImage(art.green, at.x - 42, at.y - 40 + wave(0) * (1 - t), 84, 80);
    });
  }

  // --- Por encima ---

  private clouds(): void {
    const { c, art } = this;
    for (const { x, y, size, turn, age, life, brown } of this.film.clouds) {
      saved(c, () => {
        c.globalAlpha = 0.92 * (1 - age / life);
        c.translate(x, y);
        c.rotate(turn + age);
        const wide = size * (1 + age * 1.4);
        c.drawImage(brown ? art.brown : art.green, -wide / 2, -wide / 2, wide, wide);
      });
    }
  }

  private button(): void {
    const { button } = this.film;
    if (!button) return;
    const { c } = this;
    saved(c, () => {
      c.translate(button.x, button.y);
      c.rotate(button.age * 20);
      oval(c, { x: 0, y: 0 }, 33, 33, INK);
      oval(c, { x: 0, y: 0 }, 27, 27, '#6b4326');
      for (const x of [-8, 8]) for (const y of [-8, 8]) oval(c, { x, y }, 4, 4, INK);
    });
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

  private shout(kind: HugShout, age: number): void {
    const { c } = this;
    const [x, y, size, color, lasts] = SHOUTS[kind];
    if (age > lasts) return;
    const { farts, weak, burst, clonk, zas, bell, ay } = es.estrujar;
    const text = {
      puff1: farts[0],
      puff2: farts[1],
      puff3: farts[2],
      weak,
      burst,
      clonk,
      zas,
      bell,
      ay,
    };
    saved(c, () => {
      c.globalAlpha = clamp((lasts - age) * 4);
      c.translate(x, y);
      const scale = 1 + 0.6 * Math.exp(-age * 14);
      c.scale(scale, scale);
      this.say(text[kind]!, { x: 0, y: 0 }, size, color);
    });
  }

  /** Como en la intro: abajo, entre comillas y en cursiva. */
  private subtitle(text: string, s: number): void {
    const { c } = this;
    c.font = `italic 35px ${TEXT.fontFamily}`;
    const lines = [''];
    for (const word of `«${text}»`.split(' ')) {
      const line = lines[lines.length - 1]!;
      const longer = line ? `${line} ${word}` : word;
      if (line && c.measureText(longer).width > 900) lines.push(word);
      else lines[lines.length - 1] = longer;
    }
    saved(c, () => {
      c.globalAlpha = clamp(s * 5);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineJoin = 'round';
      c.lineWidth = 9;
      c.strokeStyle = 'rgba(20,12,10,.9)';
      c.fillStyle = '#fff3da';
      lines.forEach((line, i) => {
        const y = 668 - (lines.length - 1 - i) * 44;
        c.strokeText(line, MIDDLE, y);
        c.fillText(line, MIDDLE, y);
      });
    });
  }
}
/** Por dónde sale la nube: ahí mismo sigue en la tienda. */
export const ESCAPE: Point = { x: 240, y: 560 };
