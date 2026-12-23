import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { SIZES, TRAY, type Item, type Tower } from './logic';

/** Dibujo de "¡Equilibra!", todo por código. Lee la lógica y la pinta: aquí no se decide nada. */

const PALETTE = {
  dough: 0xc4924f,
  doughShine: 0xe8bf7c,
  chocolate: 0x4a2618,
  cream: 0xf7dcc0,
  tray: 0xa09a92,
  trayShine: 0xd8d2c8,
  sleeve: 0x7c9cb0,
  skin: 0xe8a87c,
  sock: 0x8a9a5a,
  sockDark: 0x5c6a3a,
  stink: 0x7f9a3c,
  tongue: 0xb04a34,
  sweat: 0x9fd0e8,
  star: 0xe0c060,
};
const INK = 5;
/** Desde este peligro, la torre entra en pánico. */
const PANIC_AT = 0.55;
/** Lo que dura el aplastón al aterrizar. */
const SQUASH_MS = 160;
const FALL_APART_MS = 420;
/** El calcetín esquivado rebota hacia fuera, para no estorbar donde cae el profiterol. */
const SOCK_BOUNCE = { px: 150, ms: 250, height: 50 };
/** A qué altura (en radios) se quedan las cosas en el suelo: el calcetín girado es lo que más baja. */
const FLOOR = 1.75;

type Mood = 'falling' | 'calm' | 'panic' | 'happy' | 'sad';

interface Sprite {
  g: Phaser.GameObjects.Graphics;
  drawn: string;
  landedAt: number;
  /** Piso que ocupa en la torre, si se ha atrapado. */
  level: number;
}

