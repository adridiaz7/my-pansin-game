import { SHOUT } from '../../ui/fonts';
import { glow, INK, oval, saved, segment, stroke, type Pen as C } from '../pen';
import type { Point } from '../pointerGame';
import { CLOSE, distance, REACH, shownLine, type Cut, type Duel } from './logic';
import {
  clamp,
  ease,
  ENTRY,
  FALL,
  Film,
  FLASH_S,
  FLOOR,
  HAND,
  middleOf,
  mix,
  tipOf,
  type Blade,
} from './film';
import { mouthOf, PULLING_HAND, spotOf, STANCES, type Body, type Stance } from './stance';

/** La pintura del duelo, sobre un lienzo 2D: con Phaser no se puede sumar luz ni deshacer un dibujo en ceniza. */

type Picture = CanvasImageSource & { width: number; height: number };
export type DuelArt = Readonly<
  Record<Stance | 'nave' | 'cae' | 'olla' | 'mano' | 'porro', Picture>
>;

const NIGHT = '#05030a';
const RED = '#ff3b30';
const BLUE = '#3f9dff';

const sheet = (width: number, height: number): [HTMLCanvasElement, C] => {
  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width, height });
  return [canvas, canvas.getContext('2d', { willReadFrequently: true })!];
};
/** Una copia para dibujar con ella: los lienzos de leer no viven en la tarjeta gráfica. */
function settled(source: HTMLCanvasElement): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width: source.width, height: source.height });
  canvas.getContext('2d')!.drawImage(source, 0, 0);
  return canvas;
}
// --- La barra de pan hecha luz ---

/** El trozo del dibujo por encima de la mano, lo que mide de ancho y cuánto se afina. */
const LOAF = { height: 474, width: 184, middle: 92, thin: 0.6, butt: 190, fistY: 578 };

function bakeLoaf(art: DuelArt) {
  const { height, width, middle, butt } = LOAF;
  const [blade, c] = sheet(width, height);
  c.drawImage(art.mano, 0, 0);
  const pixels = c.getImageData(0, 0, width, height);
  const { data } = pixels;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (data[i + 3] === 0) continue;
      const tone = (data[i]! * 0.3 + data[i + 1]! * 0.59 + data[i + 2]! * 0.11) / 255;
      const side = Math.abs(x - middle) / 42;
      // Los cortes, en azul; el resto, blanco por dentro y azul por fuera. Al llegar a la mano, corteza.
      const light =
        tone < 0.2
          ? [30, 105, 225]
          : side < 0.5
            ? [255, 255, 255]
            : side < 0.78
              ? [165, 218, 255]
              : [63, 157, 255];
      const share = Math.min(1, (height - y) / 80) * (tone < 0.34 ? 0.8 : 1);
      for (let k = 0; k < 3; k++) data[i + k] = mix(data[i + k]!, light[k]!, share);
    }
  }
  c.putImageData(pixels, 0, 0);

  const { width: w, height: h } = art.mano;
  const [fist, f] = sheet(w, h);
  const top = height - 4;
  f.drawImage(art.mano, 0, top, w, h - top, 0, top, w, h - top);
  const [end, e] = sheet(width, butt);
  e.translate(width, butt);
  e.rotate(Math.PI);
  e.drawImage(art.mano, 0, 0, width, butt, 0, 0, width, butt);
  return { blade: settled(blade), fist: settled(fist), end: settled(end) };
}

// --- El porro hecho luz ---

/**
 * Sale del mango dibujado: se repite el trozo de papel con su doblez (`from`, `fold`), y los dobleces seguidos hacen
 * la espiral. `scale` es a lo largo y `across`, a lo ancho. `flare`: cuánto se abre en la punta.
 */
const JOINT = {
  from: 62,
  fold: 66,
  stretch: 2,
  height: 1_200,
  scale: 0.42,
  across: 0.46,
  flare: 1.14,
  strips: 40,
  ember: 92,
};

