import type * as Phaser from 'phaser';
import type { Mouth } from '../../audio/talk';
import { RENDER_SCALE } from '../../config';
import { es } from '../../i18n/es';
import { drawBubble } from '../bubble';
import { inkText } from '../day/panelParts';
import { drawHand } from '../story/hand';
import { moveMustache } from '../story/mustache';
import { drawShade } from '../story/shade';
import { PANSIN_POSES } from '../story/storySteps';
import { TEACHER, TEACHER_BOX, TEACHER_TAIL } from '../story/storyLayout';
import { CHOICE_HAND, waitingLight } from './choiceLesson';

/** Pansin explica que se puede colar a otro: la cola iluminada, la mano y su bocadillo. */
export class ChoiceLessonView {
  private readonly hand: Phaser.GameObjects.Graphics;
  private readonly objects: Phaser.GameObjects.GameObject[];

  constructor(scene: Phaser.Scene, depth: number, waiting: number, mouth: () => Mouth | null) {
    const shade = drawShade(scene, waitingLight(waiting)).setDepth(depth);
    const pansin = scene.add
      .image(TEACHER.x, TEACHER.y, PANSIN_POSES.calm)
      .setOrigin(0.5, 1)
      .setScale(1 / RENDER_SCALE)
      .setDepth(depth);
    moveMustache(scene, pansin, mouth);
    const back = scene.add.graphics().setDepth(depth);
    drawBubble(back, TEACHER_BOX, { tail: TEACHER_TAIL });
    const { x, y, width, height } = TEACHER_BOX;
    const text = inkText(
      scene,
      x + width / 2,
      y + height / 2 - 4,
      es.day.chooseLesson,
      23,
      width - 50,
    ).setDepth(depth);
    this.hand = scene.add.graphics().setPosition(CHOICE_HAND.x, CHOICE_HAND.y).setDepth(depth);
    drawHand(this.hand);
    this.objects = [shade, pansin, back, text, this.hand];
  }

  /** La mano da toquecitos. */
  update(nowMs: number): void {
    this.hand.setY(CHOICE_HAND.y + Math.abs(Math.sin(nowMs / 260)) * 16);
  }

  destroy(): void {
    for (const object of this.objects) object.destroy();
  }
}
