import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { GAP, LOAF, type Loaf, type Mark, type Point } from './logic';

/** Dibujo de "¡Corta!". Lee el estado de la lógica y lo pinta: aquí no se decide nada. */

const PALETTE = {
  crust: 0xc4924f,
  crustShine: 0xddb66c,
  crustDark: 0x8c5a32,
  crumb: 0xf7dcc0,
  crumbHole: 0xecb891,
  board: 0x6e4528,
  boardLine: 0x54321f,
  boardEdge: 0x8c5a32,
  mark: 0xf7dcc0,
  blade: 0xa09a92,
  handle: 0x3a2219,
  tongue: 0xb04a34,
};
const INK = 5;
const CRUMB_WIDTH = 16;
const CORNER = { top: 85, bottom: 30 };
/** Posición de la cara respecto al centro del pan. */
const FACE = { x: -LOAF.width / 2 + 74, y: -28, eyeGap: 27, eye: 23 };
const SHAKE_MS = 350;
const SURPRISE_MS = 250;
const TRAIL_MS = 130;
const KNIFE_REACH = 92;
const FAN = { spread: 14, angle: 3.5, durationMs: 260 };

type Mood = 'calm' | 'scared' | 'surprised' | 'hurt' | 'happy' | 'dead';

export class LoafView {
  private readonly board: Phaser.GameObjects.Graphics;
  private readonly legs: Phaser.GameObjects.Graphics;
  private readonly pieces: Phaser.GameObjects.Graphics[];
  private readonly face: Phaser.GameObjects.Graphics;
  private readonly overlay: Phaser.GameObjects.Graphics;
  private readonly knife: Phaser.GameObjects.Graphics;
  private readonly crumbs: Phaser.GameObjects.Rectangle[] = [];
  private trail: { point: Point; atMs: number }[] = [];
  private knifeAt: Point | undefined;
  private cutSoFar: boolean[];
  private mistakes = 0;
  private cutAtMs = -Infinity;
  private hurtAtMs = -Infinity;
  private finished = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly area: Phaser.Geom.Rectangle,
    loaf: Loaf,
    private readonly hasLegs: boolean,
  ) {
    this.cutSoFar = loaf.marks.map(() => false);
    this.board = scene.add.graphics().setPosition(area.x, area.y);
    this.drawBoard(loaf.center);
    this.legs = scene.add.graphics();
    this.pieces = Array.from({ length: loaf.marks.length + 1 }, () => scene.add.graphics());
    this.face = scene.add.graphics();
    this.overlay = scene.add.graphics().setPosition(area.x, area.y);
    this.knife = scene.add.graphics();
  }

  /** El dedo que corta, en coordenadas de la zona; `undefined` al soltarlo. */
  pointAt(point: Point | undefined, timeMs: number): void {
    this.knifeAt = point;
    if (point) this.trail.push({ point: this.clamp(point, 6), atMs: timeMs });
    else this.trail = [];
  }

  /** `timeMs` es tiempo de juego, para que las muecas se paren con la pausa. */
  draw(loaf: Loaf, timeMs: number): void {
    if (this.finished) return;
    const marks = loaf.marks;
    marks.forEach((mark, i) => {
      if (mark.cut && !this.cutSoFar[i]) {
        this.cutAtMs = timeMs;
        this.spray(mark);
      }
      this.cutSoFar[i] = mark.cut;
    });
    if (loaf.mistakes > this.mistakes) this.hurtAtMs = timeMs;
    this.mistakes = loaf.mistakes;

    const shaking = Math.max(0, 1 - (timeMs - this.hurtAtMs) / SHAKE_MS);
    const center = {
      x: loaf.center.x + Math.sin(timeMs / 18) * 9 * shaking,
      y: loaf.center.y,
    };
    this.drawLegs(loaf, center);
    this.drawPieces(loaf, center);
    this.drawFace(this.moodOf(loaf, timeMs), this.lookAt(marks), center, loaf);
    this.drawOverlay(loaf, center, timeMs);
    this.drawKnife(timeMs);
  }

  /** Última pose: el pan se abre en abanico o se queda tieso. Con tweens: ya no habrá `update`. */
  finish(loaf: Loaf, success: boolean): void {
    this.draw(loaf, Number.MAX_SAFE_INTEGER / 2);
    this.finished = true;
    // Si se pierde, los tajos y las marcas que faltaban se quedan a la vista.
    if (success) this.overlay.clear();
    this.knife.clear();
    this.drawFace(success ? 'happy' : 'dead', undefined, loaf.center, loaf);
    const used = loaf.marks.filter((mark) => mark.cut).length + 1;
    const home = this.area.x + this.area.width / 2;
    this.pieces.slice(0, used).forEach((piece, k) => {
      const side = k - (used - 1) / 2;
      const targets = k === 0 ? [piece, this.face] : [piece];
      if (success) {
        const x = home + (piece.x - this.area.x - loaf.center.x) + side * FAN.spread;
        // La cara se mueve lo mismo que su trozo.
        const shift = x - piece.x;
        for (const target of targets) {
          this.scene.tweens.add({
            targets: target,
            x: target.x + shift,
            duration: FAN.durationMs,
            ease: 'Back.easeOut',
          });
        }
        if (k > 0) {
          this.scene.tweens.add({
            targets: piece,
            angle: side * FAN.angle,
            duration: FAN.durationMs,
            ease: 'Back.easeOut',
          });
        }
      } else {
        for (const target of targets) {
          this.scene.tweens.add({
            targets: target,
            x: target.x + 7,
            duration: 50,
            yoyo: true,
            repeat: 3,
          });
        }
      }
    });
  }

  destroy(): void {
    const objects = [
      this.board,
      this.legs,
      ...this.pieces,
      this.face,
      this.overlay,
      this.knife,
      ...this.crumbs,
    ];
    for (const object of objects) {
      this.scene.tweens.killTweensOf(object);
      object.destroy();
    }
  }

  private drawBoard(center: Point): void {
    const width = LOAF.width + 150;
    const [x, y] = [center.x - width / 2, center.y + LOAF.height / 2 - 34];
    const g = this.board;
    g.fillStyle(PALETTE.board).fillRoundedRect(x, y, width, 76, 18);
    g.fillStyle(PALETTE.boardEdge).fillRoundedRect(x + 6, y + 6, width - 12, 16, 8);
    g.lineStyle(3, PALETTE.boardLine);
    for (let i = 0; i < 4; i++) g.lineBetween(x + 40 + i * 190, y + 52, x + 150 + i * 190, y + 56);
    g.lineStyle(INK, COLORS.ink).strokeRoundedRect(x, y, width, 76, 18);
  }

  private drawLegs(loaf: Loaf, center: Point): void {
    const g = this.legs.clear().setPosition(this.area.x, this.area.y);
    if (!this.hasLegs) return;
    const bottom = center.y + LOAF.height / 2;
    // Antes de saltar se le ve coger impulso.
    const restless = loaf.msToHop > 0 && loaf.msToHop < 200 ? Math.sin(loaf.msToHop / 14) * 8 : 0;
    const swing = loaf.hopping ? Math.sin(loaf.hopProgress * Math.PI * 4) * 18 : restless;
    for (const [side, x] of [
      [1, center.x - 190],
      [-1, center.x + 190],
    ] as const) {
      const foot = { x: x + swing * side, y: bottom + 30 };
      g.lineStyle(16, COLORS.ink).lineBetween(x, bottom - 10, foot.x, foot.y);
      g.lineStyle(7, PALETTE.crustDark).lineBetween(x, bottom - 10, foot.x, foot.y);
      g.fillStyle(PALETTE.handle).fillEllipse(foot.x + 9, foot.y + 2, 40, 18);
      g.lineStyle(INK, COLORS.ink).strokeEllipse(foot.x + 9, foot.y + 2, 40, 18);
    }
  }

  /** Un trozo por cada corte hecho, más el del pico. */
  private drawPieces(loaf: Loaf, center: Point): void {
    // Cada corte es la recta x = offset + slant·y, respecto al centro del pan.
    const cuts: number[] = [];
    const total = loaf.marks.filter((mark) => mark.cut).length;
    loaf.marks.forEach((mark) => {
      if (!mark.cut) return;
      const shift = GAP * (cuts.length - total / 2);
      cuts[cuts.length] = (mark.from.x + mark.to.x) / 2 - loaf.center.x - shift;
    });

    this.pieces.forEach((g, k) => {
      g.clear();
      if (k > cuts.length) return;
      const [left, right] = [cuts[k - 1], cuts[k]];
      const shape = band(outline(), loaf.slant, left, right);
      const middle = shape.reduce((sum, p) => sum + p.x / shape.length, 0);
      const local = (points: Point[]) =>
        points.map((p) => new Phaser.Math.Vector2(p.x - middle, p.y));
      g.setPosition(
        this.area.x + center.x + GAP * (k - cuts.length / 2) + middle,
        this.area.y + center.y,
      );

      g.fillStyle(PALETTE.crust).fillPoints(local(shape), true);
      const shine = band(box(-LOAF.width / 2 + 45, -88, LOAF.width - 90, 18), 0, left, right);
      if (shine.length > 2) g.fillStyle(PALETTE.crustShine).fillPoints(local(shine), true);
      const base = band(box(-LOAF.width / 2 + 12, 76, LOAF.width - 24, 22), 0, left, right);
      if (base.length > 2) g.fillStyle(PALETTE.crustDark).fillPoints(local(base), true);
      // La cara de cada corte enseña la miga.
      if (left !== undefined) {
        const crumb = band(outline(7), loaf.slant, left, left + CRUMB_WIDTH);
        g.fillStyle(PALETTE.crumb).fillPoints(local(crumb), true);
        g.fillStyle(PALETTE.crumbHole);
        for (const [dx, y] of [
          [6, -48],
          [10, 4],
          [7, 52],
        ] as const) {
          g.fillCircle(left + loaf.slant * y + dx - middle, y, 3.5);
        }
      }
      g.lineStyle(INK, COLORS.ink).strokePoints(local(shape), true, true);
    });
  }

  private moodOf(loaf: Loaf, timeMs: number): Mood {
    if (timeMs - this.hurtAtMs < SHAKE_MS) return 'hurt';
    if (timeMs - this.cutAtMs < SURPRISE_MS) return 'surprised';
    if (loaf.activePointer !== undefined || loaf.hopping) return 'scared';
    return 'calm';
  }

  /** Mira el cuchillo y, si no lo hay, la siguiente marca. */
  private lookAt(marks: readonly Mark[]): Point | undefined {
    return this.knifeAt ?? marks.find((mark) => !mark.cut)?.from;
  }

  private drawFace(mood: Mood, target: Point | undefined, center: Point, loaf: Loaf): void {
    const g = this.face.clear();
    const total = loaf.marks.filter((mark) => mark.cut).length;
    g.setPosition(
      this.area.x + center.x + FACE.x - (GAP * total) / 2,
      this.area.y + center.y + FACE.y,
    );
    for (const side of [-1, 1]) {
      const x = side * FACE.eyeGap;
      if (mood === 'hurt') {
        g.lineStyle(7, COLORS.ink);
        g.lineBetween(x + side * 14, -14, x - side * 10, 0);
        g.lineBetween(x - side * 10, 0, x + side * 14, 12);
        continue;
      }
      if (mood === 'happy') {
        g.lineStyle(7, COLORS.ink).beginPath();
        g.arc(x, 6, 16, Math.PI, Math.PI * 2).strokePath();
        continue;
      }
      const radius = mood === 'surprised' || mood === 'scared' ? FACE.eye + 3 : FACE.eye;
      g.fillStyle(0xffffff).fillCircle(x, 0, radius);
      g.lineStyle(INK, COLORS.ink).strokeCircle(x, 0, radius);
      if (mood === 'dead') {
        g.lineBetween(x - 10, -10, x + 10, 10).lineBetween(x - 10, 10, x + 10, -10);
        continue;
      }
      let [dx, dy] = [0, 0];
      if (target) {
        const [tx, ty] = [target.x - center.x - FACE.x - x, target.y - center.y - FACE.y];
        const length = Math.hypot(tx, ty) || 1;
        [dx, dy] = [(tx / length) * 10, (ty / length) * 10];
      }
      g.fillStyle(COLORS.ink).fillCircle(x + dx, dy, mood === 'calm' ? 10 : 6);
    }
    this.drawMouth(mood);
  }

  private drawMouth(mood: Mood): void {
    const g = this.face;
    const y = 48;
    g.lineStyle(INK, COLORS.ink);
    if (mood === 'calm') {
      g.beginPath();
      g.arc(0, y - 12, 18, Math.PI * 0.2, Math.PI * 0.8).strokePath();
    } else if (mood === 'happy') {
      g.fillStyle(COLORS.ink)
        .slice(0, y - 10, 24, 0, Math.PI)
        .fillPath();
      g.fillStyle(PALETTE.tongue).fillEllipse(0, y + 6, 22, 10);
    } else if (mood === 'hurt') {
      g.beginPath();
      g.moveTo(-22, y)
        .lineTo(-8, y - 10)
        .lineTo(8, y)
        .lineTo(22, y - 10)
        .strokePath();
    } else if (mood === 'dead') {
      g.lineBetween(-20, y, 20, y);
      g.fillStyle(PALETTE.tongue).fillRoundedRect(2, y, 16, 20, 8);
      g.strokeRoundedRect(2, y, 16, 20, 8);
    } else {
      g.fillStyle(COLORS.ink).fillEllipse(0, y, 24, mood === 'surprised' ? 32 : 20);
    }
  }

  /** Marcas, surcos, tajos y estela: por encima del pan. */
  private drawOverlay(loaf: Loaf, center: Point, timeMs: number): void {
    const g = this.overlay.clear();
    const shake = center.x - loaf.center.x;

    for (const { from, to } of loaf.gashes) {
      const at = (t: number) => ({
        x: clamp(from.x + (to.x - from.x) * t, -LOAF.width / 2 + 20, LOAF.width / 2 - 20),
        y: clamp(from.y + (to.y - from.y) * t, -LOAF.height / 2 + 20, LOAF.height / 2 - 20),
      });
      const jagged = Array.from({ length: 9 }, (_, i) => {
        const p = at(i / 8);
        return new Phaser.Math.Vector2(center.x + p.x, center.y + p.y + (i % 2 ? 7 : -7));
      });
      g.lineStyle(11, COLORS.ink).strokePoints(jagged);
      g.lineStyle(4, PALETTE.crumb).strokePoints(jagged);
    }

    loaf.marks.forEach((mark) => {
      if (mark.cut) return;
      const at = (t: number) => ({
        x: mark.from.x + (mark.to.x - mark.from.x) * t + shake,
        y: mark.from.y + (mark.to.y - mark.from.y) * t,
      });
      const line = (a: Point, b: Point, width: number, color: number) =>
        g.lineStyle(width, color).lineBetween(a.x, a.y, b.x, b.y);
      for (let i = 0; i < 6; i++) {
        const [a, b] = [at(i / 6 + 0.01), at(i / 6 + 0.11)];
        line(a, b, 14, COLORS.ink);
        line(a, b, 7, PALETTE.mark);
      }
      for (const [start, end] of mark.covered) {
        line(at(start), at(end), 14, COLORS.ink);
        line(at(start), at(end), 4, PALETTE.crumbHole);
      }
      // Flecha que bota: "corta por aquí".
      const tip = at(0);
      tip.y -= 6 + Math.abs(Math.sin(timeMs / 140)) * 7;
      const arrow = [tip.x - 17, tip.y - 20, tip.x + 17, tip.y - 20, tip.x, tip.y] as const;
      g.fillStyle(PALETTE.mark).fillTriangle(...arrow);
      g.lineStyle(INK, COLORS.ink).strokeTriangle(...arrow);
    });

    this.trail = this.trail.filter((item) => timeMs - item.atMs <= TRAIL_MS);
    for (let i = 1; i < this.trail.length; i++) {
      const [a, b] = [this.trail[i - 1]!.point, this.trail[i]!.point];
      g.lineStyle(3 + (8 * i) / this.trail.length, 0xffffff, 0.85).lineBetween(a.x, a.y, b.x, b.y);
    }
  }

  private drawKnife(timeMs: number): void {
    const g = this.knife.clear();
    if (!this.knifeAt) return;
    // El cuchillo entero cabe en la zona aunque el dedo esté en el borde.
    const x = clamp(this.knifeAt.x, 8, this.area.width - KNIFE_REACH);
    const y = clamp(this.knifeAt.y, KNIFE_REACH, this.area.height - 14);
    g.setPosition(this.area.x + x, this.area.y + y + Math.sin(timeMs / 30) * 2);
    const blade = [
      [0, 0],
      [16, -34],
      [50, -66],
      [62, -52],
      [28, -18],
    ].map(([px, py]) => new Phaser.Math.Vector2(px, py));
    g.fillStyle(PALETTE.blade).fillPoints(blade, true);
    g.lineStyle(4, COLORS.ink).strokePoints(blade, true, true);
    g.lineStyle(22, COLORS.ink).lineBetween(54, -57, 78, -80);
    g.lineStyle(13, PALETTE.handle).lineBetween(56, -59, 76, -78);
  }

  /** Migas que saltan de un corte. Se quedan dentro de la zona. */
  private spray(mark: Mark): void {
    for (let i = 0; i < 12; i++) {
      const t = (i + 0.5) / 12;
      const start = {
        x: mark.from.x + (mark.to.x - mark.from.x) * t,
        y: mark.from.y + (mark.to.y - mark.from.y) * t,
      };
      const side = i % 2 ? 1 : -1;
      const end = this.clamp(
        { x: start.x + side * (30 + ((i * 37) % 50)), y: start.y - 20 - ((i * 53) % 60) },
        12,
      );
      // Trocitos de miga y corteza, cuadrados y girados.
      const size = 5 + (i % 3) * 2;
      const color = i % 3 ? PALETTE.crumb : PALETTE.crustShine;
      const crumb = this.scene.add
        .rectangle(this.area.x + start.x, this.area.y + start.y, size, size, color)
        .setStrokeStyle(2, COLORS.ink)
        .setAngle(i * 29);
      this.crumbs.push(crumb);
      this.scene.tweens.add({
        targets: crumb,
        x: this.area.x + end.x,
        y: this.area.y + end.y,
        angle: crumb.angle + side * 180,
        alpha: 0,
        duration: 420,
        ease: 'Cubic.easeOut',
      });
    }
  }

  private clamp({ x, y }: Point, margin: number): Point {
    return {
      x: clamp(x, margin, this.area.width - margin),
      y: clamp(y, margin, this.area.height - margin),
    };
  }
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function box(x: number, y: number, width: number, height: number): Point[] {
  return [
    { x, y },
    { x: x + width, y },
    { x: x + width, y: y + height },
    { x, y: y + height },
  ];
}

