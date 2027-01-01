import type { es } from '../../i18n/es';
import { SHOUT } from '../../ui/fonts';
import { glow, INK, lit, oval, saved, segment, stroke, type Pen } from '../pen';
import type { Point } from '../pointerGame';
import {
  clamp,
  DULL,
  ease,
  ENDING,
  mix,
  OPENING,
  Film,
  type Mark,
  type Shout,
  type Soldier,
} from './film';
import { LIVES, placeOf, progressOf, SCENE, WALL, type Shot, type Volley } from './logic';

/** La pintura de «¡Devuélvelos!», sobre un lienzo 2D. */

type Picture = CanvasImageSource & { width: number; height: number };
export const ART_NAMES = ['soldado', 'nave', 'jefe', 'pan', 'taza', 'mano', 'cartel'] as const;
export type VolleyArt = Readonly<Record<(typeof ART_NAMES)[number], Picture>>;
type Words = (typeof es)['devolver'];

const GOLD = '#e0c060';
const CREAM = '#fff6d8';
const RED = { color: '#ff3b30', rgb: '255,70,50' };
const BLUE = { color: '#3f9dff', rgb: '80,160,255' };
const MIDDLE = SCENE.width / 2;
/** En el dibujo del soldado: su centro, el hombro del rodillo, su boca y lo alto del casco. */
const BODY = { x: 168, y: 200 };
const SHOULDER: Point = { x: 70, y: 138 };
const MUZZLE: Point = { x: 79, y: 6 };
const CROWN: Point = { x: 168, y: 8 };
/** El jefe, en sombra: dónde tiene los ojos en su dibujo. */
const BOSS = { scale: 1.02, feet: 606, eyes: { x: 172, y: 97, apart: 24 } };
const SHOUT_SIZE: Record<Shout, number> = { hit: 46, friend: 34, halt: 42, retreat: 74, door: 50 };

function copy(width: number, height: number, draw: (c: Pen) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width, height });
  draw(canvas.getContext('2d')!);
  return canvas;
}

/** El cuerpo y, aparte, el brazo del rodillo, que salta al disparar. Al sargento, además, le sale bigote. */
function cutOut(art: VolleyArt, sergeant: boolean) {
  const { soldado } = art;
  const arm = new Path2D('M0 0 H92 V60 L66 112 L70 158 H0 Z');
  const filter = sergeant ? 'sepia(.55) saturate(1.5) brightness(.8)' : 'none';
  const { width, height } = soldado;
  return {
    arm: copy(width, height, (c) => {
      c.filter = filter;
      c.clip(arm);
      c.drawImage(soldado, 0, 0);
    }),
    body: copy(width, height, (c) => {
      c.filter = filter;
      c.drawImage(soldado, 0, 0);
      c.filter = 'none';
      c.globalCompositeOperation = 'destination-out';
      c.fill(arm);
      c.globalCompositeOperation = 'source-over';
      if (!sergeant) return;
      stroke(c, new Path2D('M150 103 Q164 92 173 101 Q184 92 198 103'), 11, INK);
      stroke(c, new Path2D('M152 102 Q164 95 173 102 Q184 95 196 102'), 5, '#6b4526');
    }),
  };
}
/** El puño del duelo, sin la barra: lo que asoma entre los dedos hace de mango. */
const fistOf = ({ mano }: VolleyArt) =>
  copy(mano.width, mano.height, (c) => {
    const top = 500;
    const tall = mano.height - top;
    c.drawImage(mano, 0, top, mano.width, tall, 0, top, mano.width, tall);
    c.clearRect(0, 672, 146, mano.height);
  });
