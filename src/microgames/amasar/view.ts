import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import type { ProductId } from '../../core/recipes';
import type { Rng } from '../../core/rng';
import type { Dough } from './logic';
import doughUrl from './assets/masa.webp';
import fistUrl from './assets/mano_puno.webp';

/** Dibujo de "¡Amasa!": una masa con cara y dos puños. Lee la lógica y la pinta: aquí no se decide nada. */

interface Look {
  /** Color que multiplica a la imagen de la masa; blanco la deja como es. */
  tint: number;
  /** Medio ancho y medio alto como fracción de la zona, ya terminada. */
  width: number;
  height: number;
  /** Tamaño del pegote inicial respecto al final. */
  start: { width: number; height: number };
  /** Altura del centro de la masa, como fracción de la zona. */
  centerY: number;
  /** Cuánto baja la cara desde el centro, en medios altos: deja sitio al rótulo central. */
  faceDrop: number;
  eye: number;
  /** Tamaño de los puños; 1 es el de la imagen, que no se amplía. */
  handScale: number;
}

const LOOKS: Partial<Record<ProductId, Look>> = {
  barra: {
    tint: 0xffffff,
    width: 0.39,
    height: 0.17,
    start: { width: 0.38, height: 1.3 },
    centerY: 0.69,
    faceDrop: 0.05,
    eye: 14,
    handScale: 0.9,
  },
  /** Enorme: casi llena la zona y las manos se quedan pequeñas. */
  tarta: {
    tint: 0xffdc7a,
    width: 0.38,
    height: 0.36,
    start: { width: 0.62, height: 0.75 },
    centerY: 0.58,
    faceDrop: 0.42,
    eye: 22,
    handScale: 0.68,
  },
};

/** Productos que sabe preparar: los que tienen aspecto. */
export const PRODUCTS = Object.keys(LOOKS) as ProductId[];

type Mood = 'calm' | 'hit' | 'mocking' | 'happy' | 'flat';

const DOUGH = 'amasar-masa';
const FIST = 'amasar-puno';
/** Aire alrededor del dibujo en los dos archivos, en sus píxeles (tools/comic.mjs). */
const MARGIN = 8;
/** Manga que prolonga el puño hasta arriba, en píxeles del archivo del puño. */
const SLEEVE = { join: 56, halfWidth: 82, topHalfWidth: 96, lean: 70, offsetX: -3 };
const SLEEVE_COLOR = 0xeedfc4;
const SLEEVE_SHADE = 0xcdb999;
const FLOUR = 0xf7dcc0;
const TONGUE = 0xb04a34;
const STAR = 0xe0c060;
const INK_WIDTH = 5;
/** Puntos del contorno de la masa, sacados de la propia imagen. */
const POINTS = 144;
/** Lo que dura el aplastón de cada golpe. */
const HIT_MS = 170;
const FLOUR_MS = 300;
const DASH = 16;
const GAP = 14;

export function preloadDough(scene: Phaser.Scene): void {
  scene.load.image(DOUGH, doughUrl);
  scene.load.image(FIST, fistUrl);
}

/**
 * Borde de la masa en la imagen, visto desde su centro: cada punto va de -1 a 1 en los dos ejes. Así
 * la tinta y la silueta a trazos siguen al dibujo aunque se estire o se regenere el archivo.
 */
function traceContour(scene: Phaser.Scene): Phaser.Math.Vector2[] {
  const image = scene.textures.get(DOUGH).getSourceImage() as HTMLImageElement;
  const { width, height } = image;
  const context = new OffscreenCanvas(width, height).getContext('2d', {
    willReadFrequently: true,
  })!;
  context.drawImage(image, 0, 0);
  const { data } = context.getImageData(0, 0, width, height);
  const [halfW, halfH] = [width / 2 - MARGIN, height / 2 - MARGIN];
  const opaque = (u: number, v: number) => {
    const x = Math.round(width / 2 + u * halfW);
    const y = Math.round(height / 2 + v * halfH);
    return x >= 0 && x < width && y >= 0 && y < height && data[(y * width + x) * 4 + 3]! > 127;
  };
  return Array.from({ length: POINTS }, (_, i) => {
    const t = (i / POINTS) * Math.PI * 2;
    const [cos, sin] = [Math.cos(t), Math.sin(t)];
    let r = 1.5;
    while (r > 0 && !opaque(cos * r, sin * r)) r -= 0.004;
    return new Phaser.Math.Vector2(cos * r, sin * r);
  });
}