function bakeJoint({ porro }: DuelArt) {
  const { from, fold, stretch, height, ember } = JOINT;
  const { width } = porro;
  const middle = width / 2;
  const [paper, c] = sheet(width, height);
  const tall = fold * stretch;
  for (let y = height - tall; y > -tall; y -= tall) {
    c.drawImage(porro, 0, from, width, fold, 0, y, width, tall + 1);
  }
  const pixels = c.getImageData(0, 0, width, height);
  const { data } = pixels;
  for (let y = 0; y < height; y++) {
    // Luz entera; solo se apaga en el borde, donde lo agarra el guante.
    const lit = clamp((height - y) / 30);
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (data[i + 3] === 0) continue;
      const tone = (data[i]! * 0.3 + data[i + 1]! * 0.59 + data[i + 2]! * 0.11) / 255;
      const side = Math.abs(x - middle) / (middle * 0.8);
      const light =
        tone < 0.36
          ? [205, 24, 24]
          : side < 0.45
            ? [255, 255, 255]
            : side < 0.74
              ? [255, 200, 188]
              : [255, 70, 56];
      for (let k = 0; k < 3; k++) data[i + k] = mix(data[i + k]!, light[k]!, lit);
    }
  }
  c.putImageData(pixels, 0, 0);

  // La punta, de arriba abajo: ceniza, brasa y papel chamuscado, con los bordes comidos.
  const [tip, t] = sheet(width, ember);
  const burnt = t.createImageData(width, ember);
  for (let y = 0; y < ember; y++) {
    for (let x = 0; x < width; x++) {
      const side = (x - middle) / (middle * 0.86);
      const bite = (bumps(x, y, 13) - 0.5) * 16 + (bumps(x, y, 5) - 0.5) * 8;
      const depth = y - 24 * (1 - Math.sqrt(Math.max(0, 1 - side * side))) + bite;
      if (Math.abs(side) > 1 || depth < 7) continue;
      const grain = bumps(x, y, 6);
      const color =
        depth < 11
          ? [30, 19, 15]
          : depth < 30
            ? grain > 0.5
              ? [150, 142, 134]
              : [98, 92, 88]
            : depth < 54
              ? grain > 0.55
                ? [255, 226, 130]
                : [255, 128, 36]
              : depth < 64
                ? [74, 22, 16]
                : undefined;
      if (!color) continue;
      const edge = Math.abs(side) > 0.9 && depth < 54 ? [30, 19, 15] : color;
      burnt.data.set([...edge, 255], (y * width + x) * 4);
    }
  }
  t.putImageData(burnt, 0, 0);
  return { paper: settled(paper), ember: settled(tip) };
}

// --- La ceniza ---

const ASH = { width: 400, height: 439, scale: 0.66 * 0.9 * 2, x: 560, middle: 196 };
/** De un punto del dibujo de la derrota a la escena. */
const ashPoint = (x: number, y: number): Point => ({
  x: ASH.x + (x - ASH.middle) * ASH.scale,
  y: FLOOR + (y - ASH.height) * ASH.scale,
});
export const POT_AT = ashPoint(168, 42);

const scatter = (n: number) => {
  const value = Math.sin(n * 127.1 + 3.7) * 43_758.5453;
  return value - Math.floor(value);
};
/** Ruido suave, para que no arda en línea recta. */
function bumps(x: number, y: number, size: number): number {
  const [a, b] = [Math.floor(x / size), Math.floor(y / size)];
  const [u, v] = [x / size - a, y / size - b];
  const at = (i: number, j: number) => scatter(i * 57 + j * 131 + size);
  return mix(mix(at(a, b), at(a + 1, b), u), mix(at(a, b + 1), at(a + 1, b + 1), u), v);
}

class Ashes {
  private readonly canvas: HTMLCanvasElement;
  private readonly c: C;
  private readonly source: Uint8ClampedArray;
  private readonly out: ImageData;
  /** Lo lejos que está cada píxel de la mano tendida: los más lejanos arden antes. */
  private readonly turn = new Float32Array(ASH.width * ASH.height);
  private readonly pot = new Uint8Array(ASH.width * ASH.height);
  private readonly order: number[] = [];

