import * as Phaser from 'phaser';
import {
  COLORS,
  COUNTER_TOP,
  DAY,
  DAY_UI,
  GAME_WIDTH,
  MAX_GAME_WIDTH,
  RENDER_SCALE,
  SHOP_UI,
} from '../config';
import type { ClientTypeId } from '../core/clients';
import type { Clock } from '../core/clock';
import { createDay, type Day, type DayEvents } from '../core/day';
import type { PointerPosition } from '../core/input';
import { createEventBus } from '../core/events';
import { createRng } from '../core/rng';
import { createShop, type Shop, type ShopEvents } from '../core/shop';
import { es } from '../i18n/es';
import type { Difficulty, MicrogameDefinition } from '../microgames/types';
import { addActionButton } from '../ui/ActionButton';
import type { ClientArt } from '../ui/client/clientArt';
import { CLIENT_ART } from '../ui/client/clients';
import { isInside } from '../ui/coords';
import {
  canChooseCustomer,
  daySeed,
  isWeekOver,
  nextDay,
  startCampaign,
  type Campaign,
} from '../ui/day/campaign';
import { createDayFlow, type DayFlow } from '../ui/day/dayFlow';
import { createDayLog, type DayLog } from '../ui/day/dayLog';
import { clockText } from '../ui/day/dayText';
import { Hud } from '../ui/day/Hud';
import { showPansinPanel } from '../ui/day/IntroPanel';
import { RESTART_BUTTON } from '../ui/day/panelLayout';
import type { InputManager } from '../ui/InputManager';
import { followSafeZone } from '../ui/safeZone';
import { availableProducts } from '../ui/shop/availableProducts';
import { createMicrogameLauncher } from '../ui/shop/microgameLauncher';
import type { StepLauncher } from '../ui/shop/orderRunner';
import { OrderBubble } from '../ui/shop/OrderBubble';
import { createOrderRunner, type OrderRunner } from '../ui/shop/orderRunner';
import { BUBBLE, SLOT_X, slotRect } from '../ui/shop/queueLayout';
import { createQueueModel, type QueueModel } from '../ui/shop/queueModel';
import { QueueView } from '../ui/shop/QueueView';
import { MicrogameScene, openMicrogame } from './MicrogameScene';
import type { ResultsData } from './ResultsScene';

/** Texturas de la pared y del mostrador (GUIA-ARTE §3.3). */
export const SHOP_WALL = 'shop-wall';
export const SHOP_COUNTER = 'shop-counter';

/** Con qué se monta la tienda; lo prepara `main.ts`. */
export interface ShopSetup {
  durationMs?: number;
  goal?: number;
  difficulty: Difficulty;
  speed: number;
  /** false: se abre la tienda sin que Pansín presente el día. */
  intro: boolean;
  /** Microjuegos que resuelven los pasos de las recetas. */
  microgames: readonly MicrogameDefinition[];
  /** `?microgame=`: la tienda no lanza pedidos, para no pisar al que se está probando. */
  freePlay: boolean;
  /** `?client=`: todos los clientes son de este tipo. */
  clientType?: ClientTypeId;
  /** `?client=`: dibujo que sustituye al de ese tipo. */
  art?: ClientArt;
}

/** De atrás hacia delante: el mostrador tapa a los clientes; la presentación del día, a todo. */
const DEPTH = { wall: 0, client: 10, counter: 20, bubble: 30, hud: 40, panel: 2000 };
const INK_LINE = 2;

/** La tienda: cola arriba y mostrador abajo (ESPECIFICACIONES §3.2). */
export class ShopScene extends Phaser.Scene {
  private clock!: Clock;
  private shop: Shop | undefined;
  private runner: OrderRunner | undefined;
  private queue!: QueueModel;
  private queueView!: QueueView;
  private bubble!: OrderBubble;
  private campaign!: Campaign;
  private day: Day | undefined;
  private flow: DayFlow | undefined;
  private launcher: StepLauncher | undefined;
  private log: DayLog | undefined;
  private hud: Hud | undefined;
  private closePanel: (() => void) | undefined;
  private resultsShown = false;

