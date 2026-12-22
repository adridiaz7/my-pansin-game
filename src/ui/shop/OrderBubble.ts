import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { RECIPES, type ProductId } from '../../core/recipes';
import { productIcon } from './productIcons';
import { BUBBLE } from './queueLayout';

const BORDER = 3;
const DOT = { radius: 4, gap: 14 };

/**
 * El bocadillo del atendido: el producto y un punto por paso de la receta (lleno = hecho). Late
 * mientras espera a que lo toquen.
 */
export class OrderBubble {
  private readonly container: Phaser.GameObjects.Container;
  private readonly dots: Phaser.GameObjects.Graphics;
  private icon: Phaser.GameObjects.Image | Phaser.GameObjects.Graphics | undefined;
  private product: ProductId | undefined;

  constructor(
    private readonly scene: Phaser.Scene,
    depth: number,
  ) {
    const { x, y, width, height } = BUBBLE;
    const [left, top] = [-width / 2, -height / 2];
    const back = scene.add.graphics();
    back.fillStyle(COLORS.ink).fillRoundedRect(left, top, width, height, 18);
    back.fillTriangle(left + 2, -4, left - 14, 14, left + 2, 18);
    back
      .fillStyle(COLORS.bubble)
      .fillRoundedRect(
        left + BORDER,
        top + BORDER,
        width - BORDER * 2,
        height - BORDER * 2,
        18 - BORDER,
      );
    back.fillTriangle(left + BORDER + 1, 0, left - 8, 11, left + BORDER + 1, 13);
    this.dots = scene.add.graphics();
    this.container = scene.add
      .container(x + width / 2, y + height / 2, [back, this.dots])
      .setDepth(depth)
      .setVisible(false);
  }

  get visible(): boolean {
    return this.container.visible;
  }

  hide(): void {
    this.container.setVisible(false);
  }

  show(product: ProductId, stepIndex: number, waiting: boolean, timeMs: number): void {
    if (product !== this.product) {
      this.product = product;
      this.icon?.destroy();
      this.icon = productIcon(this.scene, product).setY(-7);
      this.container.add(this.icon);
    }
    const steps = RECIPES[product].length;
    const g = this.dots.clear();
    for (let i = 0; i < steps; i++) {
      const x = (i - (steps - 1) / 2) * DOT.gap;
      const y = BUBBLE.height / 2 - 11;
      g.fillStyle(COLORS.ink).fillCircle(x, y, DOT.radius + 1.5);
      if (i >= stepIndex) g.fillStyle(COLORS.bubble).fillCircle(x, y, DOT.radius - 0.5);
    }
    const beat = waiting ? Math.max(0, Math.sin(timeMs / 160)) : 0;
    this.container.setVisible(true).setScale(1 + beat * 0.06);
  }
}
