import { drawBubble } from '../bubble';
import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { RECIPES, type ProductId } from '../../core/recipes';
import type { Point, Rect } from '../coords';
import { productIcon } from './productIcons';
import { BUBBLE } from './queueLayout';

const DOT = { radius: 4, gap: 14 };

/** Cómo se pinta el bocadillo de un pedido, con el pico hacia el cliente. */
export type PaintBubble = (
  g: Phaser.GameObjects.Graphics,
  rect: Rect,
  tail: Point,
  product: ProductId,
) => void;

/**
 * El bocadillo del atendido: el producto y un punto por paso de la receta (lleno = hecho). Late
 * mientras espera a que lo toquen.
 */
export class OrderBubble {
  private readonly container: Phaser.GameObjects.Container;
  private readonly back: Phaser.GameObjects.Graphics;
  private readonly dots: Phaser.GameObjects.Graphics;
  private icon: Phaser.GameObjects.Image | undefined;
  private product: ProductId | undefined;

  constructor(
    private readonly scene: Phaser.Scene,
    depth: number,
    private readonly paint: PaintBubble = (g, rect, tail) => drawBubble(g, rect, { tail }),
  ) {
    const { x, y, width, height } = BUBBLE;
    this.back = scene.add.graphics();
    this.dots = scene.add.graphics();
    this.container = scene.add
      .container(x + width / 2, y + height / 2, [this.back, this.dots])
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
      const { width, height } = BUBBLE;
      const rect = { x: -width / 2, y: -height / 2, width, height };
      this.paint(this.back.clear(), rect, { x: rect.x - 16, y: 14 }, product);
      this.icon = productIcon(this.scene, product).setY(-7);
      this.container.addAt(this.icon, 1);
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
