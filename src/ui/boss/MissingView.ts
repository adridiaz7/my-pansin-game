import { drawBubble } from '../bubble';
import type * as Phaser from 'phaser';
import type { Mouth } from '../../audio/talk';
import { COUNTER_TOP, RENDER_SCALE } from '../../config';
import { es } from '../../i18n/es';
import { inkText } from '../day/panelParts';
import { PANSIN_TEXTURE } from '../day/IntroPanel';
import { moveMustache } from '../story/mustache';

const PANSIN_X = 660;
const BOX = { x: 280, y: 26, width: 270, height: 92 };
const TAIL = { x: 588, y: 96 };

/** El primer día, Pansin sube de detrás del mostrador: ha caído en que falta alguien. */
export class MissingView {
  private readonly pansin: Phaser.GameObjects.Image;
  private readonly balloon: Phaser.GameObjects.Container;

  /** `behind`: capa por detrás del mostrador; `above`: la de los bocadillos. */
  constructor(scene: Phaser.Scene, behind: number, above: number, mouth: () => Mouth | null) {
    this.pansin = scene.add
      .image(PANSIN_X, 0, PANSIN_TEXTURE)
      .setOrigin(0.5, 1)
      .setScale(1 / RENDER_SCALE)
      .setDepth(behind);
    moveMustache(scene, this.pansin, mouth);
    const g = scene.add.graphics();
    const middle = BOX.y + BOX.height / 2;
    drawBubble(g, BOX, { tail: TAIL });
    const text = inkText(scene, BOX.x + BOX.width / 2, middle, es.boss.missing, 21, BOX.width - 36);
    this.balloon = scene.add.container(0, 0, [g, text]).setDepth(above);
    this.show(0);
  }

  /** `amount`: de 0 (escondido) a 1 (arriba, hablando). */
  show(amount: number): void {
    const hidden = this.pansin.displayHeight;
    this.pansin.setVisible(amount > 0).setY(COUNTER_TOP.normal + hidden * (1 - amount));
    this.balloon.setVisible(amount > 0.5).setAlpha(amount);
  }
}
