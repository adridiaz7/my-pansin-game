import * as Phaser from 'phaser';
import {
  COLORS,
  COUNTER_TOP,
  GAME_HEIGHT,
  GAME_WIDTH,
  MAX_GAME_WIDTH,
  REPUTATION_BAR,
} from '../config';
import { es } from '../i18n/es';
import { addActionButton } from '../ui/ActionButton';
import type { InputManager } from '../ui/InputManager';
import { followSafeZone } from '../ui/safeZone';

const STRIPE_SPACING = 48;
const PLANK_HEIGHT = 48;

/** La tienda: cola arriba y mostrador abajo (ESPECIFICACIONES §3.2). Clientes y lógica llegan en T0.7. */
export class ShopScene extends Phaser.Scene {
  constructor() {
    super('shop');
  }

  create(): void {
    followSafeZone(this);
    this.drawBackground();
    this.addLabel(COUNTER_TOP.normal - 20, es.queue);
    this.addLabel((COUNTER_TOP.normal + GAME_HEIGHT) / 2, es.counter);
    addActionButton(this, this.registry.get('input') as InputManager);
  }

  /** Decorado provisional, pintado hasta el ancho máximo para cubrir las extensiones laterales. */
  private drawBackground(): void {
    const left = -(MAX_GAME_WIDTH - GAME_WIDTH) / 2;
    const right = left + MAX_GAME_WIDTH;
    const counterTop = COUNTER_TOP.normal;
    const g = this.add.graphics();

    g.fillStyle(COLORS.wall).fillRect(left, 0, MAX_GAME_WIDTH, counterTop);
    g.fillStyle(COLORS.wallStripe);
    for (let x = left; x < right; x += STRIPE_SPACING) g.fillRect(x, 0, 16, counterTop);

    g.fillStyle(COLORS.counter).fillRect(
      left,
      counterTop,
      MAX_GAME_WIDTH,
      GAME_HEIGHT - counterTop,
    );
    g.fillStyle(COLORS.counterPlank);
    for (let y = counterTop + PLANK_HEIGHT; y < GAME_HEIGHT; y += PLANK_HEIGHT) {
      g.fillRect(left, y, MAX_GAME_WIDTH, 2);
    }
    g.fillStyle(COLORS.counterEdge).fillRect(left, counterTop, MAX_GAME_WIDTH, 8);
    g.fillStyle(COLORS.outline).fillRect(left, counterTop + 8, MAX_GAME_WIDTH, 2);

    const { x, y, width, height } = REPUTATION_BAR;
    g.fillStyle(COLORS.bar).fillRect(x, y, width, height);
  }

  private addLabel(y: number, text: string): void {
    this.add
      .text(GAME_WIDTH / 2, y, text, {
        fontFamily: 'monospace',
        fontSize: '20px',
        color: COLORS.text,
      })
      .setOrigin(0.5);
  }
}
