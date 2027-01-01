import * as Phaser from 'phaser';
import { COLORS, COUNTER_TOP } from '../../config';
import type { Customer } from '../../core/shop';
import type { Actor } from '../shop/queueModel';
import { drawOrderBubble } from './orderBubbles';

const TAG = { width: 66, height: 54, dx: -56, y: 5, icon: 0.66 };
const RING = { width: 104, height: 20 };

/**
 * Lo que acompaña a cada uno de la cola: el flotador que lo sostiene y, si pide un bocata o es un esbirro, la marca
 * que lo dice de un vistazo. El atendido ya tiene su bocadillo.
 */
export class QueueTags {
  private readonly rings: Phaser.GameObjects.Graphics;
  private readonly tags = new Map<number, Phaser.GameObjects.Container>();

  constructor(
    private readonly scene: Phaser.Scene,
    ringDepth: number,
    private readonly tagDepth: number,
  ) {
    this.rings = scene.add.graphics().setDepth(ringDepth);
  }

  update(
    actors: readonly (Actor & { rise: number })[],
    customers: ReadonlyMap<number, Customer>,
    hidden: boolean,
  ): void {
    const g = this.rings.clear();
    for (const { x, rise, swayX } of actors) {
      const y = COUNTER_TOP.normal - rise;
      g.fillStyle(COLORS.ink).fillEllipse(x + swayX, y, RING.width + 6, RING.height + 6);
      g.fillStyle(0xd86a4a).fillEllipse(x + swayX, y, RING.width, RING.height);
      g.fillStyle(COLORS.flour);
      for (const side of [-1, 0, 1]) g.fillEllipse(x + swayX + side * 34, y, 14, RING.height - 3);
    }

    const [attended] = customers.values();
    const wanted = new Map(
      actors.flatMap((actor) => {
        const customer = customers.get(actor.id);
        const special = customer?.product === 'bocata' || customer?.product === 'disparos';
        if (hidden || !customer || !special || customer === attended) return [];
        return [[actor.id, { x: actor.x, product: customer.product }] as const];
      }),
    );
    for (const [id, tag] of this.tags) {
      if (wanted.has(id)) continue;
      tag.destroy();
      this.tags.delete(id);
    }
    for (const [id, { x, product }] of wanted) {
      let tag = this.tags.get(id);
      if (!tag) {
        const back = this.scene.add.graphics();
        const { width, height } = TAG;
        const rect = { x: -width / 2, y: 0, width, height };
        drawOrderBubble(back, rect, { x: width / 2 + 8, y: height + 6 }, product);
        const icon = this.scene.add.image(0, height / 2, `producto_${product}`);
        icon.setScale(TAG.icon * Math.min(width / icon.width, height / icon.height));
        tag = this.scene.add.container(0, TAG.y, [back, icon]).setDepth(this.tagDepth);
        this.tags.set(id, tag);
      }
      tag.setX(x + TAG.dx);
    }
  }
}
