import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { DOOR_FRAME, type Rocket } from './logic';
import toiletUrl from './assets/pansin_vater.webp';
import flyingUrl from './assets/pansin_volando.webp';

/**
 * Dibujo de "¡Pilótalo!": Pansin son dos dibujos del juego; la puerta, el chorro y las manchas, por código.
 * Lee la lógica y la pinta: aquí no se decide nada.
 */

type Graphics = Phaser.GameObjects.Graphics;

const INK = 5;
const WALL = 0xb9825a;
const WALL_STRIPE = 0xa9714c;
const FLOOR = 0x7a4a30;
const FRAME = 0xddb66c;
const WOOD = { face: 0x9c5a2c, panel: 0x844a24, shine: 0xc07a40 };
const INSIDE = { dark: 0x3c4a20, glow: 0x8fae3a };
const POO = { dark: 0x5a3416, mid: 0x7a4a20, light: 0x9c6a2e };
const WHITE = 0xfffaf0;
const PORCELAIN = 0xf7f0e0;
const TONGUE = 0xd0664a;
const STAR = 0xf2d46a;

const FLYING = 'pilotar-volando';
const TOILET = 'pilotar-vater';
/** Alto en el juego; los archivos son mucho mayores, así que nunca se amplían. */
const PANSIN_HEIGHT = 128;
/** Desde esta velocidad vuela inclinado, de cabeza. */
const TILT_SPEED = 60;
const PUFF = { everyMs: 35, lifeMs: 520 };
const LEG = 22;

export function preloadRocket(scene: Phaser.Scene): void {
  scene.load.image(FLYING, flyingUrl);
  scene.load.image(TOILET, toiletUrl);
}

interface Puff {
  x: number;
  y: number;
  bornMs: number;
}

export class RocketView {
  private readonly root: Phaser.GameObjects.Container;
  private readonly splats: Graphics;
  private readonly door: Graphics;
  private readonly toilet: Phaser.GameObjects.Image;
  private readonly trail: Graphics;
  private readonly pansin: Phaser.GameObjects.Image;
  private readonly fx: Graphics;
  private readonly ending = { t: 0 };
  private puffs: Puff[] = [];
  private lastPuffMs = 0;
  private drawnSplats = -1;
  private flown = false;
  private finished = false;
  private destroyed = false;

  constructor(
    private readonly scene: Phaser.Scene,
    area: Phaser.Geom.Rectangle,
  ) {
    this.root = scene.add.container(area.x, area.y);
    const room = scene.add.graphics();
    this.paintRoom(room, area.width, area.height);
    this.splats = scene.add.graphics();
    this.door = scene.add.graphics();
    this.toilet = scene.add.image(0, 0, TOILET).setOrigin(0.5, 1).setVisible(false);
    this.trail = scene.add.graphics();
    this.pansin = scene.add.image(0, 0, FLYING);
    this.fx = scene.add.graphics();
    this.root.add([room, this.splats, this.door, this.toilet, this.trail, this.pansin, this.fx]);
  }

  /** `timeMs` es tiempo de juego, para que todo se pare con la pausa. */
  draw(rocket: Rocket, timeMs: number): void {
    if (this.finished) return;
    this.flown ||= rocket.thrusting;
    this.drawSplats(rocket);
    this.drawDoor(rocket, timeMs);
    this.drawPansin(rocket, timeMs);
    this.drawTrail(rocket, timeMs);
    this.drawHints(rocket, timeMs);
  }

  /** Remate: al váter de un portazo, o al suelo sobre su propio charco. Ya no habrá `update`. */
  finish(rocket: Rocket, success: boolean, timeMs: number): void {
    this.draw(rocket, timeMs);
    this.finished = true;
    this.puffs = [];
    this.ending.t = 0;
    this.paintEnding(rocket, success);
    this.scene.tweens.add({
      targets: this.ending,
      t: 1,
      duration: 650,
      onUpdate: () => this.paintEnding(rocket, success),
    });
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.scene.tweens.killTweensOf(this.ending);
    this.root.destroy(true);
  }

  private paintRoom(g: Graphics, width: number, height: number): void {
    const floor = height - 8 - LEG;
    g.fillStyle(WALL).fillRoundedRect(4, 4, width - 8, height - 8, 18);
    g.fillStyle(WALL_STRIPE);
    for (let x = 36; x < width - 40; x += 62) g.fillRect(x, 8, 20, floor - 8);
    g.fillStyle(FLOOR).fillRect(6, floor, width - 12, height - 6 - floor);
    g.lineStyle(3, COLORS.ink).lineBetween(6, floor, width - 6, floor);
    for (let x = 90; x < width; x += 130) g.lineBetween(x, floor, x - 22, height - 6);
    g.lineStyle(INK + 1, COLORS.ink).strokeRoundedRect(4, 4, width - 8, height - 8, 18);
  }

