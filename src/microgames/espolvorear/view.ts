import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import type { Donut, Point, Sugaring } from './logic';

/** Dibujo de "¡Espolvorea!". Lee el estado de la lógica y lo pinta: aquí no se decide nada. */

const PALETTE = {
  dough: 0xa8622c,
  doughLight: 0xd29a52,
  doughShine: 0xe8bf7c,
  hole: 0x4a2618,
  sugar: 0xfbf3e4,
  sugarShade: 0xd9cbb4,
  tray: 0xa09a92,
  trayShine: 0xc9c3ba,
  belt: 0x444046,
  beltSlat: 0x66606a,
  glass: 0x7c9cb0,
  cap: 0xa09a92,
  warning: 0xd98a3a,
  star: 0xe0c060,
  arrow: 0xf7dcc0,
};
const INK = 5;
/** Ángulo áureo: reparte las motas sin que se vea una rejilla, y siempre igual. */
const GOLDEN_ANGLE = 2.39996;
const HOLE = { rx: 28, ry: 20, y: -6 };
/** El azucarero: cuánto se separa del dedo, cuánto ocupa girado y dónde está la boca. */
const SHAKER = { above: 40, reach: 62, mouth: 46, lean: -0.3, hintSwing: 22 };
const GAUGE = { width: 156, height: 18, below: 32, over: 1.12 };
const GRAIN = { fallMs: 260, every: 6 };
const HOP = { ms: 260, rise: 18 };

interface Grain {
  x: number;
  from: number;
  to: number;
  atMs: number;
}

