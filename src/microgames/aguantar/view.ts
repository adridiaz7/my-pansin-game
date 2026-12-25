import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import type { Door } from './logic';

/** Dibujo de "¡Aguanta!". Lee el estado de la lógica y lo pinta: aquí no se decide nada. */

type Graphics = Phaser.GameObjects.Graphics;
type Point = Phaser.Math.Vector2;

const INK = 6;
const WALL = 0xb9825a;
const WALL_STRIPE = 0xa9714c;
const WAINSCOT = 0x7a4a30;
const FRAME = 0xddb66c;
const WOOD = { face: 0x9c5a2c, back: 0x6e3c1e, panel: 0x844a24, shine: 0xc07a40, edge: 0x5a3018 };
const INSIDE = { dark: 0x3c4a20, glow: 0x8fae3a, light: 0xc8dc6a };
const STINK = { cloud: 0x9dbb3e, shine: 0xd0e070 };
const SKIN = { pansin: 0xd9946a, apprentice: 0xecb891, nose: 0xd0664a };
const HAIR = 0x1e130f;
const CAP = { top: 0x6e4a30, brim: 0x503422 };
const CLOTHES = { shirt: 0xc08a30, vest: 0x4a3426, trousers: 0x5c5a5a };
const SLEEVE = 0xf7f0e0;
const WHITE = 0xfffaf0;
const METAL = { light: 0xd8d0c0, dark: 0x7c7876 };
const ALERT = 0xb04a34;
const STAR = 0xf2d46a;
const PORCELAIN = 0xf7f0e0;

/** Ancho del hueco y margen hasta el borde superior de la zona. */
const DOORWAY = { width: 230, top: 32, floor: 20 };
/** Cuánto recorre el canto libre al abrirse, como parte del ancho de la puerta. */
const SWING = 0.8;
/** Rendija mínima mientras no esté cerrada: si no, parece ganado antes de tiempo. */
const CRACK = 18;
/** Apertura que se dibuja al perder: la puerta, doblada hacia el otro lado. */
const FLUNG = 1.65;
/** Lo que dura a la vista el empujón de una pulsación. */
const JAB_MS = 120;
const CLOUDS = { count: 11, cycleMs: 1700 };

export class DoorView {
  /** Zona que se puede tocar: la puerta, su marco y las manos. */
  readonly target: Phaser.Geom.Rectangle;
  private readonly root: Phaser.GameObjects.Container;
  /** Detrás de la pared, así que solo se ve por el hueco. */
  private readonly inside: Graphics;
  private readonly door: Graphics;
  private readonly fingers: Graphics;
  private readonly clouds: Graphics;
  private readonly hands: Graphics;
  private readonly fx: Graphics;
  private readonly objects: Graphics[] = [];
  /** Lo que solo adornan los tweens del final. */
  private readonly ending = { rebound: 0, bolt: 0, burst: 0 };
  private readonly left: number;
  private readonly floor: number;
  private readonly width: number;
  private readonly height: number;
  private state: 'playing' | 'closed' | 'flung' = 'playing';
  private aperture = 0.5;

  constructor(
    private readonly scene: Phaser.Scene,
    area: Phaser.Geom.Rectangle,
  ) {
    this.width = area.width;
    this.height = area.height;
    const center = Math.round(area.width * 0.47);
    this.left = center - DOORWAY.width / 2;
    this.floor = area.height - DOORWAY.floor;
    this.target = new Phaser.Geom.Rectangle(area.x + center - 210, area.y, 420, area.height);

    this.root = scene.add.container(area.x, area.y);
    this.inside = this.graphics();
    const wall = this.graphics();
    this.door = this.graphics();
    this.fingers = this.graphics();
    this.clouds = this.graphics();
    this.hands = this.graphics();
    this.fx = this.graphics();
    this.paintWall(wall);
  }