  constructor() {
    super('shop');
  }

  create(): void {
    // La escena se reinicia en cada día: nada del anterior puede quedar.
    this.shop = this.runner = this.day = this.flow = undefined;
    this.launcher = this.log = this.hud = this.closePanel = undefined;
    this.resultsShown = false;

    followSafeZone(this);
    this.drawBackground();
    this.clock = this.registry.get('clock') as Clock;
    const input = this.registry.get('input') as InputManager;
    const { clientType, art } = this.setup;
    this.campaign = this.registry.get('campaign') as Campaign;

    this.queue = createQueueModel();
    const arts = art && clientType ? { ...CLIENT_ART, [clientType]: art } : CLIENT_ART;
    this.queueView = new QueueView(this, arts, DEPTH.client);
    this.bubble = new OrderBubble(this, DEPTH.bubble);

    if (isWeekOver(this.campaign)) this.showWeekOver();
    else this.openDay();

    if (!this.setup.freePlay) {
      const off = input.on('pointerDown', (position) => this.tap(position));
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, off);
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
    const { flow, runner, day } = this;
    if (flow?.phase === 'service') {
      if (runner!.activeCustomerId === null) {
        this.log!.idle(gameMs, this.shop!.customers.length > 0);
      }
      runner!.tick(gameMs);
    }
    flow?.advance(gameMs, this.launcher!.busy);
    this.queue.sync(this.shop?.customers ?? []);
    this.queue.advance(gameMs);
    this.queueView.update(this.queue.actors, this.clock.nowMs);

    const attended = this.shop?.customers[0];
    if (flow?.phase === 'service' && attended && this.queue.hasArrived(attended.id)) {
      const waiting = runner!.activeCustomerId === null;
      this.bubble.show(attended.product, attended.stepIndex, waiting, this.clock.nowMs);
    } else {
      this.bubble.hide();
    }

    if (day) {
      const time = day.phase === 'open' ? clockText(day.elapsedMs, day.durationMs) : es.day.closed;
      this.hud!.update(
        { reputation: day.reputation, earned: day.earned, goal: day.goal, time },
        gameMs,
      );
    }
    if (flow?.phase === 'results' && !this.resultsShown) this.showResults();
  }

