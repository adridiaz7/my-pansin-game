import type * as Phaser from 'phaser';
import rollUrl from '../../../assets/sprites/rollo.webp';
import { COLORS } from '../../config';
import { INK, PAINT, Stage, type G } from '../stage';
import happyUrl from './assets/desenrollar_feliz.webp';
import askingUrl from './assets/desenrollar_pide.webp';
import sheetUrl from './assets/desenrollar_tira.webp';
import type { Roll } from './logic';

const ART = {
  'desenrollar-rollo': rollUrl,
  'desenrollar-pide': askingUrl,
  'desenrollar-feliz': happyUrl,
  'desenrollar-tira': sheetUrl,
};
/** Las dos poses tienen el váter a la derecha: ahí se apoyan, para que no salte al cambiar. */
const PANSIN = { right: 0.985, height: 236 };
/** Centro del canuto en la imagen: el rollo gira sobre él, no sobre el centro del archivo. */
const HUB = { x: 0.475, y: 0.5 };
const ROLL = { width: 156, radius: 70 };
const GUIDE = 104;
/** Ancho de la tira. */
const STRIP = 40;

export const preloadRoll = (scene: Phaser.Scene) => Stage.load(scene, ART, 'tiles');

export class RollView extends Stage {
  /** Los trozos de tira: la que cae, la que cae suelta si se rompe y la del suelo. */
  private readonly strips: Phaser.GameObjects.TileSprite[];
  private readonly paper: G;
  private readonly roll: Phaser.GameObjects.Image;
  private readonly guide: G;
  private readonly pansin: Phaser.GameObjects.Image;

  constructor(
    scene: Phaser.Scene,
    area: Phaser.Geom.Rectangle,
    private readonly game: Roll,
    private readonly thin: boolean,
  ) {
    super(scene, area, ART);
    const { width, height } = area;
    this.room('tiles', PAINT.tile, height - 54);
    this.pansin = this.image('desenrollar-pide', width * PANSIN.right, height - 18, 1).setOrigin(1);
    this.pansin.setScale(PANSIN.height / this.pansin.height);
    this.strips = [0, 0, Math.PI / 2].map((turn) => {
      const strip = scene.add.tileSprite(0, 0, STRIP, STRIP, 'desenrollar-tira').setOrigin(0);
      strip.setTileScale(0.5).setTileRotation(turn);
      this.root.add(strip);
      return strip;
    });
    this.paper = this.graphics();
    const { x, y } = game.center;
    this.roll = this.image('desenrollar-rollo', x, y, ROLL.width).setOrigin(HUB.x, HUB.y);
    this.guide = this.graphics();
  }

  draw(timeMs: number): void {
    const { game } = this;
    const { x, y } = game.center;
    const shake = game.strain * Math.sin(timeMs / 14) * 6;
    // Se va quedando en el canuto.
    this.roll
      .setPosition(x + shake, y)
      .setRotation(game.turned * Math.PI * 2)
      .setScale((ROLL.width / this.roll.width) * (1 - game.progress * 0.45));
    // Con el papel en la mano se le pasan los males.
    const happy = game.result?.success === true;
    const pose = happy ? 'desenrollar-feliz' : 'desenrollar-pide';
    if (this.pansin.texture.key !== pose) {
      this.pansin.setTexture(pose).setScale(PANSIN.height / this.pansin.height);
    }
    this.pansin.setX(this.area.width * PANSIN.right + (happy ? 0 : Math.sin(timeMs / 60) * 2));
    this.drawPaper(x + shake, y);
    this.drawGuide(timeMs);
  }

  /** La tira cae del rollo y corre por el suelo hasta Pansin; tensa, se pone roja. */
  private drawPaper(x: number, y: number): void {
    const { game, area } = this;
    const g = this.paper.clear();
    const left = x + ROLL.radius * (1 - game.progress * 0.45) - 26;
    const floor = area.height - 42;
    const reach = left + (area.width * 0.7 - left) * game.progress;
    const color = game.strain > 0.55 ? 0xf0a090 : 0xffffff;
    const alpha = this.thin ? 0.72 : 1;
    for (const each of this.strips) each.setVisible(false);
    const strip = (which: 0 | 1 | 2, px: number, py: number, w: number, h: number) => {
      const sheet = this.strips[which]!.setVisible(true).setPosition(px, py).setSize(w, h);
      sheet.setTint(color).setAlpha(alpha);
      g.lineStyle(INK, COLORS.ink).strokeRect(px, py, w, h);
    };
    if (game.ripped) {
      strip(0, left, y, STRIP, 34);
      strip(1, left, y + 74, STRIP, floor - y - 74);
      g.lineStyle(INK, PAINT.red);
      for (const d of [-26, 0, 26])
        g.lineBetween(left + 20 + d, y + 46, left + 20 + d * 1.5, y + 62);
    } else strip(0, left, y, STRIP, floor - y);
    if (reach > left + 44) strip(2, left, floor - 4, reach - left, 24);
  }

  /** Aro alrededor del rollo: gira para enseñar el gesto y se llena de rojo con la tensión. */
  private drawGuide(timeMs: number): void {
    const { game } = this;
    const { x, y } = game.center;
    const g = this.guide.clear();
    const arc = (width: number, color: number, from: number, to: number) => {
      g.lineStyle(width, color).beginPath();
      g.arc(x, y, GUIDE, from, to);
      g.strokePath();
    };
    const turn = Math.PI * 2;
    arc(16, COLORS.ink, 0, turn);
    arc(9, PAINT.paper, 0, turn);
    if (game.progress > 0) arc(9, PAINT.green, -turn / 4, -turn / 4 + turn * game.progress);
    if (game.strain > 0.05) arc(9, PAINT.red, -turn / 4, -turn / 4 + turn * game.strain);
    if (game.progress > 0.12) return;
    const angle = timeMs / 260;
    g.fillStyle(COLORS.ink).fillCircle(
      x + Math.cos(angle) * GUIDE,
      y + Math.sin(angle) * GUIDE,
      17,
    );
    g.fillStyle(PAINT.gold).fillCircle(
      x + Math.cos(angle) * GUIDE,
      y + Math.sin(angle) * GUIDE,
      12,
    );
  }
}