  /** `timeMs` es tiempo de juego, para que todo se pare con la pausa. */
  draw({ aperture, mood, presses, idleMs }: Door, timeMs: number): void {
    if (this.state !== 'playing') return;
    this.aperture = aperture;
    const jab = presses > 0 ? Math.max(0, 1 - idleMs / JAB_MS) : 0;
    const warn = mood === 'warn';
    const lunge = mood === 'lunge';
    // Sin sacudir la cámara: tiemblan la puerta y Pansin.
    const shake = warn ? Math.sin(timeMs / 14) * 5 : lunge ? Math.sin(timeMs / 11) * 8 : 0;
    const bulge = warn ? 14 + Math.sin(timeMs / 40) * 4 : lunge ? 8 : 0;
    this.paintInside(timeMs, shake, warn || lunge);
    this.paintDoor(aperture, shake - jab * 3, bulge);
    this.paintFingers(aperture, shake);
    this.paintClouds(aperture, timeMs);
    this.paintHands(aperture, jab, shake);
    this.paintAlarm(warn, lunge, timeMs);
  }

  /** Pestillo echado o puerta de par en par. Se ve de inmediato; los tweens solo lo adornan. */
  finish(success: boolean): void {
    this.state = success ? 'closed' : 'flung';
    this.ending.rebound = success ? 1 : 0;
    this.ending.bolt = success ? 0.6 : 0;
    this.ending.burst = success ? 0 : 0.75;
    this.paintEnding();
    this.scene.tweens.add({
      targets: this.ending,
      rebound: 0,
      bolt: success ? 1 : 0,
      burst: success ? 0 : 1,
      duration: 380,
      ease: 'Quad.easeOut',
      onUpdate: () => this.paintEnding(),
    });
  }

  destroy(): void {
    this.scene.tweens.killTweensOf(this.ending);
    for (const object of this.objects) object.destroy();
    this.root.destroy();
  }

  private graphics(): Graphics {
    const graphics = this.scene.add.graphics();
    this.objects.push(graphics);
    this.root.add(graphics);
    return graphics;
  }

  private paintEnding(): void {
    const { rebound, bolt, burst } = this.ending;
    this.fx.clear();
    this.fingers.clear();
    this.hands.clear();
    this.clouds.clear();
    this.inside.clear();
    this.paintDoorway();
    if (this.state === 'closed') {
      const bounce = Math.abs(Math.sin(rebound * Math.PI * 3)) * rebound * 0.07;
      this.paintDoor(bounce, 0, 0);
      this.paintHands(bounce, 0, 0);
      this.paintBolt(bolt);
      this.star(this.left + DOORWAY.width + 22, this.boltY() - 66, 24 + rebound * 12);
      this.star(this.left - 8, this.floor - 80, 16 + rebound * 8);
      return;
    }
    this.paintThrone();
    this.paintDoor(FLUNG, 0, 0);
    this.paintBurst(burst);
  }

  private paintWall(g: Graphics): void {
    const { width, height, left, floor } = this;
    const right = left + DOORWAY.width;
    const { top } = DOORWAY;
    // La pared rodea el hueco sin taparlo: cuatro trozos.
    const pieces = [
      [4, 4, left - 4, height - 8],
      [right, 4, width - 4 - right, height - 8],
      [left, 4, DOORWAY.width, top - 4],
      [left, floor, DOORWAY.width, height - 4 - floor],
    ] as const;
    g.fillStyle(WALL);
    for (const [x, y, w, h] of pieces) g.fillRect(x, y, w, h);
    g.fillStyle(WALL_STRIPE);
    for (let x = 34; x < width - 30; x += 58) {
      if (x + 18 > left - 16 && x < right + 16) continue;
      g.fillRect(x, 8, 18, floor - 92);
    }
    g.fillStyle(WAINSCOT);
    g.fillRect(4, floor - 84, left - 4, height - 4 - (floor - 84));
    g.fillRect(right, floor - 84, width - 4 - right, height - 4 - (floor - 84));
    g.fillRect(left, floor, DOORWAY.width, height - 4 - floor);
    g.lineStyle(4, COLORS.ink);
    g.lineBetween(4, floor - 84, left, floor - 84);
    g.lineBetween(right, floor - 84, width - 4, floor - 84);
    g.lineBetween(4, floor, width - 4, floor);
    this.paintPaperRoll(g, right + 150, 120);
    this.paintPortrait(g, Math.max(72, left - 130), 100);
    // Marco.
    for (const [x, y, w, h] of [
      [left - 18, top - 18, 18, floor - top + 18],
      [right, top - 18, 18, floor - top + 18],
      [left - 18, top - 18, DOORWAY.width + 36, 18],
    ] as const) {
      g.fillStyle(FRAME).fillRect(x, y, w, h);
      g.lineStyle(4, COLORS.ink).strokeRect(x, y, w, h);
    }
    // La hembra del pestillo, en el marco.
    g.fillStyle(METAL.dark).fillRoundedRect(right + 14, this.boltY() - 16, 34, 32, 6);
    g.lineStyle(4, COLORS.ink).strokeRoundedRect(right + 14, this.boltY() - 16, 34, 32, 6);
    g.lineStyle(INK, COLORS.ink).strokeRoundedRect(4, 4, width - 8, height - 8, 18);
  }