  constructor(picture: Picture) {
    const { width, height } = ASH;
    [this.canvas, this.c] = sheet(width, height);
    this.c.drawImage(picture, 0, 0, width, height);
    this.source = this.c.getImageData(0, 0, width, height).data;
    this.out = this.c.createImageData(width, height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = y * width + x;
        const noise = (bumps(x, y, 26) - 0.5) * 80 + (bumps(x, y, 7) - 0.5) * 30;
        this.turn[i] = Math.hypot((x - 365) * 0.75, y - 60) + noise;
        if (this.source[i * 4 + 3]! <= 60) continue;
        this.order.push(i);
        const [u, v] = [x / width, y / height];
        const brim = u < 0.32 ? 0.215 : 0.195 - (u - 0.29) * 0.28;
        if (u > 0.24 && u < 0.61 && v < brim) this.pot[i] = 1;
      }
    }
    this.order.sort((a, b) => this.turn[b]! - this.turn[a]!);
  }

  /** Un trozo al azar de lo que ha ardido entre dos momentos. La olla no arde. */
  pick(from: number, to: number, roll: number): Point | undefined {
    const i = this.order[Math.floor(mix(from, to, roll) * (this.order.length - 1))];
    if (i === undefined || this.pot[i]) return undefined;
    return ashPoint(i % ASH.width, Math.floor(i / ASH.width));
  }

  draw(c: C, burnt: number, potGone: boolean, tremble: number): void {
    const { source, turn, pot, order } = this;
    const { data } = this.out;
    const front =
      burnt <= 0
        ? Infinity
        : burnt >= 1
          ? -Infinity
          : turn[order[Math.floor(order.length * burnt)]!]!;
    for (let p = 0; p < turn.length; p++) {
      const i = p * 4;
      const left = front - turn[p]!;
      if (source[i + 3] === 0 || left < 0 || (pot[p] && potGone)) {
        data[i + 3] = 0;
        continue;
      }
      const [r, g, b] = [source[i]!, source[i + 1]!, source[i + 2]!];
      // Del borde hacia dentro: incandescente, brasa, ceniza y, aún entero, él.
      if (pot[p] || left > 46) [data[i], data[i + 1], data[i + 2]] = [r, g, b];
      else if (left < 5) [data[i], data[i + 1], data[i + 2]] = [255, 190, 90];
      else if (left < 12) [data[i], data[i + 1], data[i + 2]] = [255, 92, 30];
      else {
        const grey = 60 + ((r + g + b) / 3) * 0.6;
        const share = (left - 12) / 34;
        data[i] = mix(grey, r, share);
        data[i + 1] = mix(grey * 0.97, g, share);
        data[i + 2] = mix(grey * 0.95, b, share);
      }
      data[i + 3] = source[i + 3]!;
    }
    this.c.putImageData(this.out, 0, 0);
    const at = ashPoint(0, 0);
    const [w, h] = [ASH.width * ASH.scale, ASH.height * ASH.scale];
    c.drawImage(this.canvas, at.x + tremble, at.y, w, h);
  }
}

// --- La escena ---

export interface Words {
  name: string;
  title: string;
  hint: string;
  stolen: string;
  takeBack: string;
  mash: string;
  beaten: string;
  lost: string;
  shouts: readonly string[];
}

/** El cartel con su nombre, sobre las piernas: la cara y el porro quedan libres. */
const PLAQUE = { x: 500, y: 590, width: 760, height: 92, size: 54 };

export class DuelPainter {
  private readonly loaf: ReturnType<typeof bakeLoaf>;
  private readonly weed: ReturnType<typeof bakeJoint>;
  private readonly ashes: Ashes;
  private film!: Film;
  private c!: C;

  constructor(
    private readonly art: DuelArt,
    private readonly duel: Duel,
    private readonly words: Words,
  ) {
    this.loaf = bakeLoaf(art);
    this.weed = bakeJoint(art);
    this.ashes = new Ashes(art.cae);
  }

  readonly burnPoint = (from: number, to: number, roll: number) => this.ashes.pick(from, to, roll);

  /** Pinta un fotograma. El lienzo ya viene en medidas de la escena. */
  paint(c: C, film: Film): void {
    this.c = c;
    this.film = film;
    const { time, shake, camera } = film;
    c.fillStyle = NIGHT;
    c.fillRect(0, 0, 1280, 720);
    // La cámara no enseña nunca fuera del decorado.
    const zoom = Math.max(1, camera.zoom) * (1 + shake * 0.0016);
    const x = clamp(camera.x, 640 / zoom, 1280 - 640 / zoom);
    const y = clamp(camera.y, 360 / zoom, 720 - 360 / zoom);
    saved(c, () => {
      const sway = shake * 0.7;
      c.translate(640 + Math.sin(time * 91) * sway, 360 + Math.cos(time * 77) * sway);
      c.rotate(Math.sin(time * 63) * shake * 0.0005);
      c.scale(zoom, zoom);
      c.translate(-x, -y);
      this.scene();
    });
    const { duel } = this;
    // Empieza en negro, como lo deja su llegada, y él va saliendo de las sombras.
    const black = duel.phase === 'enter' ? 1 - ease(film.phaseS, 0, ENTRY.emerge) : 0;
    if (black > 0) {
      c.fillStyle = `rgba(3,2,10,${black})`;
      c.fillRect(0, 0, 1280, 720);
    }
    this.overlay();
  }

  private lit(draw: () => void): void {
    saved(this.c, () => {
      this.c.globalCompositeOperation = 'lighter';
      draw();
    });
  }

