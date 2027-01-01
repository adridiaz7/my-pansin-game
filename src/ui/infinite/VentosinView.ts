import type * as Phaser from 'phaser';
import type { Point } from '../coords';
import { VENTOSIN, type VentosinPose } from './sprites';

/** Ventosín cuando sale de su botón a decir algo. */

const SPOT = { x: 742, y: 286, height: 226 };
const OUT_MS = 260;
/** Mueve la boca a este ritmo: más deprisa, parpadearía el cuerpo entero. */
const CHATTER_MS = 170;
/** A la altura de la cara, para el pico del bocadillo. */
export const VENTOSIN_MOUTH: Point = { x: SPOT.x - 62, y: SPOT.y - 52 };

export class VentosinView {
  private share = 0;
  private timeMs = 0;
  private pose: VentosinPose = 'quiet';
  private readonly image: Phaser.GameObjects.Image;

  constructor(
    scene: Phaser.Scene,
    depth: number,
    private readonly home: Point,
  ) {
    this.image = scene.add.image(home.x, home.y, VENTOSIN.quiet).setDepth(depth).setVisible(false);
  }

  /** No está en su botón. */
  get out(): boolean {
    return this.share > 0;
  }

  /** `pose`: lo que hace mientras habla; `null`, se vuelve a meter. */
  update(gameMs: number, pose: VentosinPose | null): void {
    this.timeMs += gameMs;
    if (pose) this.pose = pose;
    this.share = Math.min(1, Math.max(0, this.share + ((pose ? 1 : -1) * gameMs) / OUT_MS));
    this.image.setVisible(this.out);
    if (!this.out) return;
    const { image, home, share, timeMs } = this;
    // Se pasa un poco al salir y vuelve.
    const t = share - 1;
    const grown = pose ? 1 + 2.3 * t ** 3 + 1.3 * t ** 2 : share ** 2;
    image.setTexture(VENTOSIN[poseAt(this.pose, pose !== null, timeMs)]);
    const scale = (SPOT.height / image.height) * Math.max(0.05, grown);
    image
      .setPosition(
        home.x + (SPOT.x - home.x) * grown,
        home.y + (SPOT.y - home.y) * grown + Math.sin(timeMs / 420) * 4,
      )
      .setScale(scale)
      .setRotation(Math.sin(timeMs / 900) * 0.03);
  }
}

/** Al quejarse abre y cierra la boca; en las demás poses ya va puesta. */
export function poseAt(pose: VentosinPose, talking: boolean, timeMs: number): VentosinPose {
  if (pose !== 'talk' || !talking) return pose;
  return Math.floor(timeMs / CHATTER_MS) % 2 === 0 ? 'talk' : 'quiet';
}