  private drawSplats({ bounces, splats, width, height }: Rocket): void {
    if (bounces === this.drawnSplats) return;
    this.drawnSplats = bounces;
    const g = this.splats.clear();
    splats.forEach((splat, i) => {
      // Aplastada contra la pared que ha tocado, y siempre dentro.
      const flat = splat.wall === 'left' || splat.wall === 'right';
      const x = flat
        ? splat.wall === 'left'
          ? 24
          : width - 24
        : Phaser.Math.Clamp(splat.x, 56, width - 56);
      const y = flat
        ? Phaser.Math.Clamp(splat.y, 56, height - 78)
        : splat.wall === 'top'
          ? 24
          : height - 22;
      const [sx, sy] = flat ? [0.5, 1.2] : [1.3, 0.45];
      const blobs = [
        [0, 0, 26],
        [-24, -14, 11],
        [22, 16, 13],
        [8, -28, 8],
        [-18, 26, 9],
      ] as const;
      for (const [color, grow] of [
        [COLORS.ink, 3],
        [i % 2 ? POO.mid : POO.dark, 0],
      ] as const) {
        g.fillStyle(color);
        for (const [dx, dy, r] of blobs) {
          g.fillEllipse(x + dx * sx, y + dy * sy, (r + grow) * 2 * sx, (r + grow) * 2 * sy);
        }
      }
      g.fillStyle(POO.light).fillEllipse(x - 8 * sx, y - 8 * sy, 14 * sx, 12 * sy);
    });
  }

  /** La puerta con patas. `open`: cuánto de hueco se ve. */
  private drawDoor(rocket: Rocket, timeMs: number, ending?: 'won' | 'lost'): void {
    const { door, hole, pansin, height } = rocket;
    const g = this.door.clear();
    const crouch = door.state === 'crouching';
    const air = door.state === 'jumping';
    const panting = !ending && door.state === 'panting';
    const running = !ending && door.state === 'running';
    const dip = crouch ? 10 : panting ? 4 + Math.sin(timeMs / 70) * 4 : 0;
    const bob = running ? Math.abs(Math.sin(timeMs / 60)) * -5 : 0;
    const x = door.x;
    const left = x - hole.width / 2;
    const top = door.y - hole.height / 2 + dip + bob;
    const bottom = door.y + hole.height / 2 + bob + Math.min(dip, 4);
    // Sombra en el suelo: en el aire se ve dónde va a caer.
    g.fillStyle(COLORS.ink, 0.35).fillEllipse(x, height - 12, hole.width * 0.9, 10);
    this.drawLegs(g, x, bottom, hole.width, running ? timeMs : 0, air);
    g.fillStyle(FRAME).fillRoundedRect(
      left - DOOR_FRAME,
      top - DOOR_FRAME,
      hole.width + DOOR_FRAME * 2,
      bottom - top + DOOR_FRAME + 6,
      10,
    );
    g.lineStyle(INK, COLORS.ink).strokeRoundedRect(
      left - DOOR_FRAME,
      top - DOOR_FRAME,
      hole.width + DOOR_FRAME * 2,
      bottom - top + DOOR_FRAME + 6,
      10,
    );
    if (door.closed) this.drawLeaf(g, left, top, hole.width, bottom - top);
    else this.drawDoorway(g, left, top, hole.width, bottom - top);
    this.drawFace(
      g,
      x,
      top - DOOR_FRAME / 2,
      pansin,
      { crouch, panting, laughing: ending === 'lost' },
      timeMs,
    );
    if (running) {
      // Rayas de velocidad detrás.
      const back = x - door.direction * (hole.width / 2 + DOOR_FRAME + 4);
      g.lineStyle(5, WHITE);
      for (const dy of [30, 70, 110]) {
        const end = Phaser.Math.Clamp(back - door.direction * 34, 10, rocket.width - 10);
        g.lineBetween(back, top + dy, end, top + dy);
      }
    }
  }

