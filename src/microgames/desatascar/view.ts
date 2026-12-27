import type * as Phaser from 'phaser';
import dwarfUrl from '../../../assets/sprites/final_enano_chulo.webp';
import { COLORS } from '../../config';
import { INK, PAINT, shape, Stage, type G } from '../stage';
import splatUrl from '../trile/assets/trile_mancha.webp';
import toiletUrl from '../trile/assets/trile_abierto.webp';
import plungerUrl from './assets/desatascar_goma.webp';
import squashedUrl from './assets/desatascar_goma_chafada.webp';
import type { Plunger } from './logic';

const ART = {
  'desatascar-vater': toiletUrl,
  'desatascar-mancha': splatUrl,
  'desatascar-enano': dwarfUrl,
  'desatascar-goma': plungerUrl,
  'desatascar-chafada': squashedUrl,
};
const TOILET = { width: 130, height: 249 };
/** Por dónde se parte el váter: lo de abajo tapa lo que sale de la taza. */
const CUT = 0.575;

export const preloadPlunger = (scene: Phaser.Scene) => Stage.load(scene, ART, 'tiles');

export class PlungerView extends Stage {
  private readonly clog: Phaser.GameObjects.Image;
  private readonly front: Phaser.GameObjects.Image;
  private readonly back: Phaser.GameObjects.Image;
  private readonly plunger: Phaser.GameObjects.Image;
  private readonly guide: G;
  private readonly x: number;
  private readonly rim: number;
  private ended = false;

  constructor(
    scene: Phaser.Scene,
    area: Phaser.Geom.Rectangle,
    private readonly game: Plunger,
  ) {
    super(scene, area, ART);
    const { width, height } = area;
    this.x = width * 0.42;
    this.room('tiles', PAINT.tile, height - 60);
    const y = height - 24 - TOILET.height / 2;
    this.rim = y - TOILET.height / 2 + TOILET.height * CUT;
    this.back = this.image('desatascar-vater', this.x, y, TOILET.width);
    this.clog = game.dwarf
      ? this.image('desatascar-enano', this.x, this.rim, 100)
      : this.image('desatascar-mancha', this.x, this.rim, 78);
    this.plunger = this.image('desatascar-goma', this.x, this.rim, 84).setOrigin(0.5, 1);
    this.front = this.image('desatascar-vater', this.x, y, TOILET.width);
    this.front.setCrop(0, this.front.height * CUT, this.front.width, this.front.height);
    this.guide = this.graphics();
  }

  draw(timeMs: number): void {
    if (this.ended) return;
    const { game } = this;
    const shake = Math.sin(timeMs / 16) * game.depth * 3;
    this.back.setX(this.x + shake);
    this.front.setX(this.x + shake);
    // El atasco asoma con cada bombeo y se hunde si se para.
    const size = this.clog.displayHeight;
    const top = this.rim + 6 - game.progress * size * 0.6;
    this.clog.setPosition(this.x + shake, top + size / 2);
    // Solo lo que cabe en la taza: el resto asomaría por debajo del váter.
    const shown = Math.min(1, (this.rim + 30 - top) / size);
    this.clog.setCrop(0, 0, this.clog.width, this.clog.height * shown);
    this.drawPlunger(this.x + shake);
    this.drawGuide(timeMs);
    if (game.result) this.finish(game.result.success);
  }

  private finish(success: boolean): void {
    this.ended = true;
    this.plunger.setVisible(false);
    this.guide.setVisible(false);
    if (success) {
      this.clog.setCrop();
      this.root.bringToTop(this.clog);
      this.tween({
        targets: this.clog,
        x: this.x + 215,
        y: 100,
        angle: 380,
        duration: 600,
        ease: 'Cubic.easeOut',
      });
    }
  }

  private drawPlunger(x: number): void {
    // Apretada contra la taza, la goma se chafa.
    const pose = this.game.depth > 0.55 ? 'desatascar-chafada' : 'desatascar-goma';
    if (this.plunger.texture.key !== pose) this.plunger.setTexture(pose);
    this.plunger.setPosition(x, this.rim - 26 + this.game.depth * 56);
  }

  /** Una flecha que enseña hacia dónde toca mover, y lo que ha salido ya, en una barra. */
  private drawGuide(timeMs: number): void {
    const { game, area } = this;
    const g = this.guide.clear();
    const x = this.x + 145;
    const way = game.goingDown ? 1 : -1;
    const push = game.held ? 0 : Math.sin(timeMs / 130) * 12;
    const y = this.rim - 100 + push;
    // La punta mira hacia donde toca; el palo, al revés.
    shape(g, PAINT.gold, [
      [x - 17, y - 42 * way],
      [x + 17, y - 42 * way],
      [x + 17, y + 6 * way],
      [x + 40, y + 6 * way],
      [x, y + 52 * way],
      [x - 40, y + 6 * way],
      [x - 17, y + 6 * way],
    ]);
    const bar = { x: area.width * 0.72, y: 60, width: 44, height: area.height - 130 };
    g.fillStyle(PAINT.paper).fillRect(bar.x, bar.y, bar.width, bar.height);
    const full = bar.height * game.progress;
    g.fillStyle(PAINT.green).fillRect(bar.x, bar.y + bar.height - full, bar.width, full);
    g.lineStyle(INK, COLORS.ink).strokeRect(bar.x, bar.y, bar.width, bar.height);
  }
}