  private scene(): void {
    const { c, film, duel, art } = this;
    const { phase } = duel;
    const s = film.phaseS;
    c.drawImage(art.nave, 0, 0, 1280, 720);
    const dark =
      phase === 'enter'
        ? mix(0.75, 0.3, ease(s, ENTRY.red - 0.1, ENTRY.red + 0.5))
        : phase === 'clash'
          ? 0.5
          : 0.3;
    c.fillStyle = `rgba(6,4,16,${dark})`;
    c.fillRect(-200, -200, 1700, 1200);
    this.lights();
    if (phase === 'won' && s > FALL.pose) this.defeat();
    else this.boss();
    for (const { age, size, x, y } of film.smoke) {
      c.globalAlpha = 0.34 * (1 - age / 1.5);
      oval(c, { x, y }, size + age * 20, size + age * 16, '#cfc8d8');
    }
    c.globalAlpha = 1;
    this.trail('blue', '70,150,255');
    if (phase === 'steal') this.lure();
    if (phase === 'steal' || phase === 'lost') this.looseLoaf();
    else this.arm();
    this.flashes();
    this.lit(() => {
      for (const { x, y, vx, vy, age, life, color, width } of film.sparks) {
        const left = 1 - age / life;
        c.globalAlpha = left;
        const tail = { x: x - vx * 0.032, y: y - vy * 0.032 };
        stroke(c, segment({ x, y }, tail), width * left, color);
      }
    });
  }

  /** La luz de los dos sables en la sala y en el suelo pulido. */
  private lights(): void {
    const { c, film } = this;
    const flicker = 0.9 + Math.sin(film.time * 31) * 0.1;
    this.lit(() => {
      for (const [blade, rgb, size, alpha] of [
        [film.red, '255,45,35', 430, 0.3],
        [film.blue, '45,125,255', 400, 0.27],
      ] as const) {
        if (blade.length < 20) continue;
        const at = middleOf(blade);
        glow(c, at, size, rgb, alpha * flicker);
        saved(c, () => {
          c.translate(at.x, 655);
          c.scale(1, 0.22);
          glow(c, { x: 0, y: 0 }, 330, rgb, 0.4);
        });
      }
    });
  }

  private boss(): void {
    const { c, film, duel } = this;
    const { body } = film;
    const { phase } = duel;
    const high = clamp((FLOOR - body.y) / 260);
    c.globalAlpha = 0.55 - 0.25 * high;
    oval(c, { x: body.x, y: FLOOR - 2 }, 170 - 50 * high, 18 - 5 * high, NIGHT);
    c.globalAlpha = 1;
    const night =
      phase === 'enter' ? mix(0.85, 0, ease(film.phaseS, ENTRY.red - 0.1, ENTRY.red + 0.5)) : 0;
    if (night > 0) c.filter = `brightness(${1 - night})`;
    for (const ghost of film.ghosts) this.figure(ghost, Film.ghostAlpha(ghost.age));
    for (const cut of duel.cuts) this.warning(cut);
    this.figure(body, 1);
    c.filter = 'none';
    if (phase === 'steal') this.pull();
    this.trail('red', '255,60,40');
    this.joint(film.red);
  }

  /** La capa ondea a tiras. */
  private figure(body: Body, alpha: number): void {
    const { c, art, film } = this;
    const { feet, scale, waves } = STANCES[body.stance];
    const picture = art[body.stance];
    const k = body.scale * scale;
    const [w, h] = [picture.width * k, picture.height * k];
    const strips = waves ? 56 : 1;
    const over = waves ? 1 : 0;
    const drag = clamp(film.drift * 0.05, -14, 14) * (body.flip ? -1 : 1);
    saved(c, () => {
      c.globalAlpha = alpha;
      c.translate(body.x, body.y);
      c.rotate(body.rotation);
      c.scale(body.flip ? -1 : 1, 1);
      c.translate(-feet[0] * k, -feet[1] * k);
      for (let i = 0; i < strips; i++) {
        const v = i / strips;
        const loose = waves && v > 0.52 && v < 0.92 ? Math.sin((Math.PI * (v - 0.52)) / 0.4) : 0;
        const dx = loose * (Math.sin(film.time * 3.1 - v * 9) * 4 - drag);
        const slice = picture.height / strips;
        c.drawImage(
          picture,
          0,
          v * picture.height,
          picture.width,
          slice + over,
          dx,
          v * h,
          w,
          h / strips + over,
        );
      }
    });
  }

