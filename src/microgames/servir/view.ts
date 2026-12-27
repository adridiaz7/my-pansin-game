import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import type { Cup } from './logic';
import machineUrl from './assets/servir_cafetera.webp';
import { Stamps } from '../stamps';
import puffUrl from '../assets/vapor.webp';
import wispUrl from '../assets/vapor_voluta.webp';
import cupUrl from './assets/servir_taza.webp';
import trayUrl from './assets/servir_base.webp';
import coffeeUrl from './assets/servir_cafe.webp';
import foamUrl from './assets/servir_espuma.webp';

/**
 * Dibujo de "¡Sirve!": la cafetera, la taza, el café y la espuma son imágenes; la aguja, el chorro y las caras, por código.
 * Lee la lógica y la pinta: aquí no se decide nada.
 */

const PALETTE = {
  machineDark: 0x7a2a20,
  metalShine: 0xd8d2c8,
  coffee: 0x5a2e18,
  crema: 0xc4924f,
  foam: 0xfbedd6,
  cheek: 0xe08a70,
  lamp: 0xe0c060,
};
/** Medidas sobre una zona de 388 px de alto; en hora punta se escalan. */
const HEIGHT = 388;
const NOZZLE_Y = 118;
const CUP = { top: 148, bottom: 352, half: 140 };
/** Cuánto se estrecha la taza dibujada a cada nivel: [nivel, parte del ancho de la boca]. */
const PROFILE = [
  [0, 0.6],
  [0.08, 0.7],
  [0.2, 0.79],
  [0.5, 0.92],
  [1, 1],
] as const;
/** El café deja ver un borde de loza a cada lado, como si la taza estuviera cortada. */
const INSIDE = 0.91;
/** La taza en su archivo, de 0 a 1: centro y ancho de la boca, su altura y la de la base. */
const CUP_ART = { key: 'servir-taza', x: 0.428, width: 0.71, top: 0.021, bottom: 0.858 };
/**
 * La cafetera, en píxeles de su archivo. Va en tres trozos: cabeza, columna y base. La columna es lisa y
 * se estira, para que la boquilla quede por encima de la taza y la base, en el mostrador.
 */
const MACHINE = {
  key: 'servir-cafetera',
  scale: 0.46,
  head: 280,
  base: 405,
  spout: 440,
  gauge: { x: 143, y: 178, r: 38 },
  button: { x: 413, y: 138, r: 26 },
  floor: 376,
};
/** Grosor del chorro con la cafetera normal. Crece con el cuadrado de la fuerza, para que se note. */
const STREAM = 15;
const POP_MS = 220;
const COFFEE = 'servir-cafe';
/** El café recortado con la forma de la taza llena; se enseña hasta el nivel que toque. */
const COFFEE_CUT = 'servir-cafe-taza';
/** La parte de arriba de su imagen es la crema, que aquí va por separado. */
const COFFEE_FROM = 0.16;
const FOAM = 'servir-espuma';
/** La bandeja: sus puntas no se estiran. */
const TRAY = { key: 'servir-base', y: 360, width: 600, height: 26, ends: 60 };

export function preloadCup(scene: Phaser.Scene): void {
  scene.load.image(MACHINE.key, machineUrl);
  scene.load.image(CUP_ART.key, cupUrl);
  scene.load.image(TRAY.key, trayUrl);
  scene.load.image(COFFEE, coffeeUrl);
  scene.load.image(FOAM, foamUrl);
  scene.load.image(VAPOR.puff, puffUrl);
  scene.load.image(VAPOR.wisp, wispUrl);
}

const VAPOR = { puff: 'servir-vapor', wisp: 'servir-voluta' };

