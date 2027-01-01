import * as Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, MAX_GAME_WIDTH } from '../../config';
import { STANCES } from '../../microgames/duelo/stance';
import { bakeGlow, silhouette } from './ArrivalView';
import { SKY, Stalker, type StalkCue, type StalkInput } from './stalker';

const { feet, mouth } = STANCES.guardia;
/** La brasa, su humo y el azul con que se apaga la tienda. */
const EMBER = { color: 0xff6a3a, core: 0xfff0d0, smoke: 0xbeb4c8 };
const HUSH = { color: 0x0a102e, alpha: 0.3 };

/** Dibuja al jefe que acecha (`stalker.ts`): en sombra, por detrás de la cola, con la brasa de su porro como única luz. */
export class StalkView {
  readonly stalker = new Stalker();
  private timeMs = 0;
  private readonly hush: Phaser.GameObjects.Rectangle;
  private readonly halo: Phaser.GameObjects.Image;
  private readonly spark: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly g: Phaser.GameObjects.Graphics;

  constructor(
    scene: Phaser.Scene,
    depth: { behind: number; front: number },
    private readonly sound: (cue: StalkCue) => void,
  ) {
    const glow = bakeGlow(scene);
    const light = () =>
      scene.add
        .image(0, 0, glow)
        .setDepth(depth.behind)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setVisible(false);
    this.halo = light();
    this.shadow = silhouette(scene, depth.behind);
    // Cuelga de la coronilla: lo que se mide es cuánto asoma.
    this.shadow.setOrigin(feet[0] / this.shadow.width, 0);
    this.spark = light();
    this.g = scene.add.graphics().setDepth(depth.behind);
    this.hush = scene.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, MAX_GAME_WIDTH, GAME_HEIGHT, HUSH.color)
      .setDepth(depth.front)
      .setAlpha(0);
  }

  update(dtMs: number, input: StalkInput): void {
    this.timeMs += dtMs;
    const { stalker, timeMs } = this;
    stalker.update(dtMs, input);
    for (const cue of stalker.drain()) this.sound(cue);
    const { ember, body, drag, visible, x, height, top, facing, walkedMs } = stalker;
    this.hush.setAlpha(HUSH.alpha * stalker.hush);

    const on = ember > 0;
    for (const part of [this.halo, this.spark]) part.setVisible(on);
    this.shadow.setVisible(on && body > 0.3);
    const g = this.g.clear();
    if (!on) return;
    const scale = height / this.shadow.height;
    const bounce = Math.sin(walkedMs / 192) * 3;
    this.shadow
      .setPosition(x, top + bounce)
      .setScale(scale * facing, scale)
      .setRotation(Math.sin(walkedMs / 385) * 0.02)
      .setAlpha(0.95 * visible * Math.min(1, Math.max(0, body - 0.3) / 0.7));
    // Baja del cielo hasta la punta de su porro.
    const share = body * body * (3 - 2 * body);
    const hand = {
      x: x + (mouth[0] - feet[0]) * scale * facing,
      y: top + bounce + mouth[1] * scale,
    };
    const at = { x: SKY.x + (hand.x - SKY.x) * share, y: SKY.y + (hand.y - SKY.y) * share };
    const beat = 0.85 + 0.15 * Math.sin(timeMs / 480);
    this.halo
      .setPosition(at.x, at.y + 20)
      .setScale(0.55 + 0.75 * share + drag * 1.1)
      .setAlpha(ember * beat * (0.6 + 0.4 * drag));
    this.spark
      .setPosition(at.x, at.y)
      .setScale(0.28 + drag * 0.3)
      .setAlpha(ember);
    for (let i = 0; i < 5; i++) {
      const t = (timeMs / 3_300 + i / 5) % 1;
      const puff = { x: at.x + Math.sin(t * 6 + i) * 7 - facing * t * 15, y: at.y - t * 42 };
      g.fillStyle(EMBER.smoke, 0.3 * ember * (1 - t)).fillCircle(puff.x, puff.y, 4 + t * 10);
    }
    const radius = 4 + drag * 4 + 0.6 * Math.sin(timeMs / 590);
    g.fillStyle(EMBER.color, ember).fillCircle(at.x, at.y, radius);
    g.fillStyle(EMBER.core, ember).fillCircle(at.x, at.y, radius * 0.5);
  }
}
