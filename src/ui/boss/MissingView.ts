import { drawBubble } from '../bubble';
import type * as Phaser from 'phaser';
import type { Mouth } from '../../audio/talk';
import { RENDER_SCALE } from '../../config';
import { es } from '../../i18n/es';
import { inkText } from '../day/panelParts';
import { moveMustache } from '../story/mustache';
import { SHOUT_BOX, TEACHER, TEACHER_TAIL } from '../story/storyLayout';
import { PANSIN_POSES } from '../story/storySteps';

/** Dónde se quedan los pies antes de subir: fuera de la pantalla. */
const HIDDEN_PX = 340;
const TEXT_SIZE = 27;

/** El primer día, Pansin se asoma como en el tutorial: ha caído en que falta alguien. */
export class MissingView {
  private readonly pansin: Phaser.GameObjects.Image;
  private readonly balloon: Phaser.GameObjects.Container;

  constructor(scene: Phaser.Scene, depth: number, mouth: () => Mouth | null) {
    this.pansin = scene.add
      .image(TEACHER.x, 0, PANSIN_POSES.calm)
      .setOrigin(0.5, 1)
      .setScale(1 / RENDER_SCALE)
      .setDepth(depth);
    moveMustache(scene, this.pansin, mouth);
    const g = scene.add.graphics();
    const { x, y, width, height } = SHOUT_BOX;
    drawBubble(g, SHOUT_BOX, { tail: TEACHER_TAIL });
    const text = inkText(
      scene,
      x + width / 2,
      y + height / 2 - 3,
      es.boss.missing,
      TEXT_SIZE,
      width - 40,
    );
    this.balloon = scene.add.container(0, 0, [g, text]).setDepth(depth);
    this.show(0);
  }

  /** `amount`: de 0 (escondido) a 1 (arriba, hablando). */
  show(amount: number): void {
    this.pansin.setVisible(amount > 0).setY(TEACHER.y + HIDDEN_PX * (1 - amount));
    this.balloon.setVisible(amount > 0.5).setAlpha(amount);
  }
}