/** Contorno de la hogaza (convexo), metido `inset` píxeles hacia dentro. */
function outline(inset = 0): Point[] {
  const [w, h] = [LOAF.width / 2 - inset, LOAF.height / 2 - inset];
  const points: Point[] = [];
  const corner = (cx: number, cy: number, radius: number, from: number) => {
    for (let i = 0; i <= 8; i++) {
      const angle = from + (Math.PI / 2) * (i / 8);
      points.push({ x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius });
    }
  };
  const [top, bottom] = [CORNER.top - inset, CORNER.bottom - inset];
  corner(-w + top, -h + top, top, Math.PI);
  corner(w - top, -h + top, top, Math.PI * 1.5);
  corner(w - bottom, h - bottom, bottom, 0);
  corner(-w + bottom, h - bottom, bottom, Math.PI / 2);
  return points;
}

/** Recorta un polígono convexo entre dos cortes (rectas x = offset + slant·y). */
function band(shape: Point[], slant: number, left?: number, right?: number): Point[] {
  let result = shape;
  if (left !== undefined) result = half(result, (p) => p.x - slant * p.y - left);
  if (right !== undefined) result = half(result, (p) => right - p.x + slant * p.y);
  return result;
}

/** La parte del polígono donde `side` es positivo. */
function half(shape: Point[], side: (p: Point) => number): Point[] {
  const result: Point[] = [];
  shape.forEach((a, i) => {
    const b = shape[(i + 1) % shape.length]!;
    const [da, db] = [side(a), side(b)];
    if (da >= 0) result.push(a);
    if (da >= 0 !== db >= 0) {
      const t = da / (da - db);
      result.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
  });
  return result;
}