  /** Por dónde va a bajar: roja, o azul si ya estás en el sitio. */
  private warning(cut: Cut): void {
    if (cut.hitMs > 0 || cut.ms < 0) return;
    const { c, film, duel } = this;
    const line = shownLine(cut);
    const near = clamp(cut.ms / cut.warnMs);
    const rgb = distance(duel.bar, line) < CLOSE ? '120,200,255' : '255,70,50';
    const at = (d: number): Point => ({
      x: line.x + Math.cos(line.angle) * d,
      y: line.y + Math.sin(line.angle) * d,
    });
    const path = segment(line, at(REACH));
    this.lit(() => {
      stroke(c, path, mix(96, 30, near), `rgba(${rgb},${0.13 + 0.2 * near})`);
      stroke(c, path, mix(3, 9, near), `rgba(${rgb},.95)`);
      c.setLineDash([2, 34]);
      c.lineDashOffset = -film.time * 260;
      stroke(c, path, 10, '#ffffff');
      c.setLineDash([]);
      const ring = new Path2D();
      const { x, y } = at(150);
      ring.arc(x, y, mix(120, 22, near), 0, Math.PI * 2);
      stroke(c, ring, 6, `rgba(${rgb},.95)`);
    });
  }

  /** Los aros con los que tira de tu barra. */
  private pull(): void {
    const { c, film, duel } = this;
    const from = spotOf(film.body, PULLING_HAND);
    const to = duel.stolen;
    this.lit(() => {
      glow(c, from, 130, '255,60,40', 0.5);
      for (let i = 0; i < 4; i++) {
        const t = (film.time * 1.3 + i / 4) % 1;
        const [x, y] = [mix(from.x, to.x, t), mix(from.y, to.y, t)];
        const ring = new Path2D();
        const angle = Math.atan2(to.y - from.y, to.x - from.x);
        ring.ellipse(x, y, 24 + t * 60, 50 + t * 60, angle, 0, Math.PI * 2);
        stroke(c, ring, 7 * (1 - t) + 0.1, `rgba(255,90,70,${0.8 * (1 - t)})`);
      }
    });
  }

  private trail(which: 'red' | 'blue', rgb: string): void {
    const { c, film } = this;
    const steps = film.trails[which];
    this.lit(() => {
      for (let i = 1; i < steps.length; i++) {
        const [a, b] = [steps[i - 1]!, steps[i]!];
        if (Math.hypot(b.far.x - a.far.x, b.far.y - a.far.y) < 5) continue;
        c.fillStyle = `rgba(${rgb},${Math.max(0, Film.trailAlpha(b.age))})`;
        c.beginPath();
        for (const { x, y } of [a.near, a.far, b.far, b.near]) c.lineTo(x, y);
        c.fill();
      }
    });
  }

  private halo(path: Path2D, color: string, layers: readonly (readonly [number, number])[]): void {
    const { c, film } = this;
    this.lit(() => {
      for (const [width, alpha] of layers) {
        c.globalAlpha = alpha + Math.sin(film.time * 61) * 0.02;
        stroke(c, path, width, color);
      }
    });
  }

  /** El papel que va de la boca a los guantes, encendido también. Sigue al mango, no a la hoja. */
  private hilt(alpha: number): void {
    const { c, film } = this;
    const { body } = film;
    const { paper } = this.weed;
    const mouth = mouthOf(body);
    const { grip, scale } = STANCES[body.stance];
    const k = body.scale * scale;
    const width = paper.width * JOINT.across;
    saved(c, () => {
      c.translate(mouth.x, mouth.y);
      c.rotate(mouth.angle + Math.PI / 2);
      for (const [from, to] of grip) {
        const [y, length] = [from * k, (to - from) * k];
        this.halo(segment({ x: 0, y }, { x: 0, y: y + length - 12 }), RED, [
          [72, 0.12 * alpha],
          [50, 0.22 * alpha],
        ]);
        const tall = length / JOINT.scale;
        c.globalAlpha = alpha;
        c.drawImage(paper, 0, paper.height - tall, paper.width, tall, -width / 2, y, width, length);
      }
    });
  }

