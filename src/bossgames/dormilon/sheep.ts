/** Pinta el bis: la valla, las ovejas de masa de pan y la cuenta que sube. No decide nada. */
import type * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { es } from '../../i18n/es';
import type { Point } from '../../ui/coords';
import { INK_TEXT } from '../../ui/day/panelParts';
import { addText } from '../../ui/text';
import { SHEEP, type Flock, type Sheep } from './encore';

const DOUGH = 0xf4dfb0;
const TOASTED = 0xd9a35a;
const WOOD = 0xa8683a;
/** Lo que se queda el número donde estaba la oveja. */
const NUMBER_MS = 800;
/** Lo que tarda en desvanecerse al salir y al llegar. */
const EDGE = 50;
const GROUND = SHEEP.groundY + 30;
const HINT = { x: 628, y: 524 };

export class SheepView {
  private readonly root: Phaser.GameObjects.Container;
  private readonly herd: Phaser.GameObjects.Container;
  private readonly shadows: Phaser.GameObjects.Graphics;
  private readonly art = new Map<number, Phaser.GameObjects.Graphics>();
  private numbers: { text: Phaser.GameObjects.Text; y: number; ageMs: number }[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    depth: number,
  ) {
    const fence = scene.add.graphics();
    drawFence(fence);
    this.shadows = scene.add.graphics();
    this.herd = scene.add.container(0, 0);
    const hint = this.sticker(20).setPosition(HINT.x, HINT.y).setText(es.boss.dormilon.encore.hint);
    this.root = scene.add
      .container(0, 0, [this.shadows, fence, this.herd, hint])
      // Por delante de él.
      .setDepth(depth + 4)
      .setVisible(false);
  }

  private sticker(size: number, color = '#f7dcc0'): Phaser.GameObjects.Text {
    return addText(this.scene, 0, 0, '', {
      fontFamily: 'monospace',
      fontStyle: 'bold',
      fontSize: `${size}px`,
      color,
    })
      .setStroke(INK_TEXT, size > 30 ? 10 : 6)
      .setOrigin(0.5);
  }

  /** Contada: su número sale donde estaba. */
  counted(at: Point, count: number): void {
    const text = this.sticker(46, '#e0c060').setPosition(at.x, at.y).setText(String(count));
    this.root.add(text);
    this.numbers.push({ text, y: at.y, ageMs: 0 });
  }

  update(flock: Flock | null, dtMs: number): void {
    this.root.setVisible(flock !== null);
    if (!flock) return;
    const { sheep } = flock;
    for (const [id, art] of this.art) {
      if (sheep.some((one) => one.id === id)) continue;
      art.destroy();
      this.art.delete(id);
    }
    const shadows = this.shadows.clear();
    for (const one of sheep) {
      let art = this.art.get(one.id);
      if (!art) {
        art = this.scene.add.graphics();
        this.herd.add(art);
        this.art.set(one.id, art);
      }
      const alpha = Math.min(1, (SHEEP.startX - one.x) / EDGE, (one.x - SHEEP.endX) / EDGE);
      // Al despegar mira hacia arriba y al caer, hacia abajo.
      const tilt = one.air ? (0.5 - one.jump) * 0.5 : 0;
      art.setPosition(one.x, one.y).setRotation(tilt).setAlpha(Math.max(0, alpha));
      drawSheep(art, one);
      shadows.fillStyle(COLORS.ink, 0.25 * Math.max(0, alpha)).fillEllipse(one.x, GROUND, 62, 11);
    }
    for (const number of this.numbers) {
      number.ageMs += dtMs;
      const t = number.ageMs / NUMBER_MS;
      number.text
        .setY(number.y - 30 * t)
        .setScale(t < 0.15 ? 1.6 - t * 4 : 1)
        .setAlpha(Math.min(1, (1 - t) * 3));
      if (t >= 1) number.text.destroy();
    }
    this.numbers = this.numbers.filter(({ ageMs }) => ageMs < NUMBER_MS);
  }
}

/** Una oveja de masa, centrada en (0, 0) y mirando a la izquierda: bollos con la greña tostada. */
function drawSheep(g: Phaser.GameObjects.Graphics, { air, ageMs, id }: Sheep): void {
  g.clear();
  // Las patas: en el aire, estiradas; en el suelo, al trote.
  const step = Math.sin(ageMs / 55 + id) * 7;
  for (const [i, x] of [-18, -6, 10, 22].entries()) {
    const front = i < 2;
    const swing = air ? (front ? -12 : 12) : i % 2 ? step : -step;
    const length = air ? 26 : 30;
    g.lineStyle(10, COLORS.ink).lineBetween(x, 10, x + swing, length);
    g.lineStyle(4, TOASTED).lineBetween(x, 10, x + swing, length);
  }
  const buns = [
    [-20, -6, 17],
    [-2, -15, 19],
    [19, -9, 18],
    [27, 6, 13],
    [8, 9, 18],
    [-14, 8, 17],
  ] as const;
  g.fillStyle(COLORS.ink);
  for (const [x, y, r] of buns) g.fillCircle(x, y, r + 4);
  g.fillStyle(DOUGH);
  for (const [x, y, r] of buns) g.fillCircle(x, y, r);
  // Los cortes del pan.
  g.lineStyle(4, TOASTED);
  for (const x of [-8, 6, 20]) g.lineBetween(x, -18, x + 8, -6);
  // La cabeza.
  g.fillStyle(COLORS.ink).fillEllipse(-36, -8, 34, 30);
  g.fillStyle(TOASTED).fillEllipse(-36, -8, 26, 22);
  g.fillStyle(COLORS.ink).fillEllipse(-24, -18, 17, 10);
  g.fillStyle(TOASTED).fillEllipse(-24, -18, 11, 5);
  g.fillStyle(0xffffff).fillCircle(-41, -12, 6);
  g.fillStyle(COLORS.ink).fillCircle(-42, -12, 3);
}

/** La valla: dos postes y dos tablas, con su contorno de tinta. */
function drawFence(g: Phaser.GameObjects.Graphics): void {
  const x = SHEEP.fenceX;
  const top = SHEEP.groundY - 46;
  const board = (bx: number, by: number, width: number, height: number) => {
    g.fillStyle(COLORS.ink).fillRoundedRect(bx - 4, by - 4, width + 8, height + 8, 6);
    g.fillStyle(WOOD).fillRoundedRect(bx, by, width, height, 4);
    g.fillStyle(COLORS.flour, 0.35).fillRect(bx + 3, by + 3, width - 6, 3);
  };
  board(x - 46, top + 14, 92, 12);
  board(x - 46, top + 42, 92, 12);
  for (const post of [-34, 20]) board(x + post, top, 14, GROUND - top);
}
