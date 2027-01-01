import * as Phaser from 'phaser';
import { clientLines } from '../audio/clientTalk';
import type { GameAudio } from '../audio/gameAudio';
import { MOMENTS } from '../audio/moments';
import { DUEL_MUSIC, SHOP_MUSIC } from '../audio/music';
import { createTalk, type Talk } from '../audio/talk';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, INFINITE, RENDER_SCALE, SHOP_UI } from '../config';
import { CLIENT_TYPE_IDS } from '../core/clients';
import type { Clock } from '../core/clock';
import type { CardId } from '../core/infinite/cards';
import { createGuide, type Guide, type GuideLine } from '../core/infinite/guide';
import {
  createInfiniteRun,
  type InfiniteRun,
  type InfiniteRunOptions,
  type RunPhase,
} from '../core/infinite/run';
import type { PointerPosition } from '../core/input';
import type { Shop } from '../core/shop';
import { es } from '../i18n/es';
import { DUEL_FIGHT, type DuelFight } from '../microgames/duelo/events';
import { coins } from '../i18n/money';
import { loadHugArt, prepareHugArt } from '../microgames/estrujar/art';
import { addActionButton } from '../ui/ActionButton';
import { fleeing } from '../ui/boss/flee';
import { CLIENT_SPRITE } from '../ui/client/clientArt';
import { CLIENT_ART } from '../ui/client/clients';
import { isInside } from '../ui/coords';
import type { Campaign } from '../ui/day/campaign';
import { Hud } from '../ui/day/Hud';
import { SHOUT } from '../ui/fonts';
import { bakeArt, loadMinion, MINION_ART } from '../ui/infinite/art';
import { bakeCardArt } from '../ui/infinite/cards/cardArt';
import { CardFx } from '../ui/infinite/cards/CardFx';
import { CardPanel, HandView } from '../ui/infinite/cardsView';
import {
  BREAK_BUTTON,
  Column,
  FART_BUTTON,
  RELIC_HOME,
  TOILET_MOUTH,
  VENTOSIN_HOME,
} from '../ui/infinite/Column';
import { DuelistView } from '../ui/infinite/DuelistView';
import { FartCloud } from '../ui/infinite/FartCloud';
import { fartFrame } from '../ui/infinite/fart';
import { GasView, type Spot } from '../ui/infinite/GasView';
import { GuideBubble } from '../ui/infinite/GuideBubble';
import { QUARREL_MOUTHS, QuarrelView } from '../ui/infinite/QuarrelView';
import { QueueTags } from '../ui/infinite/QueueTags';
import { SpaceBackdrop } from '../ui/infinite/SpaceBackdrop';
import { drawOrderBubble } from '../ui/infinite/orderBubbles';
import { RelicFx } from '../ui/infinite/RelicFx';
import { loadCommonArt, type VentosinPose } from '../ui/infinite/sprites';
import { bakeToiletArt } from '../ui/infinite/toiletArt';
import { VENTOSIN_MOUTH, VentosinView } from '../ui/infinite/VentosinView';
import { RAGE_MS } from '../ui/infinite/toiletTimeline';
import { ToiletView } from '../ui/infinite/ToiletView';
import type { InputManager } from '../ui/InputManager';
import { followSafeZone, shakeView } from '../ui/safeZone';
import { availableProducts } from '../ui/shop/availableProducts';
import { createMicrogameLauncher } from '../ui/shop/microgameLauncher';
import { OrderBubble } from '../ui/shop/OrderBubble';
import { createOrderRunner, type OrderRunner, type StepLauncher } from '../ui/shop/orderRunner';
import { BUBBLE, slotRect } from '../ui/shop/queueLayout';
import { createQueueModel, type Actor, type QueueModel } from '../ui/shop/queueModel';
import { QueueView } from '../ui/shop/QueueView';
import { addText } from '../ui/text';
import { MicrogameScene, openMicrogame } from './MicrogameScene';
import type { ShopSetup } from './ShopScene';

const DEPTH = {
  wall: 0,
  client: 10,
  counter: 20,
  hand: 24,
  bubble: 30,
  front: 35,
  hud: 40,
  quarrel: 42,
  column: 44,
  gas: 46,
  guide: 48,
  tide: 1990,
  panel: 2000,
  cloud: 3000,
};
/** Lo que flota un cliente a punto de hartarse, en píxeles, y lo que sale despedido el que se va. */
const FLOAT = { patience: 34, bob: 2.5, escape: 170, easeMs: 180 };
const PANEL_GUARD_MS = 500;
/** Lo que se ve el resultado del miniboss antes de que caiga o de poder repetir. */
const RETRY_MS = 700;
/** Lo que se mueve la tienda, en píxeles, cuando el miniboss golpea el mostrador. */
const BOSS_QUAKE = 9;
/** Los de la historia: el pedo, el plof y la cisterna. */
const TOILET_SOUNDS = { transform: 'intro.pedo', plop: 'intro.plof', flush: 'intro.cisterna' };
/** El golpe de la cola al volver la gravedad. */
const THUD = { ms: 420, height: 12 };
/** Quién dice cada frase de la primera partida; las demás son del gas. */
const SPEAKERS: Partial<Record<GuideLine, 'eloise' | 'pansin'>> = {
  scold: 'eloise',
  excuse: 'pansin',
  squeeze: 'eloise',
  whatsThat: 'eloise',
  notMine: 'pansin',
};
/** Lo que hace Ventosín con cada frase suya; con las demás, se queja. */
const POSES: Partial<Record<GuideLine, VentosinPose>> = {
  halt: 'stop',
  moreLeft: 'point',
  toilet: 'point',
  plunger: 'stop',
  plungerUse: 'point',
  ready: 'point',
};
/** Por dónde anda el gas: sale de Pansin, flota mudo, y se acerca a hablar. */
const GAS_SPOTS = {
  birth: { x: 230, y: 440, size: 20 },
  quarrel: { x: 262, y: 262, size: 74 },
  puff: { x: 560, y: 300, size: 78 },
  face: { x: 424, y: 372, size: 212 },
} satisfies Record<string, Spot>;
const GAS_BUTTON: Spot = {
  ...VENTOSIN_HOME,
  size: 84,
};
/** Cada frase pasa sola, o al tocar; lo que dura, según lo larga que sea. */
const LINE = { guardMs: 260, baseMs: 1500, letterMs: 52 };
const STARTLE_MS = 500;
/** De dónde sale el que mete el miniboss. */
const BOSS_MOUTH = { x: 424, y: 100 };