  /** Estado de la tienda y del día, para el bot y los tests en navegador. */
  snapshot() {
    const { day } = this;
    return {
      phase: this.flow?.phase ?? 'weekOver',
      day: this.campaign.day,
      pot: this.campaign.pot,
      startReputation: this.campaign.reputation,
      reputation: day?.reputation,
      earned: day?.earned,
      goal: day?.goal,
      summary: day?.summary ?? null,
      hud: this.hud?.texts,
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

  private get setup(): ShopSetup {
    return this.registry.get('shop') as ShopSetup;
  }

  /** Monta la jornada: la tienda del core, el día que la gobierna y quien lanza los microjuegos. */
  private openDay(): void {
    const { microgames, freePlay, clientType, difficulty, speed } = this.setup;
    const { durationMs = DAY.durationMs, goal = DAY.goal, intro } = this.setup;
    const products = availableProducts(microgames);
    // Sin ningún producto completo no hay nada que pedir: la tienda se queda vacía.
    if (products.length === 0) return;

    const { day: number, pot, reputation } = this.campaign;
    const seed = daySeed(this.campaign);
    const bus = createEventBus<ShopEvents & DayEvents>();
    const shop = createShop({
      bus,
      rng: createRng(seed),
      canChooseCustomer: canChooseCustomer(number),
      products,
      ...(clientType && { clientTypes: [clientType] }),
    });
    // Antes que las vistas: cuando ellas reciban un aviso, el dinero y la reputación ya estarán al día.
    const day = createDay({ bus, shop, pot, reputation, durationMs, goal });
    const log = createDayLog({ day: number, seed, durationMs, goal, difficulty, speed });
    const launcher = createMicrogameLauncher({
      microgames,
      seed,
      difficulty,
      speed,
      open: (launch) => openMicrogame(this.game, launch),
      stop: () => this.game.scene.stop(MicrogameScene.KEY),
      report: ({ attempt, success, playedMs, durationMs: available }) =>
        log.step(day.elapsedMs, {
          customerId: attempt.customerId,
          step: attempt.step,
          product: attempt.product,
          success,
          playedMs,
          durationMs: available,
        }),
    });
    const runner = createOrderRunner({
      shop,
      advance: (ms) => day.advance(ms),
      resolveStep: (id, success) => day.resolveStep(id, success),
      bus,
      launcher,
      guardMs: SHOP_UI.startGuardMs,
    });
    const flow = createDayFlow({ intro: intro && !freePlay, pressGuardMs: DAY_UI.pressGuardMs });
    const hud = new Hud(this, DEPTH.hud);
    Object.assign(this, { shop, day, log, launcher, runner, flow, hud });

    bus.on('customerArrived', ({ customer }) => log.arrived(day.elapsedMs, customer));
    bus.on('customerServed', ({ customer }) => {
      log.left(day.elapsedMs, customer.id, 'served', customer.patienceRatio);
      this.queue.leave(customer.id, 'served');
    });
    bus.on('customerLost', ({ customer, reason }) => {
      log.left(day.elapsedMs, customer.id, reason, customer.patienceRatio);
      this.queue.leave(customer.id, 'lost');
    });
    bus.on('moneyEarned', ({ total, speedTip, perfectTip }) => {
      hud.float(SLOT_X[0]!, 58, `+${total}`, 26);
      const tip = speedTip + perfectTip;
      if (tip > 0) hud.float(SLOT_X[0]!, 82, es.day.tip(tip), 13);
    });
    bus.on('reputationChanged', ({ from, to }) => hud.flash(to > from));
    bus.on('goalReached', () => hud.notice(es.day.goalReached));
    bus.on('doorsClosed', () => hud.notice(es.day.closed));
    bus.on('dayEnded', ({ cancelledAttemptId }) => {
      // Con `?microgame=` se está probando uno suelto: no se le pone la evaluación encima.
      if (freePlay) return;
      // Si había un paso a medias, se corta; si no, se deja ver su resultado.
      if (cancelledAttemptId !== null) runner.abort();
      flow.end();
    });

    if (flow.phase === 'intro') {
      this.closePanel = showPansinPanel(this, DEPTH.panel, {
        title: es.day.title(number),
        lines: [es.day.goal(goal), es.day.bathroom],
        action: 'open',
      });
    }
  }

  private showWeekOver(): void {
    this.closePanel = showPansinPanel(this, DEPTH.panel, {
      title: es.day.weekOver,
      lines: [es.day.verdicts.week, es.day.pot(this.campaign.pot)],
      action: 'restart',
    });
  }

  private showResults(): void {
    this.resultsShown = true;
    const { day, log, flow, campaign } = this;
    const summary = day!.summary!;
    const data: ResultsData = {
      day: campaign.day,
      summary,
      ...(import.meta.env.DEV && { report: log!.text(summary) }),
      canPress: () => flow!.canPress,
      onRepeat: () => this.startDay(campaign),
      onNext: () => this.startDay(nextDay(campaign, summary)),
    };
    if (data.report) console.log(data.report);
    this.scene.launch('results', data);
  }

  private startDay(campaign: Campaign): void {
    this.registry.set('campaign', campaign);
    this.scene.stop('results');
    this.scene.restart();
  }

  /** Tocar al atendido (o su bocadillo) empieza el pedido; tocar a otro lo pasa delante. */
  private tap(position: PointerPosition): void {
    if (isWeekOver(this.campaign)) {
      if (isInside(position, RESTART_BUTTON)) this.startDay(startCampaign(this.campaign.seed));
      return;
    }
    if (this.flow?.phase === 'intro') {
      this.flow.open();
      this.closePanel?.();
      return;
    }
    if (this.flow?.phase !== 'service') return;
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
    this.add
      .graphics()
      .setDepth(DEPTH.counter)
      .fillStyle(COLORS.ink)
      .fillRect(left, COUNTER_TOP.normal, MAX_GAME_WIDTH, INK_LINE);
  }
}
