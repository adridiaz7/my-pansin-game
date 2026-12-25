/** Pinta el bis: las ventanas en cascada y cómo se van al reventarlas. No decide nada. */
import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { es } from '../../i18n/es';
import { drawBox, INK_TEXT } from '../../ui/day/panelParts';
import { addText } from '../../ui/text';
import { TITLE_BARS, WINDOW } from './art';
import type { Notice } from './encore';
import { centerOf } from './layout';

/** Lo que tarda en abrirse, en irse y lo que se ve lo ganado. */
const GROW_MS = 140;
const LEAVE_MS = 420;
const GAIN_MS = 600;

/** Una que se va: salta, gira, encoge y cae. */
interface Leaving {
  box: Phaser.GameObjects.Container;
  vx: number;
  vy: number;
  spin: number;
  ageMs: number;
}

export class CascadeView {
  private readonly layer: Phaser.GameObjects.Container;
  private readonly open = new Map<number, { box: Phaser.GameObjects.Container; ageMs: number }>();
  private leaving: Leaving[] = [];
  private gains: { art: Phaser.GameObjects.Text; y: number; ageMs: number }[] = [];
  private readonly flashes: Phaser.GameObjects.Graphics;
  private pops: { x: number; y: number; ageMs: number }[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    depth: number,
  ) {
    this.flashes = scene.add.graphics();
    // Por delante del informático, como sus ventanas.
    this.layer = scene.add.container(0, 0, [this.flashes]).setDepth(depth + 4);
  }

  /** `null`: fuera del bis; las que queden se van cayendo. */
  update(windows: readonly Notice[] | null, dtMs: number): void {
    const shown = new Set(windows?.map(({ id }) => id));
    for (const id of [...this.open.keys()]) if (!shown.has(id)) this.leave(id);
    for (const notice of windows ?? []) {
      const item = this.open.get(notice.id) ?? this.add(notice);
      item.ageMs += dtMs;
      const t = Math.min(1, item.ageMs / GROW_MS);
      // Se pasa un poco y vuelve.
      item.box.setScale(0.4 + 0.6 * t + 0.14 * Math.sin(t * Math.PI));
    }
    this.animate(dtMs);
  }

  /** Reventada: un fogonazo, lo que vale y adiós. */
  popped(notice: Notice, text: string): void {
    this.leave(notice.id);
    const at = centerOf(notice);
    const art = addText(this.scene, at.x, at.y, text, {
      fontFamily: 'monospace',
      fontStyle: 'bold',
      fontSize: '34px',
      color: '#e0c060',
    })
      .setStroke(INK_TEXT, 10)
      .setOrigin(0.5);
    this.layer.add(art);
    this.gains.push({ art, y: at.y, ageMs: 0 });
    this.pops.push({ ...at, ageMs: 0 });
  }

  private add(notice: Notice): { box: Phaser.GameObjects.Container; ageMs: number } {
    const { width, height } = notice;
    const [x, y] = [-width / 2, -height / 2];
    const { title, body } = es.boss.informatico.popups[notice.text]!;
    const g = this.scene.add.graphics();
    g.fillStyle(COLORS.ink, 0.35).fillRoundedRect(x + 4, y + 6, width, height, 8);
    drawBox(g, { x, y, width, height }, WINDOW, 8);
    g.fillStyle(TITLE_BARS[notice.text % TITLE_BARS.length]!).fillRect(x + 4, y + 4, width - 8, 22);
    g.lineStyle(2, COLORS.ink).lineBetween(x + 4, y + 26, x + width - 4, y + 26);
    const text = (at: number, value: string, color: string) =>
      addText(this.scene, 0, at, value, {
        fontFamily: 'monospace',
        fontStyle: 'bold',
        fontSize: '11px',
        color,
        align: 'center',
        wordWrap: { width: width - 12 },
      }).setOrigin(0.5);
    const at = centerOf(notice);
    const box = this.scene.add.container(at.x, at.y, [
      g,
      text(y + 15, title, '#f7dcc0'),
      // Algo alto: la fila de abajo tapa el pie.
      text(6, body, INK_TEXT),
    ]);
    this.layer.add(box);
    const item = { box, ageMs: 0 };
    this.open.set(notice.id, item);
    return item;
  }

  private leave(id: number): void {
    const item = this.open.get(id);
    if (!item) return;
    this.open.delete(id);
    const { box } = item;
    this.layer.bringToTop(box);
    // Cada una tira hacia su lado.
    const side = id % 2 ? 1 : -1;
    this.leaving.push({
      box,
      vx: side * (0.08 + (id % 5) * 0.03),
      vy: -0.35,
      spin: side * 0.006,
      ageMs: 0,
    });
  }

  private animate(dtMs: number): void {
    for (const item of this.leaving) {
      item.ageMs += dtMs;
      const t = Math.min(1, item.ageMs / LEAVE_MS);
      item.vy += 0.0022 * dtMs;
      item.box.x += item.vx * dtMs;
      item.box.y += item.vy * dtMs;
      item.box.rotation += item.spin * dtMs;
      item.box.setScale(1 - 0.75 * t).setAlpha(1 - t * t);
      if (t >= 1) item.box.destroy();
    }
    this.leaving = this.leaving.filter(({ ageMs }) => ageMs < LEAVE_MS);

    const g = this.flashes.clear();
    this.layer.bringToTop(this.flashes);
    for (const pop of this.pops) {
      pop.ageMs += dtMs;
      const t = pop.ageMs / 260;
      if (t >= 1) continue;
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
        const [from, to] = [30 + 45 * t, 52 + 55 * t];
        const ray = [pop.x + cos * from, pop.y + sin * from, pop.x + cos * to, pop.y + sin * to];
        g.lineStyle(9, COLORS.ink, 1 - t).lineBetween(ray[0]!, ray[1]!, ray[2]!, ray[3]!);
        g.lineStyle(4, COLORS.flour, 1 - t).lineBetween(ray[0]!, ray[1]!, ray[2]!, ray[3]!);
      }
    }
    this.pops = this.pops.filter(({ ageMs }) => ageMs < 260);

    for (const gain of this.gains) {
      gain.ageMs += dtMs;
      const t = gain.ageMs / GAIN_MS;
      this.layer.bringToTop(gain.art);
      gain.art.setY(gain.y - 40 * t).setAlpha(Math.min(1, (1 - t) * 3));
      if (t >= 1) gain.art.destroy();
    }
    this.gains = this.gains.filter(({ ageMs }) => ageMs < GAIN_MS);
  }
}
