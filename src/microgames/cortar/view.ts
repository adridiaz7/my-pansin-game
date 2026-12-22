import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { GAP, LOAF, type Loaf, type Mark, type Point } from './logic';

import breadUrl from './assets/hogaza.webp';
import boardUrl from './assets/tabla.webp';
import knifeUrl from './assets/cuchillo.webp';

/** Dibujo de "¡Corta!". Lee el estado de la lógica y lo pinta: aquí no se decide nada. */

const PALETTE = {
  crust: 0xddb66c,
  crustDark: 0x8c5a32,
  crumb: 0xf7dcc0,
  crumbHole: 0xecb891,
  mark: 0xb04a34,
  markEdge: 0xf7dcc0,
  shoe: 0x3a2219,
  tongue: 0xb04a34,
};
const INK = 5;
const TEXTURES = {
  bread: ['cortar-hogaza', breadUrl],
  board: ['cortar-tabla', boardUrl],
  knife: ['cortar-cuchillo', knifeUrl],
} as const;
/** La imagen de la hogaza en el juego, algo achatada para acercarla a la que conoce la lógica. */
const BREAD = { width: 660, height: 268 * 0.87 };
/** Los archivos van al doble de su tamaño en el juego, y los trozos también se pintan así. */
const SHARPNESS = 2;
/** Miga de cada corte: ancho de la franja y corteza que la rodea. */
const CRUMB = { width: 16, crust: 7 };
/** La tabla, achatada y apoyada abajo. `foot` es el borde de abajo de su dibujo dentro de la imagen. */
const BOARD = { squash: 0.85, foot: 565 / 581, margin: 6 };
/** Dónde está la punta dentro de la imagen del cuchillo, y lo que ocupa desde ella hacia la derecha y arriba. */
const KNIFE = { originX: 9 / 200, originY: 194 / 204, reach: 97 };
/** Cuánto bajan los pies de la variante 2 respecto al borde de abajo del pan que conoce la lógica. */
const FOOT_DROP = 32;
/** Trazos de las marcas. `inset` es el margen que se les deja hasta el borde del pan. */
const MARK_VIEW = { inset: 7, dashes: 6, marchMs: 700 };
/** Posición de la cara respecto al centro del pan. */
const FACE = { x: -LOAF.width / 2 + 82, y: -6, eyeGap: 26, eye: 21, mouth: 42 };
const SHAKE_MS = 350;
const SURPRISE_MS = 250;
const TRAIL_MS = 130;
const FAN = { spread: 14, angle: 3.5, durationMs: 260 };

type Mood = 'calm' | 'scared' | 'surprised' | 'hurt' | 'happy' | 'dead';

export function preloadLoaf(scene: Phaser.Scene): void {
  for (const [key, url] of Object.values(TEXTURES)) scene.load.image(key, url);
}

export class LoafView {
  private readonly board: Phaser.GameObjects.Image;
  private readonly legs: Phaser.GameObjects.Graphics;
  private readonly pieces: Phaser.GameObjects.Image[];
  private readonly face: Phaser.GameObjects.Graphics;
  private readonly overlay: Phaser.GameObjects.Graphics;
  private readonly knife: Phaser.GameObjects.Image;
  private readonly crumbs: Phaser.GameObjects.Rectangle[] = [];
  /** La miga: la silueta del pan encogida, del color de dentro. */
  private readonly crumb: HTMLCanvasElement;
  /** Si el pan cubre un punto, dado respecto a su centro. */
  private readonly onBread: (x: number, y: number) => boolean;
  /** Las texturas de los trozos que se han ido pintando. */
  private readonly slices = new Set<string>();
  /** Separación entre los cortes de cada trozo que hay pintado. */
  private sliced = '';
  private destroyed = false;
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
    const bread = scene.textures.get(TEXTURES.bread[0]).getSourceImage() as HTMLImageElement;
    this.crumb = crumbOf(bread);
    this.onBread = silhouette(bread);
    this.board = scene.add
      .image(area.centerX, area.bottom - BOARD.margin, TEXTURES.board[0])
      .setOrigin(0.5, BOARD.foot)
      .setScale(1 / SHARPNESS, BOARD.squash / SHARPNESS);
    this.legs = scene.add.graphics();
    this.pieces = Array.from({ length: loaf.marks.length + 1 }, () =>
      scene.add
        .image(0, 0, TEXTURES.bread[0])
        .setScale(1 / SHARPNESS)
        .setVisible(false),
    );
    // La cara va por encima de los tajos, para que no le tapen la expresión.
    this.overlay = scene.add.graphics().setPosition(area.x, area.y);
    this.face = scene.add.graphics();
    this.knife = scene.add
      .image(0, 0, TEXTURES.knife[0])
      .setOrigin(KNIFE.originX, KNIFE.originY)
      .setScale(1 / SHARPNESS)
      .setVisible(false);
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
    this.knife.setVisible(false);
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

