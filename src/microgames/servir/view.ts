import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import type { Cup } from './logic';

/** Dibujo de "¡Sirve!", todo por código. Lee la lógica y la pinta: aquí no se decide nada. */

const PALETTE = {
  machine: 0xb04a34,
  machineDark: 0x7a2a20,
  machineShine: 0xd9745a,
  metal: 0xa09a92,
  metalShine: 0xd8d2c8,
  glass: 0xf0dfc8,
  coffee: 0x5a2e18,
  coffeeDark: 0x3c1d0e,
  crema: 0xc4924f,
  foam: 0xfbedd6,
  cheek: 0xe08a70,
  saucer: 0xf7dcc0,
  saucerShade: 0xddb66c,
  lamp: 0xe0c060,
};
const INK = 6;
/** Medidas sobre una zona de 388 px de alto; en hora punta se escalan. */
const HEIGHT = 388;
const NOZZLE_Y = 116;
const CUP = { top: 148, bottom: 352, topHalf: 140, bottomHalf: 108 };
/** Grosor del chorro con la cafetera normal. Crece con el cuadrado de la fuerza, para que se note. */
const STREAM = 15;
const POP_MS = 220;

export class CupView {
  private readonly machine: Phaser.GameObjects.Graphics;
  private readonly cupG: Phaser.GameObjects.Graphics;
  private readonly stream: Phaser.GameObjects.Graphics;
  /** Vapor y, al final, el remate: espuma, charco o cara triste. */
  private readonly steam: Phaser.GameObjects.Graphics;
  private readonly extra: Phaser.GameObjects.Graphics;
  private readonly s: number;
  private readonly cx: number;
  private touched = false;
  private destroyed = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly area: Phaser.Geom.Rectangle,
  ) {
    this.s = area.height / HEIGHT;
    this.cx = area.centerX;
    // El orden en que se crean es el orden en que se pintan.
    this.machine = scene.add.graphics();
    this.cupG = scene.add.graphics();
    this.stream = scene.add.graphics();
    this.steam = scene.add.graphics();
    this.extra = scene.add.graphics();
  }

  /** `timeMs` es tiempo de juego, para que el vapor y la tos se paren con la pausa. */
  draw(cup: Cup, timeMs: number): void {
    this.touched ||= cup.state !== 'idle';
    this.drawMachine(cup, timeMs);
    this.drawCup(cup, cup.level);
    this.drawStream(cup, timeMs);
    this.drawSteam(cup.level, timeMs);
  }

  /** Remate: espuma sonriente, café desbordado o taza triste. Ya no habrá `update`. */
  finish(cup: Cup, timeMs: number): void {
    this.draw(cup, timeMs);
    this.stream.clear();
    if (cup.state === 'filled') return this.foam(cup.level);
    this.steam.clear();
    if (cup.state === 'spilled') return this.spill(cup);
    this.sadFace();
  }

  /** Se puede llamar más de una vez. */
  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    for (const object of [this.machine, this.cupG, this.stream, this.steam, this.extra]) {
      this.scene.tweens.killTweensOf(object);
      object.destroy();
    }
  }

  // ── Medidas ───────────────────────────────────────────────────────────────────────────────────────

  private y(units: number): number {
    return this.area.y + units * this.s;
  }

  /** Altura en pantalla de un nivel de café. */
  private levelY(level: number): number {
    return this.y(CUP.bottom - level * (CUP.bottom - CUP.top));
  }

  /** Medio ancho de la taza a esa altura: se estrecha hacia abajo. */
  private half(level: number): number {
    return (CUP.bottomHalf + (CUP.topHalf - CUP.bottomHalf) * level) * this.s;
  }

  /** La parte de la taza entre dos niveles. */
  private slice(from: number, to: number): Phaser.Math.Vector2[] {
    const { cx } = this;
    return [
      [cx - this.half(to), this.levelY(to)],
      [cx + this.half(to), this.levelY(to)],
      [cx + this.half(from), this.levelY(from)],
      [cx - this.half(from), this.levelY(from)],
    ].map(([x, y]) => new Phaser.Math.Vector2(x, y));
  }

  /**
   * Rellena un tramo de la taza con un color opaco. Las piezas se solapan un píxel: como polígono único,
   * Phaser deja una costura en diagonal.
   */
  private fillSlice(g: Phaser.GameObjects.Graphics, color: number, from: number, to: number): void {
    const { cx } = this;
    const [low, high] = [this.levelY(from), this.levelY(to)];
    const [narrow, wide] = [this.half(from), this.half(to)];
    g.fillStyle(color).fillRect(cx - narrow, high, narrow * 2, low - high);
    for (const side of [-1, 1]) {
      const inner = cx + side * (narrow - 1);
      g.fillTriangle(inner, high, cx + side * wide, high, inner, low);
    }
  }

  // ── Piezas ────────────────────────────────────────────────────────────────────────────────────────

  private drawMachine(cup: Cup, timeMs: number): void {
    const { s, cx } = this;
    const g = this.machine.clear();
    const coughing = cup.strength > 1;
    const shake = coughing ? Math.sin(timeMs / 18) * 4 * s : 0;
    const box = (
      x: number,
      y: number,
      width: number,
      height: number,
      color: number,
      radius: number,
    ) => {
      const rect = [cx + x * s, this.y(y), width * s, height * s, radius * s] as const;
      g.fillStyle(color).fillRoundedRect(...rect);
      g.lineStyle(INK, COLORS.ink).strokeRoundedRect(...rect);
    };
    // Mostrador, columna y base.
    box(-330, 362, 600, 20, PALETTE.machineDark, 8);
    box(-280, 40, 76, 326, PALETTE.machine, 14);
    g.fillStyle(PALETTE.machineShine).fillRoundedRect(
      cx - 268 * s,
      this.y(108),
      12 * s,
      230 * s,
      6,
    );

    // Cabeza, que tiembla con la tos.
    g.save();
    g.translateCanvas(shake, 0);
    box(-292, 12, 370, 78, PALETTE.machine, 24);
    g.fillStyle(PALETTE.machineShine).fillRoundedRect(cx - 268 * s, this.y(22), 320 * s, 10 * s, 4);
    // Boquilla: se hincha cuando empuja fuerte.
    const nozzle = 20 * cup.strength;
    box(-34, 88, 68, 14, PALETTE.metal, 4);
    box(-nozzle, 100, nozzle * 2, NOZZLE_Y - 100, PALETTE.metalShine, 3);

    // Manómetro: la aguja marca la fuerza.
    const [gx, gy, r] = [cx - 160 * s, this.y(54), 26 * s];
    g.fillStyle(PALETTE.foam).fillCircle(gx, gy, r);
    g.lineStyle(INK, COLORS.ink).strokeCircle(gx, gy, r);
    const angle = -Math.PI / 2 + (cup.strength - 1) * 3;
    g.lineStyle(5, PALETTE.machineDark).lineBetween(
      gx,
      gy,
      gx + Math.cos(angle) * r * 0.8,
      gy + Math.sin(angle) * r * 0.8,
    );
    g.fillStyle(COLORS.ink).fillCircle(gx, gy, 4 * s);

    // Botón: late hasta que se pulsa por primera vez y se enciende mientras cae café.
    const pouring = cup.state === 'pouring';
    const beat = this.touched ? 1 : 1 + Math.abs(Math.sin(timeMs / 180)) * 0.18;
    const [bx, by] = [cx + 32 * s, this.y(54)];
    g.fillStyle(pouring ? PALETTE.lamp : PALETTE.foam).fillCircle(bx, by, 17 * s * beat);
    g.lineStyle(INK, COLORS.ink).strokeCircle(bx, by, 17 * s * beat);
    g.restore();

    // Resoplidos de la cafetera al toser.
    if (!coughing) return;
    // Una sola nube pegada a la máquina: sueltas parecerían un bocadillo de pensamiento.
    const puff = Math.sin(timeMs / 60) * 4;
    for (const [grow, color] of [
      [INK, COLORS.ink],
      [0, PALETTE.metalShine],
    ] as const) {
      g.fillStyle(color);
      for (const [x, y, radius] of [
        [94, 52, 13],
        [116, 44, 19],
        [142, 50, 16],
        [120, 62, 15],
      ] as const) {
        g.fillCircle(cx + (x + puff) * s, this.y(y), radius * s + grow);
      }
    }
  }

  private drawCup(cup: Cup, level: number): void {
    const { s, cx } = this;
    const g = this.cupG.clear();
    // Plato.
    g.fillStyle(PALETTE.saucer).fillEllipse(cx, this.y(360), 330 * s, 30 * s);
    g.lineStyle(INK, COLORS.ink).strokeEllipse(cx, this.y(360), 330 * s, 30 * s);
    // Asa.
    const [ax, ay] = [cx + 116 * s, this.y(234)];
    for (const [width, color] of [
      [30 * s + INK * 2, COLORS.ink],
      [30 * s, PALETTE.saucer],
    ] as const) {
      g.lineStyle(width, color).beginPath();
      g.arc(ax, ay, 46 * s, -Math.PI / 2, Math.PI / 2).strokePath();
    }
    // Cristal y café.
    const body = this.slice(0, 1);
    this.fillSlice(g, PALETTE.glass, 0, 1);
    if (level > 0) {
      this.fillSlice(g, PALETTE.coffee, 0, level);
      this.fillSlice(g, PALETTE.coffeeDark, 0, Math.min(level, 0.12));
      const thick = Math.min(14 * s, level * (CUP.bottom - CUP.top) * s);
      g.fillStyle(PALETTE.crema).fillRect(
        cx - this.half(level) + 2,
        this.levelY(level),
        this.half(level) * 2 - 4,
        thick,
      );
    }
    this.drawBand(g, cup);
    // Brillo y contorno.
    g.fillStyle(0xffffff, 0.35).fillRoundedRect(
      cx - 98 * s,
      this.y(CUP.top + 16),
      16 * s,
      150 * s,
      8 * s,
    );
    g.lineStyle(INK + 2, COLORS.ink).strokePoints(body, true, true);
    g.fillStyle(PALETTE.saucer).fillRoundedRect(
      cx - 148 * s,
      this.y(CUP.top - 10),
      296 * s,
      13 * s,
      6 * s,
    );
    g.lineStyle(4, COLORS.ink).strokeRoundedRect(
      cx - 148 * s,
      this.y(CUP.top - 10),
      296 * s,
      13 * s,
      6 * s,
    );
  }

  /** La franja buena, con la línea en el centro y una flecha a cada lado. */
  private drawBand(g: Phaser.GameObjects.Graphics, cup: Cup): void {
    const { s, cx } = this;
    const { bandBottom, bandTop, target } = cup;
    g.fillStyle(COLORS.good, 0.6).fillPoints(this.slice(bandBottom, bandTop), true);
    for (const edge of [bandBottom, bandTop]) {
      const [y, half] = [this.levelY(edge), this.half(edge)];
      for (let x = -half + 6; x < half - 6; x += 24 * s) {
        g.lineStyle(3, COLORS.ink).lineBetween(cx + x, y, cx + Math.min(x + 13 * s, half - 6), y);
      }
    }
    const [y, half] = [this.levelY(target), this.half(target)];
    g.lineStyle(9, COLORS.ink).lineBetween(cx - half, y, cx + half, y);
    g.lineStyle(4, PALETTE.lamp).lineBetween(cx - half, y, cx + half, y);
    for (const side of [-1, 1]) {
      const tip = cx + side * (half + 6 * s);
      const back = tip + side * 38 * s;
      const arrow = [
        [tip, y],
        [back, y - 20 * s],
        [back, y + 20 * s],
      ].map(([px, py]) => new Phaser.Math.Vector2(px, py));
      g.fillStyle(PALETTE.lamp).fillPoints(arrow, true);
      g.lineStyle(4, COLORS.ink).strokePoints(arrow, true, true);
    }
  }

  /** El chorro. Al soltar, su parte de arriba se desprende de la boquilla y cae. */
  private drawStream(cup: Cup, timeMs: number): void {
    const g = this.stream.clear();
    if (cup.state !== 'pouring' && cup.state !== 'dripping') return;
    const { s, cx } = this;
    const surface = this.levelY(cup.level);
    const from = Phaser.Math.Linear(this.y(NOZZLE_Y), surface, cup.tail * 0.8);
    const width = STREAM * s * cup.strength ** 2;
    g.fillStyle(COLORS.ink).fillRect(cx - width / 2 - 3, from, width + 6, surface - from);
    g.fillStyle(PALETTE.coffee).fillRect(cx - width / 2, from, width, surface - from);
    g.fillStyle(PALETTE.crema).fillRect(cx - width / 4, from, width / 6, surface - from);
    // Salpicaduras donde cae.
    for (let i = 0; i < 4; i++) {
      const t = (timeMs / 170 + i / 4) % 1;
      const side = i % 2 ? 1 : -1;
      g.fillStyle(PALETTE.crema).fillCircle(
        cx + side * (width / 2 + t * 30 * s),
        surface - Math.sin(t * Math.PI) * 20 * s,
        (5 - t * 3) * s * cup.strength,
      );
    }
  }

  private drawSteam(level: number, timeMs: number): void {
    const g = this.steam.clear();
    if (level < 0.04) return;
    const surface = this.levelY(level);
    for (const [i, offset] of [-70, 62, -36].entries()) {
      const rise = (timeMs / 1300 + i / 3) % 1;
      const points = Array.from({ length: 13 }, (_, k) => {
        const y = surface - (8 + rise * 36 + k * 3.5) * this.s;
        const x = this.cx + (offset + Math.sin(k * 0.55 + timeMs / 220 + i) * 8) * this.s;
        return new Phaser.Math.Vector2(x, Math.max(this.y(104), y));
      });
      // Borde de tinta suave: el vapor claro no se ve sobre el cristal claro.
      g.lineStyle(10 * this.s, COLORS.ink, 0.22 * (1 - rise)).strokePoints(points, false);
      g.lineStyle(6 * this.s, COLORS.smoke, 1 - rise).strokePoints(points, false);
    }
  }

  // ── Remates ───────────────────────────────────────────────────────────────────────────────────────

  /** Un montículo de espuma con carita feliz, que asoma con un bote. */
  private foam(level: number): void {
    const { s } = this;
    const half = this.half(level) - 6 * s;
    const g = this.extra.clear().setPosition(this.cx, this.levelY(level));
    const lumps = [
      [-0.72, -4, 30],
      [0.72, -4, 30],
      [-0.4, -22, 42],
      [0.4, -22, 42],
      [0, -32, 52],
    ] as const;
    g.fillStyle(COLORS.ink);
    for (const [x, y, r] of lumps) g.fillCircle(x * half, y * s, (r + 5) * s);
    g.fillRoundedRect(-half - 5, -13 * s, half * 2 + 10, 36 * s, 14 * s);
    g.fillStyle(PALETTE.foam);
    for (const [x, y, r] of lumps) g.fillCircle(x * half, y * s, r * s);
    g.fillRoundedRect(-half, -8 * s, half * 2, 26 * s, 11 * s);
    for (const side of [-1, 1]) {
      g.fillStyle(PALETTE.cheek).fillEllipse(side * 46 * s, -14 * s, 24 * s, 13 * s);
      g.lineStyle(6, COLORS.ink).beginPath();
      g.arc(side * 25 * s, -30 * s, 11 * s, Math.PI, 0).strokePath();
    }
    g.fillStyle(COLORS.ink)
      .slice(0, -16 * s, 17 * s, 0, Math.PI)
      .fillPath();
    this.pop(this.extra);
  }

  /** La taza desborda: café por fuera y un charco en el mostrador. */
  private spill(cup: Cup): void {
    const { s, cx } = this;
    this.drawCup(cup, 1);
    const g = this.extra.clear().setPosition(cx, this.y(0));
    const blobs = (list: readonly (readonly [number, number, number, number])[]) => {
      g.fillStyle(COLORS.ink);
      for (const [x, y, w, h] of list) g.fillEllipse(x * s, y * s, w * s + 10, h * s + 10);
      g.fillStyle(PALETTE.coffee);
      for (const [x, y, w, h] of list) g.fillEllipse(x * s, y * s, w * s, h * s);
    };
    // Charco.
    blobs([
      [0, 364, 370, 28],
      [-175, 370, 110, 18],
      [180, 368, 130, 22],
      [260, 374, 34, 10],
    ]);
    // Borbotón sobre el borde y regueros por los lados.
    blobs([
      [0, 140, 270, 30],
      [-60, 132, 90, 34],
      [55, 134, 70, 30],
      [-136, 184, 30, 92],
      [-130, 236, 22, 34],
      [134, 172, 26, 68],
      [58, 182, 20, 66],
    ]);
    // Gotas que saltan.
    blobs([
      [-176, 122, 20, 20],
      [-206, 156, 13, 13],
      [172, 116, 18, 18],
      [206, 150, 12, 12],
    ]);
    g.fillStyle(PALETTE.crema).fillEllipse(-20 * s, 136 * s, 120 * s, 9 * s);
    this.pop(this.extra);
  }

  private sadFace(): void {
    const { s, cx } = this;
    const g = this.extra.clear().setPosition(cx, this.y(262));
    for (const side of [-1, 1]) {
      const x = side * 40 * s;
      g.fillStyle(0xffffff).fillCircle(x, -12 * s, 19 * s);
      g.lineStyle(4, COLORS.ink).strokeCircle(x, -12 * s, 19 * s);
      g.fillStyle(COLORS.ink).fillCircle(x, -5 * s, 8 * s);
    }
    for (const [width, color] of [
      [14, PALETTE.foam],
      [7, COLORS.ink],
    ] as const) {
      g.lineStyle(width * s, color).beginPath();
      g.arc(0, 56 * s, 30 * s, Math.PI + 0.5, -0.5).strokePath();
    }
    this.pop(this.extra);
  }

  private pop(target: Phaser.GameObjects.Graphics): void {
    target.setScale(0.9);
    this.scene.tweens.add({ targets: target, scale: 1, duration: POP_MS, ease: 'Back.easeOut' });
  }
}