export class SugarView {
  private readonly stand: Phaser.GameObjects.Graphics;
  private readonly donuts: Phaser.GameObjects.Graphics[];
  private readonly gauges: Phaser.GameObjects.Graphics;
  private readonly grainLayer: Phaser.GameObjects.Graphics;
  private readonly shaker: Phaser.GameObjects.Graphics;
  private readonly hint: Phaser.GameObjects.Graphics;
  private readonly extras: Phaser.GameObjects.Graphics[] = [];
  /** Cobertura dibujada de cada una, para no repintar lo que no cambia. */
  private readonly painted: number[];
  private readonly readyAtMs: number[];
  private grains: Grain[] = [];
  private spawned = 0;
  private finger: Point | undefined;
  private touched = false;
  private lastPoured = 0;
  private pending = 0;
  private tilt = 0;
  private lastX = 0;
  private finished = false;
  private destroyed = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly area: Phaser.Geom.Rectangle,
    game: Sugaring,
  ) {
    // El orden en que se crean es el orden en que se pintan.
    this.stand = scene.add.graphics().setPosition(area.x, area.y);
    this.donuts = game.donuts.map(() => scene.add.graphics());
    this.gauges = scene.add.graphics().setPosition(area.x, area.y);
    this.grainLayer = scene.add.graphics().setPosition(area.x, area.y);
    this.shaker = scene.add.graphics();
    this.hint = scene.add.graphics().setPosition(area.x, area.y);
    this.painted = game.donuts.map(() => -1);
    this.readyAtMs = game.donuts.map(() => -Infinity);
    this.lastX = game.donuts[0]!.x;
  }

  /** El dedo que sujeta el azucarero, en coordenadas de la zona. Al soltarlo, se queda donde estaba. */
  pointAt(point: Point): void {
    this.finger = point;
    this.touched = true;
  }

  /** `timeMs` es tiempo de juego, para que todo se pare con la pausa. */
  draw(game: Sugaring, conveyor: boolean, timeMs: number): void {
    if (this.finished) return;
    this.drawStand(game, conveyor);
    game.donuts.forEach((donut, i) => {
      if (donut.ready && this.readyAtMs[i] === -Infinity) this.readyAtMs[i] = timeMs;
      const hop = (timeMs - this.readyAtMs[i]!) / HOP.ms;
      const lift = hop >= 0 && hop < 1 ? Math.sin(hop * Math.PI) * HOP.rise : 0;
      this.paint(game, i);
      this.donuts[i]!.setPosition(this.area.x + donut.x, this.area.y + donut.y - lift);
    });
    this.drawGauges(game, timeMs);
    this.drawShaker(game, timeMs);
    this.drawGrains(game, timeMs);
  }

  /** Remate. Ya no habrá `update`: lo que se mueva a partir de aquí son tweens. */
  finish(game: Sugaring, conveyor: boolean, timeMs: number): void {
    this.draw(game, conveyor, timeMs);
    this.finished = true;
    this.grainLayer.clear();
    this.hint.clear();
    if (game.result!.success) this.celebrate(game);
    else if (game.buried !== undefined) this.puff(game.donuts[game.buried]!, game.buried);
  }

  /** Se puede llamar más de una vez. */
  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    const drawn = [this.stand, ...this.donuts, this.gauges, this.grainLayer, this.shaker];
    for (const object of [...drawn, this.hint, ...this.extras]) {
      this.scene.tweens.killTweensOf(object);
      object.destroy();
    }
  }

  /** La bandeja quieta o la cinta que corre con las rosquillas. */
  private drawStand(game: Sugaring, conveyor: boolean): void {
    const g = this.stand.clear();
    const first = game.donuts[0]!;
    const last = game.donuts.at(-1)!;
    const top = first.y + first.ry * 0.25;
    const height = first.ry * 0.9;
    const x = conveyor ? 8 : first.x - first.rx - 34;
    const width = conveyor ? this.area.width - 16 : last.x + last.rx + 34 - x;
    const round = conveyor ? height / 2 : 18;

    g.fillStyle(conveyor ? PALETTE.belt : PALETTE.tray).fillRoundedRect(
      x,
      top,
      width,
      height,
      round,
    );
    if (conveyor) {
      // Listones que avanzan con las rosquillas, y un rodillo en cada punta.
      const shift = ((first.x % 46) + 46) % 46;
      g.lineStyle(6, PALETTE.beltSlat);
      for (let at = x + height + shift; at < x + width - height; at += 46) {
        g.lineBetween(at, top + 8, at - 14, top + height - 8);
      }
      for (const cx of [x + height / 2, x + width - height / 2]) {
        g.fillStyle(PALETTE.tray).fillCircle(cx, top + height / 2, height / 2 - 9);
        g.lineStyle(INK, COLORS.ink).strokeCircle(cx, top + height / 2, height / 2 - 9);
        const turn = first.x / 30;
        const [dx, dy] = [Math.cos(turn), Math.sin(turn)].map((v) => v * (height / 2 - 14));
        g.lineBetween(cx - dx!, top + height / 2 - dy!, cx + dx!, top + height / 2 + dy!);
      }
    } else {
      g.fillStyle(PALETTE.trayShine).fillRoundedRect(x + 18, top + height - 20, width - 36, 7, 3);
    }
    g.lineStyle(INK, COLORS.ink).strokeRoundedRect(x, top, width, height, round);
  }

  private paint(game: Sugaring, i: number): void {
    const { rx, ry, coverage } = game.donuts[i]!;
    const buried = game.buried === i;
    if (this.painted[i] === coverage && !buried) return;
    this.painted[i] = coverage;
    const g = this.donuts[i]!.clear();

    g.fillStyle(COLORS.ink, 0.3).fillEllipse(0, ry * 0.3, rx * 2.1, ry * 1.7);
    g.fillStyle(COLORS.ink).fillEllipse(0, 0, (rx + INK) * 2, (ry + INK) * 2);
    g.fillStyle(PALETTE.doughLight).fillEllipse(0, 0, rx * 2, ry * 2);
    // Arriba tostada; abajo queda la franja clara de la fritura.
    g.fillStyle(PALETTE.dough).fillEllipse(0, -7, rx * 1.92, ry * 1.76);
    g.fillStyle(PALETTE.doughShine).fillEllipse(-rx * 0.45, -ry * 0.5, rx * 0.4, ry * 0.18);
    this.hole(g);
    if (buried) return this.mound(g, rx, ry);

    const covered = Math.min(1, coverage);
    if (coverage >= 1 - 1e-9) return this.frosted(g, rx, ry, (coverage - 1) / (game.limit - 1));

    // Primero manchas blancas y encima motas sueltas.
    const patches = Math.floor(Math.max(0, covered - 0.35) * 22);
    g.fillStyle(PALETTE.sugar);
    for (let k = 0; k < patches; k++) {
      const { x, y } = ring(k, rx, ry);
      for (const [dx, dy, r] of [
        [0, 0, 11],
        [12, 3, 7],
        [-9, 5, 8],
      ] as const) {
        g.fillCircle(x + dx, y + dy, r);
      }
    }
    const specks = Math.ceil(covered * 90);
    for (let k = 0; k < specks; k++) {
      const { x, y } = ring(k + 3, rx, ry);
      g.fillStyle(PALETTE.sugar).fillCircle(x, y, 2.5 + (k % 3));
    }
  }

  private hole(g: Phaser.GameObjects.Graphics): void {
    g.fillStyle(PALETTE.hole).fillEllipse(0, HOLE.y, HOLE.rx * 2, HOLE.ry * 2);
    g.lineStyle(INK, COLORS.ink).strokeEllipse(0, HOLE.y, HOLE.rx * 2, HOLE.ry * 2);
  }

  /** Capa blanca entera y, a partir de ahí, montoncitos que avisan. `excess` va de 0 a 1. */
  private frosted(g: Phaser.GameObjects.Graphics, rx: number, ry: number, excess: number): void {
    const edge = Array.from({ length: 64 }, (_, k) => {
      const a = (k / 64) * Math.PI * 2;
      const wave = 0.85 + 0.05 * Math.sin(a * 9);
      return new Phaser.Math.Vector2(Math.cos(a) * rx * wave, Math.sin(a) * ry * wave - 6);
    });
    g.fillStyle(PALETTE.sugar).fillPoints(edge, true);
    g.lineStyle(3, COLORS.ink).strokePoints(edge, true, true);
    this.hole(g);
    g.fillStyle(PALETTE.sugarShade);
    for (let k = 0; k < 14; k++) {
      const { x, y } = ring(k, rx * 0.9, ry * 0.9);
      g.fillCircle(x, y, 3);
    }
    // Montoncitos redondos con su sombra: cuantos más y más altos, más cerca de enterrarla.
    const heaps = Math.ceil(Math.max(0, excess - 0.2) * 9);
    for (let k = 0; k < heaps; k++) {
      const { x, y } = ring(k * 2 + 1, rx * 0.95, ry * 0.95);
      const size = 17 + excess * 14;
      const dome = Array.from({ length: 13 }, (_, n) => {
        const t = (n / 12) * 2 - 1;
        const top = y - size * 0.95 * Math.cos((t * Math.PI) / 2);
        return new Phaser.Math.Vector2(x + t * size, top);
      });
      g.fillStyle(PALETTE.sugarShade).fillEllipse(x + 2, y + 1, size * 2.1, size * 0.4);
      g.fillStyle(PALETTE.sugar).fillPoints(dome, true);
      g.lineStyle(3, COLORS.ink).strokePoints(dome, false);
    }
  }

  /** Enterrada: un montón de azúcar por el que asoma la rosquilla. */
  private mound(g: Phaser.GameObjects.Graphics, rx: number, ry: number): void {
    const [half, base] = [rx * 0.86, ry * 0.5];
    const points = Array.from({ length: 33 }, (_, k) => {
      const t = (k / 32) * 2 - 1;
      const bump = 1 + 0.05 * Math.sin(k * 0.8);
      const height = ry * 1.55 * Math.cos((t * Math.PI) / 2) ** 0.8 * bump;
      return new Phaser.Math.Vector2(t * half, base - height + Math.abs(t) * 8);
    });
    g.fillStyle(PALETTE.sugar).fillPoints(points, true);
    g.fillEllipse(0, base + 4, half * 2, 34);
    g.lineStyle(INK, COLORS.ink).strokePoints(points, false);
    g.fillStyle(PALETTE.sugarShade);
    for (let k = 0; k < 40; k++) {
      // Grano repartido por el montón, más ancho abajo que arriba.
      const up = (k * 0.7549) % 1;
      const across = ((k * 0.5698) % 1) * 2 - 1;
      g.fillCircle(across * half * 0.8 * (1 - up * 0.8), base - up * ry, 2 + (k % 3));
    }
    // Pliegues del montón.
    g.lineStyle(3, COLORS.ink, 0.5);
    g.lineBetween(-half * 0.5, base - ry * 0.35, -half * 0.22, base - ry * 0.8);
    g.lineBetween(half * 0.55, base - ry * 0.25, half * 0.3, base - ry * 0.6);
  }

  /** Barra bajo cada una: blanco lo que lleva, verde lo que vale y rojo lo que la entierra. */
  private drawGauges(game: Sugaring, timeMs: number): void {
    const g = this.gauges.clear();
    const full = game.limit * GAUGE.over;
    game.donuts.forEach(({ x, y, ry, coverage, ready }, i) => {
      const left = x - GAUGE.width / 2;
      const top = y + ry + GAUGE.below - GAUGE.height / 2;
      const at = (value: number) => left + (Math.min(value, full) / full) * GAUGE.width;
      const bar = (from: number, to: number, color: number) =>
        g.fillStyle(color).fillRect(at(from), top, at(to) - at(from), GAUGE.height);

      g.fillStyle(COLORS.ink).fillRoundedRect(
        left - 5,
        top - 5,
        GAUGE.width + 10,
        GAUGE.height + 10,
        8,
      );
      bar(0, 1, PALETTE.belt);
      bar(1, game.limit, COLORS.good);
      bar(game.limit, full, COLORS.button);
      const nearly = coverage > 1 + (game.limit - 1) * 0.6;
      const color = game.buried === i ? COLORS.button : nearly ? PALETTE.warning : PALETTE.sugar;
      if (coverage > 0) bar(0, coverage, color);
      g.fillStyle(COLORS.ink).fillRect(at(1) - 2, top - 3, 4, GAUGE.height + 6);
      if (!ready || game.buried === i) return;
      g.lineStyle(3, PALETTE.star).strokeRoundedRect(
        left - 5,
        top - 5,
        GAUGE.width + 10,
        GAUGE.height + 10,
        8,
      );
      for (const [dx, dy, phase] of [
        [-0.95, -0.55, 0],
        [0.98, -0.35, 2],
        [0.6, -1.05, 4],
      ] as const) {
        const size = 11 + 4 * Math.sin(timeMs / 120 + phase);
        star(g, x + dx * 88, y + dy * ry, size);
      }
    });
  }

  private drawShaker(game: Sugaring, timeMs: number): void {
    const first = game.donuts[0]!;
    // Siempre por encima de las rosquillas, para que ni el dedo ni el azucarero las tapen.
    const maxY = first.y - first.ry - SHAKER.mouth - 14;
    const idle = !this.touched;
    const wiggle = idle ? Math.sin(timeMs / 70) * SHAKER.hintSwing : 0;
    const target = this.finger ?? { x: first.x + wiggle, y: maxY };
    const x = Phaser.Math.Clamp(target.x, SHAKER.reach, this.area.width - SHAKER.reach);
    const y = Phaser.Math.Clamp(
      target.y - (this.finger ? SHAKER.above : 0),
      SHAKER.reach,
      Math.max(SHAKER.reach, maxY),
    );
    this.tilt = Phaser.Math.Clamp(this.tilt * 0.7 + (x - this.lastX) * 0.01, -0.5, 0.5);
    this.lastX = x;
    this.shaker.setPosition(this.area.x + x, this.area.y + y).setRotation(SHAKER.lean + this.tilt);
    paintShaker(this.shaker.clear());

    const g = this.hint.clear();
    if (game.poured > 0) return;
    // Flechas de vaivén a los lados: "agítalo".
    for (const side of [-1, 1]) {
      const from = x + side * (70 + Math.abs(Math.sin(timeMs / 140)) * 8);
      const arrow = [
        [0, -11],
        [24, -11],
        [24, -23],
        [50, 0],
        [24, 23],
        [24, 11],
        [0, 11],
      ].map(([dx, dy]) => new Phaser.Math.Vector2(from + side * dx!, y + dy!));
      g.fillStyle(PALETTE.arrow).fillPoints(arrow, true);
      g.lineStyle(INK, COLORS.ink).strokePoints(arrow, true, true);
    }
  }

  /** Granitos que caen de la boca hasta la rosquilla, o hasta la bandeja si no hay ninguna. */
  private drawGrains(game: Sugaring, timeMs: number): void {
    this.pending += game.poured - this.lastPoured;
    this.lastPoured = game.poured;
    const angle = this.shaker.rotation;
    const mouthX = this.shaker.x - this.area.x - Math.sin(angle) * SHAKER.mouth;
    const mouthY = this.shaker.y - this.area.y + Math.cos(angle) * SHAKER.mouth;
    for (; this.pending >= GRAIN.every; this.pending -= GRAIN.every) {
      const spread = ((this.spawned++ * GOLDEN_ANGLE) % 1) - 0.5;
      const x = Phaser.Math.Clamp(mouthX + spread * 56, 6, this.area.width - 6);
      const under = game.donuts.find((donut) => Math.abs(x - donut.x) <= donut.rx);
      const donut = under ?? game.donuts[0]!;
      const to = under ? donut.y - spread * 40 - 8 : donut.y + donut.ry;
      this.grains.push({ x, from: mouthY, to, atMs: timeMs - Math.abs(spread) * 80 });
    }
    this.grains = this.grains.filter(({ atMs }) => timeMs - atMs < GRAIN.fallMs);
    const g = this.grainLayer.clear();
    for (const { x, from, to, atMs } of this.grains) {
      const y = from + (to - from) * ((timeMs - atMs) / GRAIN.fallMs) ** 2;
      g.fillStyle(COLORS.ink).fillCircle(x, y, 5);
      g.fillStyle(PALETTE.sugar).fillCircle(x, y, 3.5);
    }
  }

  private extra(x: number, y: number): Phaser.GameObjects.Graphics {
    const g = this.scene.add.graphics().setPosition(x, y);
    this.extras.push(g);
    return g;
  }

  /** Todas saltan a la vez y salen estrellas. */
  private celebrate(game: Sugaring): void {
    this.donuts.forEach((object, i) => {
      this.scene.tweens.add({
        targets: object,
        y: object.y - HOP.rise,
        delay: 60 * i,
        duration: 160,
        yoyo: true,
        ease: 'Quad.easeOut',
      });
    });
    for (const donut of game.donuts) {
      for (let k = 0; k < 5; k++) {
        const angle = Math.PI * (1.1 + k * 0.2);
        const [x, y] = [this.area.x + donut.x, this.area.y + donut.y];
        const g = this.extra(x + Math.cos(angle) * 90, y + Math.sin(angle) * 90);
        star(g, 0, 0, 16);
        this.scene.tweens.add({
          targets: g,
          x: x + Math.cos(angle) * 128,
          y: y + Math.sin(angle) * 128,
          angle: 120,
          duration: 420,
          ease: 'Cubic.easeOut',
        });
      }
    }
  }

  /** La nube que levanta el montón al enterrarla. */
  private puff(donut: Donut, i: number): void {
    const object = this.donuts[i]!;
    object.setScale(1, 0.7);
    this.scene.tweens.add({ targets: object, scaleY: 1, duration: 260, ease: 'Back.easeOut' });
    for (let k = 0; k < 10; k++) {
      const side = k % 2 ? 1 : -1;
      const x = this.area.x + donut.x + side * (70 + (k % 5) * 6);
      const y = this.area.y + donut.y + 30 - (k % 5) * 26;
      const g = this.extra(x, y);
      g.fillStyle(PALETTE.sugar).fillCircle(0, 0, 9 + (k % 3) * 4);
      g.lineStyle(3, COLORS.ink).strokeCircle(0, 0, 9 + (k % 3) * 4);
      this.scene.tweens.add({
        targets: g,
        x: x + side * 30,
        y: y - 18,
        alpha: 0,
        duration: 650,
        ease: 'Quad.easeOut',
      });
    }
  }
}

