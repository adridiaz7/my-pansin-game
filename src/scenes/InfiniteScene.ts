import * as Phaser from 'phaser';
import { clientLines } from '../audio/clientTalk';
import type { GameAudio } from '../audio/gameAudio';
import { MOMENTS } from '../audio/moments';
import { DUEL_MUSIC, SHOP_MUSIC } from '../audio/music';
import type { VoiceId } from '../audio/voices';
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
import { loadGasArt, loadHugArt } from '../microgames/estrujar/art';
import { ESCAPE, SCREEN } from '../microgames/estrujar/paint';
import { HOOK_WATCHING } from '../microgames/gancho/events';
import { addActionButton } from '../ui/ActionButton';
import { fleeing } from '../ui/boss/flee';
import { CLIENT_SPRITE } from '../ui/client/clientArt';
import { CLIENT_ART } from '../ui/client/clients';
import { isInside, type Rect } from '../ui/coords';
import type { Campaign } from '../ui/day/campaign';
import { Hud } from '../ui/day/Hud';
import { SHOUT } from '../ui/fonts';
import { bakeArt, loadMinion, MINION_ART } from '../ui/infinite/art';
import { loadCardArt } from '../ui/infinite/cards/cardArt';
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
import { ArrivalView, loadArrivalArt } from '../ui/infinite/ArrivalView';
import { ARRIVAL_MS, type ArrivalCue } from '../ui/infinite/arrivalTimeline';
import { ForceView } from '../ui/infinite/ForceView';
import { AWARD, COOK, createForceLauncher, type ForceLauncher } from '../ui/infinite/forceTimeline';
import { FartCloud } from '../ui/infinite/FartCloud';
import { fartFrame } from '../ui/infinite/fart';
import { SMELL, smellAt, wanderAt, type Spot } from '../ui/infinite/gasPath';
import { GasTrail } from '../ui/infinite/GasTrail';
import { GasView } from '../ui/infinite/GasView';
import { LESSONS, pretended } from '../ui/infinite/lessons';
import { Spotlight } from '../ui/infinite/Spotlight';
import { StalkView } from '../ui/infinite/StalkView';
import type { StalkCue } from '../ui/infinite/stalker';
import { GuideBubble } from '../ui/infinite/GuideBubble';
import { QuarrelView, type QuarrelCue } from '../ui/infinite/QuarrelView';
import { QueueTags } from '../ui/infinite/QueueTags';
import { SpaceBackdrop } from '../ui/infinite/SpaceBackdrop';
import { drawOrderBubble } from '../ui/infinite/orderBubbles';
import { RelicFx } from '../ui/infinite/RelicFx';
import { bakePaleFaces, loadCommonArt } from '../ui/infinite/sprites';
import { bakeToiletArt } from '../ui/infinite/toiletArt';
import { VENTOSIN_MOUTH, VentosinView } from '../ui/infinite/VentosinView';
import { RAGE_MS } from '../ui/infinite/toiletTimeline';
import { ToiletView } from '../ui/infinite/ToiletView';
import { INFINITE_LEARNED } from '../ui/infinite/learned';
import { button } from '../ui/day/panelParts';
import type { Storage } from '../platform/storage';
import type { InputManager } from '../ui/InputManager';
import { showLoadingRoll } from '../ui/LoadingRoll';
import { followSafeZone, shakeView } from '../ui/safeZone';
import { availableProducts } from '../ui/shop/availableProducts';
import { createMicrogameLauncher } from '../ui/shop/microgameLauncher';
import { OrderBubble } from '../ui/shop/OrderBubble';
import { createOrderRunner, type OrderRunner } from '../ui/shop/orderRunner';
import { BUBBLE, slotRect } from '../ui/shop/queueLayout';
import { createQueueModel, type Actor, type QueueModel } from '../ui/shop/queueModel';
import { QueueView } from '../ui/shop/QueueView';
import { addText } from '../ui/text';
import { MicrogameScene, openMicrogame } from './MicrogameScene';
import type { ShopSetup } from './ShopScene';