export class CupView {
  private readonly counter: Phaser.GameObjects.NineSlice;
  /** Los tres trozos de la cafetera y, encima, la aguja, el botón y la boquilla. */
  private readonly machine: Phaser.GameObjects.Container;
  private readonly dials: Phaser.GameObjects.Graphics;
  private readonly cupArt: Phaser.GameObjects.Image;
  private readonly coffee: Phaser.GameObjects.Image;
  private readonly cupG: Phaser.GameObjects.Graphics;
  private readonly stream: Phaser.GameObjects.Graphics;
  /** El vapor del café y los resoplidos de la cafetera. */
  private readonly cough: Stamps;
  /** Vapor y, al final, el remate: espuma, charco o cara triste. */
  private readonly steam: Stamps;
  private readonly foamArt: Phaser.GameObjects.Image;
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
    this.counter = this.tray();
    this.dials = scene.add.graphics();
    this.machine = scene.add.container(0, 0, [...this.machineParts(), this.dials]);
    const { key, x, width, top, bottom } = CUP_ART;
    const height = ((CUP.bottom - CUP.top) * this.s) / (bottom - top);
    this.cupArt = scene.add
      .image(this.cx, this.y(CUP.top) - top * height, key)
      .setOrigin(x, 0)
      .setDisplaySize((CUP.half * 2 * this.s) / width, height);
    this.coffee = this.fullCup();
    this.cupG = scene.add.graphics();
    this.cough = new Stamps(scene);
    this.stream = scene.add.graphics();
    this.steam = new Stamps(scene);
    this.foamArt = scene.add.image(0, 0, FOAM).setOrigin(0.5, 1).setVisible(false);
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
    this.steam.destroy();
    this.cough.destroy();
    const { counter, machine, cupArt, coffee, cupG, stream, foamArt, extra } = this;
    for (const object of [counter, machine, cupArt, coffee, cupG, stream, foamArt, extra]) {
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

  /** Medio ancho del café a esa altura: sigue la curva de la taza. */
  private half(level: number): number {
    const next = Math.max(
      1,
      PROFILE.findIndex(([at]) => at >= level),
    );
    const [[from, narrow], [to, wide]] = [PROFILE[next - 1]!, PROFILE[next]!];
    const part = Phaser.Math.Linear(narrow, wide, (level - from) / (to - from));
    return CUP.half * INSIDE * part * this.s;
  }

  /** La parte de la taza entre dos niveles. */
  private slice(from: number, to: number): Phaser.Math.Vector2[] {
    const levels = Array.from({ length: 13 }, (_, i) => from + ((to - from) * i) / 12);
    const side = (sign: number) =>
      levels.map(
        (level) => new Phaser.Math.Vector2(this.cx + sign * this.half(level), this.levelY(level)),
      );
    return [...side(1), ...side(-1).reverse()];
  }

  /** La taza llena, para enseñar luego solo la parte de abajo. Se borra con su imagen. */
  private fullCup(): Phaser.GameObjects.Image {
    const { textures } = this.scene;
    const [left, top] = [this.cx - this.half(1), this.levelY(1)];
    const [width, height] = [this.half(1) * 2, this.levelY(0) - top];
    const canvas = textures.createCanvas(COFFEE_CUT, Math.ceil(width * 2), Math.ceil(height * 2))!;
    const g = canvas.getContext();
    g.scale(2, 2);
    g.beginPath();
    for (const { x, y } of this.slice(0, 1)) g.lineTo(x - left, y - top);
    g.clip();
    const image = textures.get(COFFEE).getSourceImage() as HTMLImageElement;
    const from = image.height * COFFEE_FROM;
    g.drawImage(image, 0, from, image.width, image.height - from, 0, 0, width, height);
    canvas.refresh();
    const cup = this.scene.add.image(left, top, COFFEE_CUT).setOrigin(0).setScale(0.5);
    cup.once('destroy', () => {
      if (textures.exists(COFFEE_CUT)) textures.remove(COFFEE_CUT);
    });
    return cup;
  }

  // ── Piezas ────────────────────────────────────────────────────────────────────────────────────────

  /** Se estira por el centro, para que las puntas no se deformen. */
  private tray(): Phaser.GameObjects.NineSlice {
    const { key, y, width, height, ends } = TRAY;
    const scale = (height * this.s) / this.scene.textures.get(key).getSourceImage().height;
    const long = (width * this.s) / scale;
    return this.scene.add
      .nineslice(this.cx - 330 * this.s, this.y(y), key, undefined, long, undefined, ends, ends)
      .setOrigin(0)
      .setScale(scale);
  }

  /** Cabeza, columna estirada y base, colocadas para que la boquilla caiga en el centro de la taza. */
  private machineParts(): Phaser.GameObjects.Image[] {
    const { key, scale, head, base, spout, floor } = MACHINE;
    const texture = this.scene.textures.get(key);
    const { width, height } = texture.getSourceImage();
    const baseTop = floor - (height - base) * scale;
    return (
      [
        ['cabeza', 0, head, 0, head * scale],
        ['columna', head, base, head * scale, baseTop],
        ['base', base, height, baseTop, floor],
      ] as const
    ).map(([frame, from, to, top, bottom]) => {
      if (!texture.has(frame)) texture.add(frame, 0, 0, from, width, to - from);
      return this.scene.add
        .image(this.cx - spout * scale * this.s, this.y(top), key, frame)
        .setOrigin(0)
        .setScale(scale * this.s, ((bottom - top) / (to - from)) * this.s);
    });
  }

  private drawMachine(cup: Cup, timeMs: number): void {
    const { s, cx } = this;
    const coughing = cup.strength > 1;
    this.machine.setX(coughing ? Math.sin(timeMs / 18) * 4 * s : 0);

    const g = this.dials.clear();
    const at = (x: number, y: number) =>
      [cx + (x - MACHINE.spout) * MACHINE.scale * s, this.y(y * MACHINE.scale)] as const;
    // Boquilla: se hincha cuando empuja fuerte.
    const nozzle = 9 * cup.strength;
    const tip = [cx - nozzle * s, this.y(NOZZLE_Y - 14), nozzle * 2 * s, 14 * s, 3] as const;
    g.fillStyle(PALETTE.metalShine).fillRoundedRect(...tip);
    g.lineStyle(4, COLORS.ink).strokeRoundedRect(...tip);

    // Manómetro: tapa la aguja del dibujo con otra, que marca la fuerza.
    const { gauge, button } = MACHINE;
    const [gx, gy] = at(gauge.x, gauge.y);
    const r = gauge.r * MACHINE.scale * s;
    g.fillStyle(PALETTE.foam).fillCircle(gx, gy, r);
    const angle = -Math.PI / 2 + (cup.strength - 1) * 3;
    const [nx, ny] = [gx + Math.cos(angle) * r * 0.85, gy + Math.sin(angle) * r * 0.85];
    g.lineStyle(5, PALETTE.machineDark).lineBetween(gx, gy, nx, ny);
    g.fillStyle(COLORS.ink).fillCircle(gx, gy, 4 * s);

    // Botón: late hasta que se pulsa por primera vez y se enciende mientras cae café.
    const pouring = cup.state === 'pouring';
    const beat = this.touched ? 1 : 1 + Math.abs(Math.sin(timeMs / 180)) * 0.3;
    const [bx, by] = at(button.x, button.y);
    const size = button.r * MACHINE.scale * s * beat;
    g.fillStyle(pouring ? PALETTE.lamp : PALETTE.foam).fillCircle(bx, by, size);
    g.lineStyle(4, COLORS.ink).strokeCircle(bx, by, size);

    // Resoplidos de la cafetera al toser.
    this.cough.clear();
    if (!coughing) return;
    const puff = Math.sin(timeMs / 60) * 4;
    for (const [x, y, width] of [
      [62, 54, 34],
      [90, 46, 54],
    ] as const) {
      this.cough.put(VAPOR.puff, cx + (x + puff) * s, this.y(y), width * s, width * 0.94 * s);
    }
  }

  /** El café dentro de la taza, con la franja que hay que alcanzar. */
  private drawCup(cup: Cup, level: number): void {
    const { s, cx } = this;
    const g = this.cupG.clear();
    const { width, height } = this.coffee;
    this.coffee.setVisible(level > 0).setCrop(0, (1 - level) * height, width, level * height);
    if (level > 0) {
      const thick = Math.min(14 * s, level * (CUP.bottom - CUP.top) * s);
      const half = this.half(level);
      g.fillStyle(PALETTE.crema).fillRect(cx - half, this.levelY(level), half * 2, thick);
      g.lineStyle(4, COLORS.ink).strokePoints(this.slice(0, level), true, true);
    }
    this.drawBand(g, cup);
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
    this.steam.clear();
    if (level < 0.04) return;
    const { s } = this;
    const surface = this.levelY(level);
    for (const [i, offset] of [-70, 62, -36].entries()) {
      const rise = (timeMs / 1300 + i / 3) % 1;
      const [width, height] = [(16 + rise * 12) * s, (20 + rise * 15) * s];
      const x = this.cx + (offset + Math.sin(timeMs / 260 + i) * 6) * s;
      const y = Math.max(this.y(104) + height / 2, surface - (18 + rise * 42) * s);
      // Entra y sale poco a poco: de golpe parecería un parpadeo.
      const alpha = Math.min(1, rise * 5, (1 - rise) * 1.6) * 0.9;
      this.steam.put(VAPOR.wisp, x, y, width, height, { alpha });
    }
  }

  // ── Remates ───────────────────────────────────────────────────────────────────────────────────────

  /** Un montículo de espuma con carita feliz, que asoma con un bote. */
  private foam(level: number): void {
    const { s } = this;
    const half = this.half(level) - 6 * s;
    const g = this.extra.clear().setPosition(this.cx, this.levelY(level));
    this.foamArt
      .setVisible(true)
      .setPosition(this.cx, this.levelY(level) + 26 * s)
      .setDisplaySize(half * 2 + 24 * s, 122 * s);
    for (const side of [-1, 1]) {
      g.fillStyle(PALETTE.cheek).fillEllipse(side * 46 * s, -14 * s, 24 * s, 13 * s);
      g.lineStyle(6, COLORS.ink).beginPath();
      g.arc(side * 25 * s, -30 * s, 11 * s, Math.PI, 0).strokePath();
    }
    g.fillStyle(COLORS.ink)
      .slice(0, -16 * s, 17 * s, 0, Math.PI)
      .fillPath();
    this.pop(this.extra);
    this.pop(this.foamArt);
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

  private pop(target: Phaser.GameObjects.Graphics | Phaser.GameObjects.Image): void {
    const { scaleX, scaleY } = target;
    target.setScale(scaleX * 0.9, scaleY * 0.9);
    this.scene.tweens.add({
      targets: target,
      scaleX,
      scaleY,
      duration: POP_MS,
      ease: 'Back.easeOut',
    });
  }
}
