import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import type { ProductId } from '../../core/recipes';
import type { Rng } from '../../core/rng';
import type { Dough } from './logic';

/** Dibujo de "¡Amasa!": una masa con cara y dos manos. Lee la lógica y la pinta: aquí no se decide nada. */

interface Look {
  color: number;
  shade: number;
  /** Medio ancho y medio alto como fracción de la zona, ya terminada. */
  width: number;
  height: number;
  /** Cuánto se acerca a un rectángulo: 2 es una elipse. */
  boxiness: number;
  /** Tamaño del pegote inicial respecto al final. */
  start: { width: number; height: number };
  /** Altura del centro de la masa, como fracción de la zona. */
  centerY: number;
  /** Cuánto baja la cara desde el centro, en medios altos: deja sitio al rótulo central. */
  faceDrop: number;
  eye: number;
  handScale: number;
}

const LOOKS: Partial<Record<ProductId, Look>> = {
  barra: {
    color: 0xf7dcc0,
    shade: 0xecb891,
    width: 0.39,
    height: 0.17,
    boxiness: 3.4,
    start: { width: 0.38, height: 1.3 },
    centerY: 0.69,
    faceDrop: 0.05,
    eye: 14,
    handScale: 1.15,
  },
  /** Enorme: casi llena la zona y las manos se quedan pequeñas. */
  tarta: {
    color: 0xe0c060,
    shade: 0xc49c34,
    width: 0.38,
    height: 0.36,
    boxiness: 2.3,
    start: { width: 0.62, height: 0.75 },
    centerY: 0.58,
    faceDrop: 0.42,
    eye: 22,
    handScale: 0.7,
  },
};

/** Productos que sabe preparar: los que tienen aspecto. */
export const PRODUCTS = Object.keys(LOOKS) as ProductId[];

type Mood = 'calm' | 'hit' | 'mocking' | 'happy' | 'flat';

const SKIN = 0xd38f6a;
const SKIN_SHADE = 0xb46a4c;
const CUFF = 0xf7dcc0;
const FLOUR = 0xf7dcc0;
const TONGUE = 0xb04a34;
const STAR = 0xe0c060;
const INK_WIDTH = 5;
const POINTS = 56;
/** Lo que dura el aplastón de cada golpe. */
const HIT_MS = 170;
const FLOUR_MS = 300;
const LUMPS = 0.2;
const HAND_HEIGHT = 112;

