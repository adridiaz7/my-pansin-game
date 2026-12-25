/** Pinta el bis: la valla, las ovejas de pan y la cuenta que sube. No decide nada. */
import type * as Phaser from 'phaser';
import { COLORS, RENDER_SCALE } from '../../config';
import { es } from '../../i18n/es';
import type { Point } from '../../ui/coords';
import { INK_TEXT } from '../../ui/day/panelParts';
import { addText } from '../../ui/text';
import { FENCE_ART, SHEEP_ART } from './art';
import { SHEEP, type Flock } from './encore';

/** Dónde pisa la oveja dibujada, en tanto por uno de su alto: su posición es el cuerpo. */
const HOOVES = 0.59;
/** Lo que se queda el número donde estaba la oveja. */
const NUMBER_MS = 800;
/** Lo que tarda en desvanecerse al salir y al llegar. */
const EDGE = 50;
const GROUND = SHEEP.groundY + 30;
const HINT = { x: 628, y: 516 };

export class SheepView {
  private readonly root: Phaser.GameObjects.Container;
  private readonly herd: Phaser.GameObjects.Container;
  private readonly shadows: Phaser.GameObjects.Graphics;
  private readonly art = new Map<number, Phaser.GameObjects.Image>();
  private numbers: { text: Phaser.GameObjects.Text; y: number; ageMs: number }[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    depth: number,
  ) {
    const fence = scene.add
      .image(SHEEP.fenceX, GROUND + 4, FENCE_ART)
      .setOrigin(0.5, 1)
      .setScale(1 / RENDER_SCALE);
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
        art = this.scene.add
          .image(0, 0, SHEEP_ART)
          .setOrigin(0.5, HOOVES)
          .setScale(1 / RENDER_SCALE);
        this.herd.add(art);
        this.art.set(one.id, art);
      }
      const alpha = Math.min(1, (SHEEP.startX - one.x) / EDGE, (one.x - SHEEP.endX) / EDGE);
      // Al despegar mira hacia arriba y al caer, hacia abajo.
      const tilt = one.air ? (0.5 - one.jump) * 0.5 : 0;
      // En el suelo, al trote: un botecito.
      const trot = one.air ? 0 : Math.abs(Math.sin(one.ageMs / 55 + one.id)) * 5;
      art
        .setPosition(one.x, one.y - trot)
        .setRotation(tilt)
        .setAlpha(Math.max(0, alpha));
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
