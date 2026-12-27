import type * as Phaser from 'phaser';
import { dots, PAINT, Stage, type G } from '../stage';
import mouldUrl from './assets/afeitar_moho_1.webp';
import mouldTwoUrl from './assets/afeitar_moho_2.webp';
import razorUrl from './assets/afeitar_navaja.webp';
import ticklishUrl from './assets/afeitar_pan_cosquillas.webp';
import hurtUrl from './assets/afeitar_pan_dolor.webp';
import handsomeUrl from './assets/afeitar_pan_guapo.webp';
import nervousUrl from './assets/afeitar_pan_nervioso.webp';
import { MOUTH, type Shave } from './logic';

const ART = {
  'afeitar-navaja': razorUrl,
  'afeitar-moho-0': mouldUrl,
  'afeitar-moho-1': mouldTwoUrl,
  'afeitar-nervioso': nervousUrl,
  'afeitar-cosquillas': ticklishUrl,
  'afeitar-dolor': hurtUrl,
  'afeitar-guapo': handsomeUrl,
};
/** El pan, más ancho que `FACE`; subido para que su boca caiga en `MOUTH`. */
const LOAF = { width: 400, y: -14 };

export const preloadShave = (scene: Phaser.Scene) => Stage.load(scene, ART, 'tiles');

export class ShaveView extends Stage {
  private readonly head: Phaser.GameObjects.Container;
  private readonly loaf: Phaser.GameObjects.Image;
  private readonly tufts: Phaser.GameObjects.Image[];
  private readonly sizes: (() => number)[];
  /** Los mechones que ya se han soltado. */
  private readonly loose = new Set<number>();
  private cuts = 0;
  private handsome = false;
  private readonly wounds: G;
  private readonly marks: G;
  private readonly razor: Phaser.GameObjects.Image;

  constructor(
    scene: Phaser.Scene,
    area: Phaser.Geom.Rectangle,
    private readonly game: Shave,
  ) {
    super(scene, area, ART);
    this.room('tiles', 0xcbb698, area.height - 40);
    this.head = this.group();
    this.loaf = this.image('afeitar-nervioso', 0, LOAF.y, LOAF.width, this.head);
    this.wounds = this.graphics(this.head);
    this.tufts = game.tufts.map(({ x, y }, i) => {
      const tuft = this.image(`afeitar-moho-${i % 2}`, x, y, 1, this.head);
      return tuft.setAngle((i * 67) % 360);
    });
    this.popIn(this.head, 0, true);
    // Primero la cara y luego le brota la barba.
    this.sizes = game.tufts.map((_, i) => this.entrance(i + 4));
    this.marks = this.graphics();
    // El filo queda a la izquierda: ahí va el dedo.
    this.razor = this.image('afeitar-navaja', area.width - 130, area.height / 2, 126).setOrigin(
      0.2,
      0.45,
    );
  }

  draw(timeMs: number): void {
    const { game, area } = this;
    const { x, y } = game.face;
    const shiver = game.sore ? Math.sin(timeMs / 18) * 5 : 0;
    this.head.setPosition(x + shiver, y);
    this.drawLook();
    for (const [i, tuft] of game.tufts.entries()) {
      const image = this.tufts[i]!;
      if (tuft.shaved) {
        if (!this.loose.has(i)) this.drop(i, image);
        continue;
      }
      const size = (48 + (i % 3) * 6) * (0.55 + 0.45 * tuft.left);
      image.setScale((size / image.width) * this.sizes[i]!());
    }
    if (game.cuts > this.cuts) this.squash(this.head, 0.1, true);
    this.cuts = game.cuts;
    if (game.result?.success && !this.handsome) {
      this.handsome = true;
      this.squash(this.head, 0.22, true);
    }
    if (game.blade) this.razor.setPosition(game.blade.x, game.blade.y);
    this.razor.x = Math.min(this.razor.x, area.width - 106);
    this.razor.y = Math.min(Math.max(this.razor.y, 58), area.height - 72);
    this.marks.clear();
    dots(this.marks, area.width - 90, area.height - 70, game.maxCuts, game.cuts, PAINT.red);
  }

  /** El mechón afeitado salta a un lado y cae dando vueltas. */
  private drop(i: number, image: Phaser.GameObjects.Image): void {
    this.loose.add(i);
    const side = image.x < 0 ? -1 : 1;
    this.tween({
      targets: image,
      x: image.x + side * 46,
      angle: image.angle + side * 220,
      duration: 420,
    });
    this.tween({ targets: image, y: image.y + 120, alpha: 0, duration: 420, ease: 'Back.easeIn' });
  }

  private drawLook(): void {
    const { game } = this;
    const texture = game.result?.success
      ? 'afeitar-guapo'
      : game.sore
        ? 'afeitar-dolor'
        : game.ticklish
          ? 'afeitar-cosquillas'
          : 'afeitar-nervioso';
    if (this.loaf.texture.key !== texture) this.loaf.setTexture(texture);
    const g = this.wounds.clear();
    for (let i = 0; i < game.cuts; i++) {
      const x = -34 + i * 34;
      g.lineStyle(7, PAINT.red).lineBetween(x - 9, MOUTH.y + 46, x + 9, MOUTH.y + 58);
    }
  }
}