export class TowerView {
  private readonly back: Phaser.GameObjects.Graphics;
  private readonly tray: Phaser.GameObjects.Graphics;
  private readonly sprites: Sprite[];
  private readonly front: Phaser.GameObjects.Graphics;
  private readonly extras: Phaser.GameObjects.Graphics[] = [];
  private pressed = false;
  private finished = false;
  private destroyed = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly area: Phaser.Geom.Rectangle,
  ) {
    // El orden en que se crean es el orden en que se pintan.
    this.back = scene.add.graphics();
    this.tray = scene.add.graphics();
    this.sprites = [];
    this.front = scene.add.graphics();
  }

  /** Ya ha puesto el dedo: sobran las flechas de "arrástrame". */
  touch(): void {
    this.pressed = true;
  }

  /** `timeMs` es tiempo de juego, para que las muecas se paren con la pausa. */
  draw(tower: Tower, timeMs: number): void {
    if (this.finished) return;
    this.drawBack(tower, timeMs);
    this.drawTray(tower, timeMs);
    let level = 0;
    tower.items.forEach((item, i) => {
      const sprite = this.sprite(i);
      if (item.state === 'caught') sprite.level = level++;
      this.place(tower, item, sprite, timeMs);
    });
    this.drawFront(tower, timeMs);
  }

  /** Remate: la torre lo celebra, se lamenta o se viene abajo. Ya no habrá `update`. */
  finish(tower: Tower, success: boolean, timeMs: number): void {
    this.draw(tower, timeMs);
    this.finished = true;
    this.front.clear();
    this.back.clear();
    // Lo que aún caía desaparece: no se queda colgado en el aire.
    tower.items.forEach((item, i) => {
      if (item.state === 'falling') this.sprite(i).g.setVisible(false);
    });
    if (tower.collapsed) return this.fallApart(tower, tower.collapsed);
    tower.items.forEach((item, i) => {
      if (item.state === 'caught')
        this.redraw(this.sprite(i), item, tower, success ? 'happy' : 'sad');
    });
    if (success) this.burst(tower);
  }

  /** Se puede llamar más de una vez. */
  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    const drawn = [this.back, this.tray, this.front, ...this.sprites.map(({ g }) => g)];
    for (const object of [...drawn, ...this.extras]) {
      this.scene.tweens.killTweensOf(object);
      object.destroy();
    }
  }

  private sprite(i: number): Sprite {
    let sprite = this.sprites[i];
    if (!sprite) {
      sprite = { g: this.scene.add.graphics(), drawn: '', landedAt: -Infinity, level: 0 };
      this.sprites[i] = sprite;
      this.scene.children.bringToTop(this.front);
    }
    return sprite;
  }

  private radius(tower: Tower): number {
    return SIZES.radius * tower.scale;
  }

  /** Horizontal en pantalla, sin que nada asome fuera de la zona. */
  private x(x: number, half: number): number {
    return this.area.x + Phaser.Math.Clamp(x, half, this.area.width - half);
  }

  private place(tower: Tower, item: Item, sprite: Sprite, timeMs: number): void {
    const { g } = sprite;
    g.setVisible(item.state !== 'waiting');
    if (item.state === 'waiting') return;
    const r = this.radius(tower);
    const floor = this.area.height - r * FLOOR;
    let [x, angle, squash] = [item.x, 0, 0];
    let y: number;
    let mood: Mood = 'falling';
    if (item.state === 'falling') {
      y = tower.itemY(item);
      angle = Math.sin(timeMs / 130 + item.landAt) * 0.18;
    } else if (item.state === 'caught') {
      if (sprite.landedAt === -Infinity) sprite.landedAt = timeMs;
      x = tower.pieceX(sprite.level);
      y = tower.slotY(sprite.level);
      angle = (tower.sway * (sprite.level + 1)) / 400;
      squash = Math.max(0, 1 - (timeMs - sprite.landedAt) / SQUASH_MS) * 0.3;
      mood = tower.danger > PANIC_AT ? 'panic' : 'calm';
    } else if (item.state === 'hit') {
      y = tower.slotY(tower.stack.length);
    } else {
      y = floor;
      mood = 'sad';
      if (item.kind === 'sock') {
        const at = this.bounced(tower, item);
        [x, y] = [at.x, floor - at.up];
      }
    }
    this.redraw(sprite, item, tower, mood);
    g.setPosition(this.x(x, r + 14), this.area.y + y)
      .setRotation(angle)
      .setScale(1 + squash, 1 - squash);
  }

  /** Por dónde va el calcetín esquivado: se aleja del centro con un bote. */
  private bounced(tower: Tower, item: Item): { x: number; up: number } {
    const t = Phaser.Math.Clamp((tower.elapsedMs - item.landAt) / SOCK_BOUNCE.ms, 0, 1);
    const side = item.x < tower.width / 2 ? -1 : 1;
    return {
      x: item.x + side * t * SOCK_BOUNCE.px,
      up: Math.sin(t * Math.PI) * SOCK_BOUNCE.height,
    };
  }

  private redraw(sprite: Sprite, item: Item, tower: Tower, mood: Mood): void {
    const splat = item.state === 'missed';
    const key = `${mood}/${splat}`;
    if (sprite.drawn === key) return;
    sprite.drawn = key;
    const g = sprite.g.clear();
    const r = this.radius(tower);
    if (item.kind === 'sock') return drawSock(g, r);
    if (splat) return drawSplat(g, r);
    drawPuff(g, r, mood);
  }

  /** Marcas de dónde va a caer cada cosa y la cuenta de las que faltan. */
  private drawBack(tower: Tower, timeMs: number): void {
    const g = this.back.clear();
    const r = this.radius(tower);
    for (const item of tower.items) {
      if (item.state !== 'falling') continue;
      const x = this.x(item.x, r + 14);
      const y = this.area.y + tower.slotY(tower.stack.length) + r * 0.8;
      const bad = item.kind === 'sock';
      // El calcetín cae donde el profiterol: su marca, más grande, para que se vean las dos.
      const size = bad ? 1.6 : 1;
      const width = r * 2.2 * size + Math.sin(timeMs / 90) * 4;
      const height = r * 0.7 * size;
      g.lineStyle(9, COLORS.ink).strokeEllipse(x, y, width, height);
      g.lineStyle(4, bad ? PALETTE.stink : PALETTE.cream).strokeEllipse(x, y, width, height);
      // Estela: viene de arriba.
      for (const side of [-0.6, 0, 0.6]) {
        const top = this.area.y + tower.itemY(item) - r * 1.3;
        const length = Math.min(r, top - this.area.y - 4);
        if (length > 4)
          g.lineStyle(3, COLORS.ink).lineBetween(x + side * r, top, x + side * r, top - length);
      }
    }
    for (let i = 0; i < tower.needed; i++) {
      const [x, y] = [this.area.x + 30 + i * 34, this.area.y + 26];
      g.fillStyle(i < tower.stack.length ? PALETTE.dough : PALETTE.cream).fillCircle(x, y, 13);
      g.lineStyle(4, COLORS.ink).strokeCircle(x, y, 13);
    }
  }

  private drawTray(tower: Tower, timeMs: number): void {
    const g = this.tray.clear();
    const s = tower.scale;
    const x = this.x(tower.trayX, TRAY.half + 6);
    const top = this.area.y + tower.trayY;
    const bottom = this.area.bottom - 3;
    // Brazo del aprendiz, que sube desde el borde.
    g.fillStyle(PALETTE.sleeve).fillRect(x - 22, top + 22 * s, 44, bottom - top - 22 * s);
    g.lineStyle(INK, COLORS.ink).strokeRect(x - 22, top + 22 * s, 44, bottom - top - 22 * s);
    g.fillStyle(PALETTE.skin).fillRoundedRect(x - 30, top + 10 * s, 60, 20 * s, 9 * s);
    g.strokeRoundedRect(x - 30, top + 10 * s, 60, 20 * s, 9 * s);
    g.fillStyle(PALETTE.tray).fillRoundedRect(x - TRAY.half, top, TRAY.half * 2, 14 * s, 6 * s);
    g.fillStyle(PALETTE.trayShine).fillRect(x - TRAY.half + 12, top + 3 * s, TRAY.half, 3 * s);
    g.strokeRoundedRect(x - TRAY.half, top, TRAY.half * 2, 14 * s, 6 * s);
    if (this.pressed) return;
    const nudge = Math.abs(Math.sin(timeMs / 160)) * 10;
    for (const side of [-1, 1]) {
      const from = x + side * (TRAY.half + 18 + nudge);
      const points = [
        [0, -12],
        [34, -12],
        [34, -26],
        [66, 0],
        [34, 26],
        [34, 12],
        [0, 12],
      ].map(([px, py]) => new Phaser.Math.Vector2(from + side * px!, top + py! * s));
      g.fillStyle(PALETTE.star).fillPoints(points, true);
      g.strokePoints(points, true, true);
    }
  }

  /** Sudor en la cima cuando está a punto de caerse, y peste en el calcetín. */
  private drawFront(tower: Tower, timeMs: number): void {
    const g = this.front.clear();
    const r = this.radius(tower);
    for (const item of tower.items) {
      if (item.kind !== 'sock' || (item.state !== 'falling' && item.state !== 'dodged')) continue;
      const falling = item.state === 'falling';
      const at = this.bounced(tower, item);
      const x = this.x(falling ? item.x : at.x, r * 2);
      const y = this.area.y + (falling ? tower.itemY(item) : this.area.height - r * FLOOR - at.up);
      for (const side of [-1, 1]) {
        const points = Array.from({ length: 8 }, (_, k) => {
          const px = x + side * r * 1.3 + Math.sin(k * 1.4 + timeMs / 90) * 5;
          return new Phaser.Math.Vector2(px, Math.max(this.area.y + 4, y + 10 - k * 6));
        });
        g.lineStyle(4, PALETTE.stink).strokePoints(points, false);
      }
    }
    if (tower.danger <= PANIC_AT || !tower.stack.length) return;
    const level = tower.stack.length - 1;
    const x = this.x(tower.pieceX(level), r * 2.4);
    const y = this.area.y + tower.slotY(level);
    for (const side of [-1, 1]) {
      const drop = (timeMs / 260 + (side + 1) / 4) % 1;
      const [dx, dy] = [x + side * (r + 8 + drop * 14), y - r + drop * 22];
      g.fillStyle(PALETTE.sweat).fillCircle(dx, dy, 6);
      g.fillTriangle(dx - 5, dy - 3, dx + 5, dy - 3, dx, dy - 15);
      g.lineStyle(2, COLORS.ink).strokeCircle(dx, dy, 6);
    }
  }

  private extra(x: number, y: number): Phaser.GameObjects.Graphics {
    const g = this.scene.add.graphics().setPosition(x, y);
    this.extras.push(g);
    return g;
  }

  /** La torre se desparrama por el suelo, los de arriba más lejos. */
  private fallApart(tower: Tower, side: -1 | 1): void {
    const r = this.radius(tower);
    let level = 0;
    tower.items.forEach((item, i) => {
      if (item.state !== 'caught' && item.state !== 'hit') return;
      const { g } = this.sprite(i);
      if (item.kind === 'puff') this.redraw(this.sprite(i), item, tower, 'panic');
      const reach = item.state === 'hit' ? -60 : 50 + level++ * 75;
      this.scene.tweens.add({
        targets: g,
        x: this.x(g.x - this.area.x + side * reach, r + 14),
        y: this.area.bottom - r * FLOOR,
        rotation: side * (2.5 + level),
        duration: FALL_APART_MS,
        ease: 'Bounce.easeOut',
      });
    });
  }

  private burst(tower: Tower): void {
    const x = this.x(tower.topX, 160);
    const y = this.area.y + tower.slotY(tower.stack.length - 1);
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + 0.4;
      const star = this.extra(x, y);
      const points = Array.from({ length: 10 }, (_, k) => {
        const t = (k / 10) * Math.PI * 2 - Math.PI / 2;
        const radius = k % 2 ? 8 : 18;
        return new Phaser.Math.Vector2(Math.cos(t) * radius, Math.sin(t) * radius);
      });
      star.fillStyle(PALETTE.star).fillPoints(points, true);
      star.lineStyle(3, COLORS.ink).strokePoints(points, true, true);
      this.scene.tweens.add({
        targets: star,
        x: x + Math.cos(angle) * 130,
        y: Phaser.Math.Clamp(y + Math.sin(angle) * 100, this.area.y + 24, this.area.bottom - 24),
        angle: 120,
        duration: 400,
        ease: 'Cubic.easeOut',
      });
    }
  }
}

