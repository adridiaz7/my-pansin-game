import * as Phaser from 'phaser';
import {
  COLORS,
  COUNTER_TOP,
  GAME_HEIGHT,
  GAME_WIDTH,
  MAX_GAME_WIDTH,
  RENDER_SCALE,
  REPUTATION_BAR,
  TEST_CLIENT_PATIENCE_MS,
} from '../config';
import type { Clock } from '../core/clock';
import type { PreviewClient } from '../dev/clientFromUrl';
import { addActionButton } from '../ui/ActionButton';
import { createClientCycle, type ClientCycle } from '../ui/client/clientCycle';
import { abuela } from '../ui/client/clients/abuela';
import { ClientView } from '../ui/client/ClientView';
import type { InputManager } from '../ui/InputManager';
import { followSafeZone } from '../ui/safeZone';

/** Textura de la pared (GUIA-ARTE §3.3). */
export const SHOP_WALL = 'shop-wall';

const PLANK_HEIGHT = 48;

/** El cliente atendido va a la izquierda (ESPECIFICACIONES §3.2). */
const CLIENT_X = 160;

/** De atrás hacia delante: el mostrador y la reputación tapan al cliente. */
const DEPTH = { wall: 0, client: 10, counter: 20 };

/** La tienda: cola arriba y mostrador abajo (ESPECIFICACIONES §3.2). De momento, un cliente de prueba. */
export class ShopScene extends Phaser.Scene {
  private clock!: Clock;
  private client!: ClientCycle;
  private clientView!: ClientView;

  constructor() {
    super('shop');
  }

  create(): void {
    followSafeZone(this);
    this.drawWall();
    this.drawCounter();
    this.clock = this.registry.get('clock') as Clock;
    this.client = createClientCycle(TEST_CLIENT_PATIENCE_MS);
    const preview = this.registry.get('previewClient') as PreviewClient | undefined;
    this.clientView = new ClientView(
      this,
      preview?.art ?? abuela,
      CLIENT_X,
      COUNTER_TOP.normal,
    ).setDepth(DEPTH.client);
    this.tick(0);
    addActionButton(this, this.registry.get('input') as InputManager);
  }

  update(_time: number, delta: number): void {
    this.tick(delta);
  }

  /** Pasa tiempo real; el reloj decide cuánto es tiempo de juego (nada si está en pausa). */
  tick(dtMs: number): void {
    this.client.advance(this.clock.advance(dtMs));
    const { mood, drop, swayX } = this.client;
    this.clientView.update({ mood, drop, swayX, timeMs: this.clock.nowMs });
  }

  /** Estado del cliente, para los tests en navegador. */
  clientSnapshot() {
    const { phase, mood, ratio, drop } = this.client;
    return { phase, mood, ratio, drop, texture: this.clientView.texture };
  }

  /** Llega hasta el ancho máximo, para cubrir las extensiones laterales. El mostrador tapa lo que sobra. */
  private drawWall(): void {
    this.add
      .image(-(MAX_GAME_WIDTH - GAME_WIDTH) / 2, 0, SHOP_WALL)
      .setOrigin(0)
      .setScale(1 / RENDER_SCALE)
      .setDepth(DEPTH.wall);
  }

  /** Mostrador provisional, hasta que llegue su imagen. */
  private drawCounter(): void {
    const left = -(MAX_GAME_WIDTH - GAME_WIDTH) / 2;
    const counterTop = COUNTER_TOP.normal;
    const g = this.add.graphics().setDepth(DEPTH.counter);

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
}
