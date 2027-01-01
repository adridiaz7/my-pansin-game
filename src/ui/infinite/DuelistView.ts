import * as Phaser from 'phaser';
import guardUrl from '../../microgames/duelo/assets/guardia.webp';
import { DUELIST_MS, duelistFrame, type DuelistStage } from './duelistTimeline';

/** El jefe espacial, de pie sobre el mostrador, antes y después del duelo. La pelea la dibuja `microgames/duelo`. */

const KEY = 'infinito_duelista';
/** Dónde pisa, y lo que mide. */
const SPOT = { x: 424, y: 500, height: 384 };
/** En el dibujo: los pies, la boca del sable y hacia dónde apunta. */
const ART = { feet: { x: 190, y: 590 }, mouth: { x: 48, y: 66 }, angle: -1.83, height: 606 };
const BLADE = { length: 250, color: 0xff3b30, core: 0xffffff };
const QUAKE_MS = 320;

export class DuelistView {
  private stage: DuelistStage = 'flee';
  private ms = 0;
  private timeMs = 0;
  private quakeMs = 0;
  private gone = false;
  private damage = 0;
  private readonly body: Phaser.GameObjects.Image;
  private readonly blade: Phaser.GameObjects.Graphics;

  static load(scene: Phaser.Scene): void {
    scene.load.image(KEY, guardUrl);
  }

  constructor(scene: Phaser.Scene, depth: number) {
    this.blade = scene.add.graphics().setDepth(depth).setBlendMode(Phaser.BlendModes.ADD);
    this.body = scene.add.image(SPOT.x, SPOT.y, KEY).setOrigin(0, 0).setDepth(depth);
    this.body.setOrigin(ART.feet.x / this.body.width, ART.feet.y / this.body.height);
    this.advance(0);
  }

  get current(): DuelistStage {
    return this.stage;
  }

  get done(): boolean {
    return this.ms >= DUELIST_MS[this.stage];
  }

  get lowered(): number {
    return duelistFrame(this.stage, this.ms).lowered;
  }

  /** Lo que lleva perdido en el duelo, de 0 a 1. */
  get broken(): number {
    return this.damage;
  }

  /** Lo que tiembla la pantalla ahora mismo, de -1 a 1. */
  get quake(): number {
    return Math.sin(this.quakeMs / 22) * (this.quakeMs / QUAKE_MS);
  }

  go(stage: DuelistStage): void {
    this.stage = stage;
    this.ms = 0;
  }

  hurt(damage: number): void {
    this.damage = damage;
  }

  /** Ya es ceniza. */
  vanish(): void {
    this.gone = true;
  }

  advance(dtMs: number): void {
    const before = duelistFrame(this.stage, this.ms).height;
    this.ms += dtMs;
    this.timeMs += dtMs;
    this.quakeMs = Math.max(0, this.quakeMs - dtMs);
    const { height, squash, blade } = duelistFrame(this.stage, this.ms);
    if (this.stage === 'enter' && before > 0 && height === 0) this.quakeMs = QUAKE_MS;

    const size = SPOT.height / ART.height;
    const breath = 1 + Math.sin(this.timeMs / 520) * 0.006;
    const [scaleX, scaleY] = [size * (1 + squash * 0.1), size * (1 - squash * 0.12) * breath];
    const y = SPOT.y - height * (SPOT.y + 40);
    const visible = !this.gone && height < 1;
    this.body.setVisible(visible).setPosition(SPOT.x, y).setScale(scaleX, scaleY);

    const g = this.blade.clear().setVisible(visible && blade > 0);
    const from = {
      x: SPOT.x + (ART.mouth.x - ART.feet.x) * scaleX,
      y: y + (ART.mouth.y - ART.feet.y) * scaleY,
    };
    const long = BLADE.length * blade + Math.sin(this.timeMs / 21) * 2;
    const to = { x: from.x + Math.cos(ART.angle) * long, y: from.y + Math.sin(ART.angle) * long };
    for (const [width, color, alpha] of [
      [34, BLADE.color, 0.16],
      [20, BLADE.color, 0.4],
      [12, BLADE.color, 1],
      [6, BLADE.core, 1],
    ] as const) {
      g.lineStyle(width, color, alpha).lineBetween(from.x, from.y, to.x, to.y);
    }
  }

  destroy(): void {
    this.body.destroy();
    this.blade.destroy();
  }
}