const DEPTH = {
  wall: 0,
  stalker: 5,
  client: 10,
  counter: 20,
  hand: 24,
  bubble: 30,
  front: 35,
  hud: 40,
  column: 44,
  /** Por encima de toda la columna, que ocupa unas cuantas capas. */
  spotlight: 47.4,
  gas: 47.6,
  guide: 48,
  /** El sello, al ganarlo: por encima de todo menos de los paneles. */
  award: 60,
  tide: 1990,
  /** A pantalla completa: tapa hasta el marcador. */
  quarrel: 1995,
  panel: 2000,
  cloud: 3000,
};
/** Sin gravedad: lo que cabecean todos, en píxeles, y lo que sale despedido el que se va. La paciencia se ve en la cara. */
const FLOAT = { bob: 2.5, escape: 170 };
const PANEL_GUARD_MS = 500;
/** Al perder: volver a empezar o irse. */
export const OVER_BUTTONS = {
  again: { x: 250, y: 424, width: 220, height: 60 },
  menu: { x: 490, y: 424, width: 220, height: 60 },
} as const;
/** Lo que se ve el resultado del miniboss antes de que caiga o de poder repetir. */
const RETRY_MS = 700;
/** Lo que se mueve la tienda, en píxeles, cuando el miniboss golpea el mostrador. */
const BOSS_QUAKE = 9;
/** Mientras acecha: respira, enciende el porro y pisa. */
const STALK_SOUNDS: Readonly<Record<StalkCue, string>> = {
  breath: 'duelo.respira',
  ember: 'intro.luz',
  step: 'duelo.paso',
};
/** La llegada del jefe: la luz, la cola que huye, el apagón y él. */
const ARRIVAL_SOUNDS: Readonly<Record<ArrivalCue, string>> = {
  light: 'intro.luz',
  run: 'intro.huida',
  blackout: 'apagon',
  breath: 'duelo.respira',
  step: 'duelo.paso',
};
/** Los de la historia: el pedo, el plof y la cisterna. */
const TOILET_SOUNDS = { transform: 'intro.pedo', plop: 'intro.plof', flush: 'intro.cisterna' };
/** El golpe de la cola al volver la gravedad. */
const THUD = { ms: 420, height: 12 };
/** Quién dice cada frase de la primera partida; las demás son del gas. */
const SPEAKERS: Partial<Record<GuideLine, 'eloise' | 'pansin' | 'hamster'>> = {
  scold: 'eloise',
  excuse: 'pansin',
  where: 'eloise',
  squeeze: 'eloise',
  misfire: 'eloise',
  tooPretty: 'pansin',
  isOpen: 'hamster',
};
const voiceOf = (line: GuideLine): VoiceId => SPEAKERS[line] ?? 'gas';
/** Por dónde anda el gas: se escapa de Pansin y, cuando ya tiene cara, se acerca a hablar. */
const GAS_SPOTS = {
  // Donde la deja la escena: así parece la misma.
  birth: { x: (ESCAPE.x * GAME_WIDTH) / SCREEN.width, y: 420, size: 60 },
  face: { x: 424, y: 372, size: 212 },
} satisfies Record<string, Spot>;
const GAS_BUTTON: Spot = {
  ...VENTOSIN_HOME,
  size: 84,
};
/** Cada frase pasa sola, o al tocar; lo que dura, según lo larga que sea. */
const LINE = { guardMs: 260, baseMs: 1500, letterMs: 52 };
const STARTLE_MS = 500;
const QUARREL_SOUNDS: Readonly<Record<QuarrelCue, string>> = {
  clonk: 'empujon',
  zas: 'plaf',
  bell: 'campanilla',
};
/** Al seguir al que va por el aire, todo va más despacio. */
const CHASE_SPEED = 0.6;
/** Desde cuántos dentro se acuerda de contar que se puede desatascar. */
const HALF_FULL = 3;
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
  /** La tienda que se está atendiendo; cada una trae su camarero. */
  private shop: Shop | null = null;
  private runner: OrderRunner | undefined;
  /** El microjuego del bocata está en algo que solo se mira: la cola espera. */
  private watching = false;
  private launcher: ForceLauncher | undefined;
  private forceView!: ForceView;
  /** Lo que lleva saliendo el sello del jefe recién vencido. */
  private awardMs: number | undefined;
  private phase: RunPhase | undefined;
  private panel: CardPanel | undefined;
  private panelMs = 0;
  /** La carta elegida con los huecos llenos, a la espera de saber cuál se deja. */
  private incoming: CardId | undefined;
  private over: Phaser.GameObjects.Container | undefined;
  private commander: ArrivalView | undefined;
  private stalk!: StalkView;
  private bossTries = 0;
  private bossPlaying = false;
  private bossResult: boolean | undefined;
  private bossWaitMs = 0;
  /** Los que había en la cola cuando se vació, mientras huyen. */
  private cut: { actors: readonly Actor[]; ms: number } | undefined;
  private jump: { ms: number; cloud: FartCloud } | undefined;
  private holding: { pointerId: number; ms: number } | undefined;
  private readonly spoken = new Set<string>();
  private earned = 0;
  private pressure = 0;
  /** Cuántas partidas van seguidas: cada una, con su semilla. */
  private round = 0;
  /** Quita la barra de carga, si ha salido. */
  private endLoading: (() => void) | undefined;
  private guide!: Guide;
  private guideBubble!: GuideBubble;
  private gas: GasView | undefined;
  private gasTrail!: GasTrail;
  private spotlight!: Spotlight;
  /** La nube ha olido el primer bocata: desde dónde va, y cuánto lleva. */
  private smelling: { from: Spot; ms: number } | undefined;
  /** El foco persigue al primero que se harta, hasta que cae en el váter. */
  private chasing = false;
  /** Se hartó a mitad de un microjuego: cae al acabarlo, para que se vea. Dónde estaba. */
  private late: number | undefined;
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
    loadGasArt(this);
    // La escena del principio solo sale en la primera partida.
    if (this.registry.get('infiniteGuide') === true) loadHugArt(this);
    loadArrivalArt(this);
    QueueTags.load(this);
    ForceView.load(this);
    loadMinion(this);
    loadCommonArt(this);
    loadCardArt(this);
    SpaceBackdrop.load(this);
    // Solo la primera vez que se entra: luego ya está todo.
    if (this.load.list.size === 0) return;
    followSafeZone(this);
    this.endLoading = showLoadingRoll(this);
  }

  create(): void {
    this.endLoading?.();
    this.endLoading = undefined;
    this.shop = null;
    this.gas = this.quarrel = this.said = this.smelling = this.late = undefined;
    this.chasing = false;
    this.hugging = false;
    this.hugTries = 0;
    this.guide = createGuide(this.registry.get('infiniteGuide') === true);
    this.runner = this.launcher = this.phase = this.panel = this.over = undefined;
    this.commander = this.cut = this.jump = this.holding = this.incoming = undefined;
    this.bossResult = this.awardMs = undefined;
    this.bossPlaying = false;
    this.thudMs = 0;
    this.raging.clear();
    this.bossTries = this.bossWaitMs = this.earned = this.pressure = 0;
    this.spoken.clear();

    followSafeZone(this);
    bakeArt(this);
    bakePaleFaces(this);
    bakeToiletArt(this);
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
    this.stalk = new StalkView(this, { behind: DEPTH.stalker, front: DEPTH.front }, (cue) =>
      this.audio.play(STALK_SOUNDS[cue]),
    );
    this.forceView = new ForceView(this, {
      table: DEPTH.hand + 2,
      column: DEPTH.column,
      award: DEPTH.award,
    });
    this.gasTrail = new GasTrail(this, DEPTH.gas);
    this.spotlight = new Spotlight(this, DEPTH.spotlight);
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
    if (this.guide.form === 'none') {
      this.quarrel = new QuarrelView(
        this,
        DEPTH.quarrel,
        (cue) => this.audio.play(QUARREL_SOUNDS[cue]),
        () => (this.said ? this.talk.mouth(voiceOf(this.said.line)) : null),
      );
    }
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
    // Hasta que el duelo no está listo, lo tapa la oscuridad.
    const onCreate = () => {
      if (this.bossPlaying) this.setCurtain(true);
    };
    microgameEvents.on(Phaser.Scenes.Events.CREATE, onCreate);
    const onWatch = (on: boolean) => (this.watching = on);
    this.watching = false;
    microgameEvents.on(HOOK_WATCHING, onWatch);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      for (const off of offs) off();
      microgameEvents.off(DUEL_FIGHT, onFight);
      microgameEvents.off(Phaser.Scenes.Events.CREATE, onCreate);
      microgameEvents.off(HOOK_WATCHING, onWatch);
      this.talk.hush();
      this.cardFx.destroy();
    });
    addActionButton(this, this.inputManager);
    this.audio.load([
      ...Object.values(TOILET_SOUNDS),
      ...Object.values(ARRIVAL_SOUNDS),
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
    this.panel?.update(gameMs);
    this.tickHold(gameMs);
    // Mientras se viaja no pasa nada más: ni llega gente ni corre la paciencia.
    if (this.jump) this.tickJump(gameMs);
    else if (this.guideSpeaks) this.tickGuide(gameMs);
    else {
      this.runner?.tick(gameMs);
      this.tickForce(gameMs);
      this.tickBoss(gameMs);
      this.tickAward(gameMs);
      this.tickThud(gameMs);
      this.follow();
    }
    this.toilet.update(this.chasing ? gameMs * CHASE_SPEED : gameMs);
    this.draw(gameMs);
  }

  /** Estado del prototipo, para el bot y los tests en navegador. */
  snapshot() {
    const { run } = this;
    return {
      guide: {
        form: this.guide.form,
        line: this.guide.line,
        quarrel: this.quarrel !== undefined,
        smelling: this.smelling !== undefined,
        chasing: this.chasing,
      },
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
      dread: run.dread,
      force: run.force,
      forcing: (this.launcher?.cookingMs ?? null) !== null,
      awarding: this.awardMs !== undefined,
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
    if (this.guide.givesCard && run.cardPending && idle) run.dealCard();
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
      // Con el siguiente, para no soltarlo todo seguido.
      else if (run.cardPending) guide.notice('cards');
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
        this.fall(customer.id, actor?.x ?? BOSS_MOUTH.x);
      }
      audio.play(MOMENTS.customerAngry);
      talk.mutter(clientLines(customer).leaving);
      hud.flash(false);
      if (customer.type === 'esbirro') hud.notice(es.infinite.minionBack);
    });

    const hands = createMicrogameLauncher({
      microgames: this.setup.microgames,
      seed: `${this.round}/${run.lap}/${run.overtime ? 'prorroga' : 'servicio'}`,
      difficulty: { hardShare: run.hardShare },
      speed: 1,
      tempo: () => run.speed,
      zone: 'infinite',
      open: (launch) =>
        openMicrogame(this.game, { ...launch, ...this.ownOrder(launch.definition.id) }),
      stop: () => this.game.scene.stop(MicrogameScene.KEY),
    });
    // Cuando le toca a la Fuerza, no se abre ningún microjuego.
    this.launcher = createForceLauncher(hands, () => run.forcedCustomer);
    this.runner = createOrderRunner({
      shop,
      advance: (ms) => {
        if (!this.watching) run.advance(ms);
      },
      resolveStep: (id, success) => run.resolveStep(id, success),
      bus,
      launcher: this.launcher,
      guardMs: SHOP_UI.startGuardMs,
    });
    if (run.overtime) hud.announce(es.infinite.overtime);
  }

  /** Actúa sola: en cuanto hay alguien a quien pueda servir, se pone. */
  private tickForce(gameMs: number): void {
    const { run, runner, shop, launcher } = this;
    launcher?.tick(gameMs);
    const [attended] = shop?.customers ?? [];
    if (!attended || !runner || runner.activeCustomerId !== null || launcher?.busy) return;
    if (run.bossReady || !run.canForce(attended.id) || !this.queue.hasArrived(attended.id)) return;
    if (!runner.start()) return;
    run.useForce(attended.id);
    this.hud.announce(es.infinite.force.acts);
    this.audio.play('sable.enciende');
    this.audio.play('sable.barrido', 300);
    for (const at of COOK.kneads) this.audio.play('masa', at);
    this.audio.play('plop', COOK.done);
  }

  /** Cada esbirro y cada bocata son más difíciles que el anterior, sea cual sea la dificultad de los demás. */
  private ownOrder(id: string): { difficulty?: 1 | 2 | 3; variant?: number } {
    const { lap, minionLevel, bocataLevel } = this.run;
    if (id === 'gancho') return { difficulty: bocataLevel };
    if (id !== 'devolver') return {};
    // La lección de la sartén, solo con el primer esbirro de la partida.
    return { difficulty: minionLevel, variant: lap === 1 && minionLevel === 1 ? 0 : 1 };
  }

  // --- El guía de la primera partida ---

  /** Mientras dura la bronca, habla alguien o se enseña algo, la partida espera. A mitad de un microjuego, se calla. */
  private get guideSpeaks(): boolean {
    if (this.quarrel || this.smelling || this.chasing) return true;
    if (this.late !== undefined && !this.launcher?.busy && !this.jump) return true;
    return this.guide.line !== null && !this.launcher?.busy && !this.jump;
  }

  private tickGuide(gameMs: number): void {
    const { guide, said } = this;
    if (this.smelling) return this.smell(gameMs);
    if (this.late !== undefined) {
      this.toilet.send({ x: this.late, y: 72 }, 0);
      this.late = undefined;
      this.chasing = true;
      return;
    }
    if (this.chasing) {
      if (!this.toilet.settled) return;
      this.chasing = false;
      guide.notice('customerLost');
    }
    // Habla de cómo ha quedado: antes tiene que vaciarse.
    if (guide.line === 'clean' && !this.toilet.settled) return;
    if (said && said.line === guide.line) {
      const waits = QuarrelView.speaksAtMs(said.line);
      if (said.ms < waits && said.ms + gameMs >= waits) this.speak(said.line, said.text);
      said.ms += gameMs;
      if (this.toilet.pretend(pretended(said.line, said.ms, this.run.clog))) {
        this.audio.play(TOILET_SOUNDS.plop);
      }
      const reading = LINE.baseMs + said.text.length * LINE.letterMs;
      if (said.ms >= Math.max(reading, QuarrelView.leastMs(said.line))) this.nextLine();
      return;
    }
    if (guide.line) return this.sayLine(guide.line);
    if (guide.wantsHug) this.openHug();
    else if (guide.form !== 'none' && this.quarrel) {
      this.quarrel.destroy();
      this.quarrel = undefined;
      // Se escapa una nubecita, y nadie le hace caso.
      this.gas = new GasView(this, DEPTH.gas, GAS_SPOTS.birth);
    }
  }

  /** Un harto va al váter. Al primero que Ventosín puede explicar se le sigue por el aire, con todo parado. */
  private fall(id: number, x: number): void {
    const { guide, launcher, run } = this;
    const lesson =
      guide.teaches('customerLost') &&
      run.phase !== 'over' &&
      !this.chasing &&
      this.late === undefined;
    if (lesson && launcher?.busy) {
      this.late = x;
      return;
    }
    this.raging.set(id, 0);
    this.toilet.send({ x, y: 72 });
    if (!lesson) return;
    this.chasing = true;
    this.hud.float(x, 60, es.infinite.fedUp, 24);
  }

  /** Huele el chorizo, ronda el bocadillo y revienta: de ahí sale Ventosín. */
  private smell(gameMs: number): void {
    const smelling = this.smelling!;
    const { float, x, y } = { float: this.hud.float.bind(this.hud), ...this.gas!.spot };
    const before = smelling.ms;
    smelling.ms += gameMs;
    const at = (ms: number) => before <= ms && smelling.ms > ms;
    if (at(0)) float(x, y - 54, es.infinite.smells.what, 40);
    for (const ms of SMELL.sniffs) {
      if (!at(ms)) continue;
      float(x + 62, y - 30, es.infinite.smells.sniff, 24);
      this.audio.play('aire');
    }
    if (smelling.ms < SMELL.ends) return;
    this.smelling = undefined;
    this.gasTrail.burst(this.gas!.spot);
    this.audio.play(TOILET_SOUNDS.transform);
    this.guide.notice('bocataAsked');
  }

  private sayLine(line: GuideLine): void {
    const text = es.infinite.guide[line];
    // El grito con el que sale no cabe en un bocadillo.
    if (line === 'halt') this.hud.announce(text);
    this.said = { line, text, ms: 0 };
    if (QuarrelView.speaksAtMs(line) === 0) this.speak(line, text);
  }

  private speak(line: GuideLine, text: string): void {
    const speaker = SPEAKERS[line];
    const who = voiceOf(line);
    const shout = text.includes('¡');
    const mood = !shout ? 'tranquilo' : speaker === 'eloise' ? 'enfadado' : 'alterado';
    this.talk.say({ who, text, mood });
  }

  private nextLine(): void {
    this.said = undefined;
    this.toilet.pretend(null);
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
      zone: 'infiniteDuel',
      // Sigue el plano anterior, sin cartel.
      introMs: 0,
      seamless: true,
      seed: `${this.round}/abrazo-${this.hugTries++}`,
      // Aquí no se pierde: si se acaba el tiempo, se vuelve a abrir.
      onClosed: () => (this.hugging = false),
      onResult: ({ success }) => {
        if (!success) return;
        this.guide.notice('hugged');
      },
    });
  }

  private drawGuide(gameMs: number): void {
    const { guide, gas, quarrel, said, clock } = this;
    const speaking = said !== undefined && this.guideSpeaks;
    const speaker = speaking ? (SPEAKERS[said.line] ?? 'gas') : null;
    const hugging = this.game.scene.isActive(MicrogameScene.KEY);
    quarrel?.update(gameMs, said?.line, said?.text ?? '', hugging);
    const lesson = said && LESSONS[said.line];
    if (gas) {
      if (guide.form === 'button') gas.diveInto(GAS_BUTTON);
      const { smelling } = this;
      const puff = guide.form === 'puff';
      const loose = smelling ? smellAt(smelling.ms, smelling.from) : wanderAt(clock.nowMs);
      gas.update(gameMs, clock.nowMs, {
        form: guide.form,
        target: puff ? loose : (lesson?.at ?? (guide.showsBocatas ? gas.spot : GAS_SPOTS.face)),
        pose: speaker === 'gas' ? (lesson?.pose ?? 'talk') : 'quiet',
        talking: speaker === 'gas',
        startled: said?.line === 'halt' && said.ms < STARTLE_MS,
        hurried: smelling !== undefined,
      });
      this.gasTrail.update(gameMs, puff ? gas.spot : null);
      if (gas.arrived) {
        gas.destroy();
        this.gas = undefined;
        this.audio.play('coger');
      }
    } else this.gasTrail.update(gameMs, null);
    const fromButton = speaker === 'gas' && !this.gas && said;
    this.ventosin.update(gameMs, fromButton ? (lesson?.pose ?? 'talk') : null);
    this.drawSpotlight(gameMs, speaking ? (lesson?.focus ?? null) : null);
    if (!speaking || !speaker || quarrel || said.line === 'halt') return this.guideBubble.hide();
    const spot = this.gas?.spot;
    const mouth = spot ? { x: spot.x, y: spot.y - spot.size * 0.52 } : VENTOSIN_MOUTH;
    this.guideBubble.show(said.text, mouth, speaker === 'gas' && !this.gas);
  }

  private drawSpotlight(gameMs: number, focus: Rect | null): void {
    const turd = this.chasing ? this.toilet.chased : null;
    const around = turd && { x: turd.x - 56, y: turd.y - 52, width: 112, height: 104 };
    this.spotlight.update(gameMs, this.clock.nowMs, around ?? focus, turd !== null);
  }

  /** Hasta que el gas no se mete en la columna, no hay botón del pedo. */
  private get showsFart(): boolean {
    return this.guide.showsFart && !this.gas;
  }

  // --- El miniboss ---

  private callBoss(): void {
    // Se quedan helados mientras parpadea la luz, y luego huyen.
    const prowling = this.stalk.stalker.body > 0;
    const ms = -ARRIVAL_MS.flicker - (prowling ? ARRIVAL_MS.hunt : 0);
    this.cut = { actors: this.queue.actors.map((actor) => ({ ...actor })), ms };
    this.run.startBoss();
    this.changeShop();
    this.bossTries = 0;
    const sound = (cue: ArrivalCue) => {
      this.audio.play(ARRIVAL_SOUNDS[cue]);
      if (cue === 'run') this.hud.announce(es.infinite.bossComes);
      else if (cue === 'blackout') this.audio.music(null);
    };
    this.commander = new ArrivalView(this, DEPTH.front, sound, prowling);
  }

  private tickBoss(gameMs: number): void {
    const { commander } = this;
    if (!commander) return;
    commander.advance(gameMs);
    shakeView(this, { x: 0, y: commander.quake * BOSS_QUAKE });
    if (commander.current === 'ready') {
      // Con el váter desbordado ya no hay duelo que repetir: vuelve la luz y se ve el desastre.
      if (this.run.phase === 'over') return commander.go('fall');
      if (this.bossResult === undefined) return this.playBoss();
      this.bossWaitMs -= gameMs;
      if (this.bossWaitMs > 0) return;
      const won = this.bossResult;
      this.bossResult = undefined;
      commander.go(won ? 'fall' : 'again');
      return;
    }
    if (!commander.done) return;
    if (commander.current === 'hunt') commander.go('flicker');
    else if (commander.current === 'flicker') commander.go('flee');
    else if (commander.current === 'flee') commander.go('shadow');
    else if (commander.current !== 'fall') commander.go('ready');
    else {
      commander.destroy();
      this.commander = undefined;
      // La primera vez se lleva su sello; después, solo el premio.
      if (this.run.phase === 'boss' && !this.run.force.owned) this.startAward();
      else this.run.resolveBoss(true);
    }
  }

  private startAward(): void {
    this.awardMs = 0;
    this.audio.play('sable.enciende', AWARD.rises);
    this.audio.play('finDiaSuperado', AWARD.shines);
  }

  private tickAward(gameMs: number): void {
    if (this.awardMs === undefined) return;
    this.awardMs += gameMs;
    if (this.awardMs < AWARD.ends) return;
    this.awardMs = undefined;
    this.audio.play('encajar');
    this.run.resolveBoss(true);
  }

  private playBoss(): void {
    const definition = this.setup.microgames.find(({ id }) => id === 'duelo');
    if (!definition || this.bossPlaying) return;
    const { run } = this;
    this.bossPlaying = true;
    openMicrogame(this.game, {
      definition,
      product: 'duelo',
      difficulty: Math.min(3, run.lap) as 1 | 2 | 3,
      speed: run.speed,
      zone: 'infiniteDuel',
      // Ya lo ha presentado la sombra.
      introMs: 0,
      seed: `${this.round}/${run.lap}/jefe-${this.bossTries++}`,
      onClosed: () => {
        this.bossPlaying = false;
        // Si queda jefe, se sigue a oscuras y sin música.
        if (run.phase !== 'boss') this.audio.music(SHOP_MUSIC);
        this.setCurtain(false);
      },
      onResult: ({ success }) => {
        // Si se ha escapado con un pedo, ya no hay nadie a quien ganar.
        if (!this.commander || run.phase !== 'boss') return;
        this.bossResult = success;
        this.bossWaitMs = RETRY_MS;
        if (success) return this.audio.music(SHOP_MUSIC);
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
    this.guide.notice('flushed');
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
      this.awardMs === undefined &&
      !this.bossResult
    );
  }

  private startJump(): void {
    const actors = this.commander ? [] : this.queue.actors.map((actor) => ({ ...actor }));
    if (!this.run.fart()) return;
    this.guide.hush();
    this.said = this.smelling = undefined;
    this.chasing = false;
    this.late = undefined;
    this.toilet.pretend(null);
    this.changeShop();
    this.cut = { actors, ms: 0 };
    this.audio.music(SHOP_MUSIC);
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
          title: !entry
            ? prizeTitle
            : run.shop
              ? es.infinite.firstCard
              : es.infinite.dimension(run.lap),
          text: entry ? entryText : prizeText(coins(run.money)),
          cards: run.offer.map((id) => {
            const price = run.priceOf(id);
            return { id, price, blocked: price > run.money };
          }),
          onTurn: () => this.audio.play('coger'),
          // La de entrada es gratis, pero con los huecos llenos puede no interesar ninguna.
          ...((!entry || run.hand.length >= INFINITE.slots) && { skip: noThanks }),
        });
  }

  private closePanel(): void {
    this.panel?.destroy();
    this.panel = undefined;
  }

  private tapPanel(position: PointerPosition): void {
    if (this.panelMs < PANEL_GUARD_MS || !this.panel!.dealt) return;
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
    // Con su primera carta acaba el tutorial.
    this.learned();
    this.incoming = undefined;
    this.closePanel();
  }

  /** Ya no se le explica más: ni en la próxima partida, ni la próxima vez que abra el juego. */
  private learned(): void {
    const { registry } = this;
    if (registry.get('infiniteGuide') !== true) return;
    registry.set('infiniteGuide', false);
    registry.set('infiniteStart', { ...registry.get('infiniteStart'), lateCard: false });
    // Las direcciones de prueba no cuentan.
    if (registry.get('infinite') === true) return;
    (registry.get('preferences') as Storage).set(INFINITE_LEARNED, '1');
  }

  /** Entra en el menú ya puesto, sin repetir la caída del título. */
  private toMenu(): void {
    this.registry.set('menuWanted', false);
    this.audio.music(null);
    this.scene.start('menu');
  }

  private showOver(): void {
    this.learned();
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
    const { overTitle, overQuote, overText, again, toMenu } = es.infinite;
    const shade = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH * 2, GAME_HEIGHT, COLORS.outline)
      .setAlpha(0.35);
    const summary = overText({
      laps: run.lap,
      bosses: run.bossesBeaten,
      served: run.served,
      earned: coins(run.earned),
    });
    const retry = button(this, OVER_BUTTONS.again, again);
    const leave = button(this, OVER_BUTTONS.menu, toMenu, false);
    this.over = this.add
      .container(0, 0, [
        shade,
        text(100, overTitle, 66),
        text(160, overQuote, 24),
        text(300, summary, 27),
        retry.back,
        retry.text,
        leave.back,
        leave.text,
      ])
      .setDepth(DEPTH.panel);
  }

  // --- Entrada ---

  private tap(position: PointerPosition): void {
    if (this.over) {
      if (this.panelMs <= PANEL_GUARD_MS * 2) return;
      const { again, menu } = OVER_BUTTONS;
      if (!isInside(position, again) && !isInside(position, menu)) return;
      this.audio.play(MOMENTS.button);
      if (isInside(position, menu)) this.toMenu();
      else this.scene.restart();
      return;
    }
    if (this.guideSpeaks) {
      if (!this.said || this.said.ms <= LINE.guardMs) return;
      // Es justo lo que le está pidiendo.
      const spends = this.said.line === 'useIt' && isInside(position, BREAK_BUTTON);
      this.nextLine();
      if (spends) this.breakFragment();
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
    // Con el jefe al caer ya no se empieza otro pedido: si no, encadenándolos deprisa no llegaría nunca.
    if (this.commander || this.run.bossReady) return;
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
    } else {
      this.queue.refuse(chosen.id);
      this.audio.play(MOMENTS.refuse);
    }
  }

  // --- Dibujo ---

  private draw(gameMs: number): void {
    const { run, clock, commander } = this;
    const busy = this.launcher?.busy === true || commander !== undefined;
    this.backdrop.update(clock.nowMs, 0, gameMs, busy);
    this.drawStalk(gameMs);
    this.drawForce(gameMs);
    this.drawQueue(gameMs);

    const [attended] = this.shop?.customers ?? [];
    const waiting = this.runner?.activeCustomerId === null;
    if (attended && !attended.held && this.queue.hasArrived(attended.id)) {
      this.bubble.show(attended.product, attended.stepIndex, waiting, clock.nowMs);
      if (waiting) this.say(`${attended.id}`, clientLines(attended).order);
      if (attended.product === 'bocata') this.noticeBocata();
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
    const { showsBocatas, showsFragments } = this.guide;
    // Que se puede gastar uno, la primera vez que hace falta.
    if (run.clog >= HALF_FULL && canBreak && this.toilet.settled) this.guide.notice('clogged');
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
        showsBocatas,
        showsFart,
        showsFragments,
        scared: this.stalk.stalker.scary,
      },
      clock.nowMs,
    );
    this.relics.update(gameMs);
    this.drawGuide(gameMs);

    const choosing = waiting && !this.launcher?.busy && this.shop !== null;
    this.hand.update(run.hand, choosing && (this.guide.showsCards || run.hand.length > 0));
  }

  /** La nube se entera del primer bocata; sin nube, no hay nada que explicar. */
  private noticeBocata(): void {
    const { gas, guide, guideSpeaks, jump } = this;
    if (guide.form !== 'puff' || !gas || guideSpeaks || jump || this.launcher?.busy) return;
    this.smelling = { from: { ...gas.spot }, ms: 0 };
  }

  private drawForce(gameMs: number): void {
    const { run, launcher, shop } = this;
    const ms = launcher?.cookingMs ?? null;
    const customer = shop?.customers.find(({ id }) => id === run.forcedCustomer);
    this.forceView.update(gameMs, {
      ...run.force,
      awardMs: this.awardMs ?? null,
      cooking: ms !== null && customer ? { ms, product: customer.product } : null,
    });
  }

  private drawStalk(gameMs: number): void {
    const { run, commander, stalk } = this;
    const before = stalk.stalker.hush;
    const hunting = commander?.current === 'hunt';
    stalk.update(gameMs, { stalked: run.stalked, dread: run.dread, hunting });
    // La música se aparta mientras dura el aviso.
    const { hush } = stalk.stalker;
    if (hush !== before) this.audio.swell(1 - 0.8 * hush);
  }

  /** Cada cosa se dice una vez; si justo habla otro, en cuanto calle. */
  private say(key: string, line: Parameters<Talk['mutter']>[0]): void {
    if (!this.spoken.has(key) && this.talk.mutter(line)) this.spoken.add(key);
  }

  /** Todos flotan igual: la altura no dice nada, la paciencia se ve en el color de la cara. */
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
    for (const [id, ms] of this.raging)
      this.raging.set(id, ms + gameMs * (this.chasing ? CHASE_SPEED : 1));
    const visible = actors.filter(({ id }) => (this.raging.get(id) ?? 0) < RAGE_MS);
    const floating = visible.map((actor) => {
      const rage = this.raging.get(actor.id);
      if (rage !== undefined) {
        const swayX = Math.sin(rage / 18) * (3 + rage / 90);
        return { ...actor, swayX, rise: 0, drop: 0 };
      }
      const bob = (Math.sin(clock.nowMs / 420 + actor.id) + 1) * FLOAT.bob;
      // El que se harta no se hunde: sale volando por arriba.
      const lost = actor.leaving === 'lost';
      const rise = bob + (lost ? actor.drop * FLOAT.escape : 0);
      const sink = lost ? 0 : actor.drop;
      const fx = this.cardFx.pose(actor.id);
      const near = this.stalk.stalker.nearness(actor.x);
      return {
        ...actor,
        // Tiembla quien lo tiene detrás.
        swayX: actor.swayX + fx.swayX + Math.sin(clock.nowMs / 19 + actor.id) * 1.4 * near,
        rise: rise * (1 - Math.max(0, fx.sink)),
        drop: sink + fx.sink - rise / CLIENT_SPRITE.height,
      };
    });
    const seen = floating.filter(({ id }) => !this.cardFx.hides(id));
    this.queueView.update(seen, clock.nowMs);
    this.tags.update(
      seen,
      customers,
      cut !== undefined,
      (x) => this.stalk.stalker.fogAt(x),
      gameMs,
    );
    // Mientras habla el guía o se viaja, la partida no corre: las cartas, tampoco.
    const fxMs = this.jump || this.guideSpeaks ? 0 : gameMs;
    this.cardFx.update(fxMs, cut ? [] : floating, customers, (id) => queue.hasArrived(id));
  }
}