  /** El porro entero, hecho luz: se abre hacia la punta y acaba en la brasa. */
  private joint(blade: Blade): void {
    if (blade.length < 4) return;
    const { c, film } = this;
    const { paper, ember } = this.weed;
    const { scale: k, across, strips } = JOINT;
    const length = blade.length + Math.sin(film.time * 47) * 3;
    this.hilt(clamp(length / 90));
    saved(c, () => {
      c.translate(blade.x, blade.y);
      c.rotate(blade.angle + Math.PI / 2);
      this.halo(segment({ x: 0, y: 0 }, { x: 0, y: 12 - length }), RED, [
        [84, 0.1],
        [60, 0.18],
        [44, 0.34],
      ]);
      // Se recorta por la punta, sin encogerlo: al perder, el porro se va consumiendo.
      const step = length / strips;
      for (let i = 0; i < strips; i++) {
        const width = paper.width * across * mix(1, JOINT.flare, (i + 1) / strips);
        const from = paper.height - 60 - ((i + 1) * step) / k;
        const y = -(i + 1) * step;
        c.drawImage(paper, 0, from, paper.width, step / k + 1, -width / 2, y, width, step + 1);
      }
      if (length < 30) return;
      const width = ember.width * across * JOINT.flare;
      c.drawImage(ember, -width / 2, -length - 12, width, ember.height * k);
    });
    if (length < 30) return;
    const tip = tipOf(blade);
    this.lit(() => glow(c, tip, 50 + Math.sin(film.time * 13) * 5, '255,120,30', 0.7));
  }

  /** La barra de luz: fina como un sable, y se ensancha al llegar a la mano. */
  private baguette(flip: number): void {
    const { c, film } = this;
    const { hand, time } = film;
    if (hand.length < 4) return;
    const length = hand.length + Math.sin(time * 47) * 3;
    const strips = 48;
    saved(c, () => {
      c.translate(hand.x, hand.y);
      c.rotate(hand.angle + Math.PI / 2);
      const top = -HAND.grip - length;
      this.halo(segment({ x: 0, y: -HAND.grip - 20 }, { x: 0, y: top + 12 }), BLUE, [
        [84, 0.1],
        [60, 0.18],
        [44, 0.34],
      ]);
      c.scale(flip, 1);
      for (let i = 0; i < strips; i++) {
        const v = i / strips;
        const k = HAND.scale * mix(LOAF.thin, 1, ease(v, 0.84, 1));
        c.drawImage(
          this.loaf.blade,
          0,
          v * LOAF.height,
          LOAF.width,
          LOAF.height / strips + 1,
          -LOAF.middle * k,
          top + v * length,
          LOAF.width * k,
          length / strips + 1,
        );
      }
    });
  }

  /** Cuando te la quita, sin mano. */
  private looseLoaf(): void {
    const { c, film } = this;
    const { hand } = film;
    saved(c, () => {
      c.translate(hand.x, hand.y);
      c.rotate(hand.angle + Math.PI / 2);
      c.scale(HAND.scale, HAND.scale);
      c.drawImage(this.loaf.end, -LOAF.middle, (-HAND.grip - 6) / HAND.scale);
    });
    this.baguette(1);
  }

  /** La mano dibujada, y una manga que sale de ella hasta fuera de la pantalla. */
  private arm(): void {
    const { c, film } = this;
    const { hand, handFlip: flip } = film;
    const turn = hand.angle + Math.PI / 2;
    const at = (x: number, y: number): Point => {
      const [u, v] = [(x - LOAF.middle) * HAND.scale * flip, (y - 188) * HAND.scale];
      return {
        x: hand.x + u * Math.cos(turn) - v * Math.sin(turn),
        y: hand.y + u * Math.sin(turn) + v * Math.cos(turn),
      };
    };
    const [a, b, cuff] = [at(300, 228), at(222, 340), at(262, 284)];
    const reach = Math.hypot(cuff.x - hand.x, cuff.y - hand.y);
    const [dx, dy] = [(cuff.x - hand.x) / reach, (cuff.y - hand.y) / reach];
    const end = { x: mix(560, cuff.x + dx * 300, 0.55), y: 900 };
    const bend = { x: cuff.x + dx * 150, y: cuff.y + dy * 150 };
    const cross = (a.x - b.x) * (end.y - cuff.y) - (a.y - b.y) * (end.x - cuff.x);
    const side = cross > 0 ? 1 : -1;
    const sleeve = new Path2D();
    sleeve.moveTo(a.x, a.y);
    sleeve.quadraticCurveTo(bend.x + 52 * side, bend.y - 10, end.x + 105 * side, end.y);
    sleeve.lineTo(end.x - 105 * side, end.y);
    sleeve.quadraticCurveTo(bend.x - 52 * side, bend.y + 10, b.x, b.y);
    sleeve.closePath();
    c.fillStyle = '#c9bd9b';
    c.fill(sleeve);
    stroke(c, sleeve, 6, INK);
    for (const [share, color] of [
      [-0.25, '#a3967a'],
      [0.3, '#e6dcc0'],
    ] as const) {
      const fold = new Path2D();
      fold.moveTo(mix(cuff.x, a.x, share), mix(cuff.y, a.y, share));
      fold.quadraticCurveTo(bend.x + 60 * share * side, bend.y, end.x + 110 * share * side, end.y);
      stroke(c, fold, 7, color);
    }
    this.baguette(flip);
    saved(c, () => {
      c.translate(hand.x, hand.y);
      c.rotate(turn);
      c.scale(flip * HAND.scale, HAND.scale);
      c.drawImage(this.loaf.fist, -LOAF.middle, -LOAF.fistY);
    });
  }