/** Profiterol con gorro de chocolate y cara, centrado en (0, 0). */
function drawPuff(g: Phaser.GameObjects.Graphics, r: number, mood: Mood): void {
  // Tinta: la silueta abombada, un poco más grande por detrás.
  const lumps = [
    [0, 0, 1],
    [-0.55, 0.22, 0.66],
    [0.55, 0.22, 0.66],
  ] as const;
  g.fillStyle(COLORS.ink);
  for (const [x, y, k] of lumps) g.fillCircle(x * r, y * r, r * k + INK);
  g.fillStyle(PALETTE.dough);
  for (const [x, y, k] of lumps) g.fillCircle(x * r, y * r, r * k);
  g.fillStyle(PALETTE.chocolate);
  g.slice(0, 0, r * 0.98, Math.PI, 0).fillPath();
  for (const [x, drop] of [
    [-0.72, 0.3],
    [-0.25, 0.12],
    [0.3, 0.34],
    [0.74, 0.16],
  ] as const) {
    g.fillRoundedRect(x * r - r * 0.14, -r * 0.1, r * 0.28, r * (0.1 + drop), r * 0.14);
  }
  g.fillStyle(0xffffff, 0.35).fillEllipse(-r * 0.4, -r * 0.62, r * 0.5, r * 0.22);

  const eyeY = r * 0.28;
  const scared = mood === 'falling' || mood === 'panic';
  const eye = r * (scared ? 0.27 : 0.21);
  g.lineStyle(3, COLORS.ink);
  for (const side of [-1, 1]) {
    const x = side * r * 0.36;
    if (mood === 'happy') {
      g.beginPath();
      g.arc(x, eyeY + eye * 0.5, eye, Math.PI, 0).strokePath();
      continue;
    }
    g.fillStyle(0xffffff).fillCircle(x, eyeY, eye).strokeCircle(x, eyeY, eye);
    g.fillStyle(COLORS.ink).fillCircle(x, eyeY + (mood === 'sad' ? eye * 0.4 : 0), eye * 0.4);
  }
  const mouthY = r * 0.72;
  if (scared) {
    g.fillStyle(COLORS.ink).fillEllipse(0, mouthY, r * 0.34, r * (mood === 'panic' ? 0.44 : 0.34));
  } else if (mood === 'happy') {
    g.fillStyle(COLORS.ink)
      .slice(0, mouthY - r * 0.12, r * 0.3, 0, Math.PI)
      .fillPath();
  } else {
    const up = mood === 'calm';
    g.beginPath();
    g.arc(
      0,
      mouthY + (up ? -r * 0.14 : r * 0.14),
      r * 0.22,
      up ? 0.5 : Math.PI + 0.5,
      up ? 2.6 : 5.8,
    ).strokePath();
  }
}