  private paintPaperRoll(g: Graphics, x: number, y: number): void {
    g.fillStyle(WHITE).fillRect(x - 26, y, 52, 70);
    g.lineStyle(4, COLORS.ink).strokeRect(x - 26, y, 52, 70);
    for (let row = y + 46; row < y + 70; row += 12) g.lineBetween(x - 26, row, x + 26, row);
    g.fillStyle(WHITE).fillEllipse(x, y, 66, 46).strokeEllipse(x, y, 66, 46);
    g.fillStyle(WAINSCOT).fillEllipse(x, y, 22, 16).strokeEllipse(x, y, 22, 16);
  }

  /** Un cuadrito de un pan, para que se note de quién es la casa. */
  private paintPortrait(g: Graphics, x: number, y: number): void {
    g.fillStyle(FRAME).fillRect(x - 46, y - 36, 92, 72);
    g.fillStyle(SLEEVE).fillRect(x - 36, y - 26, 72, 52);
    g.lineStyle(4, COLORS.ink).strokeRect(x - 46, y - 36, 92, 72);
    g.strokeRect(x - 36, y - 26, 72, 52);
    g.fillStyle(0xc4924f)
      .fillEllipse(x, y + 4, 56, 28)
      .strokeEllipse(x, y + 4, 56, 28);
    for (const dx of [-12, 2, 16]) g.lineBetween(x + dx - 6, y + 10, x + dx + 2, y - 4);
  }

  /** Lo que se ve por el hueco: luz verdosa. */
  private paintDoorway(): void {
    const g = this.inside;
    const { left, floor } = this;
    const { top, width } = DOORWAY;
    g.fillStyle(INSIDE.dark).fillRect(left, top, width, floor - top);
    g.fillStyle(INSIDE.glow).fillEllipse(left + width / 2, floor - 130, width * 0.92, 250);
    g.fillStyle(INSIDE.light, 0.7).fillEllipse(left + width / 2, floor - 120, width * 0.55, 160);
  }