/** Trazos del mismo largo a lo largo de todo el contorno, por muy estirado que esté. */
function strokeDashed(g: Phaser.GameObjects.Graphics, points: Phaser.Math.Vector2[]): void {
  let done = 0;
  points.forEach((from, i) => {
    const to = points[(i + 1) % points.length]!;
    const length = from.distance(to);
    for (let at = 0; at < length;) {
      const phase = (done + at) % (DASH + GAP);
      const drawing = phase < DASH;
      const step = Math.min(length - at, (drawing ? DASH : DASH + GAP) - phase + 0.01);
      if (drawing) {
        const a = from.clone().lerp(to, at / length);
        const b = from.clone().lerp(to, (at + step) / length);
        g.lineBetween(a.x, a.y, b.x, b.y);
      }
      at += step;
    }
    done += length;
  });
}

export class DoughView {
  /** Donde toca el bot: el centro de la masa. */
  readonly target: { x: number; y: number };
  private readonly look: Look;
  private readonly size: { a: number; b: number };
  private readonly ghost: Phaser.GameObjects.Graphics;
  /** La masa entera, con el origen en su base: imagen, tinta y cara se deforman a la vez. */
  private readonly body: Phaser.GameObjects.Container;
  private readonly dough: Phaser.GameObjects.Image;
  private readonly face: Phaser.GameObjects.Graphics;
  private readonly arms: Phaser.GameObjects.Graphics;
  private readonly hands: Phaser.GameObjects.Image[];
  private readonly flour: Phaser.GameObjects.Graphics;
  private readonly stars: Phaser.GameObjects.Graphics[] = [];
  private readonly contour: Phaser.Math.Vector2[];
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
    this.contour = traceContour(scene);
    this.specks = Array.from({ length: 18 }, (_, i) => ({
      dx: (i % 2 ? 1 : -1) * (20 + rng.next() * 70),
      dy: -rng.next() * 55 + 10,
      r: 7 + rng.next() * 11,
    }));
    this.ghost = scene.add.graphics();
    this.dough = scene.add.image(0, 0, DOUGH).setOrigin(0.5).setTint(this.look.tint);
    this.face = scene.add.graphics();
    this.body = scene.add.container(0, 0, [this.dough, this.face]);
    this.arms = scene.add.graphics();
    // El segundo puño es el mismo, en espejo: los pulgares miran hacia el centro.
    this.hands = [-1, 1].map((side) =>
      scene.add
        .image(0, 0, FIST)
        .setOrigin(0.5, 1)
        .setScale(this.fistScale)
        .setFlipX(side > 0),
    );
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
    // Puede llamarse dos veces: la segunda ya no encuentra las texturas.
    for (const key of [DOUGH, FIST]) {
      if (this.scene.textures.exists(key)) this.scene.textures.remove(key);
    }
  }

  /** Medidas de la masa: `amount` va del pegote a la forma final. */
  private measure(amount: number): { a: number; b: number } {
    const { start } = this.look;
    return {
      a: this.size.a * (start.width + (1 - start.width) * amount),
      b: this.size.b * (start.height + (1 - start.height) * amount),
    };
  }

  /** La silueta a la que hay que llegar, a trazos: el contorno de la masa terminada. */
  private drawGhost(): void {
    const { a, b } = this.measure(1);
    this.ghost.lineStyle(4, FLOUR, 0.75);
    const { x, y } = this.target;
    strokeDashed(
      this.ghost,
      this.contour.map((p) => new Phaser.Math.Vector2(x + p.x * a, y + p.y * b)),
    );
  }

  /** El origen está en la base, para que al aplastarse no despegue de la mesa. */
  private drawBody(amount: number, mood: Mood): { a: number; b: number } {
    const { a, b } = this.measure(amount);
    const { width, height } = this.dough.frame;
    this.dough
      .setPosition(0, -b)
      .setDisplaySize(
        (2 * a * width) / (width - 2 * MARGIN),
        (2 * b * height) / (height - 2 * MARGIN),
      );
    // La tinta se repasa aquí para que no adelgace al estirar la imagen.
    const points = this.contour.map((p) => new Phaser.Math.Vector2(p.x * a, p.y * b - b));
    this.face.clear().lineStyle(INK_WIDTH, COLORS.ink).strokePoints(points, true, true);
    // Con la masa baja, la cara sube lo justo para que la boca no se salga por abajo.
    this.drawFace(Math.min(-b + b * this.look.faceDrop, -this.look.eye * 3.8), mood);
    return { a, b };
  }

  private drawFace(y: number, mood: Mood): void {
    const g = this.face;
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

  /** Píxeles de juego por píxel del archivo del puño: se guarda al doble. */
  private get fistScale(): number {
    return this.look.handScale / 2;
  }

  /** Los puños esperan arriba y golpean por turnos. */
  private placeHands(
    { a, b }: { a: number; b: number },
    hit: number,
    turn: number,
    timeMs: number,
  ) {
    const scale = this.fistScale;
    const { top } = this.area;
    const contact = this.target.y - b * 0.3;
    const arms = this.arms.clear();
    this.hands.forEach((hand, i) => {
      const side = i ? 1 : -1;
      const height = hand.frame.height;
      // En reposo, encima de la masa; en las muy altas asoma al menos medio puño largo.
      const rest = Math.max(top + height * scale * 0.6, this.target.y - b - 30);
      const slam = i === turn ? hit : 0;
      const bob = Math.sin(timeMs / 180 + i * 3) * 4 * (1 - slam);
      hand.setPosition(this.target.x + side * a * 0.62, rest + (contact - rest) * slam + bob);
      const handTop = hand.y - height * scale;
      // Lo que pasa del borde de la zona se corta: el brazo entra desde arriba.
      const cut = Math.max(0, (top - handTop) / scale);
      hand.setCrop(0, cut, hand.frame.width, height - cut);
      this.drawSleeve(arms, hand.x, handTop, side);
    });
  }

  /** La manga sigue desde el puño de la camisa hasta el borde de arriba, abriéndose hacia fuera. */
  private drawSleeve(g: Phaser.GameObjects.Graphics, x: number, handTop: number, side: number) {
    const scale = this.fistScale;
    const top = this.area.y;
    const bottom = handTop + SLEEVE.join * scale;
    if (handTop <= top) return;
    // El espejo también voltea el pequeño descentrado de la manga en la imagen.
    const center = x - side * SLEEVE.offsetX * scale;
    const half = SLEEVE.halfWidth * scale;
    const far = center + side * SLEEVE.lean * scale * Math.min(1, (bottom - top) / 120);
    const topHalf = SLEEVE.topHalfWidth * scale;
    const corner = (cx: number, cy: number) => new Phaser.Math.Vector2(cx, cy);
    const left = [corner(center - half, bottom), corner(far - topHalf, top)];
    const right = [corner(far + topHalf, top), corner(center + half, bottom)];
    g.fillStyle(SLEEVE_COLOR).fillPoints([...left, ...right], true);
    g.fillStyle(SLEEVE_SHADE).fillPoints(
      [
        corner(center + half * 0.45, bottom),
        corner(far + topHalf * 0.45, top),
        right[0]!,
        right[1]!,
      ],
      true,
    );
    g.lineStyle(INK_WIDTH * 0.8, COLORS.ink);
    g.lineBetween(left[0]!.x, left[0]!.y, left[1]!.x, left[1]!.y);
    g.lineBetween(right[0]!.x, right[0]!.y, right[1]!.x, right[1]!.y);
    // Dos arrugas, para que no parezca una tira de papel.
    for (const up of [22, 52]) {
      const y = bottom - up;
      if (y - 8 <= top) continue;
      const middle = center + ((far - center) * up) / (bottom - top);
      g.lineStyle(3, SLEEVE_SHADE).lineBetween(middle - half * 0.7, y - 8, middle + half * 0.2, y);
    }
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