  private drawLegs(
    g: Graphics,
    x: number,
    hip: number,
    width: number,
    stepMs: number,
    tucked: boolean,
  ): void {
    for (const side of [-1, 1]) {
      const swing = stepMs ? Math.sin(stepMs / 55 + (side < 0 ? 0 : Math.PI)) : 0;
      const knee = x + side * width * 0.28;
      const foot = knee + swing * 16 + (tucked ? side * 14 : 0);
      const ground = hip + (tucked ? 10 : LEG - 8) - Math.max(0, swing) * 8;
      g.lineStyle(13, COLORS.ink).lineBetween(knee, hip, foot, ground);
      g.lineStyle(7, WOOD.panel).lineBetween(knee, hip, foot, ground);
      g.fillStyle(COLORS.ink).fillEllipse(foot + side * 8, ground + 2, 34, 15);
      g.fillStyle(TONGUE).fillEllipse(foot + side * 8, ground + 1, 27, 9);
    }
  }

  /** Abierta: el baño, con su váter y la hoja pegada a un lado. */
  private drawDoorway(g: Graphics, x: number, y: number, width: number, height: number): void {
    const cx = x + width / 2 + 8;
    const floor = y + height;
    g.fillStyle(INSIDE.dark).fillRect(x, y, width, height);
    g.fillStyle(INSIDE.glow).fillEllipse(cx, y + height * 0.55, width * 0.9, height * 0.85);
    g.lineStyle(3, COLORS.ink).fillStyle(PORCELAIN);
    g.fillRoundedRect(cx - 24, floor - 78, 48, 36, 6).strokeRoundedRect(
      cx - 24,
      floor - 78,
      48,
      36,
      6,
    );
    g.fillRoundedRect(cx - 14, floor - 26, 28, 24, 5).strokeRoundedRect(
      cx - 14,
      floor - 26,
      28,
      24,
      5,
    );
    g.fillEllipse(cx, floor - 34, 58, 22).strokeEllipse(cx, floor - 34, 58, 22);
    g.fillStyle(POO.mid).fillEllipse(cx, floor - 36, 34, 9);
    // La hoja, abierta hacia dentro.
    const leaf = [
      new Phaser.Math.Vector2(x, y),
      new Phaser.Math.Vector2(x + width * 0.22, y + 16),
      new Phaser.Math.Vector2(x + width * 0.22, floor - 12),
      new Phaser.Math.Vector2(x, floor),
    ];
    g.fillStyle(WOOD.face).fillPoints(leaf, true);
    g.lineStyle(3, COLORS.ink).strokePoints(leaf, true);
    g.lineStyle(INK, COLORS.ink).strokeRect(x, y, width, height);
  }

  /** Cerrada de un portazo, con su corazón recortado. */
  private drawLeaf(g: Graphics, x: number, y: number, width: number, height: number): void {
    g.fillStyle(WOOD.face).fillRect(x, y, width, height);
    for (const top of [0.42, 0.7]) {
      g.fillStyle(WOOD.panel).fillRect(x + 14, y + height * top, width - 28, height * 0.22);
      g.lineStyle(3, COLORS.ink).strokeRect(x + 14, y + height * top, width - 28, height * 0.22);
    }
    const cx = x + width / 2;
    const cy = y + height * 0.22;
    g.fillStyle(INSIDE.glow)
      .fillCircle(cx - 9, cy - 5, 11)
      .fillCircle(cx + 9, cy - 5, 11)
      .fillTriangle(cx - 19, cy, cx + 19, cy, cx, cy + 20);
    g.fillStyle(FRAME).fillCircle(x + width - 16, y + height * 0.55, 8);
    g.lineStyle(3, COLORS.ink).strokeCircle(x + width - 16, y + height * 0.55, 8);
    g.lineStyle(INK, COLORS.ink).strokeRect(x, y, width, height);
  }

  /** Los ojos en el dintel: miran a Pansin, se asustan, jadean o se ríen. */
  private drawFace(
    g: Graphics,
    x: number,
    y: number,
    look: { x: number; y: number },
    mood: { crouch: boolean; panting: boolean; laughing: boolean },
    timeMs: number,
  ): void {
    for (const side of [-1, 1]) {
      const ex = x + side * 20;
      const radius = mood.crouch ? 17 : 14;
      g.fillStyle(WHITE).fillCircle(ex, y, radius);
      g.lineStyle(3, COLORS.ink).strokeCircle(ex, y, radius);
      if (mood.laughing) {
        g.lineBetween(ex - 8, y + 3, ex, y - 5).lineBetween(ex, y - 5, ex + 8, y + 3);
      } else if (mood.panting) {
        g.lineBetween(ex - 8, y, ex + 8, y);
      } else {
        const angle = Math.atan2(look.y - y, look.x - ex);
        g.fillStyle(COLORS.ink).fillCircle(ex + Math.cos(angle) * 6, y + Math.sin(angle) * 6, 5);
      }
    }
    if (mood.panting || mood.laughing) {
      const hang = 26 + Math.sin(timeMs / 80) * 5;
      g.fillStyle(TONGUE).fillRoundedRect(x - 10, y + 13, 20, hang, 9);
      g.lineStyle(3, COLORS.ink).strokeRoundedRect(x - 10, y + 13, 20, hang, 9);
    }
    if (mood.panting) {
      // Gotas de sudor.
      for (const side of [-1, 1]) {
        const fall = (timeMs / 400 + side / 4) % 1;
        g.fillStyle(COLORS.sweat).fillCircle(x + side * (44 + fall * 14), y + fall * 30, 6);
      }
    }
  }

