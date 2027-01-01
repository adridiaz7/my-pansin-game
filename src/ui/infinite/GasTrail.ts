import type * as Phaser from 'phaser';
import { GAS_ART } from '../../microgames/estrujar/art';
import type { Point } from '../coords';

const LIFE_MS = 1_050;
/** Por debajo de esta velocidad, en píxeles por segundo, no deja rastro. */
const SLOW = 60;
const EVERY_MS = 75;

interface Wisp {
  image: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  size: number;
  ms: number;
}

/** Las volutas que deja la nube al pulular, y la humareda de la que sale Ventosín. */
export class GasTrail {
  private wisps: Wisp[] = [];
  private last: Point | undefined;
  private sinceMs = 0;
  private count = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly depth: number,
  ) {}

  /** `at`: dónde está la nube; sin ella, solo se apagan las que quedan. */
  update(dtMs: number, at: Point | null): void {
    for (const wisp of this.wisps) {
      wisp.ms += dtMs;
      const t = Math.min(1, wisp.ms / LIFE_MS);
      const drag = Math.exp(-dtMs / 420);
      wisp.vx *= drag;
      wisp.vy *= drag;
      const { image } = wisp;
      image
        .setPosition(
          image.x + (wisp.vx * dtMs) / 1_000,
          image.y + (wisp.vy * dtMs) / 1_000 - dtMs * 0.012,
        )
        .setScale((wisp.size * (1 + t * 0.9)) / image.height)
        .setAlpha(0.55 * (1 - t));
    }
    this.wisps = this.wisps.filter(({ image, ms }) => {
      if (ms < LIFE_MS) return true;
      image.destroy();
      return false;
    });
    this.sinceMs += dtMs;
    if (at && this.last && dtMs > 0) {
      const speed = (Math.hypot(at.x - this.last.x, at.y - this.last.y) / dtMs) * 1_000;
      if (speed > SLOW && this.sinceMs > EVERY_MS) {
        this.sinceMs = 0;
        this.add(this.last, 24, 0, 0);
      }
    }
    this.last = at ? { ...at } : undefined;
  }

  burst(at: Point): void {
    for (let i = 0; i < 16; i++) {
      const angle = i * 2.4;
      const force = 130 + ((i * 53) % 190);
      this.add(at, 42 + ((i * 29) % 34), Math.cos(angle) * force, Math.sin(angle) * force);
    }
  }

  private add({ x, y }: Point, size: number, vx: number, vy: number): void {
    const key = this.count % 5 === 4 ? GAS_ART.brownCurl : GAS_ART.greenCurl;
    const image = this.scene.add.image(x, y, key).setDepth(this.depth);
    image.setRotation(this.count++ * 1.9).setScale(size / image.height);
    this.wisps.push({ image, vx, vy, size, ms: 0 });
  }
}