  /** Pansin asomado a la rendija: gorra, bigote y un ojo fuera de sí. */
  private paintInside(timeMs: number, shake: number, furious: boolean): void {
    const g = this.inside.clear();
    this.paintDoorway();
    const edge = this.freeEdge(this.aperture);
    const gap = this.left + DOORWAY.width - edge;
    const x = edge + Math.min(48 + gap * 0.2, 80) + shake;
    const y = DOORWAY.top + 104 + Math.sin(timeMs / 130) * 4;
    // Hombro y camisa de cuadros.
    g.fillStyle(0xc08a30).fillEllipse(x + 24, y + 112, 150, 130);
    g.lineStyle(4, 0x8c5a20);
    for (const dx of [-12, 20, 52]) g.lineBetween(x + dx, y + 58, x + dx, y + 165);
    g.lineBetween(x - 40, y + 92, x + 88, y + 92);
    // Rizos, cara y orejas.
    g.fillStyle(HAIR);
    for (const [dx, dy] of [
      [-48, -18],
      [-50, 4],
      [48, -18],
      [52, 6],
    ] as const) {
      g.fillCircle(x + dx, y + dy, 17);
    }
    g.fillStyle(SKIN.pansin).fillEllipse(x, y + 6, 104, 108);
    g.lineStyle(INK, COLORS.ink).strokeEllipse(x, y + 6, 104, 108);
    // El ojo desorbitado, del lado de la rendija; el otro, apretado.
    const eye = furious ? 24 : 20;
    g.fillStyle(WHITE).fillCircle(x - 21, y - 8, eye);
    g.lineStyle(5, COLORS.ink).strokeCircle(x - 21, y - 8, eye);
    g.fillStyle(COLORS.ink).fillCircle(x - 24 + Math.sin(timeMs / 70) * 3, y - 7, 5);
    g.lineStyle(3, ALERT).lineBetween(x - 21 + eye - 3, y - 10, x - 21 + eye - 11, y - 6);
    g.lineStyle(5, COLORS.ink);
    g.lineBetween(x + 10, y - 16, x + 32, y - 7).lineBetween(x + 10, y + 1, x + 32, y - 7);
    g.lineStyle(9, HAIR).lineBetween(x - 46, y - 36, x - 6, y - 28);
    g.lineBetween(x + 8, y - 26, x + 42, y - 34);
    // Boca de dientes apretados, nariz y bigote.
    g.fillStyle(WHITE).fillRoundedRect(x - 26, y + 34, 50, 18, 7);
    g.lineStyle(4, COLORS.ink).strokeRoundedRect(x - 26, y + 34, 50, 18, 7);
    for (const dx of [-13, -1, 11]) g.lineBetween(x + dx, y + 35, x + dx, y + 51);
    g.fillStyle(HAIR);
    for (const side of [-1, 1]) {
      g.fillEllipse(x + side * 22, y + 28, 50, 20);
      g.fillTriangle(x + side * 36, y + 30, x + side * 60, y + 10, x + side * 46, y + 22);
    }
    g.fillStyle(SKIN.nose).fillEllipse(x, y + 14, 32, 26);
    g.lineStyle(4, COLORS.ink).strokeEllipse(x, y + 14, 32, 26);
    this.paintCap(g, x, y - 44);
    // Gotas de sudor.
    for (const [dx, phase] of [
      [-42, 0],
      [40, 0.5],
    ] as const) {
      const fall = (timeMs / 600 + phase) % 1;
      g.fillStyle(COLORS.sweat).fillCircle(x + dx, y - 14 + fall * 40, 6 * (1 - fall * 0.5));
    }
  }

  private paintCap(g: Graphics, x: number, y: number): void {
    g.fillStyle(CAP.top).fillEllipse(x, y, 112, 44);
    g.lineStyle(INK, COLORS.ink).strokeEllipse(x, y, 112, 44);
    g.fillStyle(CAP.brim).fillRoundedRect(x - 52, y + 8, 84, 15, 7);
    g.lineStyle(4, COLORS.ink).strokeRoundedRect(x - 52, y + 8, 84, 15, 7);
  }

  /** Dónde queda el canto libre de la puerta. La bisagra está a la izquierda. */
  private freeEdge(aperture: number): number {
    const right = this.left + DOORWAY.width;
    if (aperture <= 0) return right;
    return right - CRACK - (DOORWAY.width * SWING - CRACK) * aperture;
  }

  /** Un punto de la cara de la puerta: `u` de la bisagra al canto y `w` de arriba abajo, en perspectiva. */
  private onDoor(aperture: number, shake: number): (u: number, w: number) => Point {
    const { left, floor } = this;
    const edge = this.freeEdge(aperture) + shake;
    const lift = Math.min(16 * aperture, 14);
    const top = DOORWAY.top;
    return (u, w) => {
      const high = top - lift * u;
      const low = floor + lift * u * 0.8;
      return new Phaser.Math.Vector2(left + (edge - left) * u, high + (low - high) * w);
    };
  }

