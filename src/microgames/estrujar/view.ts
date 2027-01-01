import type * as Phaser from 'phaser';
import { SceneCanvas } from '../sceneCanvas';
import { hugArt } from './art';
import { HugFilm } from './film';
import type { Hug } from './logic';
import { HugPainter, SCREEN } from './paint';

/** Pone en pantalla el abrazo mientras se juega. */
export class HugView {
  private readonly film = new HugFilm();
  private readonly canvas: SceneCanvas;
  private lastMs = 0;

  constructor(
    scene: Phaser.Scene,
    area: Phaser.Geom.Rectangle,
    private readonly hug: Hug,
  ) {
    const painter = new HugPainter(hugArt(scene));
    this.canvas = new SceneCanvas(scene, area, {
      key: 'abrazo_lienzo',
      size: SCREEN,
      opaque: true,
      paint: (pen) => {
        const { shot, shotMs } = hug;
        painter.paint(pen, { shot, s: shotMs / 1_000, film: this.film, belly: hug });
      },
    });
  }

  draw(timeMs: number): void {
    const dtMs = timeMs - this.lastMs;
    this.lastMs = timeMs;
    this.film.follow(this.hug, dtMs);
    this.film.advance(dtMs);
  }

  destroy(): void {
    this.canvas.destroy();
  }
}