  private drawPansin({ pansin, width, height }: Rocket, timeMs: number): void {
    const speed = Math.hypot(pansin.vx, pansin.vy);
    const flying = speed > TILT_SPEED;
    const angle = flying
      ? Math.atan2(pansin.vx, -pansin.vy)
      : // Parado, se retuerce de las tripas.
        Math.sin(timeMs / 90) * 0.07;
    const scale = PANSIN_HEIGHT / this.pansin.height;
    this.pansin.setScale(pansin.vx < -1 ? -scale : scale, scale).setRotation(angle);
    this.place(pansin.x, pansin.y, angle, width, height);
  }

  /** Coloca el dibujo sin que se salga de la zona, girado como esté. */
  private place(x: number, y: number, angle: number, width: number, height: number): void {
    const w = this.pansin.displayWidth;
    const cos = Math.abs(Math.cos(angle));
    const sin = Math.abs(Math.sin(angle));
    const halfX = (cos * Math.abs(w) + sin * PANSIN_HEIGHT) / 2 + 2;
    const halfY = (sin * Math.abs(w) + cos * PANSIN_HEIGHT) / 2 + 2;
    this.pansin.setPosition(
      Phaser.Math.Clamp(x, halfX, width - halfX),
      Phaser.Math.Clamp(y, halfY, height - halfY),
    );
  }

  /** El chorro que lo propulsa y el reguero que deja. */
  private drawTrail(rocket: Rocket, timeMs: number): void {
    const g = this.trail.clear();
    const { pansin, aim, width, height } = rocket;
    const [dx, dy] = [aim.x - pansin.x, aim.y - pansin.y];
    const distance = Math.hypot(dx, dy) || 1;
    // Sale por detrás: al lado contrario de hacia donde empuja.
    const back = { x: -dx / distance, y: -dy / distance };
    if (rocket.thrusting && timeMs - this.lastPuffMs >= PUFF.everyMs) {
      this.lastPuffMs = timeMs;
      this.puffs.push({ x: pansin.x + back.x * 56, y: pansin.y + back.y * 56, bornMs: timeMs });
    }
    this.puffs = this.puffs.filter(({ bornMs }) => timeMs - bornMs < PUFF.lifeMs);
    this.puffs.forEach(({ x, y, bornMs }, i) => {
      const life = (timeMs - bornMs) / PUFF.lifeMs;
      const radius = 6 + 14 * Math.sin(life * Math.PI * 0.85) + (i % 3) * 2;
      const cx = Phaser.Math.Clamp(x + ((i % 5) - 2) * 4, radius + 8, width - radius - 8);
      const cy = Phaser.Math.Clamp(y + life * 26, radius + 8, height - radius - 8);
      g.fillStyle(COLORS.ink, 1 - life * life).fillCircle(cx, cy, radius + 3);
      g.fillStyle(i % 2 ? POO.mid : POO.light, 1 - life * life).fillCircle(cx, cy, radius);
    });
    if (!rocket.thrusting) return;
    for (let i = 0; i < 14; i++) {
      // Cada gota sale de la tobera y se aleja abriéndose, en bucle.
      const life = (timeMs / 260 + i * 0.618) % 1;
      const along = 44 + life * 74;
      const across = (((i * 7) % 9) - 4) * (2 + life * 6);
      const radius = 10 - life * 6 + (i % 3);
      const x = pansin.x + back.x * along - back.y * across;
      const y = pansin.y + back.y * along + back.x * across;
      g.fillStyle(COLORS.ink).fillCircle(
        Phaser.Math.Clamp(x, 20, width - 20),
        Phaser.Math.Clamp(y, 20, height - 20),
        radius + 3,
      );
      g.fillStyle(i % 2 ? POO.mid : POO.light).fillCircle(
        Phaser.Math.Clamp(x, 20, width - 20),
        Phaser.Math.Clamp(y, 20, height - 20),
        radius,
      );
    }
  }