/**
 * Prototipo del modo infinito: la dimensión sin gravedad de principio a fin (`docs/INFINITO.md`). Se abre con
 * `?infinito=1` y no toca la historia ni la partida guardada. Las reglas están en `core/infinite`.
 */
export class InfiniteScene extends Phaser.Scene {
  static readonly KEY = 'infinito';

  private clock!: Clock;
  private audio!: GameAudio;
  private talk!: Talk;
  private inputManager!: InputManager;
  private run!: InfiniteRun;
  private queue!: QueueModel;
  private queueView!: QueueView;
  private bubble!: OrderBubble;
  private tags!: QueueTags;
  private backdrop!: SpaceBackdrop;
  private hud!: Hud;
  private column!: Column;
  private toilet!: ToiletView;
  /** Los hartos que ya van camino del váter o están dentro. */
  private sent = 0;
  /** Los que tiemblan antes de transformarse. */
  private readonly raging = new Map<number, number>();
  private thudMs = 0;
  private hand!: HandView;
  private cardFx!: CardFx;
  private hint!: Phaser.GameObjects.Text;
  /** La tienda que se está atendiendo; cada una trae su camarero. */
  private shop: Shop | null = null;
  private runner: OrderRunner | undefined;
  private launcher: StepLauncher | undefined;
  private phase: RunPhase | undefined;
  private panel: CardPanel | undefined;
  private panelMs = 0;
  /** La carta elegida con los huecos llenos, a la espera de saber cuál se deja. */
  private incoming: CardId | undefined;
  private over: Phaser.GameObjects.Container | undefined;
  private commander: DuelistView | undefined;
  private bossTries = 0;
  private bossPlaying = false;
  private bossResult: boolean | undefined;
  private bossWaitMs = 0;
  /** Los que había en la cola cuando se vació, mientras huyen. */
  private cut: { actors: readonly Actor[]; ms: number } | undefined;
  private jump: { ms: number; cloud: FartCloud } | undefined;
  private holding: { pointerId: number; ms: number } | undefined;
  private readonly heights = new Map<number, number>();
  private readonly spoken = new Set<string>();
  private earned = 0;
  private pressure = 0;
  /** Cuántas partidas van seguidas: cada una, con su semilla. */
  private round = 0;
  private guide!: Guide;
  private guideBubble!: GuideBubble;
  private gas: GasView | undefined;
  /** El que sale del botón a hablar, cuando ya vive en él. */
  private ventosin!: VentosinView;
  private relics!: RelicFx;
  private quarrel: QuarrelView | undefined;
  private hugging = false;
  private hugTries = 0;
  /** La frase que se está diciendo y lo que lleva en pantalla. */
  private said: { line: GuideLine; text: string; ms: number } | undefined;

  constructor() {
    super(InfiniteScene.KEY);
  }

  preload(): void {
    loadHugArt(this);
    DuelistView.load(this);
    loadMinion(this);
    loadCommonArt(this);
    SpaceBackdrop.load(this);
  }