  private lure(): void {
    const { c, film, duel } = this;
    const { x, y } = duel.stolen;
    this.lit(() => {
      glow(c, { x, y }, 190, '255,70,50', 0.45);
      const ring = new Path2D();
      ring.arc(x, y, 122 + Math.sin(film.time * 8) * 8, 0, Math.PI * 2);
      stroke(c, ring, 7, `rgba(255,255,255,${0.6 + 0.4 * Math.sin(film.time * 12)})`);
    });
  }

  private flashes(): void {
    const { c, film } = this;
    for (const { x, y, age, size } of film.flashes) {
      const t = age / FLASH_S;
      const radius = 300 * size * (0.35 + t);
      this.lit(() => {
        glow(c, { x, y }, radius, '255,240,210', 0.95 * (1 - t));
        c.translate(x, y);
        c.rotate(0.5 + size);
        c.fillStyle = `rgba(255,255,255,${1 - t})`;
        for (let i = 0; i < 4; i++) {
          c.rotate(Math.PI / 4);
          const long = (i % 2 ? 150 : 300) * size * (0.6 + t);
          const wide = 11 * (1 - t);
          c.beginPath();
          c.moveTo(-long, 0);
          c.lineTo(0, -wide);
          c.lineTo(long, 0);
          c.lineTo(0, wide);
          c.fill();
        }
        const ring = new Path2D();
        ring.arc(0, 0, radius * 0.7, 0, Math.PI * 2);
        stroke(c, ring, 9 * (1 - t) + 0.1, `rgba(255,220,180,${0.8 * (1 - t)})`);
      });
    }
  }

  private defeat(): void {
    const { c, film, art } = this;
    const { burnt, pot, time } = film;
    c.globalAlpha = 0.55 * (1 - burnt);
    oval(c, { x: 560, y: FLOOR - 4 }, 210, 20, NIGHT);
    c.globalAlpha = 1;
    const pile = ease(burnt, 0.2, 1);
    for (const [x, rx, ry, color] of [
      [540, 190, 30, '#6d6862'],
      [520, 110, 18, '#8d8780'],
    ] as const) {
      c.beginPath();
      c.ellipse(x, FLOOR + 2, rx * pile, ry * pile, 0, Math.PI, 0);
      c.fillStyle = color;
      c.fill();
    }
    this.ashes.draw(c, burnt, pot !== undefined, burnt > 0 ? 0 : Math.sin(time * 50) * 3);
    if (pot) {
      saved(c, () => {
        c.translate(pot.x, pot.y);
        c.rotate(pot.rotation);
        c.drawImage(art.olla, -112, -67, 224, 134);
      });
    }
    for (const flake of film.flakes) {
      const { x, y, age, life, size, ember, phase } = flake;
      saved(c, () => {
        c.globalAlpha = clamp((life - age) * 2);
        if (ember && age < 0.8) {
          c.globalCompositeOperation = 'lighter';
          oval(c, { x, y }, size, size, '#e8571c');
          return;
        }
        c.translate(x, y);
        c.rotate(phase + age * 3);
        c.fillStyle = phase > 4 ? '#9a948c' : '#5f5a55';
        c.fillRect(-size, -size * 0.5, size * 2, size);
      });
    }
  }

  // --- Lo que va por encima: no le afecta la cámara ---

  /** El cartel dorado con su nombre: el mismo de los jefes de la historia (`ui/boss/CinematicView.ts`). */
  private nameplate(s: number): void {
    const { c, words } = this;
    const enter = 1 - (1 - clamp((s - ENTRY.name) / 0.45)) ** 3;
    const alpha = 1 - ease(s, ENTRY.nameOut - 0.25, ENTRY.nameOut);
    if (enter === 0 || alpha === 0) return;
    const { width, height, x, y, size } = PLAQUE;
    saved(c, () => {
      c.globalAlpha = alpha;
      c.translate(mix(-width, x, enter), y);
      c.rotate(-0.04);
      for (const [inset, color] of [
        [0, INK],
        [5, '#e0c060'],
      ] as const) {
        c.beginPath();
        const [left, top] = [inset - width / 2, inset - height / 2];
        c.roundRect(left, top, width - 2 * inset, height - 2 * inset, 13 - inset);
        c.fillStyle = color;
        c.fill();
      }
      c.font = `${size}px ${SHOUT.fontFamily}`;
      c.letterSpacing = `${size * 0.045}px`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = INK;
      c.fillText(words.name, 0, 2, width - 50);
    });
  }