  /** Antes del primer dedo, la flecha a la puerta; con el dedo puesto, la diana a la que va. */
  private drawHints(rocket: Rocket, timeMs: number): void {
    const g = this.fx.clear();
    const { door, hole, pansin, aim, width, height } = rocket;
    if (rocket.thrusting) {
      const x = Phaser.Math.Clamp(aim.x, 30, width - 30);
      const y = Phaser.Math.Clamp(aim.y, 30, height - 30);
      const radius = 18 + Math.sin(timeMs / 90) * 3;
      g.lineStyle(8, COLORS.ink).strokeCircle(x, y, radius);
      g.lineStyle(4, WHITE).strokeCircle(x, y, radius);
      return;
    }
    if (this.flown) return;
    const from = pansin.x + 90;
    const to = Math.max(from + 40, door.x - hole.width / 2 - 40);
    const push = Math.sin(timeMs / 140) * 10;
    for (let x = from; x + 34 < to; x += 64) {
      const tip = x + push + 30;
      const arrow = [
        new Phaser.Math.Vector2(tip - 30, door.y - 22),
        new Phaser.Math.Vector2(tip, door.y),
        new Phaser.Math.Vector2(tip - 30, door.y + 22),
      ];
      g.lineStyle(14, COLORS.ink).strokePoints(arrow, false);
      g.lineStyle(7, STAR).strokePoints(arrow, false);
    }
  }

  private paintEnding(rocket: Rocket, success: boolean): void {
    const { t } = this.ending;
    this.trail.clear();
    const g = this.fx.clear();
    const { door, hole, pansin, width, height } = rocket;
    if (success) {
      this.pansin.setVisible(false);
      const slam = t < 0.4;
      this.drawDoor(rocket, 0, 'won');
      const x = door.x - hole.width / 2;
      const y = door.y - hole.height / 2;
      if (slam) this.drawLeaf(this.door, x + Math.sin(t * 90) * 4, y, hole.width, hole.height);
      const toiletHeight = hole.height - 14;
      this.toilet
        .setScale(toiletHeight / this.toilet.height)
        .setPosition(door.x + 8, door.y + hole.height / 2)
        .setVisible(!slam);
      // Estrellas del portazo, por encima del marco para no taparle.
      for (const side of [-1, 1]) {
        const sx = Phaser.Math.Clamp(door.x + side * (hole.width / 2 - 4), 42, width - 42);
        this.star(g, sx, y - 58 - (side + 1) * 10, 20 + (1 - t) * 12);
      }
      return;
    }
    // Se desploma en su charco, y la puerta se ríe.
    this.drawDoor(rocket, t * 900, 'lost');
    const floor = height - 34;
    const x = Phaser.Math.Clamp(pansin.x, 130, width - 130);
    const drop = Math.min(1, t * 1.8);
    const angle = (Math.PI / 2) * drop;
    this.pansin.setRotation(angle);
    this.place(x, pansin.y + (floor - 26 - pansin.y) * drop * drop, angle, width, height);
    const puddle = this.trail;
    const size = 60 + 130 * t;
    puddle.fillStyle(COLORS.ink).fillEllipse(x, floor + 8, size + 10, 40);
    puddle.fillStyle(POO.mid).fillEllipse(x, floor + 8, size, 32);
    puddle.fillStyle(POO.light).fillEllipse(x - size * 0.2, floor + 4, size * 0.3, 9);
    if (drop < 1) return;
    // Vaharadas que suben del charco.
    for (const side of [-1, 0, 1]) {
      const sx = x + side * 62;
      const base = floor - 62 - (side ? 0 : 30);
      const wave = Array.from({ length: 7 }, (_, i) => {
        const sway = Math.sin(i * 1.6 + t * 12 + side) * 9;
        return new Phaser.Math.Vector2(sx + sway, base - i * 9);
      });
      g.lineStyle(9, COLORS.ink).strokePoints(wave, false);
      g.lineStyle(4, INSIDE.glow).strokePoints(wave, false);
    }
  }

  private star(g: Graphics, x: number, y: number, radius: number): void {
    const points = Array.from({ length: 16 }, (_, i) => {
      const angle = (i / 16) * Math.PI * 2;
      const r = i % 2 === 0 ? radius : radius * 0.55;
      return new Phaser.Math.Vector2(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
    });
    g.fillStyle(STAR).fillPoints(points, true);
    g.lineStyle(4, COLORS.ink).strokePoints(points, true);
  }
}
