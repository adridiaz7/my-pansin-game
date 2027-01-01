import type * as Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, MAX_GAME_WIDTH } from '../../config';
import type { Rect } from '../coords';

const DARK = 0.74;
/** Lo que tarda en oscurecerse, y en ir de una cosa a otra. */
const FADE_MS = 140;
const MOVE_MS = 110;
/** Al encenderse, se cierra sobre lo que hay que mirar. */
const WIDE = 150;

/** Oscurece la pantalla y deja a la vista solo lo que se está explicando. Como el de la historia, pero se mueve. */
export class Spotlight {
  private readonly g: Phaser.GameObjects.Graphics;
  private hole: Rect | undefined;
  private dark = 0;

  constructor(scene: Phaser.Scene, depth: number) {
    this.g = scene.add.graphics().setDepth(depth);
  }

  /** `sticky`: pegado a algo que va deprisa, sin quedarse atrás. */
  update(dtMs: number, timeMs: number, focus: Rect | null, sticky = false): void {
    const ease = (ms: number) => 1 - Math.exp(-dtMs / ms);
    this.dark += ((focus ? DARK : 0) - this.dark) * ease(FADE_MS);
    if (focus) {
      if (!this.hole || this.dark < 0.04) {
        const { x, y, width, height } = focus;
        this.hole = {
          x: x - WIDE,
          y: y - WIDE,
          width: width + WIDE * 2,
          height: height + WIDE * 2,
        };
      }
      const share = sticky ? 1 : ease(MOVE_MS);
      for (const key of ['x', 'y', 'width', 'height'] as const) {
        this.hole[key] += (focus[key] - this.hole[key]) * share;
      }
    }
    const g = this.g.clear();
    if (this.dark < 0.01 || !this.hole) return;
    const left = (GAME_WIDTH - MAX_GAME_WIDTH) / 2;
    const right = left + MAX_GAME_WIDTH;
    const { x, y, width, height } = this.hole;
    const top = Math.max(0, y);
    const bottom = Math.min(GAME_HEIGHT, y + height);
    g.fillStyle(COLORS.outline, this.dark);
    g.fillRect(left, 0, MAX_GAME_WIDTH, top);
    g.fillRect(left, top, x - left, bottom - top);
    g.fillRect(x + width, top, right - x - width, bottom - top);
    g.fillRect(left, bottom, MAX_GAME_WIDTH, GAME_HEIGHT - bottom);
    const glow = (this.dark / DARK) * (0.78 + 0.22 * Math.sin(timeMs / 200));
    g.lineStyle(4, COLORS.timer, glow).strokeRoundedRect(x, y, width, height, 8);
  }
}