  private say(text: string, x: number, y: number, size: number, color = '#fff6d8', alpha = 1) {
    const { c } = this;
    saved(c, () => {
      c.globalAlpha = alpha;
      c.font = `${size}px ${SHOUT.fontFamily}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineJoin = 'round';
      c.lineWidth = size * 0.22;
      c.strokeStyle = INK;
      c.strokeText(text, x, y);
      c.fillStyle = color;
      c.fillText(text, x, y);
    });
  }

  /** Entra de golpe y se va. `age`: segundos desde que se grita. */
  private shout(text: string, age: number, lasts: number, at: Point, size: number, color: string) {
    if (age < 0 || age > lasts) return;
    const { c } = this;
    saved(c, () => {
      c.translate(at.x, at.y);
      const scale = 1 + 0.6 * Math.exp(-age * 14);
      c.scale(scale, scale);
      this.say(text, 0, 0, size, color, clamp((lasts - age) * 4));
    });
  }

  private overlay(): void {
    const { c, film, duel, words } = this;
    const { phase, parries, push, bar } = duel;
    const { sinceHurt, sinceParry, time } = film;
    const s = film.phaseS;
    const gold = '#e0c060';
    if (phase === 'won' && s < 0.4) {
      // El último tajo, de punta a punta.
      const t = ease(s, 0, 0.12);
      const path = segment({ x: 100, y: 620 }, { x: mix(100, 1060, t), y: mix(620, 120, t) });
      this.lit(() => {
        c.globalAlpha = 1 - ease(s, 0.15, 0.4);
        stroke(c, path, 44, BLUE);
        stroke(c, path, 16, '#ffffff');
      });
    }
    if (sinceHurt < 0.3) {
      c.fillStyle = `rgba(255,59,48,${0.4 * (1 - sinceHurt / 0.3)})`;
      c.fillRect(0, 0, 1280, 720);
    }
    // Las franjas de cine, en lo que no se juega.
    const bars =
      phase === 'enter'
        ? 1 - ease(s, ENTRY.end - 0.5, ENTRY.end)
        : phase === 'clash'
          ? ease(s, 0, 0.4)
          : phase === 'won'
            ? 1 - ease(s, FALL.ash, FALL.ash + 0.5)
            : 0;
    c.fillStyle = NIGHT;
    c.fillRect(0, 0, 1280, 62 * bars);
    c.fillRect(0, 720 - 62 * bars, 1280, 62);

    if (phase === 'enter') this.nameplate(s);
    const middle = { x: 560, y: 400 };
    if (phase === 'enter') this.shout(words.title, s - ENTRY.title, 0.95, middle, 78, gold);
    if (phase === 'single' && parries < 2) this.say(words.hint, 560, 692, 32);
    if (phase === 'single' || phase === 'pairs') {
      const at = { x: clamp(bar.x, 250, 870), y: Math.max(90, bar.y - 130) };
      const word = words.shouts[parries % words.shouts.length]!;
      this.shout(word, sinceParry - 0.03, 0.5, at, 52, gold);
    }
    if (phase === 'steal') {
      this.shout(words.stolen, s, 1, { x: 560, y: 610 }, 60, '#ff9b7a');
      if (s > 1) this.say(words.takeBack, 560, 690, 36);
    }
    if (phase === 'clash') {
      this.say(words.mash, 560, 606, 62 + Math.sin(time * 20) * 5, gold);
      for (const [width, color] of [
        [600, '#8c1f2b'],
        [600 * clamp(push), BLUE],
      ] as const) {
        c.beginPath();
        c.roundRect(260, 650, Math.max(1, width), 24, 12);
        c.fillStyle = color;
        c.fill();
        c.lineWidth = 5;
        c.strokeStyle = INK;
        c.stroke();
      }
    }
    if (phase === 'won') this.shout(words.beaten, s - FALL.ash, 9, { x: 560, y: 300 }, 70, gold);
    if (phase === 'lost') {
      c.fillStyle = `rgba(10,4,18,${0.5 * ease(s, 0.3, 0.9)})`;
      c.fillRect(0, 0, 1280, 720);
      if (s > 0.5) this.say(words.lost, 560, 360, 62, '#ff9b7a');
    }
  }
}
