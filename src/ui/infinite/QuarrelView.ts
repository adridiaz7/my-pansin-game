import type * as Phaser from 'phaser';
import { MICROGAME_AREA } from '../../config';
import { createRoom, HUG_ART } from '../../microgames/estrujar/art';
import type { Point } from '../coords';

const AREA = MICROGAME_AREA.infinite.full;
const FLOOR = AREA.y + AREA.height - 14;
const PANSIN = { x: AREA.x + 290, height: 232 };
const ELOISE = { x: AREA.x + 530, height: 256 };
/** Dónde tiene cada uno la boca, para el pico del bocadillo. */
export const QUARREL_MOUTHS: Readonly<Record<'eloise' | 'pansin', Point>> = {
  eloise: { x: ELOISE.x - 8, y: FLOOR - ELOISE.height + 4 },
  pansin: { x: PANSIN.x + 6, y: FLOOR - PANSIN.height + 2 },
};

/** La bronca nada más aterrizar, donde luego se juega el abrazo. */
export class QuarrelView {
  private readonly root: Phaser.GameObjects.Container;
  private readonly pansin: Phaser.GameObjects.Image;
  private readonly eloise: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, depth: number) {
    const person = (key: string, x: number) =>
      scene.make.image({ x, y: FLOOR, key }, false).setOrigin(0.5, 1);
    this.pansin = person(HUG_ART.shrug, PANSIN.x);
    this.eloise = person(HUG_ART.eloise, ELOISE.x);
    this.root = scene.add
      .container(0, 0, [createRoom(scene, AREA), this.pansin, this.eloise])
      .setDepth(depth);
  }

  /** `covered`: el microjuego la tapa entera, así que no hace falta dibujarla. */
  update(timeMs: number, speaker: 'eloise' | 'pansin' | 'gas' | null, covered: boolean): void {
    this.root.setVisible(!covered);
    if (covered) return;
    const breath = 1 + Math.sin(timeMs / 380) * 0.006;
    const scale = (image: Phaser.GameObjects.Image, height: number) => {
      const size = height / image.height;
      image.setScale(size, size * breath);
    };
    scale(this.pansin, PANSIN.height);
    scale(this.eloise, ELOISE.height);
    // Ella tiembla de rabia al hablar; él se encoge.
    this.eloise.setX(ELOISE.x + (speaker === 'eloise' ? Math.sin(timeMs / 28) * 2 : 0));
    this.pansin.setRotation(Math.sin(timeMs / 600) * (speaker === 'pansin' ? 0.035 : 0.012));
  }

  destroy(): void {
    this.root.destroy();
  }
}
