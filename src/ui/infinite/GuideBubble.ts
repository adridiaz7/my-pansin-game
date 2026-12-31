import type * as Phaser from 'phaser';
import { GAME_WIDTH } from '../../config';
import { drawBubble } from '../bubble';
import type { Point, Rect } from '../coords';
import { TEXT } from '../fonts';
import { addText } from '../text';

const WRAP = 330;
const PADDING = { x: 22, y: 14 };
const GAP = 24;
/** Ni sobre la cola ni sobre la columna de la derecha. */
const BOUNDS = { left: 24, right: GAME_WIDTH - 128, top: 126 };

/** El bocadillo de la bronca y del guía, encima de quien habla o a su izquierda. */
export class GuideBubble {
  private readonly g: Phaser.GameObjects.Graphics;
  private readonly text: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, depth: number) {
    this.g = scene.add.graphics().setDepth(depth);
    this.text = addText(scene, 0, 0, '', {
      ...TEXT,
      fontSize: '21px',
      color: '#1e130f',
      align: 'center',
      wordWrap: { width: WRAP },
    })
      .setOrigin(0.5)
      .setDepth(depth + 1);
  }

  show(content: string, mouth: Point, beside: boolean): void {
    this.text.setText(content).setVisible(true);
    const width = this.text.width + PADDING.x * 2;
    const height = this.text.height + PADDING.y * 2;
    const wanted: Rect = beside
      ? { x: mouth.x - GAP * 2 - width, y: mouth.y - height / 2, width, height }
      : { x: mouth.x - width / 2, y: mouth.y - GAP - height, width, height };
    const rect = {
      ...wanted,
      x: Math.min(BOUNDS.right - width, Math.max(BOUNDS.left, wanted.x)),
      y: Math.max(BOUNDS.top, wanted.y),
    };
    this.text.setPosition(rect.x + width / 2, rect.y + height / 2);
    drawBubble(this.g.clear(), rect, { tail: mouth });
  }

  hide(): void {
    this.g.clear();
    this.text.setVisible(false);
  }
}
