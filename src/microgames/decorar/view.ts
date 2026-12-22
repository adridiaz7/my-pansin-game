import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { DESIGN, type PipedProduct, type Piping, type Point } from './logic';

/** Dibujo de "¡Decora!". Lee el estado de la lógica y lo pinta: aquí no se decide nada. */

const PALETTE = {
  cream: 0xb04a34,
  creamShine: 0xd38f6a,
  guide: 0xf7dcc0,
  plate: 0xa09a92,
  paper: 0x7c9cb0,
  paperFold: 0x54707f,
  dome: 0xe0c060,
  domeShine: 0xf7dcc0,
  sponge: 0xc4924f,
  spongeTop: 0xddb66c,
  filling: 0x7a2a20,
  bag: 0xf7dcc0,
  bagShade: 0xecb891,
  metal: 0xa09a92,
  tongue: 0xb04a34,
  flame: 0xe0c060,
  flameCore: 0xf7dcc0,
  star: 0xe0c060,
};
const INK = 5;
const CREAM = 15;
/** Lo que dura el enfado tras un pegote. */
const ANNOYED_MS = 600;
/** Sin avanzar este tiempo, se le pasa la risa. */
const GIGGLE_MS = 180;
/** Sitio que ocupa la manga a la derecha y por encima de la boquilla. */
const BAG = { width: 96, height: 100 };

/** Cara de cada pastel: altura de los ojos, separación y tamaño (en diseño). */
const FACES = {
  magdalena: { y: 289, gap: 38, eye: 19 },
  tarta: { y: 300, gap: 62, eye: 24 },
} as const;
/** Donde cae la guinda, y las velas de la tarta (lejos del rótulo, que sale en el centro). */
const CHERRY = { y: 102, radius: 22 };
const CANDLES = { xs: [-275, -150, 150, 275], top: 84, bottom: 128 };

type Mood = 'calm' | 'giggle' | 'annoyed' | 'happy' | 'sad';

