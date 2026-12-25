import * as Phaser from 'phaser';
import { COLORS, GAME_WIDTH } from '../../config';
import { es } from '../../i18n/es';
import { isInside, type Point } from '../coords';
import { remainingText } from '../day/dayText';
import { createRollView } from '../day/reputationRoll';
import { addText } from '../text';
import { paperRect, ROLL, rollX } from './paperLayout';

/** Vuelan hacia arriba, a la izquierda: por ahí queda el baño. */
const FLIGHT = { ms: 450, to: { x: 60, y: -80 }, spin: 9 };

/** Los rollos sobre el mostrador, entre pedido y pedido. Tocar uno lo lanza al baño. */
export class PaperView {
  private readonly label: Phaser.GameObjects.Text;
  private readonly rolls: Phaser.GameObjects.Container[];
  /** Tiempo de vuelo de cada rollo lanzado. */
  private readonly flying = new Map<number, number>();

  constructor(scene: Phaser.Scene, depth: number, total: number) {
    this.label = addText(scene, GAME_WIDTH / 2, 200, '', {
      fontFamily: 'monospace',
      fontStyle: 'bold',
      fontSize: '34px',
      color: COLORS.text,
      stroke: '#1e130f',
      strokeThickness: 10,
    })
      .setOrigin(0.5)
      .setDepth(depth);
    this.rolls = Array.from({ length: total }, () => {
      const roll = createRollView(scene, 0, 0, ROLL.scale);
      roll.show(1);
      return roll.container.setDepth(depth);
    });
    this.update({ visible: false, leftMs: 0 }, 0);
  }

  /** Lanza el que está bajo ese punto; `false` si no hay ninguno. */
  throwAt(point: Point): boolean {
    const index = this.rolls.findIndex(
      (_, i) => !this.flying.has(i) && isInside(point, paperRect(i, this.rolls.length)),
    );
    if (index < 0) return false;
    this.flying.set(index, 0);
    return true;
  }

  /** Vuelven a estar todos en el mostrador. */
  reset(): void {
    this.flying.clear();
  }

  /** `visible`: Pansin los está esperando y no hay ningún pedido en marcha. */
  update({ visible, leftMs }: { visible: boolean; leftMs: number }, dtMs: number): void {
    this.label.setVisible(visible).setText(es.day.throwPaper(remainingText(0, leftMs)));
    this.rolls.forEach((roll, i) => {
      const x = rollX(i, this.rolls.length);
      const age = this.flying.get(i);
      if (age === undefined) {
        roll.setVisible(visible).setPosition(x, ROLL.y).setRotation(0);
        return;
      }
      this.flying.set(i, age + dtMs);
      const t = Math.min(1, age / FLIGHT.ms);
      roll
        .setVisible(t < 1)
        .setPosition(x + (FLIGHT.to.x - x) * t, ROLL.y + (FLIGHT.to.y - ROLL.y) * t)
        .setRotation(-FLIGHT.spin * t);
    });
  }
}