/** Un saco de harina tumbado, a doble tamaño: se dibuja una vez, con la tela, las costuras y el rótulo. */
const SACK = { width: 190, height: 100, detail: 2 };
function sackOf(label: string): HTMLCanvasElement {
  const { width, height, detail } = SACK;
  return copy(width * detail, height * detail, (c) => {
    c.scale(detail, detail);
    const ears =
      'M22 30 C10 20 4 26 9 36 C2 44 4 58 10 64 C4 76 12 84 24 74 Z M168 30 C180 20 186 26 181 36 C188 44 186 58 180 64 C186 76 178 84 166 74 Z';
    const body =
      'M20 32 C38 10 74 8 96 11 C124 7 156 11 170 32 C181 46 179 66 168 77 C146 93 118 89 94 91 C66 92 38 92 22 77 C11 64 11 46 20 32 Z';
    for (const [shape, fill] of [
      [ears, '#b39a6c'],
      [body, '#cdb98c'],
    ] as const) {
      const path = new Path2D(shape);
      c.fillStyle = fill;
      c.fill(path);
      stroke(c, path, 6, INK);
    }
    saved(c, () => {
      c.clip(new Path2D(body));
      // Luz desde arriba a la izquierda y sombra abajo, a manchas planas, como el resto de dibujos.
      oval(c, { x: 78, y: 26 }, 62, 15, '#e2d2aa');
      c.fillStyle = '#a98f62';
      c.fill(new Path2D('M0 74 C40 88 74 72 104 80 C140 86 166 70 190 60 V100 H0 Z'));
      c.fillStyle = '#856c46';
      c.fill(new Path2D('M0 88 C50 92 90 84 130 88 C160 88 178 78 190 72 V100 H0 Z'));
      const creases =
        'M26 42 C36 46 40 54 38 64 M164 40 C154 46 150 56 153 66 M60 82 C70 76 82 76 90 82';
      stroke(c, new Path2D(creases), 2.5, '#8d7448');
      c.fillStyle = 'rgba(90,66,34,.28)';
      // La trama de la tela: puntos en rejilla, movidos sin azar.
      for (let i = 0; i < 260; i++) {
        c.fillRect((i * 37) % width, (i * 61) % height, 1.6 + (i % 3) * 0.5, 1.2);
      }
    });
    c.setLineDash([5, 5]);
    stroke(
      c,
      new Path2D('M30 35 C26 48 26 60 31 72 M160 35 C164 48 164 60 159 72'),
      2.5,
      '#8d7448',
    );
    c.setLineDash([]);
    if (!label) return;
    c.translate(95, 52);
    c.rotate(-0.03);
    c.font = `27px ${SHOUT.fontFamily}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = 'rgba(122,46,34,.85)';
    c.fillText(label, 0, 0);
  });
}
/** Solo la forma del jefe. Se prepara una vez: desenfocar en cada fotograma es lento. */
const shadowOf = ({ jefe }: VolleyArt) =>
  copy(jefe.width + 20, jefe.height + 20, (c) => {
    c.filter = 'brightness(0) blur(2px)';
    c.drawImage(jefe, 10, 10);
  });

export class VolleyPainter {
  private c!: Pen;
  private film!: Film;
  private readonly troop: {
    private: ReturnType<typeof cutOut>;
    sergeant: ReturnType<typeof cutOut>;
  };
  private readonly fist: HTMLCanvasElement;
  private readonly shadow: HTMLCanvasElement;
  private readonly sacks: { plain: HTMLCanvasElement; label: HTMLCanvasElement };
  private readonly frame = new Path2D();

  constructor(
    private readonly art: VolleyArt,
    private readonly volley: Volley,
    private readonly words: Words,
  ) {
    this.troop = { private: cutOut(art, false), sergeant: cutOut(art, true) };
    this.fist = fistOf(art);
    this.shadow = shadowOf(art);
    this.sacks = { plain: sackOf(''), label: sackOf(words.sack) };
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
        this.scene();
      });
      this.overlay();
    });
    stroke(c, this.frame, 6, INK);
  }

  private scene(): void {
    const { c, film, art, volley } = this;
    const { phase, shots, lesson } = volley;
    c.drawImage(art.nave, -60, -104, SCENE.width + 120, 680);
    c.fillStyle = 'rgba(10,8,24,.38)';
    c.fillRect(-30, -30, SCENE.width + 60, SCENE.height + 60);
    this.burns('wall');
    saved(c, () => {
      c.beginPath();
      c.rect(-30, -50, SCENE.width + 60, WALL + 50);
      c.clip();
      film.soldiers.forEach((soldier, i) => this.soldier(soldier, i));
    });
    this.trench();
    this.burns('sack');
    for (const { x, y, age, size } of film.puffs) {
      c.globalAlpha = 0.75 * Film.puffAlpha(Math.max(0, age));
      const radius = size * (0.7 + Math.max(0, age) * 1.6);
      oval(c, { x, y }, radius, radius * 0.85, '#fbf5e6');
    }
    c.globalAlpha = 1;
    for (const { from, to, age, life } of film.misses) this.bolt(from, to, age / life, RED, 7);
    for (const stray of film.strays) this.ball(stray, 34);
    for (const shot of shots) {
      if (shot.returned) this.bolt(shot.from, shot.to, progressOf(shot), BLUE, 12);
    }
    const coming = shots.filter((shot) => !shot.returned && shot.ms >= 0 && shot !== lesson);
    for (const shot of coming) this.coming(shot);
    this.burns('glass');
    this.sparks();
    if (lesson) {
      c.fillStyle = 'rgba(8,5,18,.62)';
      c.fillRect(-30, -30, SCENE.width + 60, SCENE.height + 60);
    }
    if (phase === 'enter' || phase === 'fight') this.pan();
    if (lesson) this.lesson(lesson);
    if (film.sinceHurt < 0.35) {
      c.fillStyle = `rgba(255,59,48,${0.45 * (1 - film.sinceHurt / 0.35)})`;
      c.fillRect(-30, -30, SCENE.width + 60, SCENE.height + 60);
    }
    if (phase === 'won') this.menace();
  }

  private floorOf({ up, x }: Soldier): number {
    return WALL - 20 + (1 - up) * 290 + Math.sin(this.film.time * 5 + x) * 3;
  }

  private soldier(soldier: Soldier, index: number): void {
    const { c, film } = this;
    const { scale, turn, aim, sinceFire, sergeant } = soldier;
    const look = sergeant ? this.troop.sergeant : this.troop.private;
    const raised = aim - 0.55 * Math.exp(-sinceFire * 14);
    saved(c, () => {
      c.translate(soldier.x + soldier.shift, this.floorOf(soldier));
      c.rotate(turn);
      c.scale(scale, scale);
      c.translate(-BODY.x, -BODY.y);
      c.drawImage(look.body, 0, 0);
      saved(c, () => {
        c.translate(SHOULDER.x, SHOULDER.y);
        c.rotate(raised);
        c.translate(-SHOULDER.x, -SHOULDER.y);
        c.drawImage(look.arm, 0, 0);
        if (sinceFire < 0.06) lit(c, () => glow(c, MUZZLE, 70, '255,120,80', 0.9));
      });
      if (!film.dazed(index)) return;
      for (let i = 0; i < 3; i++) {
        const angle = film.time * 7 + i * 2.1;
        const at = { x: CROWN.x + Math.cos(angle) * 72, y: CROWN.y + Math.sin(angle) * 17 };
        this.say('★', at, 30, GOLD);
      }
    });
  }

  /** Sacos de harina amontonados, un cartel clavado y la taza de alguien encima. */
  private trench(): void {
    const { c, film, art, words } = this;
    c.fillStyle = '#1c1210';
    c.fillRect(-30, WALL + 8, SCENE.width + 60, 200);
    const thud = 3 * Math.exp(-film.sinceThud * 12) * Math.sin(film.sinceThud * 70);
    saved(c, () => {
      c.translate(104 + thud, 246);
      c.rotate(-0.05);
      const post = segment({ x: 0, y: 20 }, { x: 0, y: 150 });
      stroke(c, post, 26, INK);
      stroke(c, post, 14, '#8a5a2a');
      // Sin las cadenas, que son las del menú.
      c.drawImage(art.cartel, 0, 96, 224, 176, -84, -66, 168, 120);
      this.say(words.sign[0], { x: 0, y: -24 }, 34, GOLD);
      this.say(words.sign[1], { x: 0, y: 14 }, 34, GOLD);
    });
    for (const { x, y, turn, flip, label } of film.sacks) {
      saved(c, () => {
        c.translate(x + thud, y);
        oval(c, { x: 0, y: 30 }, 84, 16, 'rgba(10,5,4,.55)');
        c.rotate(turn);
        // Con rótulo no se le da la vuelta: se leería al revés.
        if (flip && !label) c.scale(-1, 1);
        const { width, height } = SACK;
        const sack = label ? this.sacks.label : this.sacks.plain;
        c.drawImage(sack, -width / 2, -height / 2, width, height);
      });
    }
    if (!film.mugBroken) c.drawImage(art.taza, 942, WALL - 92, 84, 69);
  }

  private burns(on: Mark['on']): void {
    const { c, film } = this;
    for (const { size, age, on: where, ...at } of film.marks) {
      if (where !== on) continue;
      saved(c, () => {
        c.globalAlpha = on === 'glass' ? clamp(1.6 - age) * 0.85 : 0.75;
        oval(c, at, size * 1.5, size * 1.3, '#1a0f0a');
        oval(c, at, size * 0.8, size * 0.7, age < 0.5 ? '#ff7a3c' : '#4a2a18');
      });
    }
  }

  private bolt(from: Point, to: Point, share: number, ink: typeof RED, width: number): void {
    const { c } = this;
    const far = Math.hypot(to.x - from.x, to.y - from.y) || 1;
    const tail = Math.min(70, far * 0.6) / far;
    const at = (t: number) => ({ x: mix(from.x, to.x, t), y: mix(from.y, to.y, t) });
    const path = segment(at(share), at(share - tail));
    lit(c, () => {
      c.globalAlpha = 0.45;
      stroke(c, path, width * 2.1, ink.color);
    });
    stroke(c, path, width, ink.color);
    stroke(c, path, width * 0.45, '#ffffff');
  }

  private ball(at: Point, radius: number): void {
    const { c } = this;
    lit(c, () => glow(c, at, radius * 2.6, RED.rgb, 0.75));
    oval(c, at, radius, radius, RED.color);
    oval(c, at, radius * 0.62, radius * 0.62, '#fff4ee');
  }

  private ring({ x, y }: Point, radius: number, width: number, color: string): void {
    const { c } = this;
    c.beginPath();
    c.arc(x, y, radius, 0, Math.PI * 2);
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke();
  }

  /** Uno de los que hay que devolver: crece, y su círculo se cierra. */
  private coming(shot: Shot): void {
    const at = placeOf(shot);
    this.ball(at, at.radius);
    const radius = at.radius + mix(78, 8, progressOf(shot));
    this.ring(at, radius, 7, CREAM);
    this.ring(at, radius, 3, RED.color);
  }

  /** Todo se para y solo se ve el tiro que hay que devolver. */
  private lesson(shot: Shot): void {
    const { film, words } = this;
    this.coming(shot);
    const at = placeOf(shot);
    const beat = Math.sin(film.clock * 7);
    this.ring(at, 92 + beat * 12, 9, GOLD);
    const x = clamp(at.x, 300, SCENE.width - 300);
    const y = at.y > 256 ? at.y - 168 : at.y + 150;
    this.say(words.lesson[0], { x, y }, 54 + beat * 2, GOLD);
    this.say(words.lesson[1], { x, y: y + 46 }, 30);
  }

  private sparks(): void {
    const { c, film } = this;
    for (const { x, y, vx, vy, age, life, color, width } of film.sparks) {
      const left = 1 - age / life;
      saved(c, () => {
        if (!DULL.includes(color)) c.globalCompositeOperation = 'lighter';
        c.globalAlpha = left;
        stroke(c, segment({ x, y }, { x: x - vx * 0.03, y: y - vy * 0.03 }), width * left, color);
      });
    }
  }

  /** La sartén, con su huevo pegado, y el brazo que la lleva. */
  private pan(): void {
    const { c, film } = this;
    const { x, y, sinceSwing: s } = film.pan;
    const hit = Math.exp(-s * 11);
    saved(c, () => {
      c.translate(x, y);
      c.rotate(-0.42 - 0.35 * hit + 0.12 * Math.exp(-s * 5) * Math.sin(s * 26));
      c.scale(1 + 0.24 * hit, 1 + 0.24 * hit);
      const handle = segment({ x: 0, y: 70 }, { x: 0, y: 226 });
      stroke(c, handle, 40, INK);
      stroke(c, handle, 27, '#a8692f');
      const neck = segment({ x: 0, y: 66 }, { x: 0, y: 104 });
      stroke(c, neck, 46, INK);
      stroke(c, neck, 32, '#4b4f5c');
      saved(c, () => {
        c.translate(-92 * 0.6, 168 - 560 * 0.6);
        c.scale(0.6, 0.6);
        this.shape(
          'M296 742 L382 640 C560 760 700 900 860 1180 L560 1260 C500 1020 420 860 296 742 Z',
          '#c9bd9b',
          9,
        );
        stroke(c, new Path2D('M400 760 C520 880 590 1000 640 1180'), 10, '#a3967a');
        c.drawImage(this.fist, 0, 0);
      });
      const center = { x: 0, y: 0 };
      oval(c, center, 94, 94, INK);
      oval(c, center, 87, 87, '#3b3e4a');
      oval(c, center, 73, 73, '#17181f');
      this.shape(
        'M-6 -50 C22 -62 50 -42 46 -16 C64 0 50 34 26 32 C14 54 -22 54 -30 34 C-56 34 -62 4 -46 -10 C-52 -36 -28 -52 -6 -50 Z',
        '#f6efe0',
        6,
      );
      const folds = 'M-34 24 C-46 20 -50 6 -40 -4 M30 24 C42 18 46 6 40 -4';
      stroke(c, new Path2D(folds), 5, '#d3bf98');
      const yolk = { x: -1, y: -6 };
      oval(c, yolk, 25, 24, INK);
      oval(c, yolk, 21, 20, '#f2a51e');
      oval(c, { x: -8, y: -14 }, 8, 6, '#ffe08a');
      c.beginPath();
      c.arc(0, 0, 80, 3.5, 4.6);
      c.lineWidth = 7;
      c.strokeStyle = '#7d8294';
      c.stroke();
    });
    const { flash } = film;
    if (!flash || flash.age >= 0.25) return;
    const t = flash.age / 0.25;
    lit(c, () => {
      glow(c, flash, 190, '170,210,255', 0.9 * (1 - t));
      c.translate(flash.x, flash.y);
      c.fillStyle = `rgba(255,255,255,${1 - t})`;
      for (let i = 0; i < 4; i++) {
        c.rotate(Math.PI / 4);
        const long = (i % 2 ? 80 : 150) * (0.6 + t);
        const thin = 9 * (1 - t);
        c.fill(new Path2D(`M${-long} 0 L0 ${-thin} L${long} 0 L0 ${thin} Z`));
      }
    });
  }

  private shape(path: string, fill: string, line: number): void {
    const { c } = this;
    const outline = new Path2D(path);
    c.fillStyle = fill;
    c.fill(outline);
    stroke(c, outline, line, INK);
  }

  /** Se va la luz y detrás está él: solo la forma, nada de su diseño. */
  private menace(): void {
    const { c, film } = this;
    const s = film.phaseS - ENDING.dark;
    if (s < 0) return;
    const flicker = s < 0.5 && Math.sin(s * 60) > 0 ? 0.35 : 0.9;
    c.fillStyle = `rgba(3,2,10,${flicker})`;
    c.fillRect(-30, -30, SCENE.width + 60, SCENE.height + 60);
    const { scale, feet, eyes } = BOSS;
    const top = feet - this.art.jefe.height * scale;
    const left = MIDDLE - (this.art.jefe.width * scale) / 2;
    const shown = ease(s, 0.35, 0.9);
    lit(c, () => glow(c, { x: MIDDLE, y: 240 }, 445, '150,18,18', 0.42 * shown));
    saved(c, () => {
      c.globalAlpha = shown;
      const { width, height } = this.shadow;
      c.drawImage(this.shadow, left - 10 * scale, top - 10 * scale, width * scale, height * scale);
    });
    lit(c, () => {
      for (const side of [-1, 1]) {
        const at = { x: left + (eyes.x + side * eyes.apart) * scale, y: top + eyes.y * scale };
        glow(c, at, 17, '255,40,24', 0.7 * shown);
      }
    });
  }

  private overlay(): void {
    const { c, film, volley, words, art } = this;
    const { phase, lives, returned, level, lesson } = volley;
    const s = film.phaseS;
    if (phase === 'enter' || phase === 'fight') {
      for (let i = 0; i < level.goal; i++) {
        const at = { x: MIDDLE + (i - (level.goal - 1) / 2) * 38, y: 28 };
        oval(c, at, 15, 15, INK);
        oval(c, at, 11, 11, i < returned ? GOLD : '#3a3550');
      }
      for (let i = 0; i < LIVES; i++) {
        c.globalAlpha = i < lives ? 1 : 0.22;
        c.drawImage(art.pan, 20 + i * 62, 14, 56, 26);
      }
      c.globalAlpha = 1;
    }
    if (phase === 'fight' && returned < 2 && !lesson && level.soldiers.length === 1) {
      this.say(words.hint, { x: MIDDLE, y: 484 }, 32);
    }
    if (phase === 'enter') {
      this.shout(
        words.order,
        s - OPENING.order,
        OPENING.orderLasts,
        { x: MIDDLE, y: 216 },
        90,
        GOLD,
      );
    }
    for (const { kind, pick, age, ...at } of film.shouts) {
      const lines = words.shouts[kind];
      const line =
        kind === 'halt'
          ? lines[level.soldiers.length - 1]!
          : lines[Math.floor(pick * lines.length)]!;
      const color = kind === 'halt' ? CREAM : kind === 'friend' ? '#ff9b7a' : GOLD;
      this.shout(line, age, 0.9, at, SHOUT_SIZE[kind], color);
    }
    if (phase === 'won' && s > ENDING.tally) {
      const { shots, hits } = film.tally;
      this.say(words.tally(shots, hits), { x: MIDDLE, y: 436 }, 50, GOLD);
    }
    if (phase !== 'lost') return;
    c.fillStyle = `rgba(10,4,18,${0.6 * ease(s, 0.2, 0.7)})`;
    c.fillRect(0, 0, SCENE.width, SCENE.height);
    if (s > 0.4) this.say(words.lost, { x: MIDDLE, y: 230 }, 78, '#ff9b7a');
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