  create(): void {
    this.shop = null;
    this.gas = this.quarrel = this.said = undefined;
    this.hugging = false;
    this.hugTries = 0;
    // Solo la primera partida: al volver a empezar ya está todo explicado.
    this.guide = createGuide(this.registry.get('infiniteGuide') === true && this.round === 0);
    this.runner = this.launcher = this.phase = this.panel = this.over = undefined;
    this.commander = this.cut = this.jump = this.holding = this.incoming = undefined;
    this.bossResult = undefined;
    this.bossPlaying = false;
    this.thudMs = 0;
    this.raging.clear();
    this.bossTries = this.bossWaitMs = this.earned = this.pressure = 0;
    this.heights.clear();
    this.spoken.clear();

    followSafeZone(this);
    bakeArt(this);
    bakeToiletArt(this);
    prepareHugArt(this);
    bakeCardArt(this);
    this.clock = this.registry.get('clock') as Clock;
    this.audio = this.registry.get('audio') as GameAudio;
    this.inputManager = this.registry.get('input') as InputManager;
    this.talk = createTalk(this.audio, () => this.clock.nowMs);
    const { seed } = this.registry.get('campaign') as Campaign;
    const start = this.registry.get('infiniteStart') as InfiniteRunOptions['start'] & object;
    this.run = createInfiniteRun({
      seed: `${seed}/infinito-${this.round++}`,
      clientTypes: CLIENT_TYPE_IDS,
      products: availableProducts(this.setup.microgames),
      start,
    });

    this.backdrop = new SpaceBackdrop(this, DEPTH.wall, DEPTH.counter);
    this.queue = createQueueModel();
    this.queueView = new QueueView(this, { ...CLIENT_ART, esbirro: MINION_ART }, DEPTH.client);
    this.tags = new QueueTags(this, DEPTH.client + 2, DEPTH.bubble);
    this.bubble = new OrderBubble(this, DEPTH.bubble, drawOrderBubble);
    this.hud = new Hud(this, DEPTH.hud, coins);
    this.hud.hideReputation();
    this.column = new Column(this, DEPTH.column);
    this.ventosin = new VentosinView(this, DEPTH.gas, VENTOSIN_HOME);
    this.relics = new RelicFx(this, DEPTH.gas, RELIC_HOME, TOILET_MOUTH, () =>
      this.audio.play('tropa.casco'),
    );
    this.toilet = new ToiletView(
      this,
      { column: DEPTH.column, tide: DEPTH.tide },
      {
        transform: () => this.audio.play(TOILET_SOUNDS.transform),
        plop: () => {
          this.audio.play(TOILET_SOUNDS.plop);
          this.cardFx.landed();
        },
      },
    );
    this.sent = this.run.clog;
    this.toilet.set(this.sent);
    this.hand = new HandView(this, DEPTH.hand, INFINITE.slots);
    this.cardFx = new CardFx(
      this,
      { client: DEPTH.client + 3, counter: DEPTH.counter, column: DEPTH.column },
      {
        shout: (text, x) => this.hud.float(x, 34, text, 24),
        sound: (id, delayMs) => this.audio.play(id, delayMs),
        fished: () => this.toilet.take(),
      },
    );
    this.run.plays.on('played', (play) => {
      this.cardFx.play(play);
      if (play.card !== 'fontanero') return;
      this.sent = this.run.clog;
      const price = coins(INFINITE.cards.fontanero.price);
      this.hud.float(850, 112, es.infinite.fx.plumber(price), 22);
    });
    this.guideBubble = new GuideBubble(this, DEPTH.guide);
    if (this.guide.form === 'none') this.quarrel = new QuarrelView(this, DEPTH.quarrel);
    this.hint = addText(this, 424, 330, '', {
      ...SHOUT,
      fontSize: '34px',
      align: 'center',
      color: COLORS.text,
      stroke: '#1e130f',
      strokeThickness: 9,
    })
      .setOrigin(0.5)
      .setDepth(DEPTH.front + 1);

    const offs = [
      this.inputManager.on('pointerDown', (position) => this.tap(position)),
      this.inputManager.on('pointerUp', ({ pointerId }) => {
        if (this.holding?.pointerId === pointerId) this.holding = undefined;
      }),
      this.inputManager.on('pointerMove', (position) => {
        if (this.holding?.pointerId === position.pointerId && !isInside(position, FART_BUTTON)) {
          this.holding = undefined;
        }
      }),
    ];
    const microgameEvents = this.game.scene.getScene(MicrogameScene.KEY).events;
    const onFight = ({ damage, music }: DuelFight) => {
      this.commander?.hurt(damage);
      this.audio.music(music === null ? null : DUEL_MUSIC);
      if (music !== null) this.audio.swell(music);
    };
    microgameEvents.on(DUEL_FIGHT, onFight);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      for (const off of offs) off();
      microgameEvents.off(DUEL_FIGHT, onFight);
      this.talk.hush();
      this.cardFx.destroy();
    });
    addActionButton(this, this.inputManager);
    this.audio.load([
      ...Object.values(TOILET_SOUNDS),
      'duelo.respira',
      'tropa.tiro',
      'tropa.sarten',
      'tropa.casco',
    ]);
    this.audio.music(SHOP_MUSIC);
    this.tick(0);
  }

  update(_time: number, delta: number): void {
    this.tick(delta);
  }

  /** Pasa tiempo real; el reloj decide cuánto es tiempo de juego (nada si está en pausa). */
  tick(dtMs: number): void {
    const gameMs = this.clock.advance(dtMs);
    this.panelMs += gameMs;
    this.tickHold(gameMs);
    // Mientras se viaja no pasa nada más: ni llega gente ni corre la paciencia.
    if (this.jump) this.tickJump(gameMs);
    else if (this.guideSpeaks) this.tickGuide(gameMs);
    else {
      this.runner?.tick(gameMs);
      this.tickBoss(gameMs);
      this.tickThud(gameMs);
      this.follow();
    }
    this.toilet.update(gameMs);
    this.draw(gameMs);
  }

  /** Estado del prototipo, para el bot y los tests en navegador. */
  snapshot() {
    const { run } = this;
    return {
      guide: { form: this.guide.form, line: this.guide.line, quarrel: this.quarrel !== undefined },
      phase: run.phase,
      timeMs: this.clock.nowMs,
      lap: run.lap,
      money: run.money,
      earned: run.earned,
      clog: run.clog,
      toilet: this.toilet.shown,
      turdFlying: this.toilet.flying,
      bocatas: run.bocatas,
      charged: run.charged,
      fragments: run.fragments,
      overtime: run.overtime,
      pressure: run.pressure,
      speed: run.speed,
      hand: [...run.hand],
      offer: [...run.offer],
      panel: this.panel !== undefined,
      over: this.over !== undefined,
      commander: this.commander?.current ?? null,
      commanderBroken: this.commander?.broken ?? 0,
      jumping: this.jump !== undefined,
      busy: this.launcher?.busy ?? false,
      ordering: this.runner?.activeCustomerId ?? null,
      customers: (run.shop?.customers ?? []).map((customer) => ({
        ...customer,
        arrived: this.queue.hasArrived(customer.id),
        height: this.heights.get(customer.id) ?? 0,
      })),
    };
  }

  private get setup(): ShopSetup {
    return this.registry.get('shop') as ShopSetup;
  }

  /** Lleva a la pantalla los cambios de fase de la partida. */
  private follow(): void {
    const { run } = this;
    if (run.shop !== this.shop) this.changeShop();
    if (run.phase !== this.phase) {
      this.phase = run.phase;
      if (run.phase === 'entryCard' || run.phase === 'prizeCard') this.openPanel();
      if (run.phase === 'over') this.game.scene.stop(MicrogameScene.KEY);
    }
    if (run.phase === 'over' && !this.over && this.toilet.settled) {
      // Primero cae el último; después se desborda, y entonces se enseña el resumen.
      this.toilet.flood();
      if (this.toilet.flooded) this.showOver();
    }
    const idle = !this.launcher?.busy && this.runner?.activeCustomerId === null;
    // Se acaba lo que se tenga entre manos y se deja ver la despedida del último esbirro.
    if (run.bossReady && idle && !this.queue.actors.some(({ leaving }) => leaving)) this.callBoss();
  }

  /** La tienda ha abierto, ha cerrado o es otra: se corta lo que hubiera y se monta la nueva. */
  private changeShop(): void {
    this.runner?.abort();
    this.runner = this.launcher = undefined;
    this.cardFx.clear();
    const { run } = this;
    this.shop = run.shop;
    // Al desbordarse, los demás salen corriendo; el último harto ya va por su cuenta.
    if (run.phase === 'over' && !this.commander) {
      const actors = this.queue.actors.filter(({ leaving }) => leaving !== 'lost');
      this.cut = { actors: actors.map((actor) => ({ ...actor })), ms: 0 };
    }
    if (!run.shop) return;
    this.cut = undefined;
    this.queue = createQueueModel();
    this.queueView.update([], 0);
    this.heights.clear();
    this.spoken.clear();
    this.raging.clear();

    const { bus, shop } = run;
    const { audio, talk, hud } = this;
    bus.on('customerArrived', ({ customer }) => {
      audio.play(MOMENTS.customerArrives);
      for (const line of Object.values(clientLines(customer))) talk.prepare(line);
    });
    bus.on('customerServed', ({ customer }) => {
      if (customer.type === 'esbirro') {
        const actor = this.queue.actors.find(({ id }) => id === customer.id);
        this.relics.gain({ x: (actor?.x ?? BOSS_MOUTH.x) + 40, y: 60 });
      }
      this.queue.leave(customer.id, 'served');
      audio.play(MOMENTS.customerHappy);
      talk.mutter(clientLines(customer).thanks);
      hud.flash(true);
      const { guide } = this;
      if (customer.product === 'bocata') guide.notice('bocataServed');
      if (customer.type === 'esbirro') guide.notice('fragment');
      if (run.charged) guide.notice('charged');
      // Si lo va a contar él, sobra el rótulo.
      if (guide.line) return;
      if (customer.product === 'bocata' && run.charged) hud.announce(es.infinite.charged);
      else if (customer.type === 'esbirro') hud.announce(es.infinite.fragment(run.fragments));
    });
    bus.on('customerFed', ({ customer }) => {
      this.queue.leave(customer.id, 'served');
      audio.play(MOMENTS.customerHappy);
    });
    bus.on('stepFailed', ({ customer }) => {
      hud.flash(false);
      this.cardFx.failed(customer.id);
    });
    bus.on('customerLost', ({ customer }) => {
      const actor = this.queue.actors.find(({ id }) => id === customer.id);
      this.queue.leave(customer.id, 'lost');
      if (run.clog > this.sent) {
        this.sent = run.clog;
        this.raging.set(customer.id, 0);
        this.toilet.send({ x: actor?.x ?? BOSS_MOUTH.x, y: 72 });
      }
      audio.play(MOMENTS.customerAngry);
      talk.mutter(clientLines(customer).leaving);
      hud.flash(false);
      this.guide.notice('customerLost');
      if (customer.type === 'esbirro') hud.notice(es.infinite.minionBack);
    });

    this.launcher = createMicrogameLauncher({
      microgames: this.setup.microgames,
      seed: `${this.round}/${run.lap}/${run.overtime ? 'prorroga' : 'servicio'}`,
      difficulty: { hardShare: run.hardShare },
      speed: 1,
      tempo: () => run.speed,
      zone: 'infinite',
      open: (launch) =>
        openMicrogame(
          this.game,
          // Cada esbirro es más difícil que el anterior, sea cual sea la dificultad de los demás.
          launch.definition.id === 'devolver' ? { ...launch, ...this.minionOrder() } : launch,
        ),
      stop: () => this.game.scene.stop(MicrogameScene.KEY),
    });
    this.runner = createOrderRunner({
      shop,
      advance: (ms) => run.advance(ms),
      resolveStep: (id, success) => run.resolveStep(id, success),
      bus,
      launcher: this.launcher,
      guardMs: SHOP_UI.startGuardMs,
    });
    if (run.overtime) hud.announce(es.infinite.overtime);
  }

  /** La lección de la sartén, solo con el primer esbirro de la partida. */
  private minionOrder(): { difficulty: 1 | 2 | 3; variant: number } {
    const { lap, minionLevel } = this.run;
    return { difficulty: minionLevel, variant: lap === 1 && minionLevel === 1 ? 0 : 1 };
  }

  // --- El guía de la primera partida ---

  /** Mientras dura la bronca o habla alguien, la partida espera. A mitad de un microjuego, se calla. */
  private get guideSpeaks(): boolean {
    if (this.quarrel) return true;
    return this.guide.line !== null && !this.launcher?.busy && !this.jump;
  }

  private tickGuide(gameMs: number): void {
    const { guide, said } = this;
    if (said && said.line === guide.line) {
      said.ms += gameMs;
      if (said.ms >= LINE.baseMs + said.text.length * LINE.letterMs) this.nextLine();
      return;
    }
    if (guide.line) return this.sayLine(guide.line);
    if (guide.wantsHug) this.openHug();
    else if (guide.form !== 'none' && this.quarrel) {
      this.quarrel.destroy();
      this.quarrel = undefined;
    }
  }

  private sayLine(line: GuideLine): void {
    const content = es.infinite.guide[line];
    const left = this.run.bocatasNeeded - this.run.bocatas;
    const text = typeof content === 'function' ? content(left) : content;
    this.said = { line, text, ms: 0 };
    const speaker = SPEAKERS[line];
    const who = speaker === 'pansin' ? 'pansin' : speaker === 'eloise' ? 'opera' : 'gas';
    const shout = text.includes('¡');
    const mood = !shout ? 'tranquilo' : speaker === 'eloise' ? 'enfadado' : 'alterado';
    this.talk.say({ who, text, mood });
  }

  private nextLine(): void {
    this.said = undefined;
    this.talk.hush();
    this.guide.next();
  }

  private openHug(): void {
    const definition = this.setup.microgames.find(({ id }) => id === 'estrujar');
    if (!definition) {
      this.guide.notice('hugged');
      return;
    }
    if (this.hugging) return;
    this.hugging = true;
    openMicrogame(this.game, {
      definition,
      product: 'abrazo',
      difficulty: 1,
      speed: 1,
      zone: 'infinite',
      seed: `${this.round}/abrazo-${this.hugTries++}`,
      // Aquí no se pierde: si se acaba el tiempo, se vuelve a abrir.
      onClosed: () => (this.hugging = false),
      onResult: ({ success }) => {
        if (!success) return;
        this.guide.notice('hugged');
        this.gas = new GasView(this, DEPTH.gas, GAS_SPOTS.birth);
      },
    });
  }

  private drawGuide(gameMs: number): void {
    const { guide, gas, quarrel, said, clock } = this;
    const speaking = said !== undefined && this.guideSpeaks;
    const speaker = speaking ? (SPEAKERS[said.line] ?? 'gas') : null;
    quarrel?.update(clock.nowMs, speaker, this.game.scene.isActive(MicrogameScene.KEY));
    if (gas) {
      if (guide.form === 'button') gas.diveInto(GAS_BUTTON);
      const target = quarrel
        ? GAS_SPOTS.quarrel
        : GAS_SPOTS[guide.form === 'puff' ? 'puff' : 'face'];
      const pose = speaker === 'gas' && said ? (POSES[said.line] ?? 'talk') : 'quiet';
      const startled = said?.line === 'halt' && said.ms < STARTLE_MS;
      gas.update(gameMs, clock.nowMs, {
        form: guide.form,
        target,
        pose,
        talking: speaker === 'gas',
        startled,
      });
      if (gas.arrived) {
        gas.destroy();
        this.gas = undefined;
        this.audio.play('coger');
      }
    }
    const fromButton = speaker === 'gas' && !this.gas && said;
    this.ventosin.update(gameMs, fromButton ? (POSES[said.line] ?? 'talk') : null);
    if (!speaking || !speaker) return this.guideBubble.hide();
    const spot = this.gas?.spot;
    const mouth =
      speaker !== 'gas'
        ? QUARREL_MOUTHS[speaker]
        : spot
          ? { x: spot.x, y: spot.y - spot.size * 0.52 }
          : VENTOSIN_MOUTH;
    this.guideBubble.show(said.text, mouth, speaker === 'gas' && !this.gas);
  }

  /** Hasta que el gas no se mete en la columna, no hay botón del pedo. */
  private get showsFart(): boolean {
    return this.guide.showsFart && !this.gas;
  }

  // --- El miniboss ---

  private callBoss(): void {
    this.cut = { actors: this.queue.actors.map((actor) => ({ ...actor })), ms: 0 };
    this.run.startBoss();
    this.changeShop();
    this.bossTries = 0;
    this.commander = new DuelistView(this, DEPTH.front);
    this.hud.announce(es.infinite.bossComes);
    this.audio.play(MOMENTS.rush);
  }

  private tickBoss(gameMs: number): void {
    const { commander } = this;
    if (!commander) return;
    commander.advance(gameMs);
    shakeView(this, { x: 0, y: commander.quake * BOSS_QUAKE });
    if (commander.current === 'ready') {
      if (this.bossResult === undefined) return;
      this.bossWaitMs -= gameMs;
      if (this.bossWaitMs > 0) return;
      const won = this.bossResult;
      this.bossResult = undefined;
      if (won) commander.go('fall');
      return;
    }
    if (!commander.done) return;
    if (commander.current === 'flee') commander.go('enter');
    else if (commander.current === 'enter') {
      commander.go('lean');
      this.audio.play('sable.enciende');
    } else if (commander.current === 'lean') commander.go('ready');
    else {
      commander.destroy();
      this.commander = undefined;
      this.run.resolveBoss(true);
    }
  }

  private playBoss(): void {
    const definition = this.setup.microgames.find(({ id }) => id === 'duelo');
    if (!definition || this.bossPlaying) return;
    const { run } = this;
    this.bossPlaying = true;
    this.setCurtain(true);
    this.audio.play(MOMENTS.takeOrder);
    openMicrogame(this.game, {
      definition,
      product: 'duelo',
      difficulty: Math.min(3, run.lap) as 1 | 2 | 3,
      speed: run.speed,
      zone: 'infiniteDuel',
      seed: `${this.round}/${run.lap}/jefe-${this.bossTries++}`,
      onClosed: () => {
        this.bossPlaying = false;
        this.audio.music(SHOP_MUSIC);
        this.setCurtain(false);
      },
      onResult: ({ success }) => {
        // Si se ha escapado con un pedo, ya no hay nadie a quien ganar.
        if (!this.commander || run.phase !== 'boss') return;
        this.bossResult = success;
        this.bossWaitMs = RETRY_MS;
        if (success) return this.commander.vanish();
        this.audio.play('portazo');
        this.hud.flash(false);
        run.resolveBoss(false);
        this.sent = run.clog;
        this.toilet.send(BOSS_MOUTH, 0);
      },
    });
  }

  /**
   * El duelo ocupa la pantalla entera, pero el pedo y el váter tienen que seguir a la vista: esta escena pasa
   * por delante y solo enseña lo que va por encima de la tienda.
   */
  private setCurtain(on: boolean): void {
    const camera = this.cameras.main;
    for (const object of this.children.list) {
      const { depth } = object as unknown as Phaser.GameObjects.Components.Depth;
      if (on && depth < DEPTH.hud) object.cameraFilter |= camera.id;
      else object.cameraFilter &= ~camera.id;
    }
    if (on) this.scene.moveAbove(MicrogameScene.KEY);
    else this.scene.moveBelow(MicrogameScene.KEY);
  }

  // --- Los fragmentos ---

  private breakFragment(): void {
    const { run } = this;
    if (!run.breakFragment()) {
      this.audio.play(MOMENTS.refuse);
      return;
    }
    this.sent = run.clog;
    this.toilet.set(this.toilet.shown);
    this.toilet.flush(run.clog);
    this.relics.strike();
    this.thudMs = THUD.ms;
    this.audio.play('portazo');
    this.audio.play(TOILET_SOUNDS.flush);
  }

  /** La cola cae al suelo de golpe, y la tienda lo nota. */
  private tickThud(gameMs: number): void {
    if (this.thudMs <= 0) return;
    this.thudMs = Math.max(0, this.thudMs - gameMs);
    const swing = Math.sin(this.thudMs / 24) * (this.thudMs / THUD.ms);
    shakeView(this, { x: 0, y: swing * THUD.height });
  }

  // --- El pedo ---

  private tickHold(gameMs: number): void {
    const { holding } = this;
    if (!holding) return;
    if (!this.canFart) {
      this.holding = undefined;
      return;
    }
    holding.ms += gameMs;
    if (holding.ms < INFINITE.holdMs) return;
    this.holding = undefined;
    this.startJump();
  }

  private get canFart(): boolean {
    const { run, jump, commander } = this;
    const serving = run.phase === 'service' || run.phase === 'boss';
    // Ya vencido, se espera a que caiga: si no, se perdería el premio.
    return (
      !jump &&
      this.showsFart &&
      run.charged &&
      serving &&
      commander?.current !== 'fall' &&
      !this.bossResult
    );
  }

  private startJump(): void {
    const actors = this.commander ? [] : this.queue.actors.map((actor) => ({ ...actor }));
    if (!this.run.fart()) return;
    this.guide.hush();
    this.said = undefined;
    this.changeShop();
    this.cut = { actors, ms: 0 };
    this.game.scene.stop(MicrogameScene.KEY);
    const { x, y, width, height } = FART_BUTTON;
    const cloud = new FartCloud(this, DEPTH.cloud, { x: x + width / 2, y: y + height / 3 });
    this.jump = { ms: 0, cloud };
    this.audio.play('intro.tripas');
    this.audio.play(MOMENTS.quake, 550);
  }

  private tickJump(gameMs: number): void {
    const jump = this.jump!;
    const before = fartFrame(jump.ms);
    jump.ms += gameMs;
    const frame = fartFrame(jump.ms);
    jump.cloud.update(frame.cover, frame.arrived);
    const camera = this.cameras.main;
    const swing = Math.sin(jump.ms / 45) * frame.shake;
    camera.setZoom(RENDER_SCALE * (1 + 0.05 * frame.shake)).setRotation(swing * 0.025);
    shakeView(this, { x: swing * 7, y: 0 });
    if (frame.arrived && !before.arrived) this.arrive();
    if (!frame.ended) return;
    jump.cloud.destroy();
    this.jump = undefined;
  }

  /** Al otro lado de la nube: se quita lo de la dimensión anterior. */
  private arrive(): void {
    this.commander?.destroy();
    this.commander = undefined;
    this.bossResult = undefined;
    this.cut = undefined;
    this.queue = createQueueModel();
    this.pressure = 0;
    this.sent = this.run.clog;
    this.toilet.set(this.sent);
    this.follow();
  }

  // --- Paneles ---

  private openPanel(): void {
    const { run } = this;
    this.closePanel();
    this.panelMs = 0;
    const entry = run.phase === 'entryCard';
    const { swapTitle, swapText, back, entryText, prizeTitle, prizeText, noThanks } = es.infinite;
    this.panel = this.incoming
      ? new CardPanel(this, DEPTH.panel, {
          title: swapTitle,
          text: swapText(es.infinite.cards[this.incoming].name),
          cards: run.hand.map((id) => ({ id })),
          skip: back,
        })
      : new CardPanel(this, DEPTH.panel, {
          title: entry ? es.infinite.dimension(run.lap) : prizeTitle,
          text: entry ? entryText : prizeText(coins(run.money)),
          cards: run.offer.map((id) => {
            const price = run.priceOf(id);
            return { id, price, blocked: price > run.money };
          }),
          // La de entrada es gratis, pero con los huecos llenos puede no interesar ninguna.
          ...((!entry || run.hand.length >= INFINITE.slots) && { skip: noThanks }),
        });
  }

  private closePanel(): void {
    this.panel?.destroy();
    this.panel = undefined;
  }

  private tapPanel(position: PointerPosition): void {
    if (this.panelMs < PANEL_GUARD_MS) return;
    const choice = this.panel!.hit(position);
    if (!choice) return;
    const { run } = this;
    if (choice === 'skip') {
      this.audio.play(MOMENTS.button);
      if (this.incoming) {
        this.incoming = undefined;
        this.openPanel();
        return;
      }
      run.skipCard();
    } else if (this.incoming) {
      run.takeCard(this.incoming, choice.card);
      this.audio.play(MOMENTS.coins);
    } else if (run.priceOf(choice.card) > run.money) {
      this.audio.play(MOMENTS.refuse);
      return;
    } else if (run.hand.length >= INFINITE.slots) {
      this.audio.play(MOMENTS.button);
      this.incoming = choice.card;
      this.openPanel();
      return;
    } else {
      run.takeCard(choice.card);
      this.audio.play(MOMENTS.coins);
    }
    this.incoming = undefined;
    this.closePanel();
  }

  private showOver(): void {
    this.audio.play(MOMENTS.dayFailed);
    this.panelMs = 0;
    const { run } = this;
    const text = (y: number, content: string, size: number, color = COLORS.text) =>
      addText(this, GAME_WIDTH / 2, y, content, {
        ...SHOUT,
        fontSize: `${size}px`,
        align: 'center',
        color,
        stroke: '#1e130f',
        strokeThickness: size / 5,
        lineSpacing: 10,
      }).setOrigin(0.5);
    const { overTitle, overQuote, overText, again } = es.infinite;
    const shade = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH * 2, GAME_HEIGHT, COLORS.outline)
      .setAlpha(0.35);
    const summary = overText({
      laps: run.lap,
      bosses: run.bossesBeaten,
      served: run.served,
      earned: coins(run.earned),
    });
    this.over = this.add
      .container(0, 0, [
        shade,
        text(100, overTitle, 66),
        text(160, overQuote, 24),
        text(300, summary, 27),
        text(450, again, 30, '#e0c060'),
      ])
      .setDepth(DEPTH.panel);
  }

  // --- Entrada ---

  private tap(position: PointerPosition): void {
    if (this.over) {
      if (this.panelMs > PANEL_GUARD_MS * 2) this.scene.restart();
      return;
    }
    if (this.guideSpeaks) {
      if (this.said && this.said.ms > LINE.guardMs) this.nextLine();
      return;
    }
    if (this.panel) return this.tapPanel(position);
    if (this.jump || this.run.phase === 'over') return;
    if (this.guide.showsFragments && isInside(position, BREAK_BUTTON)) return this.breakFragment();
    if (this.showsFart && isInside(position, FART_BUTTON)) {
      if (this.canFart) this.holding = { pointerId: position.pointerId, ms: 0 };
      else this.audio.play(MOMENTS.refuse);
      return;
    }
    if (this.commander) {
      const ready = this.commander.current === 'ready' && this.bossResult === undefined;
      if (ready && !this.bossPlaying && this.run.phase === 'boss') this.playBoss();
      return;
    }
    this.tapQueue(position);
  }

  private tapQueue(position: PointerPosition): void {
    const { shop, runner } = this;
    const customers = shop?.customers ?? [];
    const [attended] = customers;
    if (!runner || !attended) return;
    if (isInside(position, slotRect(0)) || isInside(position, BUBBLE)) {
      if (this.queue.hasArrived(attended.id) && runner.start()) this.audio.play(MOMENTS.takeOrder);
      return;
    }
    const chosen = customers.find((_, slot) => slot > 0 && isInside(position, slotRect(slot)));
    if (!chosen) return;
    if (runner.choose(chosen.id)) {
      this.audio.play(MOMENTS.chooseCustomer);
      // Colarlo es bajarlo de un tirón.
      if (this.run.pullDown(chosen.id)) this.hud.notice(es.infinite.pulled);
    } else {
      this.queue.refuse(chosen.id);
      this.audio.play(MOMENTS.refuse);
    }
  }

  // --- Dibujo ---

  private draw(gameMs: number): void {
    const { run, clock, commander } = this;
    const busy = this.launcher?.busy === true || commander !== undefined;
    this.backdrop.update(clock.nowMs, commander?.lowered ?? 0, gameMs, busy);
    this.drawQueue(gameMs);

    const [attended] = this.shop?.customers ?? [];
    const waiting = this.runner?.activeCustomerId === null;
    if (attended && !attended.held && this.queue.hasArrived(attended.id)) {
      this.bubble.show(attended.product, attended.stepIndex, waiting, clock.nowMs);
      if (waiting) this.say(`${attended.id}`, clientLines(attended).order);
      if (attended.product === 'bocata') this.guide.notice('bocataAsked');
    } else this.bubble.hide();
    for (const customer of this.shop?.customers ?? []) {
      if (customer.mood === 'angry' && !customer.held)
        this.say(`${customer.id}!`, clientLines(customer).hurry);
    }

    const { fragments, canBreak, bocatas, bocatasNeeded: needed, charged } = run;
    if (run.earned > this.earned) {
      this.hud.float(160, 100, `+${coins(run.earned - this.earned)}`, 20);
      this.audio.play(MOMENTS.coins, 300);
    }
    this.earned = run.earned;
    if (run.pressure > this.pressure) this.hud.notice(es.infinite.pressure);
    this.pressure = run.pressure;
    this.hud.update(
      {
        reputation: 0,
        earned: run.money,
        // La barra enseña lo que falta para poder comprar una carta.
        goal: INFINITE.cardPrice,
        time: es.infinite.where(run.lap),
        closed: false,
        hurry: false,
        streak: null,
        rush: false,
      },
      gameMs,
    );
    const held = this.holding ? this.holding.ms / INFINITE.holdMs : 0;
    const { showsFart } = this;
    const { showsFragments } = this.guide;
    this.column.update(
      {
        // El que aún viene por el aire no se cuenta.
        fragments: fragments - this.relics.flying,
        canBreak,
        clog: this.toilet.shown,
        bocatas,
        needed,
        charged,
        held,
        away: this.ventosin.out,
        showsFart,
        showsFragments,
      },
      clock.nowMs,
    );
    this.relics.update(gameMs);
    this.drawGuide(gameMs);

    const choosing = waiting && !this.launcher?.busy && this.shop !== null;
    this.hand.update(run.hand, choosing);
    const ready = commander?.current === 'ready' && !this.bossPlaying;
    this.hint
      .setVisible(ready && this.bossResult === undefined)
      .setY(commander ? 462 : 330)
      .setText(this.bossTries === 0 ? es.infinite.bossTap : es.infinite.bossRetry)
      .setScale(1 + 0.04 * Math.sin(clock.nowMs / 160));
  }

  /** Cada cosa se dice una vez; si justo habla otro, en cuanto calle. */
  private say(key: string, line: Parameters<Talk['mutter']>[0]): void {
    if (!this.spoken.has(key) && this.talk.mutter(line)) this.spoken.add(key);
  }

  /** La regla de la dimensión: cuanta menos paciencia, más alto flotan. */
  private drawQueue(gameMs: number): void {
    const { cut, clock, queue } = this;
    if (cut) cut.ms += gameMs;
    else {
      queue.sync(this.shop?.customers ?? []);
      queue.advance(gameMs);
    }
    const customers = new Map(this.shop?.customers.map((customer) => [customer.id, customer]));
    const actors = cut ? fleeing(cut.actors, cut.ms) : queue.actors;
    // El harto tiembla en su sitio y, en cuanto se transforma, ya solo es un zurullo.
    for (const [id, ms] of this.raging) this.raging.set(id, ms + gameMs);
    const visible = actors.filter(({ id }) => (this.raging.get(id) ?? 0) < RAGE_MS);
    const floating = visible.map((actor) => {
      const customer = customers.get(actor.id);
      const wanted = customer ? (1 - customer.patienceRatio) * FLOAT.patience : 0;
      const before = this.heights.get(actor.id) ?? 0;
      const settled = actor.leaving === 'lost' || cut !== undefined;
      const rage = this.raging.get(actor.id);
      if (rage !== undefined) {
        const swayX = Math.sin(rage / 18) * (3 + rage / 90);
        return { ...actor, swayX, rise: before, drop: -before / CLIENT_SPRITE.height };
      }
      const height = settled
        ? before
        : before + (wanted - before) * Math.min(1, gameMs / FLOAT.easeMs);
      this.heights.set(actor.id, height);
      const bob = (Math.sin(clock.nowMs / 420 + actor.id) + 1) * FLOAT.bob;
      // El que se harta no se hunde: sale volando por arriba.
      const lost = actor.leaving === 'lost';
      const rise = height + bob + (lost ? actor.drop * FLOAT.escape : 0);
      const sink = lost ? 0 : actor.drop;
      const fx = this.cardFx.pose(actor.id);
      return {
        ...actor,
        swayX: actor.swayX + fx.swayX,
        rise: rise * (1 - Math.max(0, fx.sink)),
        drop: sink + fx.sink - rise / CLIENT_SPRITE.height,
      };
    });
    const seen = floating.filter(({ id }) => !this.cardFx.hides(id));
    this.queueView.update(seen, clock.nowMs);
    this.tags.update(seen, customers, cut !== undefined);
    // Mientras habla el guía o se viaja, la partida no corre: las cartas, tampoco.
    const fxMs = this.jump || this.guideSpeaks ? 0 : gameMs;
    this.cardFx.update(fxMs, cut ? [] : floating, customers, (id) => queue.hasArrived(id));
  }
}