  private paintDoor(aperture: number, shake: number, bulge: number): void {
    const g = this.door.clear();
    const at = this.onDoor(aperture, shake);
    // La silueta, con los bordes hinchados cuando Pansin coge impulso.
    const steps = 10;
    const along = Array.from({ length: steps }, (_, i) => i / steps);
    const swell = (t: number) => Math.sin(t * Math.PI) * bulge;
    const outline = [
      ...along.map((t) => at(t, 0).add({ x: 0, y: -swell(t) })),
      ...along.map((t) => at(1, t).add({ x: swell(t), y: 0 })),
      ...along.map((t) => at(1 - t, 1).add({ x: 0, y: swell(t) * 0.4 })),
      ...along.map((t) => at(0, 1 - t)),
    ];
    const behind = this.freeEdge(aperture) < this.left;
    g.fillStyle(behind ? WOOD.back : WOOD.face).fillPoints(outline, true);
    const quad = (u0: number, u1: number, w0: number, w1: number) => [
      at(u0, w0),
      at(u1, w0),
      at(u1, w1),
      at(u0, w1),
    ];
    // El grosor de la hoja, que solo se ve abierta.
    if (aperture > 0.03 && !behind) {
      const thick = 6 + 10 * Math.min(1, aperture);
      const side = [at(1, 0), at(1, 1)];
      const edge = [...side, ...[...side].reverse().map((p) => p.clone().add({ x: thick, y: 0 }))];
      g.fillStyle(WOOD.edge).fillPoints(edge, true);
      g.lineStyle(4, COLORS.ink).strokePoints(edge, true);
    }
    for (const [w0, w1] of [
      [0.36, 0.6],
      [0.66, 0.92],
    ] as const) {
      const panel = quad(0.14, 0.82, w0, w1);
      g.fillStyle(WOOD.panel).fillPoints(panel, true);
      g.lineStyle(4, COLORS.ink).strokePoints(panel, true);
      g.lineStyle(4, WOOD.shine).strokePoints([at(0.17, w1 - 0.02), at(0.79, w1 - 0.02)]);
    }
    // El corazón recortado, por el que se escapa la luz.
    const heart = Array.from({ length: 28 }, (_, i) => {
      const t = (i / 28) * Math.PI * 2;
      const x = 16 * Math.sin(t) ** 3;
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      return at(0.5 + x * 0.012, 0.19 - Math.max(y, -13) * 0.0075);
    });
    g.fillStyle(behind ? WOOD.edge : INSIDE.light).fillPoints(heart, true);
    g.lineStyle(5, COLORS.ink).strokePoints(heart, true);
    g.lineStyle(INK, COLORS.ink).strokePoints(outline, true);
    for (const w of [0.14, 0.82]) {
      const hinge = at(0.01, w);
      g.fillStyle(METAL.dark).fillRoundedRect(hinge.x - 8, hinge.y - 15, 16, 30, 4);
      g.lineStyle(3, COLORS.ink).strokeRoundedRect(hinge.x - 8, hinge.y - 15, 16, 30, 4);
    }
    if (!behind) this.paintBoltHolder(g, at(0.88, 0.5));
  }

  private paintBoltHolder(g: Graphics, at: Point): void {
    g.fillStyle(METAL.dark).fillRoundedRect(at.x - 24, at.y - 13, 34, 26, 5);
    g.lineStyle(3, COLORS.ink).strokeRoundedRect(at.x - 24, at.y - 13, 34, 26, 5);
    g.fillStyle(METAL.light)
      .fillCircle(at.x - 8, at.y, 8)
      .strokeCircle(at.x - 8, at.y, 8);
  }

  private boltY(): number {
    return DOORWAY.top + (this.floor - DOORWAY.top) * 0.5;
  }

  /** La barra del pestillo cruza de la puerta al marco. */
  private paintBolt(slide: number): void {
    const g = this.fx;
    const x = this.left + DOORWAY.width - 46 + slide * 56;
    g.fillStyle(METAL.light).fillRoundedRect(x - 20, this.boltY() - 8, 54, 16, 6);
    g.lineStyle(4, COLORS.ink).strokeRoundedRect(x - 20, this.boltY() - 8, 54, 16, 6);
    g.fillStyle(METAL.light).fillCircle(x - 10, this.boltY() - 14, 9);
    g.strokeCircle(x - 10, this.boltY() - 14, 9);
  }

