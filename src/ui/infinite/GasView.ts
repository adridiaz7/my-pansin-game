import type * as Phaser from 'phaser';
import type { GuideForm } from '../../core/infinite/guide';
import { GAS_BOX, GAS_FACES, PUFFS } from './gasArt';

export interface Spot {
  x: number;
  y: number;
  /** Su alto, en píxeles. */
  size: number;
}

/** Lo que tarda en acercarse a donde va, y en meterse en la columna. */
const EASE_MS = 380;
const DIVE_MS = 620;
const BLINK = { everyMs: 3400, ms: 130 };
/** La boca se abre y se cierra a esta velocidad mientras habla. */
const CHATTER_MS = 95;

/** El gas flotando por la tienda: primero una nube sin cara, después con ella, y al final de cabeza a su botón. */
export class GasView {
  private readonly root: Phaser.GameObjects.Container;
  private readonly puffs: Phaser.GameObjects.Image[];
  private readonly face: Phaser.GameObjects.Image;
  private now: Spot;
  private dive: { from: Spot; to: Spot; ms: number } | undefined;

  constructor(scene: Phaser.Scene, depth: number, from: Spot) {
    this.now = { ...from };
    this.puffs = PUFFS.map(({ key }) => scene.make.image({ key }, false));
    this.face = scene.make.image({ key: GAS_FACES.open }, false);
    this.root = scene.add.container(from.x, from.y, [...this.puffs, this.face]).setDepth(depth);
  }

  get spot(): Spot {
    return this.now;
  }

  /** Ya está dentro del botón. */
  get arrived(): boolean {
    return this.dive !== undefined && this.dive.ms >= DIVE_MS;
  }

  diveInto(to: Spot): void {
    this.dive ??= { from: { ...this.now }, to, ms: 0 };
  }

  update(
    gameMs: number,
    timeMs: number,
    {
      form,
      target,
      talking,
      startled,
    }: { form: GuideForm; target: Spot; talking: boolean; startled: boolean },
  ): void {
    const { dive } = this;
    let turn = Math.sin(timeMs / 1100) * 0.05;
    if (dive) {
      dive.ms = Math.min(DIVE_MS, dive.ms + gameMs);
      const share = (dive.ms / DIVE_MS) ** 2;
      const between = (from: number, to: number) => from + (to - from) * share;
      this.now = {
        x: between(dive.from.x, dive.to.x),
        y: between(dive.from.y, dive.to.y) - Math.sin(share * Math.PI) * 46,
        size: between(dive.from.size, dive.to.size),
      };
      turn = share * Math.PI * 2;
    } else {
      const step = 1 - Math.exp(-gameMs / EASE_MS);
      this.now = {
        x: this.now.x + (target.x - this.now.x) * step,
        y: this.now.y + (target.y - this.now.y) * step,
        size: this.now.size + (target.size - this.now.size) * step,
      };
    }
    const shake = startled ? Math.sin(timeMs / 16) * 4 : 0;
    this.root
      .setPosition(
        this.now.x + shake + (dive ? 0 : Math.sin(timeMs / 900) * 9),
        this.now.y + (dive ? 0 : Math.sin(timeMs / 590) * 6),
      )
      .setRotation(turn)
      .setScale(this.now.size / GAS_BOX);

    const grown = form !== 'puff';
    PUFFS.forEach((puff, i) => {
      const image = this.puffs[i]!;
      const beat = 1 + 0.045 * Math.sin(timeMs / 430 + i);
      image
        .setVisible(grown || !puff.grown)
        .setPosition(
          puff.x + Math.sin(timeMs / 620 + i) * 6,
          puff.y + Math.cos(timeMs / 770 + i) * 5,
        )
        .setScale((puff.height * beat) / image.height)
        .setRotation(Math.sin(timeMs / 1250 + i) * 0.13);
    });
    const chatter = talking && Math.floor(timeMs / CHATTER_MS) % 2 === 0;
    const blink = timeMs % BLINK.everyMs < BLINK.ms;
    this.face
      .setVisible(grown)
      .setTexture(chatter ? GAS_FACES.talk : blink ? GAS_FACES.blink : GAS_FACES.open);
  }

  destroy(): void {
    this.root.destroy();
  }
}
