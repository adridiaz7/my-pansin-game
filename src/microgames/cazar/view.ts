import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { createRng } from '../../core/rng';
import { blob, dots, PAINT, Stage, type G } from '../stage';
import { RADIUS, type Floater, type Floaters } from './logic';

/** Dibujo de los bollos sin gravedad: monigotes por código. Lee la lógica y no decide nada. */

const SPACE = 0x1b1a33;
const STARS = 46;
const CRUST = 0xc98a45;
const CUT = 0xf0cf94;
const CHINA = 0xe9eef0;
const WATER = 0x7fb4c8;

export class FloatersView {
  private readonly stage: Stage;
  private readonly score: G;
  private readonly sprites = new Map<number, Phaser.GameObjects.Container>();
  private pushes = 0;

  constructor(
    scene: Phaser.Scene,
    private readonly area: Phaser.Geom.Rectangle,
    private readonly game: Floaters,
  ) {
    this.stage = new Stage(scene, area, {});
    this.drawSpace();
    this.score = this.stage.graphics();
  }

  draw(): void {
    const { items, total, caught } = this.game;
    const present = new Set(items.map(({ id }) => id));
    for (const [id, sprite] of this.sprites) {
      if (present.has(id)) continue;
      // Cazado: se encoge y desaparece.
      this.sprites.delete(id);
      this.stage.tween({ targets: sprite, scaleX: 0, scaleY: 0, duration: 140 });
    }
    for (const item of items) {
      const sprite = this.sprites.get(item.id) ?? this.add(item);
      sprite.setPosition(item.x, item.y).setRotation(item.angle);
    }
    dots(this.score.clear(), this.area.width / 2, 22, total, caught, PAINT.gold);
  }

  /** La onda de un toque al vacío. */
  ripple(x: number, y: number): void {
    if (this.game.pushes === this.pushes) return;
    this.pushes = this.game.pushes;
    const room = Math.min(x, y, this.area.width - x, this.area.height - y) - 4;
    if (room < 10) return;
    const ring = this.stage.graphics().setPosition(x, y);
    ring.lineStyle(4, COLORS.flour, 0.8).strokeCircle(0, 0, 20);
    const scale = Math.min(3.5, room / 22);
    this.stage.tween({ targets: ring, scaleX: scale, scaleY: scale, alpha: 0, duration: 260 });
  }

  destroy(): void {
    this.stage.destroy();
  }

  private add({ id, kind }: Floater): Phaser.GameObjects.Container {
    const sprite = this.stage.group();
    const g = this.stage.graphics(sprite);
    if (kind === 'bun') drawBun(g);
    else {
      drawToilet(g);
      // Girando, las esquinas de la cisterna se saldrían de lo que ocupa.
      g.setScale(0.86);
    }
    this.sprites.set(id, sprite);
    return sprite;
  }

  private drawSpace(): void {
    const { width, height } = this.area;
    const g = this.stage.graphics();
    g.fillStyle(SPACE).fillRoundedRect(3, 3, width - 6, height - 6, 20);
    // Siempre las mismas estrellas: son decorado, no parte del azar del juego.
    const rng = createRng('estrellas');
    for (let i = 0; i < STARS; i++) {
      const [x, y] = [14 + rng.next() * (width - 28), 14 + rng.next() * (height - 28)];
      g.fillStyle(COLORS.flour, 0.25 + rng.next() * 0.5).fillCircle(x, y, 1 + rng.next() * 1.4);
    }
    g.lineStyle(4, COLORS.ink).strokeRoundedRect(3, 3, width - 6, height - 6, 20);
  }
}

function drawBun(g: G): void {
  blob(g, 0, 0, RADIUS * 1.8, RADIUS * 1.35, CRUST);
  g.lineStyle(5, CUT);
  for (const x of [-13, 0, 13]) g.lineBetween(x - 4, -11, x + 4, -1);
  g.fillStyle(COLORS.ink).fillCircle(-8, 9, 2.6).fillCircle(8, 9, 2.6);
}

function drawToilet(g: G): void {
  g.fillStyle(CHINA).fillRoundedRect(-20, -30, 40, 20, 5);
  g.lineStyle(4, COLORS.ink).strokeRoundedRect(-20, -30, 40, 20, 5);
  blob(g, 0, 4, 46, 34, CHINA);
  blob(g, 0, 2, 28, 18, WATER);
  g.fillStyle(CHINA).fillRoundedRect(-11, 18, 22, 11, 3);
  g.lineStyle(4, COLORS.ink).strokeRoundedRect(-11, 18, 22, 11, 3);
}