  /** Los dedos de Pansin, enganchados en el canto. */
  private paintFingers(aperture: number, shake: number): void {
    const g = this.fingers.clear();
    if (aperture <= 0.02) return;
    const top = this.onDoor(aperture, shake)(1, 0.47);
    const thick = 6 + 10 * aperture;
    for (let i = 0; i < 4; i++) {
      const y = top.y + i * 21;
      const length = i === 0 || i === 3 ? 34 : 42;
      const x = top.x + thick + 10 - length;
      g.fillStyle(SKIN.pansin).fillRoundedRect(x, y, length, 19, 9);
      g.lineStyle(4, COLORS.ink).strokeRoundedRect(x, y, length, 19, 9);
      g.fillStyle(SLEEVE).fillEllipse(x + 9, y + 9, 9, 11);
    }
  }

  /** Nubes de peste que salen por la rendija: más y más grandes cuanto más abierta. */
  private paintClouds(aperture: number, timeMs: number): void {
    const g = this.clouds.clear();
    if (aperture <= 0.03) return;
    const gapMiddle = (this.freeEdge(aperture) + this.left + DOORWAY.width) / 2;
    const count = Math.round(3 + aperture * (CLOUDS.count - 3));
    for (let i = 0; i < count; i++) {
      const life = (timeMs / CLOUDS.cycleMs + i * 0.618) % 1;
      const size = Math.min(1, life * 4, (1 - life) * 3);
      const radius = (7 + 19 * life) * (0.45 + aperture) * size;
      if (radius < 3) continue;
      const startY = this.floor - 24 - ((i * 47) % 110);
      const x = gapMiddle + life * (60 + ((i * 67) % 210)) * (0.5 + aperture);
      const y = startY - life * (30 + ((i * 41) % 120)) + Math.sin(timeMs / 200 + i) * 6;
      this.cloud(g, x, y, radius);
    }
  }

  /** Una nube con contorno, sin salirse nunca de la zona. */
  private cloud(g: Graphics, x: number, y: number, radius: number): void {
    const reach = radius * 1.8 + 8;
    const cx = Phaser.Math.Clamp(x, reach, this.width - reach);
    const cy = Phaser.Math.Clamp(y, reach, this.height - reach);
    const balls = [
      [0, 0, 1],
      [-0.85, 0.25, 0.7],
      [0.85, 0.2, 0.75],
      [0.25, -0.65, 0.65],
    ] as const;
    g.fillStyle(COLORS.ink);
    for (const [dx, dy, s] of balls)
      g.fillCircle(cx + dx * radius, cy + dy * radius, s * radius + 4);
    g.fillStyle(STINK.cloud);
    for (const [dx, dy, s] of balls) g.fillCircle(cx + dx * radius, cy + dy * radius, s * radius);
    g.fillStyle(STINK.shine).fillCircle(cx - radius * 0.2, cy - radius * 0.35, radius * 0.4);
  }

  /** Las dos manos del aprendiz; con cada pulsación dan un empujón. */
  private paintHands(aperture: number, jab: number, shake: number): void {
    const g = this.hands.clear();
    const middle = Math.max((this.left + this.freeEdge(aperture)) / 2 - 14 + shake, this.left + 58);
    const y = this.floor - 56;
    for (const side of [-1, 1]) {
      const x = middle + side * 50 - jab * 8;
      const top = y - jab * 18;
      // El antebrazo sube desde el borde de abajo.
      const anchor = x + side * 62;
      const bottom = this.height - 8;
      const arm = [
        new Phaser.Math.Vector2(x - 18, top + 24),
        new Phaser.Math.Vector2(x + 18, top + 24),
        new Phaser.Math.Vector2(anchor + 28, bottom),
        new Phaser.Math.Vector2(anchor - 28, bottom),
      ];
      g.fillStyle(SLEEVE).fillPoints(arm, true);
      g.lineStyle(INK, COLORS.ink).strokePoints(arm, true);
      this.paintHand(g, x, top, side, 1 - jab * 0.08);
    }
    if (jab > 0.45) {
      for (const side of [-1, 1]) {
        const x = middle + side * 92;
        g.lineStyle(10, COLORS.ink);
        for (const dy of [-44, -20, 4]) g.lineBetween(x, y + dy, x + side * 24, y + dy * 1.35);
        g.lineStyle(4, STAR);
        for (const dy of [-44, -20, 4]) g.lineBetween(x, y + dy, x + side * 24, y + dy * 1.35);
      }
    }
  }