/** El sitio de la mota `k` sobre el anillo de masa, siempre el mismo. */
function ring(k: number, rx: number, ry: number): Point {
  const angle = k * GOLDEN_ANGLE;
  const radius = 0.4 + ((k * 0.7549) % 1) * 0.45;
  return { x: Math.cos(angle) * rx * radius, y: Math.sin(angle) * ry * radius - 6 };
}

function star(g: Phaser.GameObjects.Graphics, x: number, y: number, size: number): void {
  const points = Array.from({ length: 8 }, (_, k) => {
    const a = (k / 8) * Math.PI * 2 - Math.PI / 2;
    const radius = k % 2 ? size * 0.35 : size;
    return new Phaser.Math.Vector2(x + Math.cos(a) * radius, y + Math.sin(a) * radius);
  });
  g.fillStyle(PALETTE.star).fillPoints(points, true);
  g.lineStyle(3, COLORS.ink).strokePoints(points, true, true);
}

/** Azucarero de cristal boca abajo: el azúcar se junta junto a la tapa agujereada. */
function paintShaker(g: Phaser.GameObjects.Graphics): void {
  g.fillStyle(PALETTE.glass).fillRoundedRect(-30, -48, 60, 70, 20);
  g.fillStyle(PALETTE.sugar).fillRoundedRect(-25, -18, 50, 40, { tl: 4, tr: 4, bl: 12, br: 12 });
  g.fillStyle(0xffffff, 0.6).fillRoundedRect(-22, -40, 10, 46, 5);
  g.lineStyle(INK, COLORS.ink).strokeRoundedRect(-30, -48, 60, 70, 20);
  g.fillStyle(PALETTE.cap).fillRoundedRect(-27, 20, 54, 24, { tl: 3, tr: 3, bl: 14, br: 14 });
  g.lineStyle(INK, COLORS.ink).strokeRoundedRect(-27, 20, 54, 24, {
    tl: 3,
    tr: 3,
    bl: 14,
    br: 14,
  });
  g.fillStyle(COLORS.ink);
  for (const x of [-13, 0, 13]) g.fillCircle(x, 37, 3);
}
