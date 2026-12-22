import * as Phaser from 'phaser';
import {
  COLORS,
  COUNTER_TOP,
  GAME_WIDTH,
  MAX_GAME_WIDTH,
  RENDER_SCALE,
  REPUTATION_BAR,
  SHOP_UI,
} from '../config';
import type { ClientTypeId } from '../core/clients';
import type { Clock } from '../core/clock';
import type { PointerPosition } from '../core/input';
import { createEventBus } from '../core/events';
import { createRng } from '../core/rng';
import { createShop, type Shop, type ShopEvents } from '../core/shop';
import type { MicrogameDefinition } from '../microgames/types';
import { addActionButton } from '../ui/ActionButton';
import type { ClientArt } from '../ui/client/clientArt';
import { CLIENT_ART } from '../ui/client/clients';
import { isInside } from '../ui/coords';
import type { InputManager } from '../ui/InputManager';
import { followSafeZone } from '../ui/safeZone';
import { availableProducts } from '../ui/shop/availableProducts';
import { createMicrogameLauncher } from '../ui/shop/microgameLauncher';
import { OrderBubble } from '../ui/shop/OrderBubble';
import { createOrderRunner, type OrderRunner } from '../ui/shop/orderRunner';
import { BUBBLE, slotRect } from '../ui/shop/queueLayout';
import { createQueueModel, type QueueModel } from '../ui/shop/queueModel';
import { QueueView } from '../ui/shop/QueueView';

/** Texturas de la pared y del mostrador (GUIA-ARTE §3.3). */
export const SHOP_WALL = 'shop-wall';
export const SHOP_COUNTER = 'shop-counter';

/** Con qué se monta la tienda; lo prepara `main.ts`. */
export interface ShopSetup {
  seed: string;
  /** Microjuegos que resuelven los pasos de las recetas. */
  microgames: readonly MicrogameDefinition[];
  /** `?microgame=`: la tienda no lanza pedidos, para no pisar al que se está probando. */
  freePlay: boolean;
  /** `?client=`: todos los clientes son de este tipo. */
  clientType?: ClientTypeId;
  /** `?client=`: dibujo que sustituye al de ese tipo. */
  art?: ClientArt;
}

/** De atrás hacia delante: el mostrador y la reputación tapan a los clientes. */
const DEPTH = { wall: 0, client: 10, counter: 20, bubble: 30 };
const INK_LINE = 2;

/** La tienda: cola arriba y mostrador abajo (ESPECIFICACIONES §3.2). */
export class ShopScene extends Phaser.Scene {
  private clock!: Clock;
  private shop: Shop | undefined;
  private runner: OrderRunner | undefined;
  private queue!: QueueModel;
  private queueView!: QueueView;
  private bubble!: OrderBubble;

  constructor() {
    super('shop');
  }

  create(): void {
    followSafeZone(this);
    this.drawBackground();
    this.clock = this.registry.get('clock') as Clock;
    const input = this.registry.get('input') as InputManager;
    const { seed, microgames, freePlay, clientType, art } = this.registry.get('shop') as ShopSetup;

    this.queue = createQueueModel();
    const arts = art && clientType ? { ...CLIENT_ART, [clientType]: art } : CLIENT_ART;
    this.queueView = new QueueView(this, arts, DEPTH.client);
    this.bubble = new OrderBubble(this, DEPTH.bubble);

    const products = availableProducts(microgames);
    // Sin ningún producto completo no hay nada que pedir: la tienda se queda vacía.
    if (products.length > 0) {
      const bus = createEventBus<ShopEvents>();
      const shop = createShop({
        bus,
        rng: createRng(seed),
        canChooseCustomer: SHOP_UI.canChooseCustomer,
        products,
        ...(clientType && { clientTypes: [clientType] }),
      });
      this.shop = shop;
      this.runner = createOrderRunner({
        shop,
        advance: (ms) => shop.advance(ms),
        resolveStep: (id, success) => shop.resolveStep(id, success),
        bus,
        launcher: createMicrogameLauncher(this.game, microgames, seed),
        guardMs: SHOP_UI.startGuardMs,
      });
      bus.on('customerServed', ({ customer }) => this.queue.leave(customer.id, 'served'));
      bus.on('customerLost', ({ customer }) => this.queue.leave(customer.id, 'lost'));
      if (!freePlay) {
        const off = input.on('pointerDown', (position) => this.tap(position));
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, off);
      }
    }

    this.tick(0);
    addActionButton(this, input);
  }

  update(_time: number, delta: number): void {
    this.tick(delta);
  }

  /** Pasa tiempo real; el reloj decide cuánto es tiempo de juego (nada si está en pausa). */
  tick(dtMs: number): void {
    const gameMs = this.clock.advance(dtMs);
    this.runner?.tick(gameMs);
    this.queue.sync(this.shop?.customers ?? []);
    this.queue.advance(gameMs);
    this.queueView.update(this.queue.actors, this.clock.nowMs);

    const attended = this.shop?.customers[0];
    if (attended && this.queue.hasArrived(attended.id)) {
      const waiting = this.runner!.activeCustomerId === null;
      this.bubble.show(attended.product, attended.stepIndex, waiting, this.clock.nowMs);
    } else {
      this.bubble.hide();
    }
  }

  /** Estado de la tienda, para los tests en navegador. */
  snapshot() {
    return {
      customers: (this.shop?.customers ?? []).map((customer) => {
        const actor = this.queue.actors.find(({ id }) => id === customer.id);
        return {
          ...customer,
          x: actor?.x,
          drop: actor?.drop,
          arrived: this.queue.hasArrived(customer.id),
          texture: this.queueView.texture(customer.id),
        };
      }),
      attempt: this.shop?.attempt ?? null,
      ordering: this.runner?.activeCustomerId ?? null,
      bubble: this.bubble.visible,
      visible: this.queue.actors.length,
    };
  }

  /** Tocar al atendido (o su bocadillo) empieza el pedido; tocar a otro lo pasa delante. */
  private tap(position: PointerPosition): void {
    const customers = this.shop!.customers;
    const attended = customers[0];
    if (!attended) return;
    if (isInside(position, slotRect(0)) || isInside(position, BUBBLE)) {
      if (this.queue.hasArrived(attended.id)) this.runner!.start();
      return;
    }
    const chosen = customers.find((_, slot) => slot > 0 && isInside(position, slotRect(slot)));
    if (chosen && !this.runner!.choose(chosen.id)) this.queue.refuse(chosen.id);
  }

  /** Pared y mostrador llegan hasta el ancho máximo, para cubrir las extensiones laterales. */
  private drawBackground(): void {
    const left = -(MAX_GAME_WIDTH - GAME_WIDTH) / 2;
    const backdrop = (texture: string, y: number, depth: number) =>
      this.add
        .image(left, y, texture)
        .setOrigin(0)
        .setScale(1 / RENDER_SCALE)
        .setDepth(depth);

    backdrop(SHOP_WALL, 0, DEPTH.wall);
    backdrop(SHOP_COUNTER, COUNTER_TOP.normal, DEPTH.counter);
    const { x, y, width, height } = REPUTATION_BAR;
    this.add
      .graphics()
      .setDepth(DEPTH.counter)
      .fillStyle(COLORS.ink)
      .fillRect(left, COUNTER_TOP.normal, MAX_GAME_WIDTH, INK_LINE)
      .fillStyle(COLORS.bar)
      .fillRect(x, y, width, height);
  }
}