  /** Vista por el dorso: palma, cuatro dedos arriba y el pulgar hacia dentro. */
  private paintHand(g: Graphics, x: number, y: number, side: number, squash: number): void {
    const parts: [number, number, number, number][] = [
      ...[0, 1, 2, 3].map((i): [number, number, number, number] => [
        x - 28 + i * 14.5,
        y - (i === 0 || i === 3 ? 36 : 44) * squash,
        13,
        48,
      ]),
      [side < 0 ? x + 18 : x - 40, y - 6, 22, 15],
      [x - 28, y - 8, 57, 40],
    ];
    g.lineStyle(9, COLORS.ink);
    for (const [px, py, w, h] of parts) g.strokeRoundedRect(px, py, w, h, Math.min(w, h) / 2.2);
    g.fillStyle(SKIN.apprentice);
    for (const [px, py, w, h] of parts) g.fillRoundedRect(px, py, w, h, Math.min(w, h) / 2.2);
    g.lineStyle(3, COLORS.ink);
    for (let i = 1; i < 4; i++) {
      g.lineBetween(x - 29 + i * 14.5, y - 28 * squash, x - 29 + i * 14.5, y - 4);
    }
  }

  /** El aviso de la embestida y, en ella, las rayas del golpe. */
  private paintAlarm(warn: boolean, lunge: boolean, timeMs: number): void {
    const g = this.fx.clear();
    const right = this.left + DOORWAY.width;
    if (warn) {
      const x = right + 62;
      const y = 70 + Math.sin(timeMs / 50) * 4;
      this.star(x, y, 48);
      g.fillStyle(COLORS.ink)
        .fillRoundedRect(x - 10, y - 30, 20, 40, 8)
        .fillCircle(x, y + 21, 11);
      g.fillStyle(ALERT)
        .fillRoundedRect(x - 6, y - 26, 12, 32, 5)
        .fillCircle(x, y + 21, 7);
    }
    if (lunge) {
      // Rayas de golpe a los dos lados del marco, sin tapar a nadie.
      const rays = [-1, 1].flatMap((side) => {
        const x = side < 0 ? this.left - 30 : right + 30;
        return [110, 170, 230].map((y) => [x, y, x + side * 52, y + (y - 170) * 0.3] as const);
      });
      g.lineStyle(12, COLORS.ink);
      for (const ray of rays) g.lineBetween(...ray);
      g.lineStyle(5, WHITE);
      for (const ray of rays) g.lineBetween(...ray);
    }
  }