export class DoughView {
  /** Donde toca el bot: el centro de la masa. */
  readonly target: { x: number; y: number };
  private readonly look: Look;
  private readonly size: { a: number; b: number };
  private readonly ghost: Phaser.GameObjects.Graphics;
  private readonly body: Phaser.GameObjects.Graphics;
  private readonly arms: Phaser.GameObjects.Graphics;
  private readonly hands: Phaser.GameObjects.Graphics[];
  private readonly flour: Phaser.GameObjects.Graphics;
  private readonly stars: Phaser.GameObjects.Graphics[] = [];
  private readonly lumps: number[];
  private readonly specks: { dx: number; dy: number; r: number }[];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly area: Phaser.Geom.Rectangle,
    product: ProductId,
    private readonly rebel: boolean,
    rng: Rng,
  ) {
    this.look = LOOKS[product]!;
    this.size = { a: area.width * this.look.width, b: area.height * this.look.height };
    this.target = { x: area.centerX, y: area.y + area.height * this.look.centerY };
    const [p1, p2] = [rng.next() * 6.3, rng.next() * 6.3];
    this.lumps = Array.from({ length: POINTS }, (_, i) => {
      const t = (i / POINTS) * Math.PI * 2;
      return LUMPS * (0.6 * Math.sin(3 * t + p1) + 0.4 * Math.sin(5 * t + p2));
    });
    this.specks = Array.from({ length: 18 }, (_, i) => ({
      dx: (i % 2 ? 1 : -1) * (20 + rng.next() * 70),
      dy: -rng.next() * 55 + 10,
      r: 7 + rng.next() * 11,
    }));
    this.ghost = scene.add.graphics();
    this.body = scene.add.graphics();
    this.arms = scene.add.graphics();
    this.hands = [-1, 1].map((side) => this.makeHand(side));
    this.flour = scene.add.graphics();
    this.drawGhost();
  }

  draw(dough: Dough, timeMs: number): void {
    const hit = dough.presses > 0 ? Math.max(0, 1 - dough.idleMs / HIT_MS) : 0;
    const mood: Mood = hit > 0 ? 'hit' : dough.shrinking ? 'mocking' : 'calm';
    const tremble = dough.shrinking ? Math.sin(timeMs / 22) * 5 : 0;
    const side = dough.presses % 2 ? -1 : 1;
    const half = this.drawBody(dough.amount, mood);
    this.body
      .setPosition(this.target.x + tremble, this.target.y + half.b)
      .setScale(1 + 0.11 * hit, 1 - 0.17 * hit)
      .setRotation(side * 0.025 * hit);
    this.placeHands(half, hit, dough.presses % 2, timeMs);
    this.drawFlour(half, dough, side);
  }

  /** Remate: la masa salta contenta o se desparrama. A partir de aquí la lógica ya no avanza. */
  finish(success: boolean, amount: number): void {
    const half = this.drawBody(success ? 1 : amount, success ? 'happy' : 'flat');
    this.body
      .setPosition(this.target.x, this.target.y + half.b)
      .setScale(1)
      .setRotation(0);
    this.placeHands(half, 0, 0, 0);
    this.flour.clear();
    if (success) {
      this.ghost.setVisible(false);
      this.scene.tweens.add({
        targets: this.body,
        y: this.body.y - 34,
        scaleX: 0.93,
        scaleY: 1.07,
        duration: 170,
        ease: 'Quad.easeOut',
        yoyo: true,
        repeat: 1,
      });
      this.burst(half);
    } else {
      this.scene.tweens.add({
        targets: this.body,
        scaleX: 1.15,
        scaleY: 0.55,
        duration: 320,
        ease: 'Bounce.easeOut',
      });
    }
  }

  destroy(): void {
    const objects = [this.ghost, this.body, this.flour, this.arms, ...this.hands, ...this.stars];
    for (const object of objects) {
      this.scene.tweens.killTweensOf(object);
      object.destroy();
    }
  }

  /** Contorno de la masa: `amount` va del pegote lleno de bultos a la forma final. */
  private outline(amount: number): { points: Phaser.Math.Vector2[]; a: number; b: number } {
    const { start, boxiness } = this.look;
    const a = this.size.a * (start.width + (1 - start.width) * amount);
    const b = this.size.b * (start.height + (1 - start.height) * amount);
    const power = 2 / (2 + (boxiness - 2) * amount);
    const curve = (v: number) => Math.sign(v) * Math.abs(v) ** power;
    const points = this.lumps.map((lump, i) => {
      const t = (i / POINTS) * Math.PI * 2;
      const bump = 1 + lump * (1 - amount);
      return new Phaser.Math.Vector2(a * curve(Math.cos(t)) * bump, b * curve(Math.sin(t)) * bump);
    });
    return { points, a, b };
  }

  /** La silueta a la que hay que llegar, a trazos. */
  private drawGhost(): void {
    const { points } = this.outline(1);
    this.ghost.lineStyle(4, FLOUR, 0.6);
    for (let i = 0; i < POINTS; i += 2) {
      const [from, to] = [points[i]!, points[(i + 1) % POINTS]!];
      this.ghost.lineBetween(
        this.target.x + from.x * 1.04,
        this.target.y + from.y * 1.07,
        this.target.x + to.x * 1.04,
        this.target.y + to.y * 1.07,
      );
    }
  }

  /** Se dibuja con el origen en la base, para que al aplastarse no despegue de la mesa. */
  private drawBody(amount: number, mood: Mood): { a: number; b: number } {
    const { points, a, b } = this.outline(amount);
    for (const point of points) point.y -= b;
    const g = this.body.clear();
    g.fillStyle(this.look.shade).fillPoints(points, true);
    const lit = points.map(
      ({ x, y }) => new Phaser.Math.Vector2(x * 0.92 - 4, y * 0.88 - b * 0.18),
    );
    g.fillStyle(this.look.color).fillPoints(lit, true);
    g.fillStyle(0xffffff, 0.35).fillEllipse(-a * 0.42, -b * 1.55, a * 0.5, b * 0.2);
    g.lineStyle(INK_WIDTH, COLORS.ink).strokePoints(points, true, true);
    this.drawFace(-b + b * this.look.faceDrop, mood);
    return { a, b };
  }

  private drawFace(y: number, mood: Mood): void {
    const g = this.body;
    const r = this.look.eye;
    const gap = r * 2.1;
    g.lineStyle(INK_WIDTH, COLORS.ink);
    for (const side of [-1, 1]) {
      const x = side * gap;
      if (mood === 'hit') {
        // Ojos apretados: > <
        g.lineBetween(x + side * r, y - r * 0.8, x - side * r * 0.7, y);
        g.lineBetween(x - side * r * 0.7, y, x + side * r, y + r * 0.8);
      } else if (mood === 'happy') {
        g.beginPath();
        g.arc(x, y + r * 0.3, r * 0.9, Math.PI, 0).strokePath();
      } else if (mood === 'flat') {
        g.lineBetween(x - r * 0.7, y - r * 0.7, x + r * 0.7, y + r * 0.7);
        g.lineBetween(x - r * 0.7, y + r * 0.7, x + r * 0.7, y - r * 0.7);
      } else {
        g.fillStyle(0xffffff).fillCircle(x, y, r).strokeCircle(x, y, r);
        // Mira a las manos; si se burla, de reojo.
        const pupilX = mood === 'mocking' ? x + r * 0.45 : x;
        const pupilY = mood === 'mocking' ? y : y - r * 0.4;
        g.fillStyle(COLORS.ink).fillCircle(pupilX, pupilY, r * 0.42);
        // Cejas: la masa rebelde frunce el ceño; la dócil pone cara de pena.
        const slant = this.rebel ? 1 : -1;
        g.lineBetween(
          x + side * r,
          y - r * (1.45 + 0.3 * slant),
          x - side * r,
          y - r * (1.45 - 0.3 * slant),
        );
      }
    }
    const mouthY = y + r * 2.1;
    if (mood === 'hit') {
      g.fillStyle(COLORS.ink).fillEllipse(0, mouthY, r * 1.7, r * 2);
      g.fillStyle(TONGUE).fillEllipse(0, mouthY + r * 0.5, r, r * 0.7);
    } else if (mood === 'happy') {
      g.fillStyle(COLORS.ink)
        .slice(0, mouthY - r * 0.6, r * 1.8, 0, Math.PI)
        .fillPath();
      g.fillStyle(TONGUE).fillEllipse(0, mouthY + r * 0.7, r * 1.5, r * 0.7);
      for (const side of [-1, 1]) {
        g.fillStyle(TONGUE, 0.45).fillEllipse(side * gap * 1.75, y + r * 1.2, r * 1.5, r * 0.8);
      }
    } else if (mood === 'calm') {
      g.beginPath();
      g.arc(0, mouthY + r * 0.6, r * 0.9, Math.PI * 1.15, Math.PI * 1.85).strokePath();
    } else {
      // Burla y derrota: lengua fuera.
      const tongue = [-r * 0.1, mouthY, r * 1.2, r * 1.3] as const;
      g.fillStyle(TONGUE).fillRoundedRect(...tongue, r * 0.55);
      g.strokeRoundedRect(...tongue, r * 0.55);
      g.lineBetween(-r * 1.4, mouthY - r * 0.2, -r * 0.4, mouthY);
      g.lineBetween(-r * 0.4, mouthY, r * 1.5, mouthY - r * 0.1);
    }
  }

  /** Una mano de panadero apuntando hacia abajo; su origen son las puntas de los dedos. */
  private makeHand(side: number): Phaser.GameObjects.Graphics {
    const g = this.scene.add.graphics().setScale(this.look.handScale);
    const part = (color: number, x: number, y: number, w: number, h: number, radius: number) => {
      g.fillStyle(color).fillRoundedRect(x, y, w, h, radius);
      g.lineStyle(INK_WIDTH, COLORS.ink).strokeRoundedRect(x, y, w, h, radius);
    };
    // El pulgar mira hacia el centro.
    part(SKIN_SHADE, side < 0 ? 20 : -44, -72, 24, 46, 12);
    for (let i = 0; i < 4; i++) part(SKIN, -34 + i * 17, -40, 17, i % 3 ? 40 : 33, 8);
    part(SKIN, -36, -82, 72, 52, 16);
    part(CUFF, -30, -HAND_HEIGHT, 60, 34, 8);
    return g;
  }

  /** Las manos esperan arriba y golpean por turnos. */
  private placeHands(
    { a, b }: { a: number; b: number },
    hit: number,
    turn: number,
    timeMs: number,
  ) {
    const highest = this.area.y + HAND_HEIGHT * this.look.handScale + 8;
    const contact = this.target.y - b * 0.3;
    const rest = Math.max(highest, this.target.y - b - 46);
    const arms = this.arms.clear();
    this.hands.forEach((hand, i) => {
      const slam = i === turn ? hit : 0;
      const bob = Math.sin(timeMs / 180 + i * 3) * 4 * (1 - slam);
      hand.setPosition(
        this.target.x + (i ? 1 : -1) * a * 0.62,
        Math.max(highest, rest + (contact - rest) * slam + bob),
      );
      // La manga llega desde el borde de arriba: así la mano no flota.
      const width = 44 * this.look.handScale;
      const top = this.area.y + 4;
      const height = hand.y - (HAND_HEIGHT - 6) * this.look.handScale - top;
      arms.fillStyle(CUFF).fillRect(hand.x - width / 2, top, width, height);
      arms.lineStyle(INK_WIDTH, COLORS.ink).strokeRect(hand.x - width / 2, top, width, height);
    });
  }

  private drawFlour({ a, b }: { a: number; b: number }, dough: Dough, side: number): void {
    const g = this.flour.clear();
    const age = dough.idleMs / FLOUR_MS;
    if (dough.presses === 0 || age >= 1) return;
    const x = this.target.x + side * a * 0.62;
    const y = this.target.y - b * 0.6;
    const { left, right, top, bottom } = this.area;
    for (const { dx, dy, r } of this.specks) {
      const radius = r * (0.6 + age);
      g.fillStyle(FLOUR, 1 - age).fillCircle(
        Phaser.Math.Clamp(x + dx * (0.3 + age), left + radius + 4, right - radius - 4),
        Phaser.Math.Clamp(y + dy * (0.3 + age), top + radius + 4, bottom - radius - 4),
        radius,
      );
    }
  }

  /** Estrellas que saltan al terminar. */
  private burst({ a, b }: { a: number; b: number }): void {
    const { left, right, top, bottom } = this.area;
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + 0.4;
      const [x, y] = [Math.cos(angle), Math.sin(angle)];
      const star = this.scene.add
        .graphics()
        .setPosition(this.target.x + x * a * 0.8, this.target.y + y * b * 0.8);
      const points = Array.from({ length: 10 }, (_, k) => {
        const t = (k / 10) * Math.PI * 2 - Math.PI / 2;
        const radius = k % 2 ? 9 : 21;
        return new Phaser.Math.Vector2(Math.cos(t) * radius, Math.sin(t) * radius);
      });
      star.fillStyle(STAR).fillPoints(points, true);
      star.lineStyle(3, COLORS.ink).strokePoints(points, true, true);
      this.stars.push(star);
      this.scene.tweens.add({
        targets: star,
        x: Phaser.Math.Clamp(this.target.x + x * (a + 50), left + 30, right - 30),
        y: Phaser.Math.Clamp(this.target.y + y * (b + 70), top + 30, bottom - 30),
        angle: 120,
        duration: 450,
        ease: 'Cubic.easeOut',
      });
    }
  }
}