  /** Se puede llamar más de una vez. No quedan ni objetos ni texturas. */
  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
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
    for (const key of [...Object.values(TEXTURES).map(([name]) => name), ...this.slices]) {
      if (this.scene.textures.exists(key)) this.scene.textures.remove(key);
    }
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
      const foot = { x: x + swing * side, y: bottom + FOOT_DROP };
      g.lineStyle(16, COLORS.ink).lineBetween(x, bottom - 10, foot.x, foot.y);
      g.lineStyle(7, PALETTE.crustDark).lineBetween(x, bottom - 10, foot.x, foot.y);
      g.fillStyle(PALETTE.shoe).fillEllipse(foot.x + 9, foot.y + 2, 40, 18);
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
      cuts[cuts.length] = Math.round((mark.from.x + mark.to.x) / 2 - loaf.center.x - shift);
    });

    // Las imágenes solo se vuelven a pintar cuando hay un corte nuevo; moverlas no cuesta.
    const sliced = cuts.join();
    const fresh = sliced !== this.sliced || !this.pieces[0]!.visible;
    this.sliced = sliced;
    this.pieces.forEach((piece, k) => {
      piece.setVisible(k <= cuts.length);
      if (k > cuts.length) return;
      const [left, right] = [cuts[k - 1], cuts[k]];
      const { from, to } = extent(loaf.slant, left, right);
      if (fresh) piece.setTexture(this.slice(loaf.slant, left, right));
      piece.setPosition(
        this.area.x + center.x + GAP * (k - cuts.length / 2) + (from + to) / 2,
        this.area.y + center.y,
      );
    });
  }

  /** La textura del trozo que va de un corte a otro: pan, miga en su cara y tinta en los bordes. */
  private slice(slant: number, left?: number, right?: number): string {
    const key = `cortar-trozo-${slant.toFixed(2)}-${left ?? 'pico'}-${right ?? 'fin'}`;
    if (this.scene.textures.exists(key)) return key;
    this.slices.add(key);
    const { from, to } = extent(slant, left, right);
    const half = BREAD.height / 2;
    const texture = this.scene.textures.createCanvas(
      key,
      Math.ceil((to - from) * SHARPNESS),
      Math.ceil(BREAD.height * SHARPNESS),
    )!;
    const g = texture.getContext();
    // A partir de aquí se dibuja en píxeles de juego respecto al centro del pan.
    g.setTransform(SHARPNESS, 0, 0, SHARPNESS, -from * SHARPNESS, half * SHARPNESS);
    const bread = this.scene.textures.get(TEXTURES.bread[0]).getSourceImage() as HTMLImageElement;
    const whole = [-BREAD.width / 2, -half, BREAD.width, BREAD.height] as const;
    const clip = (start: number | undefined, end: number | undefined) => {
      g.beginPath();
      for (const [x, y] of [
        [start === undefined ? from : start - slant * half, -half],
        [end === undefined ? to : end - slant * half, -half],
        [end === undefined ? to : end + slant * half, half],
        [start === undefined ? from : start + slant * half, half],
      ] as const) {
        g.lineTo(x, y);
      }
      g.closePath();
      g.clip();
    };

    g.save();
    clip(left, right);
    g.drawImage(bread, ...whole);
    // La tinta y la miga solo pintan donde ya hay pan.
    g.globalCompositeOperation = 'source-atop';
    if (left !== undefined) {
      g.save();
      clip(left, left + CRUMB.width);
      g.drawImage(this.crumb, ...whole);
      g.fillStyle = css(PALETTE.crumbHole);
      for (const [dx, y] of [
        [6, -48],
        [10, 4],
        [7, 52],
      ] as const) {
        g.beginPath();
        g.arc(left + slant * y + dx, y, 3.5, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
    }
    // La mitad de cada trazo cae fuera del recorte: se ven `INK` píxeles.
    g.strokeStyle = css(COLORS.ink);
    g.lineWidth = INK * 2;
    for (const cut of [left, right]) {
      if (cut === undefined) continue;
      g.beginPath();
      g.moveTo(cut - slant * half, -half);
      g.lineTo(cut + slant * half, half);
      g.stroke();
    }
    g.restore();
    texture.refresh();
    return key;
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
        g.fillStyle(0xffffff).fillCircle(x, 0, FACE.eye);
        g.lineStyle(INK, COLORS.ink).strokeCircle(x, 0, FACE.eye);
        g.lineStyle(6, COLORS.ink);
        g.lineBetween(x + side * 11, -11, x - side * 9, 0);
        g.lineBetween(x - side * 9, 0, x + side * 11, 11);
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
        [dx, dy] = [(tx / length) * 9, (ty / length) * 9];
      }
      g.fillStyle(COLORS.ink).fillCircle(x + dx, dy, mood === 'calm' ? 9 : 6);
    }
    this.drawMouth(mood);
  }

  private drawMouth(mood: Mood): void {
    const g = this.face;
    const y = FACE.mouth;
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
      g.lineStyle(7, COLORS.ink);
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
      const jagged = Array.from({ length: 9 }, (_, i) => {
        const t = i / 8;
        const x = clamp(from.x + (to.x - from.x) * t, -LOAF.width / 2 + 20, LOAF.width / 2 - 20);
        let y = clamp(from.y + (to.y - from.y) * t, -LOAF.height / 2 + 20, LOAF.height / 2 - 20);
        // En las puntas redondas, el tajo se recoge sobre el pan.
        while (Math.abs(y) > 1 && !this.onBread(x, y + Math.sign(y) * 12)) y *= 0.85;
        return new Phaser.Math.Vector2(center.x + x, center.y + y + (i % 2 ? 7 : -7));
      });
      g.lineStyle(11, COLORS.ink).strokePoints(jagged);
      g.lineStyle(4, PALETTE.crumb).strokePoints(jagged);
    }

    const total = loaf.marks.filter((mark) => mark.cut).length;
    let cutBefore = 0;
    loaf.marks.forEach((mark) => {
      if (mark.cut) {
        cutBefore++;
        return;
      }
      const at = (t: number) => ({
        x: mark.from.x + (mark.to.x - mark.from.x) * t + shake,
        y: mark.from.y + (mark.to.y - mark.from.y) * t,
      });
      const line = (start: number, end: number, width: number, color: number) => {
        const [a, b] = [at(start), at(end)];
        g.lineStyle(width, color).lineBetween(a.x, a.y, b.x, b.y);
      };
      // Solo se pinta lo que cae sobre el pan.
      const offset = GAP * (cutBefore - total / 2);
      const [first, last] = this.visibleSpan(mark, loaf.center, offset);
      // Trazos que desfilan hacia abajo: en la imagen del pan no hay nada rojo ni que se mueva.
      const march = (timeMs % MARK_VIEW.marchMs) / MARK_VIEW.marchMs;
      const dashes: [number, number][] = [];
      for (let i = -1; i < MARK_VIEW.dashes; i++) {
        const start = (i + march) / MARK_VIEW.dashes;
        const [a, b] = [Math.max(first, start), Math.min(last, start + 0.1)];
        if (b - a > 0.02) dashes.push([a, b]);
      }
      for (const [a, b] of dashes) line(a - 0.015, b + 0.015, 18, COLORS.ink);
      for (const [a, b] of dashes) line(a - 0.007, b + 0.007, 13, PALETTE.markEdge);
      for (const [a, b] of dashes) line(a, b, 7, PALETTE.mark);
      for (const [start, end] of mark.covered) {
        const [a, b] = [Math.max(first, start), Math.min(last, end)];
        if (b <= a) continue;
        line(a, b, 20, COLORS.ink);
        line(a, b, 5, PALETTE.crumb);
      }
      // Flecha que bota: "corta por aquí".
      const tip = at(first);
      tip.y -= 6 + Math.abs(Math.sin(timeMs / 140)) * 7;
      const arrow = [tip.x - 17, tip.y - 20, tip.x + 17, tip.y - 20, tip.x, tip.y] as const;
      g.lineStyle(13, COLORS.ink).strokeTriangle(...arrow);
      g.lineStyle(7, PALETTE.markEdge).strokeTriangle(...arrow);
      g.fillStyle(PALETTE.mark).fillTriangle(...arrow);
    });

    this.trail = this.trail.filter((item) => timeMs - item.atMs <= TRAIL_MS);
    for (let i = 1; i < this.trail.length; i++) {
      const [a, b] = [this.trail[i - 1]!.point, this.trail[i]!.point];
      g.lineStyle(3 + (8 * i) / this.trail.length, 0xffffff, 0.85).lineBetween(a.x, a.y, b.x, b.y);
    }
  }

  /**
   * Qué parte de una marca (de 0 a 1) cae sobre el pan: en las puntas redondas se recorta. Lo que queda
   * nunca baja de 0,78, así que recorriendo lo que se ve se llega al 70 % que pide la lógica.
   */
  private visibleSpan(mark: Mark, center: Point, shift: number): [number, number] {
    const covered = (t: number) => {
      const x = mark.from.x + (mark.to.x - mark.from.x) * t - center.x - shift;
      const y = mark.from.y + (mark.to.y - mark.from.y) * t - center.y;
      return this.onBread(x, y - MARK_VIEW.inset) && this.onBread(x, y + MARK_VIEW.inset);
    };
    let [first, last] = [0, 1];
    while (first < 0.5 && !covered(first)) first += 0.02;
    while (last > 0.5 && !covered(last)) last -= 0.02;
    return [first, last];
  }

  private drawKnife(timeMs: number): void {
    this.knife.setVisible(this.knifeAt !== undefined);
    if (!this.knifeAt) return;
    // El cuchillo entero cabe en la zona aunque el dedo esté en el borde.
    const x = clamp(this.knifeAt.x, 8, this.area.width - KNIFE.reach);
    const y = clamp(this.knifeAt.y, KNIFE.reach, this.area.height - 14);
    this.knife.setPosition(this.area.x + x, this.area.y + y + Math.sin(timeMs / 30) * 2);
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
      const color = i % 3 ? PALETTE.crumb : PALETTE.crust;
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

/** De dónde a dónde llega en horizontal un trozo, respecto al centro del pan. */
function extent(slant: number, left?: number, right?: number) {
  const lean = Math.abs(slant) * (BREAD.height / 2);
  const half = BREAD.width / 2;
  return {
    from: left === undefined ? -half : Math.max(-half, left - lean),
    to: right === undefined ? half : Math.min(half, right + lean),
  };
}

/** Un lienzo suelto del tamaño del pan, que mide en píxeles de juego desde su esquina. */
function breadCanvas(sharpness: number) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(BREAD.width * sharpness);
  canvas.height = Math.ceil(BREAD.height * sharpness);
  const context = canvas.getContext('2d', { willReadFrequently: sharpness === 1 })!;
  context.scale(sharpness, sharpness);
  return { canvas, context };
}

/** La silueta del pan encogida y rellena de miga: al recortarla queda un borde de corteza. */
function crumbOf(bread: HTMLImageElement): HTMLCanvasElement {
  const { canvas, context } = breadCanvas(SHARPNESS);
  const { crust } = CRUMB;
  context.drawImage(bread, crust, crust, BREAD.width - crust * 2, BREAD.height - crust * 2);
  context.globalCompositeOperation = 'source-in';
  context.fillStyle = css(PALETTE.crumb);
  context.fillRect(0, 0, BREAD.width, BREAD.height);
  return canvas;
}

/** Lee una vez la transparencia de la imagen para saber dónde hay pan. */
function silhouette(bread: HTMLImageElement): (x: number, y: number) => boolean {
  const { canvas, context } = breadCanvas(1);
  context.drawImage(bread, 0, 0, BREAD.width, BREAD.height);
  const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
  return (x, y) => {
    const column = Math.round(x + BREAD.width / 2);
    const row = Math.round(y + BREAD.height / 2);
    if (column < 0 || row < 0 || column >= width || row >= height) return false;
    return data[(row * width + column) * 4 + 3]! > 128;
  };
}

const css = (color: number) => `#${color.toString(16).padStart(6, '0')}`;