  private star(x: number, y: number, radius: number): void {
    const g = this.fx;
    const points = Array.from({ length: 16 }, (_, i) => {
      const angle = (i / 16) * Math.PI * 2;
      const r = i % 2 === 0 ? radius : radius * 0.55;
      return new Phaser.Math.Vector2(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
    });
    g.fillStyle(STAR).fillPoints(points, true);
    g.lineStyle(4, COLORS.ink).strokePoints(points, true);
  }

  /** Pansin en el trono, con el periódico tapando lo que hay que tapar. */
  private paintThrone(): void {
    const g = this.inside;
    const x = this.left + DOORWAY.width / 2 + 12;
    const floor = this.floor;
    // Cisterna con su tapa y su tirador, taza y pie. Ancha, para que asome por los lados.
    g.fillStyle(PORCELAIN).fillRoundedRect(x - 80, floor - 162, 160, 80, 10);
    g.fillRoundedRect(x - 34, floor - 56, 68, 56, 10);
    g.lineStyle(INK, COLORS.ink).strokeRoundedRect(x - 80, floor - 162, 160, 80, 10);
    g.strokeRoundedRect(x - 34, floor - 56, 68, 56, 10);
    g.fillStyle(PORCELAIN).fillRoundedRect(x - 88, floor - 174, 176, 20, 8);
    g.strokeRoundedRect(x - 88, floor - 174, 176, 20, 8);
    g.fillStyle(METAL.dark).fillRoundedRect(x + 54, floor - 144, 24, 11, 5);
    g.lineStyle(3, COLORS.ink).strokeRoundedRect(x + 54, floor - 144, 24, 11, 5);
    g.lineStyle(INK, COLORS.ink);
    g.fillStyle(PORCELAIN)
      .fillEllipse(x, floor - 66, 138, 46)
      .strokeEllipse(x, floor - 66, 138, 46);
    // Piernas y zapatos.
    for (const side of [-1, 1]) {
      const [knee, foot] = [x + side * 40, x + side * 46];
      g.fillStyle(CLOTHES.trousers).fillRoundedRect(knee - 16, floor - 78, 32, 72, 12);
      g.strokeRoundedRect(knee - 16, floor - 78, 32, 72, 12);
      g.fillStyle(HAIR).fillEllipse(foot, floor - 7, 48, 18);
    }
    // Camisa y chaleco.
    g.fillStyle(CLOTHES.shirt).fillEllipse(x, floor - 112, 124, 104);
    g.strokeEllipse(x, floor - 112, 124, 104);
    g.fillStyle(CLOTHES.vest).fillEllipse(x, floor - 108, 78, 96);
    // La misma cara que se asoma a la rendija, con los dos ojos como platos.
    const head = floor - 188;
    g.fillStyle(HAIR);
    for (const side of [-1, 1]) {
      g.fillCircle(x + side * 40, head - 8, 14).fillCircle(x + side * 42, head + 8, 13);
    }
    g.fillStyle(SKIN.pansin).fillEllipse(x, head, 84, 86);
    g.strokeEllipse(x, head, 84, 86);
    for (const side of [-1, 1]) {
      g.fillStyle(WHITE).fillCircle(x + side * 16, head - 9, 13);
      g.lineStyle(4, COLORS.ink).strokeCircle(x + side * 16, head - 9, 13);
      g.fillStyle(COLORS.ink).fillCircle(x + side * 16, head - 8, 4);
    }
    g.fillStyle(WHITE).fillRoundedRect(x - 18, head + 24, 36, 13, 5);
    g.lineStyle(3, COLORS.ink).strokeRoundedRect(x - 18, head + 24, 36, 13, 5);
    for (const dx of [-6, 6]) g.lineBetween(x + dx, head + 24, x + dx, head + 37);
    g.fillStyle(HAIR);
    for (const side of [-1, 1]) {
      const at = (dx: number) => x + side * dx;
      g.fillEllipse(at(17), head + 19, 38, 15);
      g.fillTriangle(at(28), head + 20, at(48), head + 4, at(36), head + 14);
    }
    g.fillStyle(SKIN.nose).fillEllipse(x, head + 9, 25, 20);
    g.lineStyle(4, COLORS.ink).strokeEllipse(x, head + 9, 25, 20);
    this.paintCap(g, x, head - 38);
    g.lineStyle(4, COLORS.ink);
    g.fillStyle(SLEEVE).fillRect(x - 56, floor - 136, 112, 62);
    g.lineStyle(4, COLORS.ink).strokeRect(x - 56, floor - 136, 112, 62);
    g.lineBetween(x, floor - 136, x, floor - 76);
    for (let y = floor - 120; y < floor - 82; y += 12) {
      g.lineBetween(x - 46, y, x - 10, y).lineBetween(x + 10, y, x + 46, y);
    }
    g.fillStyle(SKIN.pansin);
    for (const side of [-1, 1]) {
      g.fillCircle(x + side * 56, floor - 108, 13).strokeCircle(x + side * 56, floor - 108, 13);
    }
  }

  /** La nube verde que sale de golpe: rodea el hueco y deja ver a Pansin. */
  private paintBurst(grow: number): void {
    const g = this.clouds;
    const right = this.left + DOORWAY.width;
    const floor = this.floor;
    for (const [x, y, radius] of [
      [right + 30, floor - 40, 48],
      [right + 110, floor - 90, 54],
      [right + 196, floor - 46, 44],
      [right + 70, floor - 196, 40],
      [right + 170, floor - 210, 32],
      [right - 18, DOORWAY.top + 22, 30],
      [this.left + 4, floor - 22, 34],
      [this.left - 110, floor - 30, 40],
      [this.left - 196, floor - 90, 28],
    ] as const) {
      this.cloud(g, x, y, radius * grow);
    }
  }
}