/** Calcetín sudado, con talón y puntera remendados. */
function drawSock(g: Phaser.GameObjects.Graphics, r: number): void {
  const outline = [
    [-0.7, -1.2],
    [0.25, -1.2],
    [0.25, -0.1],
    [1.1, 0.25],
    [1.2, 0.8],
    [0.8, 1.05],
    [-0.45, 0.75],
    [-0.75, 0.3],
  ].map(([x, y]) => new Phaser.Math.Vector2(x! * r, y! * r));
  g.fillStyle(PALETTE.sock).fillPoints(outline, true);
  g.fillStyle(PALETTE.sockDark).fillCircle(-0.42 * r, 0.42 * r, r * 0.28);
  g.fillCircle(0.85 * r, 0.68 * r, r * 0.3);
  g.fillStyle(PALETTE.cream).fillRect(-0.68 * r, -0.95 * r, 0.9 * r, r * 0.2);
  g.fillStyle(PALETTE.tongue).fillRect(-0.68 * r, -0.62 * r, 0.9 * r, r * 0.2);
  g.lineStyle(INK, COLORS.ink).strokePoints(outline, true, true);
}

/** Pegote de nata en el suelo: el que se ha caído. */
function drawSplat(g: Phaser.GameObjects.Graphics, r: number): void {
  const blobs = [
    [0, 0.1, 0.62],
    [-0.8, 0.3, 0.32],
    [0.82, 0.28, 0.36],
    [-0.4, -0.3, 0.3],
    [0.45, -0.34, 0.24],
  ] as const;
  g.fillStyle(COLORS.ink);
  for (const [x, y, k] of blobs) g.fillCircle(x * r, y * r * 0.7, r * k + 4);
  g.fillStyle(PALETTE.cream);
  for (const [x, y, k] of blobs) g.fillCircle(x * r, y * r * 0.7, r * k);
  g.fillStyle(PALETTE.dough).fillEllipse(0, -r * 0.05, r * 0.8, r * 0.42);
  g.lineStyle(3, COLORS.ink).strokeEllipse(0, -r * 0.05, r * 0.8, r * 0.42);
}