export class PipingView {
  private readonly pastry: Phaser.GameObjects.Graphics;
  private readonly cream: Phaser.GameObjects.Graphics;
  private readonly face: Phaser.GameObjects.Graphics;
  private readonly bag: Phaser.GameObjects.Graphics;
  private readonly extras: Phaser.GameObjects.Graphics[] = [];
  private finger: Point | undefined;
  private blobs = 0;
  private blobAtMs = -Infinity;
  private distance = 0;
  private movedAtMs = -Infinity;
  private finished = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly area: Phaser.Geom.Rectangle,
    private readonly product: PipedProduct,
  ) {
    this.pastry = scene.add.graphics();
    this.cream = scene.add.graphics();
    this.face = scene.add.graphics();
    this.bag = scene.add.graphics();
  }

  /** El dedo que decora, en coordenadas de la zona; `undefined` al soltarlo. */
  pointAt(point: Point | undefined): void {
    this.finger = point;
  }

  /** `timeMs` es tiempo de juego, para que las muecas se paren con la pausa. */
  draw(piping: Piping, timeMs: number): void {
    if (this.finished) return;
    if (piping.blobs.length > this.blobs) this.blobAtMs = timeMs;
    this.blobs = piping.blobs.length;
    if (piping.distance > this.distance) this.movedAtMs = timeMs;
    this.distance = piping.distance;

    const nozzle = this.nozzle(piping);
    this.drawPastry(piping);
    this.drawTrace(piping, piping.distance, true);
    this.drawFace(piping, this.moodOf(piping, timeMs), nozzle);
    this.drawBag(piping, nozzle, timeMs);
  }

  /** Remate: cae la guinda (y se encienden las velas) o la crema se escurre. Ya no habrá `update`. */
  finish(piping: Piping, success: boolean): void {
    this.finished = true;
    this.bag.clear();
    this.drawPastry(piping);
    this.drawTrace(piping, success ? piping.length : piping.distance, false);
    this.drawFace(piping, success ? 'happy' : 'sad', undefined);
    if (success) {
      this.dropCherry(piping);
      if (this.product === 'tarta') this.lightCandles(piping);
      this.burst(piping);
    } else {
      this.drip(piping);
    }
  }

  destroy(): void {
    for (const object of [this.pastry, this.cream, this.face, this.bag, ...this.extras]) {
      this.scene.tweens.killTweensOf(object);
      object.destroy();
    }
  }

  private moodOf(piping: Piping, timeMs: number): Mood {
    if (timeMs - this.blobAtMs < ANNOYED_MS) return 'annoyed';
    if (piping.piping && timeMs - this.movedAtMs < GIGGLE_MS) return 'giggle';
    return 'calm';
  }

  /** De diseño a pantalla. */
  private place(piping: Piping, x: number, y: number): Phaser.Math.Vector2 {
    const point = piping.toScreen({ x, y });
    return new Phaser.Math.Vector2(this.area.x + point.x, this.area.y + point.y);
  }

  private shape(
    g: Phaser.GameObjects.Graphics,
    piping: Piping,
    color: number,
    points: readonly (readonly [number, number])[],
    outline = true,
  ): void {
    const placed = points.map(([x, y]) => this.place(piping, x, y));
    g.fillStyle(color).fillPoints(placed, true);
    if (outline) g.lineStyle(INK, COLORS.ink).strokePoints(placed, true, true);
  }

  private drawPastry(piping: Piping): void {
    const g = this.pastry.clear();
    if (this.product === 'magdalena') this.drawCupcake(g, piping);
    else this.drawCake(g, piping);
  }

  private drawPlate(g: Phaser.GameObjects.Graphics, piping: Piping, width: number): void {
    this.shape(g, piping, PALETTE.plate, [
      [-width / 2, DESIGN.baseY - 12],
      [width / 2, DESIGN.baseY - 12],
      [width / 2 - 20, DESIGN.baseY + 8],
      [-width / 2 + 20, DESIGN.baseY + 8],
    ]);
  }

  private drawCupcake(g: Phaser.GameObjects.Graphics, piping: Piping): void {
    this.drawPlate(g, piping, 380);
    const [top, bottom] = [244, DESIGN.baseY - 6];
    this.shape(g, piping, PALETTE.paper, [
      [-158, top],
      [158, top],
      [118, bottom],
      [-118, bottom],
    ]);
    // Pliegues del papel, a los lados de la cara.
    g.lineStyle(4, PALETTE.paperFold);
    for (const x of [-124, -92, 92, 124]) {
      const [a, b] = [this.place(piping, x, top + 8), this.place(piping, x * 0.76, bottom - 6)];
      g.lineBetween(a.x, a.y, b.x, b.y);
    }
    // Copete: media superelipse.
    const dome = (width: number, height: number, lift: number): [number, number][] =>
      Array.from({ length: 33 }, (_, i) => {
        const t = Math.PI * (1 - i / 32);
        const curve = (v: number) => Math.sign(v) * Math.abs(v) ** 0.8;
        return [width * curve(Math.cos(t)), 250 - lift - height * curve(Math.sin(t))];
      });
    this.shape(g, piping, PALETTE.dome, dome(194, 148, 0));
    const shine = this.place(piping, -96, 140);
    g.fillStyle(PALETTE.domeShine, 0.7).fillEllipse(shine.x, shine.y, 60, 20);
  }

  private drawCake(g: Phaser.GameObjects.Graphics, piping: Piping): void {
    this.drawPlate(g, piping, 850);
    const tier = (width: number, top: number, bottom: number, color: number) => {
      const half = width / 2;
      this.shape(g, piping, color, [
        [-half, top + 14],
        [-half + 14, top],
        [half - 14, top],
        [half, top + 14],
        [half, bottom],
        [-half, bottom],
      ]);
    };
    this.drawCandles(g, piping);
    tier(790, 254, DESIGN.baseY - 8, PALETTE.sponge);
    tier(720, 116, 254, PALETTE.spongeTop);
    for (const side of [-1, 1]) {
      this.shape(
        g,
        piping,
        PALETTE.filling,
        [
          [side * 150, 310],
          [side * 390, 310],
          [side * 390, 328],
          [side * 150, 328],
        ],
        false,
      );
    }
  }

  private drawCandles(g: Phaser.GameObjects.Graphics, piping: Piping): void {
    for (const x of CANDLES.xs) {
      this.shape(g, piping, PALETTE.paper, [
        [x - 9, CANDLES.top],
        [x + 9, CANDLES.top],
        [x + 9, CANDLES.bottom],
        [x - 9, CANDLES.bottom],
      ]);
      const [a, b] = [this.place(piping, x, CANDLES.top), this.place(piping, x, CANDLES.top - 9)];
      g.lineStyle(3, COLORS.ink).lineBetween(a.x, a.y, b.x, b.y);
    }
  }

  /** La guía a trazos, los pegotes, la crema puesta y la marca de la punta. */
  private drawTrace(piping: Piping, distance: number, guide: boolean): void {
    const g = this.cream.clear();
    const { path, length } = piping;
    const done = Math.round((distance / length) * (path.length - 1));
    const points = path.map(({ x, y }) => this.place(piping, x, y));

    if (guide) {
      for (const [width, color] of [
        [13, COLORS.ink],
        [6, PALETTE.guide],
      ] as const) {
        g.lineStyle(width, color);
        for (let i = done; i + 3 < points.length; i += 6) {
          g.lineBetween(points[i]!.x, points[i]!.y, points[i + 3]!.x, points[i + 3]!.y);
        }
        const end = points.at(-1)!;
        g.fillStyle(color).fillCircle(end.x, end.y, width);
      }
    }

    for (const blob of piping.blobs) {
      // El pegote puede caer fuera del pastel, pero nunca fuera de la zona.
      const at = this.place(piping, blob.x, blob.y);
      const x = Phaser.Math.Clamp(at.x, this.area.x + 30, this.area.right - 30);
      const y = Phaser.Math.Clamp(at.y, this.area.y + 30, this.area.bottom - 30);
      const drops = [
        [0, 0, 16],
        [15, 7, 9],
        [-13, 9, 7],
        [5, -15, 6],
      ] as const;
      g.fillStyle(COLORS.ink);
      for (const [dx, dy, r] of drops) g.fillCircle(x + dx, y + dy, r + 4);
      g.fillStyle(PALETTE.cream);
      for (const [dx, dy, r] of drops) g.fillCircle(x + dx, y + dy, r);
    }

    if (done > 0) {
      const piped = points.slice(0, done + 1);
      g.fillStyle(COLORS.ink);
      for (const p of piped) g.fillCircle(p.x, p.y, CREAM + 4);
      g.fillStyle(PALETTE.cream);
      for (const p of piped) g.fillCircle(p.x, p.y, CREAM);
      // Estrías de boquilla rizada.
      g.fillStyle(PALETTE.creamShine);
      for (let i = 2; i < piped.length; i += 5) g.fillCircle(piped[i]!.x - 3, piped[i]!.y - 5, 4);
    }
  }

  /** Dónde está la boquilla: en el dedo, o esperando en la punta de la crema. */
  private nozzle(piping: Piping): Point {
    const at = this.finger ?? piping.toScreen(piping.pointAt(piping.distance));
    return {
      x: Phaser.Math.Clamp(at.x, 14, this.area.width - BAG.width),
      y: Phaser.Math.Clamp(at.y, BAG.height, this.area.height - 14),
    };
  }

  private drawBag(piping: Piping, nozzle: Point, timeMs: number): void {
    const g = this.bag.clear().setPosition(this.area.x, this.area.y);
    // Aro que late en la punta mientras no se está decorando: "empieza aquí".
    if (!piping.piping) {
      const tip = piping.toScreen(piping.pointAt(piping.distance));
      const radius = 27 + Math.sin(timeMs / 110) * 5;
      g.lineStyle(10, COLORS.ink).strokeCircle(tip.x, tip.y, radius);
      g.lineStyle(5, PALETTE.guide).strokeCircle(tip.x, tip.y, radius);
    }
    const part = (color: number, points: readonly (readonly [number, number])[]) => {
      const placed = points.map(([x, y]) => new Phaser.Math.Vector2(nozzle.x + x, nozzle.y + y));
      g.fillStyle(color).fillPoints(placed, true);
      g.lineStyle(INK, COLORS.ink).strokePoints(placed, true, true);
    };
    part(PALETTE.bag, [
      [14, -24],
      [28, -68],
      [58, -86],
      [86, -64],
      [72, -36],
      [30, -12],
    ]);
    part(PALETTE.bagShade, [
      [58, -86],
      [66, -98],
      [90, -92],
      [86, -64],
    ]);
    part(PALETTE.metal, [
      [0, 0],
      [13, -28],
      [31, -13],
    ]);
  }

  private drawFace(piping: Piping, mood: Mood, nozzle: Point | undefined): void {
    const g = this.face.clear();
    const { y, gap, eye: r } = FACES[this.product];
    g.lineStyle(INK, COLORS.ink);
    for (const side of [-1, 1]) {
      const { x, y: ey } = this.place(piping, side * gap, y);
      if (mood === 'giggle') {
        // Ojos apretados de la risa: > <
        g.lineBetween(x + side * r, ey - r * 0.7, x - side * r * 0.6, ey);
        g.lineBetween(x - side * r * 0.6, ey, x + side * r, ey + r * 0.7);
      } else if (mood === 'happy') {
        g.beginPath();
        g.arc(x, ey + r * 0.3, r * 0.85, Math.PI, 0).strokePath();
      } else {
        g.fillStyle(0xffffff).fillCircle(x, ey, r).strokeCircle(x, ey, r);
        let [dx, dy] = [0, mood === 'sad' ? r * 0.4 : 0];
        if (nozzle) {
          const [tx, ty] = [this.area.x + nozzle.x - x, this.area.y + nozzle.y - ey];
          const length = Math.hypot(tx, ty) || 1;
          [dx, dy] = [(tx / length) * r * 0.45, (ty / length) * r * 0.45];
        }
        g.fillStyle(COLORS.ink).fillCircle(x + dx, ey + dy, r * 0.42);
        if (mood !== 'calm') {
          // Cejas: enfado hacia dentro, pena hacia fuera.
          const slant = mood === 'annoyed' ? 0.3 : -0.3;
          g.lineBetween(x + side * r, ey - r * (1.4 + slant), x - side * r, ey - r * (1.4 - slant));
        }
      }
    }
    const { x, y: mouth } = this.place(piping, 0, y + r * 2);
    if (mood === 'happy' || mood === 'giggle') {
      const width = mood === 'happy' ? r * 1.5 : r * 1.1;
      g.fillStyle(COLORS.ink)
        .slice(x, mouth - r * 0.6, width, 0, Math.PI)
        .fillPath();
      g.fillStyle(PALETTE.tongue).fillEllipse(x, mouth - r * 0.6 + width * 0.7, width, width * 0.4);
    } else if (mood === 'calm') {
      g.beginPath();
      g.arc(x, mouth - r * 0.5, r * 0.8, Math.PI * 0.2, Math.PI * 0.8).strokePath();
    } else {
      g.beginPath();
      g.arc(x, mouth + r * 0.6, r * 0.9, Math.PI * 1.2, Math.PI * 1.8).strokePath();
    }
  }

  private extra(x: number, y: number): Phaser.GameObjects.Graphics {
    const g = this.scene.add.graphics().setPosition(x, y);
    this.extras.push(g);
    return g;
  }

  private dropCherry(piping: Piping): void {
    const to = this.place(piping, 0, CHERRY.y);
    const r = CHERRY.radius * piping.scale;
    const g = this.extra(to.x, this.area.y + r + 6);
    g.fillStyle(PALETTE.filling).fillCircle(0, 0, r);
    g.fillStyle(PALETTE.cream).fillCircle(-3, -3, r - 5);
    g.fillStyle(0xffffff, 0.8).fillCircle(-8, -8, 5);
    g.lineStyle(INK, COLORS.ink).strokeCircle(0, 0, r);
    g.lineBetween(2, -r + 2, 14, -r - 4);
    this.scene.tweens.add({ targets: g, y: to.y, duration: 380, ease: 'Bounce.easeOut' });
  }

  private lightCandles(piping: Piping): void {
    CANDLES.xs.forEach((x, i) => {
      const at = this.place(piping, x, CANDLES.top - 8);
      const g = this.extra(at.x, at.y).setScale(0);
      const flame = [
        [0, -30],
        [9, -12],
        [7, -2],
        [0, 2],
        [-7, -2],
        [-9, -12],
      ].map(([px, py]) => new Phaser.Math.Vector2(px, py));
      g.fillStyle(PALETTE.flame).fillPoints(flame, true);
      g.fillStyle(PALETTE.flameCore).fillEllipse(0, -6, 7, 11);
      g.lineStyle(3, COLORS.ink).strokePoints(flame, true, true);
      this.scene.tweens.add({
        targets: g,
        scale: 1,
        delay: 80 * i,
        duration: 220,
        ease: 'Back.easeOut',
      });
    });
  }

  /** Estrellas que saltan al terminar. */
  private burst(piping: Piping): void {
    const center = this.place(piping, 0, 200);
    const reach = this.product === 'tarta' ? 390 : 200;
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + 0.4;
      const [x, y] = [Math.cos(angle), Math.sin(angle)];
      const star = this.extra(center.x + x * reach * 0.6, center.y + y * 60);
      const points = Array.from({ length: 10 }, (_, k) => {
        const t = (k / 10) * Math.PI * 2 - Math.PI / 2;
        const radius = k % 2 ? 9 : 21;
        return new Phaser.Math.Vector2(Math.cos(t) * radius, Math.sin(t) * radius);
      });
      star.fillStyle(PALETTE.star).fillPoints(points, true);
      star.lineStyle(3, COLORS.ink).strokePoints(points, true, true);
      this.scene.tweens.add({
        targets: star,
        x: Phaser.Math.Clamp(center.x + x * reach, this.area.x + 30, this.area.right - 30),
        y: Phaser.Math.Clamp(center.y + y * 150, this.area.y + 30, this.area.bottom - 30),
        angle: 120,
        duration: 450,
        ease: 'Cubic.easeOut',
      });
    }
  }

  /** Goterones que se escurren de la crema puesta (o de la salida, si no hay). */
  private drip(piping: Piping): void {
    for (let i = 0; i < 5; i++) {
      const from = piping.pointAt((piping.distance * i) / 4);
      const at = this.place(piping, from.x, from.y);
      const g = this.extra(at.x, at.y).setScale(1, 0.1);
      const height = 34 + ((i * 23) % 30);
      g.fillStyle(COLORS.ink).fillRoundedRect(-10, -4, 20, height + 8, 10);
      g.fillStyle(PALETTE.cream).fillRoundedRect(-6, 0, 12, height, 6);
      this.scene.tweens.add({ targets: g, scaleY: 1, duration: 420, ease: 'Quad.easeIn' });
    }
  }
}
