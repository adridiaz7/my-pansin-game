import * as Phaser from 'phaser';
import type { GameAudio } from '../audio/gameAudio';
import { connectShopSounds, MOMENTS } from '../audio/moments';
import { BOSS_MUSIC, SHOP_MUSIC } from '../audio/music';
import { BOSS_GAMES } from '../bossgames/registry';
import type { BossGame, BossGameDefinition } from '../bossgames/types';
import { clientLines } from '../audio/clientTalk';
import { speechSound } from '../audio/speech';
import { createTalk, pansinLine, type Talk } from '../audio/talk';
import {
  BOSS,
  BOSS_UI,
  COLORS,
  COUNTER_TOP,
  DAY,
  type DayPlan,
  BLACKOUT,
  MAX_GAME_WIDTH,
  PAPER,
  QUAKE,
  DAY_UI,
  GAME_HEIGHT,
  GAME_WIDTH,
  RENDER_SCALE,
  SHOP_UI,
  STORY,
  UNLOCK_DAY,
} from '../config';
import { createBoss, type BossEvents, type BossFight } from '../core/boss';
import { type BossId, bossForDay } from '../core/bosses';
import { clientsOn, debutsOn, type ClientTypeId } from '../core/clients';
import type { Clock } from '../core/clock';
import { createDay, type Day, type DayEvents } from '../core/day';
import type { PointerPosition } from '../core/input';
import { createAgenda, type DayEvent, type DayEventKind } from '../core/dayEvents';
import { createEventBus, type EventBus } from '../core/events';
import { createIncidents, INCIDENT_IDS } from '../core/incidents';
import { createTempo } from '../core/tempo';
import { newestOn, unlockedOn } from '../core/unlocks';
import { saveReport } from '../dev/saveReport';
import { createRng } from '../core/rng';
import { endingFor, ransomPrice } from '../core/ransom';
import type { ProductId } from '../core/recipes';
import { createShop, type Shop, type ShopEvents } from '../core/shop';
import { es } from '../i18n/es';
import { money } from '../i18n/money';
import type { Difficulty, MicrogameDefinition } from '../microgames/types';
import { addActionButton } from '../ui/ActionButton';
import { createBossRunner, type BossRunner } from '../ui/boss/bossRunner';
import { BossStage } from '../ui/boss/BossStage';
import { BossView } from '../ui/boss/BossView';
import {
  createBossIntro,
  readingMs,
  outroCloseAt,
  outroFrame,
  outroSounds,
  type BossIntro,
  type IntroStage,
} from '../ui/boss/cinematic';
import { groupByDepth } from '../ui/boss/groupByDepth';
import { leaveFrame, raiseFrame, revealFrame, riseFrame } from '../ui/boss/transitions';
import { CinematicView } from '../ui/boss/CinematicView';
import { fleeing } from '../ui/boss/flee';
import { MissingView } from '../ui/boss/MissingView';
import { OPENINGS } from '../ui/boss/openings';
import { ShutterView } from '../ui/boss/ShutterView';
import type { ClientArt } from '../ui/client/clientArt';
import { CLIENT_ART } from '../ui/client/clients';
import { isInside } from '../ui/coords';
import {
  canChooseCustomer,
  dayPlan,
  daySeed,
  isWeekOver,
  nextDay,
  repeatDay,
  restartCampaign,
  type Campaign,
} from '../ui/day/campaign';
import type { GameSave } from '../ui/save/gameSave';
import { createDayFlow, type DayFlow } from '../ui/day/dayFlow';
import { createDayLog, type DayLog } from '../ui/day/dayLog';
import { remainingText, verdict } from '../ui/day/dayText';
import { Hud } from '../ui/day/Hud';
import { showPansinPanel } from '../ui/day/IntroPanel';
import { RESTART_BUTTON, RESTART_CONFIRM } from '../ui/day/panelLayout';
import type { InputManager } from '../ui/InputManager';
import { followSafeZone, shakeView } from '../ui/safeZone';
import { availableProducts } from '../ui/shop/availableProducts';
import { isTimeToTeach } from '../ui/shop/choiceLesson';
import { ChoiceLessonView } from '../ui/shop/ChoiceLessonView';
import { PaperView } from '../ui/shop/PaperView';
import { quakeOffset } from '../ui/shop/quake';
import { blackoutLevel, lightSpot, type Lights } from '../ui/shop/blackout';
import { Darkness, DARK_TOP } from '../ui/shop/Darkness';
import { createMicrogameLauncher, type StepDifficulty } from '../ui/shop/microgameLauncher';
import type { StepLauncher } from '../ui/shop/orderRunner';
import { OrderBubble } from '../ui/shop/OrderBubble';
import { createOrderRunner, type OrderRunner } from '../ui/shop/orderRunner';
import { BUBBLE, slotRect } from '../ui/shop/queueLayout';
import { createQueueModel, type Actor, type QueueModel } from '../ui/shop/queueModel';
import { QueueView } from '../ui/shop/QueueView';
import { createGuidedOrder } from '../ui/story/guidedOrder';
import { endingSteps } from '../ui/story/ending';
import { SKIP_BUTTON } from '../ui/story/storyLayout';
import { SHOP_COUNTER_TEXTURE, STORY_STEPS } from '../ui/story/storySteps';
import { SHOUT } from '../ui/fonts';
import { addText } from '../ui/text';
import { LATER_READY } from './laterReady';
import { MicrogameScene, openMicrogame } from './MicrogameScene';
import type { ResultsData } from './ResultsScene';
import { StoryScene, type GuidedStep, type StoryData } from './StoryScene';

/** Texturas de la pared y del mostrador (GUIA-ARTE §3.3). */
export const SHOP_WALL = 'shop-wall';
export const SHOP_COUNTER = SHOP_COUNTER_TEXTURE;

/** Con qué se monta la tienda; lo prepara `main.ts`. */
export interface ShopSetup {
  durationMs?: number;
  goal?: number;
  /** `?dificultad=`: en lugar de la del día. */
  difficulty?: Difficulty;
  speed: number;
  /** false: se abre la tienda sin que Pansin presente el día. */
  intro: boolean;
  /** Microjuegos que puede lanzar la tienda: pasos de las recetas e imprevistos. */
  microgames: readonly MicrogameDefinition[];
  /** `?imprevistos=`: ninguno, o uno en cada pedido. */
  incidents?: 'none' | 'all';
  /** `?jefe=`: ninguno, o directo a él sin abrir la tienda. */
  boss?: 'none' | 'now' | 'orders';
  /** `?jefe=bohemio`: cuál. */
  bossId?: BossId;
  /** `?punta=`: ninguna, o desde que se abre. */
  rush?: false | 'now';
  /** `?apagon=`: ninguno, o todo el día. */
  blackouts?: false | 'now';
  /** `?suceso=`: uno, nada más abrir. */
  event?: 'quake' | 'paper' | 'dwarfs';
  /** `?microgame=`: la tienda no lanza pedidos, para no pisar al que se está probando. */
  freePlay: boolean;
  /** `?client=`: todos los clientes son de este tipo. */
  clientType?: ClientTypeId;
  /** `?client=`: dibujo que sustituye al de ese tipo. */
  art?: ClientArt;
}

/** De atrás hacia delante: el mostrador tapa a los clientes; la presentación del día, a todo. */
const DEPTH = {
  wall: 0,
  client: 10,
  counter: 20,
  dark: 25,
  bubble: 30,
  boss: 32,
  hud: 40,
  lesson: 50,
  panel: 2000,
  /** La persiana tapa hasta al jefe que se despide. */
  shutter: 2001,
};
/** En estos tramos de su entrada aún se ve la tienda. */
const SHOP_STILL_SEEN: readonly IntroStage[] = ['closed', 'missing', 'freeze', 'flee', 'drop'];
const INK_LINE = 2;
/** Cómo se anuncia cada suceso. */
const ANNOUNCE: Record<DayEventKind, string> = {
  rush: `${es.boss.bell}\n${es.day.rush}`,
  blackout: es.day.blackout,
  quake: es.day.quake,
  paper: es.day.paper,
  dwarfs: es.day.dwarfs,
};
/** Lo que grita Pansin con cada uno, sin las onomatopeyas del cartel. */
const PANSIN_SHOUTS: Partial<Record<DayEventKind, string>> = {
  blackout: es.day.blackout,
  quake: es.day.quake.split('\n').at(-1)!,
  paper: es.day.paper,
  dwarfs: es.day.dwarfs,
};
/** Con `?suceso=`, cuándo empieza. */
const DEV_EVENT_MS = 4_000;
const DEV_EVENT_LENGTH = { quake: QUAKE.totalMs, paper: PAPER.totalMs, dwarfs: 1 };

/** La tienda: cola arriba y mostrador abajo (ESPECIFICACIONES §3.2). */
export class ShopScene extends Phaser.Scene {
  private clock!: Clock;
  private audio!: GameAudio;
  /** Quién habla en la tienda: los clientes y Pansin. */
  private talk!: Talk;
  /** El último cliente que ha pedido, para que lo diga una vez. */
  private orderedId: number | null = null;
  /** Los que ya se han quejado de la espera. */
  private readonly hurried = new Set<number>();
  private missing: MissingView | undefined;
  private readonly pansinMouth = () => this.talk.mouth('pansin');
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
  private darkness!: Darkness;
  private gloom!: Phaser.GameObjects.Rectangle;
  private lighting!: Lights;
  /** Lo que hace que se fue la luz, o que volvió. */
  private sinceLightsMs = Infinity;
  private paperView: PaperView | undefined;
  /** Lo que hace que le sonaron las tripas a Pansin. */
  private sinceQuakeMs = Infinity;
  private closePanel: (() => void) | undefined;
  private boss: BossFight | undefined;
  /** El juego propio del jefe; sin él, encadena pedidos con `bossRunner`. */
  bossGame: BossGame | undefined;
  private bossRunner: BossRunner | undefined;
  private bossView: BossView | undefined;
  private bossStage: BossStage | undefined;
  private bossIntro: BossIntro | undefined;
  private cinematic: CinematicView | undefined;
  private shutter: ShutterView | undefined;
  /** Pansin ya ha dicho que falta alguien. */
  private missed = false;
  /** Suena la música de la tienda. */
  private shopMusic = false;
  /** Los clientes tal y como estaban al cortarse el servicio, para verlos huir. */
  private cut: { actors: readonly Actor[]; nowMs: number } | undefined;
  /** Ya se ve su mundo en vez de la tienda. */
  private inBossWorld = false;
  /** Sacudida de la persiana en este fotograma; `null` si no está en juego. */
  private shutterShake: number | null = null;
  /** Lo que lleva la despedida del jefe. */
  private outroMs = 0;
  /** La frase que está diciendo el jefe, si habla. */
  private bossLine: 'enter' | 'won' | 'lost' | undefined;
  private resultsShown = false;
  /** El microjuego que ha cortado el jefe, mientras se va. */
  private leaving:
    { ms: number; camera: Phaser.Cameras.Scene2D.Camera; scrollY: number } | undefined;
  /** Los dibujos del juego del jefe, para hacerlos entrar juntos. */
  private bossDrawings: Phaser.GameObjects.Container[] = [];
  /** La persiana que sube al empezar el día siguiente al jefe. */
  private raising: { view: ShutterView; ms: number } | undefined;
  /** Lo que lleva apareciendo la evaluación. */
  private revealMs = 0;
  /** La historia está en pantalla: aún no hay día. */
  private inStory = false;
  /** El corte que se está haciendo es el del jefe. */
  private dismissing = false;
  /** Tiempo que llevan todos servidos en el pedido guiado; `null` mientras queda alguien. */
  private servedMs: number | null = null;
  /** Pansin está explicando la cola elegible: el día espera a que se elija a alguien. */
  private lesson: ChoiceLessonView | undefined;
  private lessonGuardMs = 0;
  /** El final espera a que se descarguen sus dibujos. */
  private endingWaits = false;
  private loadingText: Phaser.GameObjects.Text | undefined;
  /** Tras la historia, cuánto se ignoran los toques sobre la presentación del día. */
  private panelGuardMs = 0;
  /** En el final, si se está preguntando antes de borrar la partida. */
  private confirmingRestart = false;

  constructor() {
    super('shop');
  }

  create(): void {
    // La escena se reinicia en cada día: nada del anterior puede quedar.
    this.shop = this.runner = this.day = this.flow = undefined;
    this.launcher = this.log = this.hud = this.closePanel = undefined;
    this.boss = this.bossGame = this.bossRunner = this.bossView = undefined;
    this.bossIntro = this.bossStage = this.cinematic = undefined;
    this.shutter = this.cut = this.missing = undefined;
    this.lesson = undefined;
    this.loadingText = undefined;
    this.endingWaits = false;
    this.orderedId = null;
    this.missed = this.shopMusic = false;
    this.hurried.clear();
    this.leaving = this.raising = undefined;
    this.bossDrawings = [];
    this.revealMs = 0;
    this.inBossWorld = false;
    this.shutterShake = null;
    this.outroMs = 0;
    this.bossLine = undefined;
    this.resultsShown = false;
    this.inStory = false;
    this.servedMs = null;
    this.panelGuardMs = 0;
    this.confirmingRestart = false;
    this.sinceLightsMs = this.sinceQuakeMs = Infinity;
    this.paperView = undefined;

    followSafeZone(this);
    this.drawBackground();
    this.clock = this.registry.get('clock') as Clock;
    this.audio = this.registry.get('audio') as GameAudio;
    this.talk = createTalk(this.audio, () => this.clock.nowMs);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.audio.hurry(false);
      this.quietBoss();
      this.talk.hush();
    });
    const input = this.registry.get('input') as InputManager;
    const { clientType, art } = this.setup;
    this.campaign = this.registry.get('campaign') as Campaign;

    this.queue = createQueueModel();
    const arts = art && clientType ? { ...CLIENT_ART, [clientType]: art } : CLIENT_ART;
    this.queueView = new QueueView(this, arts, DEPTH.client);
    this.bubble = new OrderBubble(this, DEPTH.bubble);
    this.lighting = this.registry.get('lights') as Lights;
    this.darkness = new Darkness(this, DEPTH.dark);
    this.gloom = this.add
      .rectangle(GAME_WIDTH / 2, DARK_TOP / 2, MAX_GAME_WIDTH, DARK_TOP, COLORS.outline)
      .setDepth(DEPTH.dark);

    // Tras la calma de la historia se llega desde el negro. Antes de que la presentación lo consuma.
    if (this.registry.get('fromStory') === true) this.fadeFromBlack();
    if (isWeekOver(this.campaign)) this.openEnding();
    else if (this.registry.get('storyPending')) this.openStory();
    else this.openDay();

    if (!this.setup.freePlay) {
      const off = input.on('pointerDown', (position) => this.tap(position));
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, off);
    }
    for (const event of ['pointerDown', 'pointerMove'] as const) {
      const off = input.on(event, ({ x, y }) => {
        this.lighting.pointer = { x, y };
        this.lighting.touch = input.isTouch;
      });
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, off);
    }
    this.lighting.touch = input.isTouch;
    this.raiseShutter();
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
    if (flow?.phase === 'service') this.teachChoice(gameMs);
    if (flow?.phase === 'service' && !this.lesson) {
      if (runner!.activeCustomerId === null) {
        this.log!.idle(gameMs, this.shop!.customers.length > 0);
      }
      runner!.tick(gameMs);
    }
    flow?.advance(gameMs, this.launcher!.busy);
    this.tickBoss(gameMs);
    if (this.inStory) this.tickGuided(gameMs);
    if (this.endingWaits) this.openEnding();
    this.panelGuardMs = Math.max(0, this.panelGuardMs - gameMs);
    this.drawQueue(gameMs);

    const attended = this.shop?.customers[0];
    const serving = flow?.phase === 'service' || (this.inStory && this.servedMs === null);
    if (serving && attended && this.queue.hasArrived(attended.id)) {
      const waiting = runner!.activeCustomerId === null;
      const beating = waiting && !this.awaitingPaper;
      this.bubble.show(attended.product, attended.stepIndex, beating, this.clock.nowMs);
      // Si justo habla otro, lo dice en cuanto calle.
      if (
        waiting &&
        this.orderedId !== attended.id &&
        this.talk.mutter(clientLines(attended).order)
      ) {
        this.orderedId = attended.id;
      }
    } else {
      this.bubble.hide();
    }

    if (serving && !this.lesson) this.complain();

    if (day) {
      const { reputation, earned, goal, streak, elapsedMs, durationMs } = day;
      const { boss } = this;
      // Con el jefe, el reloj y el aviso son los suyos, y la racha no cuenta. Hasta que se ve su mundo,
      // el marcador sigue siendo el de la tienda recién cerrada.
      const fighting = this.inBossWorld ? boss : undefined;
      const leftMs = fighting ? fighting.leftMs : durationMs - elapsedMs;
      this.hud!.update(
        {
          reputation,
          earned,
          goal,
          time: remainingText(0, Math.max(0, leftMs)),
          closed: day.phase !== 'open' && !fighting,
          hurry: leftMs <= (fighting ? BOSS_UI.hurryMs : DAY_UI.hurryMs),
          streak: fighting ? null : streak,
          rush: day.isActive('rush'),
        },
        gameMs,
      );
    }
    this.drawDarkness(gameMs);
    this.drawPaper(gameMs);
    this.drawQuake(gameMs);
    // La tienda, como en el pedo sísmico, solo se mueve de lado.
    if (this.shutterShake !== null) shakeView(this, { x: this.shutterShake, y: 0 });
    this.playShopMusic();
    this.audio.hurry(this.inHurry);
    if (flow?.phase === 'results' && !this.resultsShown) this.showResults();
    this.tickTransitions(gameMs);
  }

  /** El día que se puede elegir, la primera vez que hay a quién: se para todo hasta que se cuela a uno. */
  private teachChoice(gameMs: number): void {
    if (this.lesson) {
      this.lessonGuardMs = Math.max(0, this.lessonGuardMs - gameMs);
      this.lesson.update(this.clock.nowMs);
      return;
    }
    const { day, runner, launcher, setup } = this;
    // Sin la presentación (`?intro=0`) tampoco hay explicación. Y al repetir el día ya se sabe.
    const taughtTo = this.registry.get('choiceTaught') as string | undefined;
    if (!setup.intro || taughtTo === this.campaign.seed) return;
    const [attended, ...others] = this.shop!.customers;
    const settled = others.filter(({ id }) => this.queue.hasArrived(id));
    const ready = attended !== undefined && this.queue.hasArrived(attended.id);
    const moment = {
      day: this.campaign.day,
      // Si aún viene otro andando, se le espera: la luz abarca a toda la cola.
      waiting: ready && settled.length === others.length ? others.length : 0,
      serving: runner!.activeCustomerId !== null || launcher!.busy,
      busyEvent: day!.paperLeft > 0 || day!.isActive('blackout') || day!.isActive('quake'),
    };
    if (!isTimeToTeach(moment)) return;
    this.registry.set('choiceTaught', this.campaign.seed);
    this.lessonGuardMs = DAY_UI.pressGuardMs;
    this.lesson = new ChoiceLessonView(this, DEPTH.lesson, moment.waiting, this.pansinMouth);
    this.talk.say(pansinLine(es.day.chooseLesson));
  }

  /** Con el reloj avisando, la música aprieta: en la tienda hasta que se vacía y, con el jefe, al final. */
  private get inHurry(): boolean {
    const { day, flow, boss } = this;
    if (flow?.phase === 'boss') return boss !== undefined && boss.leftMs <= BOSS_UI.hurryMs;
    return flow?.phase === 'service' && day!.durationMs - day!.elapsedMs <= DAY_UI.hurryMs;
  }

  /** De la presentación del día al último cliente. Si después hay jefe, él trae la suya. */
  private playShopMusic(): void {
    const playing = this.flow?.phase === 'intro' || this.flow?.phase === 'service';
    if (playing === this.shopMusic) return;
    this.shopMusic = playing;
    this.audio.music(playing ? SHOP_MUSIC : null);
  }

  /** El que se harta de esperar lo dice, una sola vez. */
  private complain(): void {
    for (const customer of this.shop?.customers ?? []) {
      if (customer.mood !== 'angry' || this.hurried.has(customer.id)) continue;
      if (this.talk.mutter(clientLines(customer).hurry)) this.hurried.add(customer.id);
    }
  }

  /** Las voces de la cola: se preparan al llegar cada uno y se oyen al irse. */
  private connectVoices(bus: EventBus<ShopEvents & DayEvents>): void {
    const { talk } = this;
    bus.on('customerArrived', ({ customer }) => {
      for (const line of Object.values(clientLines(customer))) talk.prepare(line);
    });
    bus.on('customerServed', ({ customer }) => talk.mutter(clientLines(customer).thanks));
    bus.on('customerLost', ({ customer }) => talk.mutter(clientLines(customer).leaving));
  }

  /** Lo que grita Pansin durante el día. */
  private connectPansin(bus: EventBus<ShopEvents & DayEvents>): void {
    const { talk } = this;
    const { robbedVoice, dwarfsAway, clue, paperMissed, streakBroken } = es.day;
    for (const text of [...Object.values(PANSIN_SHOUTS), paperMissed, streakBroken]) {
      talk.prepare(pansinLine(text));
    }
    bus.on('eventStarted', ({ kind }) => {
      const text = PANSIN_SHOUTS[kind];
      if (text) talk.say(pansinLine(text));
    });
    bus.on('paperEnded', ({ delivered }) => {
      if (!delivered) talk.say(pansinLine(paperMissed));
    });
    bus.on('dwarfsLeft', ({ clue: found, stolen }) => {
      talk.say(pansinLine(found ? clue : stolen > 0 ? robbedVoice : dwarfsAway));
    });
    bus.on('streakChanged', ({ from, to }) => {
      if (to < from) talk.mutter(pansinLine(streakBroken));
    });
  }

  /** Lo que se mueve de una pantalla a otra sin formar parte del guion del jefe. */
  private tickTransitions(gameMs: number): void {
    const { leaving, raising } = this;
    if (leaving) {
      leaving.ms += gameMs;
      const frame = leaveFrame(leaving.ms);
      if (frame) {
        leaving.camera.setAlpha(frame.alpha);
        leaving.camera.scrollY = leaving.scrollY - frame.offsetY;
      } else {
        this.leaving = undefined;
        this.game.scene.stop(MicrogameScene.KEY);
      }
    }
    if (raising) {
      raising.ms += gameMs;
      const frame = raiseFrame(raising.ms);
      raising.view.show(frame);
      if (!frame) {
        raising.view.destroy();
        this.raising = undefined;
      }
    }
    // La escena de la evaluación arranca en el fotograma siguiente al que la pide.
    if (this.resultsShown && this.scene.isActive('results')) {
      this.revealMs += gameMs;
      const { alpha, zoom } = revealFrame(this.revealMs);
      this.scene
        .get('results')
        .cameras.main.setAlpha(alpha)
        .setZoom(RENDER_SCALE * zoom);
    }
  }

  /** En vez de quitarlo de golpe, se para y se le deja caer: ya no atiende a nadie. */
  private dismissMicrogame(): void {
    const { scene: manager } = this.game;
    if (this.leaving) return;
    if (!manager.isActive(MicrogameScene.KEY)) return void manager.stop(MicrogameScene.KEY);
    const microgame = manager.getScene(MicrogameScene.KEY) as MicrogameScene;
    microgame.scopedInput.close();
    manager.pause(MicrogameScene.KEY);
    const camera = microgame.cameras.main;
    this.leaving = { ms: 0, camera, scrollY: camera.scrollY };
  }

  /** Si se viene de un día con jefe, la tienda aparece al subir la persiana que quedó abajo. */
  private raiseShutter(): void {
    const id = this.registry.get('shutterDown') as BossId | undefined;
    if (!id) return;
    this.registry.set('shutterDown', undefined);
    this.raising = { view: new ShutterView(this, DEPTH.shutter, OPENINGS[id]), ms: 0 };
  }

  /** La mesa y el juego del jefe, a medio subir (`progress` de 0 a 1). */
  private riseBoss(progress: number): void {
    const { offsetY, alpha } = riseFrame(progress);
    this.bossStage!.rise(offsetY, alpha);
    this.bossView!.rise(offsetY, alpha);
    for (const drawing of this.bossDrawings) drawing.setY(offsetY).setAlpha(alpha);
  }

  /** La cola; cortado el servicio, los que quedaban se quedan quietos un momento y salen corriendo. */
  private drawQueue(gameMs: number): void {
    const { cut, bossIntro } = this;
    if (cut) {
      const ms = bossIntro?.frame.fleeMs ?? 0;
      this.queueView.update(fleeing(cut.actors, ms), ms > 0 ? this.clock.nowMs : cut.nowMs);
      return;
    }
    this.queue.sync(this.shop?.customers ?? []);
    this.queue.advance(gameMs);
    this.queueView.update(this.queue.actors, this.clock.nowMs);
  }

  /** Con un pedido a medias no se ven: se lanzan entre uno y otro. */
  private drawPaper(gameMs: number): void {
    const { day, paperView } = this;
    if (!day || !paperView) return;
    paperView.update({ visible: this.awaitingPaper, leftMs: day.paperMs }, gameMs);
  }

  /** Pansin espera sus rollos y no hay ningún pedido en marcha: ahora toca lanzarlos. */
  private get awaitingPaper(): boolean {
    const { day, flow, launcher, runner } = this;
    if (!day || flow!.phase !== 'service' || day.paperLeft === 0) return false;
    return !launcher!.busy && runner!.activeCustomerId === null;
  }

  /** Tiemblan a la vez la tienda y el microjuego, que está encima. Los toques no se mueven. */
  private drawQuake(gameMs: number): void {
    if (this.sinceQuakeMs > QUAKE.totalMs) return;
    this.sinceQuakeMs += gameMs;
    const ended = this.flow?.phase !== 'service';
    const offset = quakeOffset(ended ? Infinity : this.sinceQuakeMs);
    // La tienda solo se mueve de lado: su dibujo sobra por los lados, pero no por abajo.
    shakeView(this, { x: offset.x, y: 0 });
    // Pasado el servicio, el que haya es del jefe, que puede tener la vista encogida: no se toca.
    if (!ended && this.game.scene.isActive(MicrogameScene.KEY)) {
      shakeView(this.game.scene.getScene(MicrogameScene.KEY)!, offset);
    }
  }

  /** Tapa el mostrador; encima de él, el microjuego se tapa a sí mismo con la misma luz. */
  private drawDarkness(gameMs: number): void {
    const { lighting: lights, darkness } = this;
    this.sinceLightsMs += gameMs;
    lights.level = blackoutLevel(this.day?.isActive('blackout') ?? false, this.sinceLightsMs);
    this.gloom.setAlpha(lights.level * BLACKOUT.queueAlpha);
    const rect = MicrogameScene.darkRect(false);
    if (this.game.scene.isActive(MicrogameScene.KEY)) {
      const microgame = this.game.scene.getScene(MicrogameScene.KEY) as MicrogameScene;
      if (!microgame.usesActionButton) return darkness.hide();
      // Solo la columna del botón, que se queda encima y encendido.
      const covered = MicrogameScene.darkRect(true).width;
      rect.x += covered;
      rect.width -= covered;
    }
    const alpha = lights.level * (lights.touch ? BLACKOUT.alpha.touch : BLACKOUT.alpha.mouse);
    darkness.cover(rect, lightSpot(lights), alpha);
  }

  /** Estado de la tienda y del día, para el bot y los tests en navegador. */
  snapshot() {
    const { day } = this;
    return {
      phase: this.flow?.phase ?? (this.inStory ? 'story' : 'weekOver'),
      day: this.campaign.day,
      pot: this.campaign.pot,
      startReputation: this.campaign.reputation,
      reputation: day?.reputation,
      earned: day?.earned,
      streak: day?.streak ?? null,
      rush: day?.isActive('rush') ?? false,
      dark: day?.isActive('blackout') ?? false,
      shaking: day?.isActive('quake') ?? false,
      paperLeft: day?.paperLeft ?? 0,
      goal: day?.goal,
      difficulty: this.plan.difficulty,
      summary: day?.summary ?? null,
      hud: this.hud?.texts,
      boss: this.boss
        ? {
            pieces: this.boss.pieces,
            leftMs: this.boss.leftMs,
            result: this.boss.result,
            intro: this.bossIntro!.frame.stage,
            /** Cuánta pantalla tapa la persiana, de 0 a 1. */
            shutter: this.shutter!.covering,
            phase: this.bossGame?.fight.phase,
          }
        : null,
      /** Lo que se mueve entre pantallas, para las pruebas. */
      transition: {
        /** Cuánto se aparta la cámara de la tienda de su sitio: con el jefe jugando, nada. */
        camera: {
          zoom: this.cameras.main.zoom / RENDER_SCALE,
          x: this.cameras.main.scrollX + this.cameras.main.width / 2 - GAME_WIDTH / 2,
          y: this.cameras.main.scrollY + this.cameras.main.height / 2 - GAME_HEIGHT / 2,
        },
        world: this.bossStage?.placement ?? null,
        drawings: this.bossDrawings.map(({ y, alpha }) => ({ y, alpha })),
        leaving: this.leaving !== undefined,
        raising: this.raising?.view.covering ?? null,
      },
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
      teaching: this.lesson !== undefined,
      visible: this.queue.actors.length,
    };
  }

  private get setup(): ShopSetup {
    return this.registry.get('shop') as ShopSetup;
  }

  private fadeFromBlack(): void {
    const { red, green, blue } = Phaser.Display.Color.ValueToColor(COLORS.outline);
    this.cameras.main.fadeIn(STORY.calm.fadeMs, red, green, blue);
  }

  /** La historia va en su escena; la tienda solo pone el pedido guiado cuando se lo piden. */
  private openStory(): void {
    this.inStory = true;
    // `storySteps`: una escena suelta. `introSteps`: la historia sin lo que ya enseñó el menú.
    const steps = (this.registry.get('storySteps') ??
      this.registry.get('introSteps')) as StoryData['steps'];
    const data: StoryData = {
      ...(steps && { steps }),
      onGuidedOrder: (step) => this.openGuidedOrder(step),
      isWaitingForTap: () => this.bubble.visible && this.runner?.activeCustomerId === null,
      onFinished: (skipped) => this.closeStory(skipped),
    };
    this.scene.launch(StoryScene.KEY, data);
  }

  private openGuidedOrder({ id, client, product }: GuidedStep): void {
    const { microgames } = this.setup;
    // Sin el microjuego que lo resuelve no hay pedido que guiar: la historia sigue.
    if (!availableProducts(microgames).some((id) => id === product)) {
      this.servedMs = STORY.servedPauseMs;
      return;
    }
    const seed = `${this.campaign.seed}/historia/${id}`;
    const bus = createEventBus<ShopEvents & DayEvents>();
    connectShopSounds(bus, this.audio);
    this.connectVoices(bus);
    const shop = createShop({
      bus,
      rng: createRng(seed),
      canChooseCustomer: false,
      clientTypes: [client],
      products: [product],
    });
    const launcher = createMicrogameLauncher({
      microgames,
      seed,
      difficulty: 1,
      speed: 1,
      open: (launch) => openMicrogame(this.game, launch),
      stop: () => this.game.scene.stop(MicrogameScene.KEY),
    });
    const guided = createGuidedOrder(shop, bus);
    const runner = createOrderRunner({ ...guided, bus, launcher, guardMs: SHOP_UI.startGuardMs });
    Object.assign(this, { shop, launcher, runner });
    bus.on('customerServed', ({ customer }) => {
      this.servedMs = 0;
      this.queue.leave(customer.id, 'served');
    });
  }

  /** El pedido guiado no es un día: solo se mueve el camarero y, ya servido, se avisa a la historia. */
  private tickGuided(gameMs: number): void {
    this.runner?.tick(gameMs);
    if (this.servedMs === null || this.launcher?.busy) return;
    this.servedMs += gameMs;
    if (this.servedMs < STORY.servedPauseMs) return;
    this.servedMs = null;
    this.shop = this.runner = this.launcher = undefined;
    (this.scene.get(StoryScene.KEY) as StoryScene).finishGuidedOrder();
  }

  private closeStory(skipped: boolean): void {
    this.runner?.abort();
    // La escena suelta (`?anoche=1`) vuelve a empezar.
    if (this.registry.get('storySteps')) {
      this.scene.stop(StoryScene.KEY);
      this.scene.restart();
      return;
    }
    this.registry.set('storyPending', false);
    // Solo quien ha visto la huida de Pansin se ahorra volver a verlo en la presentación.
    this.registry.set('fromStory', !skipped);
    this.registry.set('panelGuard', true);
    this.scene.stop(StoryScene.KEY);
    this.scene.restart();
  }

  /** Los valores del día, salvo los que fije la dirección de la página. */
  private get plan(): DayPlan & { difficulty: StepDifficulty } {
    const plan = dayPlan(this.campaign.day);
    const { goal = plan.goal, difficulty = { hardShare: plan.hardShare } } = this.setup;
    return { ...plan, goal, difficulty };
  }

  /** Lo que se puede pedir hoy: lo que se sabe preparar y ya está desbloqueado. */
  private productsToday(): ProductId[] {
    const products = availableProducts(this.setup.microgames);
    return unlockedOn(this.campaign.day, products, UNLOCK_DAY.products);
  }

  /** Monta la jornada: la tienda del core, el día que la gobierna y quien lanza los microjuegos. */
  private openDay(): void {
    const { microgames, freePlay, clientType, intro, speed } = this.setup;
    const { goal, difficulty } = this.plan;
    const straightToBoss = this.setup.boss === 'now' || this.setup.boss === 'orders';
    // Cerrar antes de que llegue el primer cliente deja la tienda vacía, y al vaciarse viene el jefe.
    const durationMs = straightToBoss ? 1 : (this.setup.durationMs ?? DAY.durationMs);
    const products = this.productsToday();
    // Sin ningún producto completo no hay nada que pedir: la tienda se queda vacía.
    if (products.length === 0) return;

    const { day: number, pot, reputation } = this.campaign;
    const seed = daySeed(this.campaign);
    const bus = createEventBus<ShopEvents & DayEvents>();
    const { incidents } = this.setup;
    const existing = INCIDENT_IDS.filter((id) =>
      microgames.some((microgame) => microgame.kind === 'incident' && microgame.id === id),
    );
    // Con `?imprevistos=todos` salen también los de otros días: es para probarlos.
    const playable =
      incidents === 'all' ? existing : unlockedOn(number, existing, UNLOCK_DAY.incidents);
    const tempo = createTempo({ bus, ...this.plan.tempo });
    const shop = createShop({
      bus,
      isHot: () => tempo.hot,
      rng: createRng(seed),
      canChooseCustomer: canChooseCustomer(number),
      products,
      incidents: createIncidents({
        rng: createRng(`${seed}/imprevistos`),
        ids: incidents === 'none' ? [] : playable,
        fresh: newestOn(number, playable, UNLOCK_DAY.incidents),
        everyOrder: incidents === 'all',
      }),
      // `?client=` se salta los días: es para mirar cualquier personaje.
      clientTypes: clientType ? [clientType] : clientsOn(number),
      debuts: clientType ? [] : debutsOn(number),
    });
    // Antes que las vistas: cuando ellas reciban un aviso, el dinero y la reputación ya estarán al día.
    // Todos los días acaban con un jefe (GDD §6.3).
    const boss = !freePlay && this.setup.boss !== 'none';
    // Las voces se calculan por orden: la que abre el día va la primera.
    this.talk.prepare(pansinLine(es.day.openings[number - 1]!));
    if (boss) this.prepareBossVoice();
    if (boss && number === 1) this.talk.prepare(pansinLine(es.boss.missing));
    const { plan } = this;
    const { rush = plan.rush, blackouts = plan.blackouts, event } = this.setup;
    // Con `?suceso=` solo sale ese: así se prueba sin que otro lo pise.
    const agenda: DayEvent[] = straightToBoss
      ? []
      : event
        ? [{ kind: event, fromMs: DEV_EVENT_MS, toMs: DEV_EVENT_MS + DEV_EVENT_LENGTH[event] }]
        : createAgenda({
            ...plan,
            durationMs,
            rng: createRng(`${seed}/sucesos`),
            rush: rush ?? false,
            blackouts: blackouts || 0,
          });
    const day = createDay({
      bus,
      shop,
      pot,
      reputation,
      durationMs,
      goal,
      boss,
      events: agenda,
    });
    const log = createDayLog({
      day: number,
      seed,
      durationMs,
      goal,
      difficulty:
        typeof difficulty === 'number'
          ? `${difficulty}`
          : `1, con ${Math.round(difficulty.hardShare * 100)} % en 2`,
      speed,
      events: agenda,
    });
    const launcher = createMicrogameLauncher({
      microgames,
      seed,
      difficulty,
      speed,
      tempo: () => tempo.speed,
      isRush: () => day.isActive('rush'),
      open: (launch) => openMicrogame(this.game, launch),
      stop: () => {
        if (this.dismissing) this.dismissMicrogame();
        else this.game.scene.stop(MicrogameScene.KEY);
      },
      report: ({ attempt, success, playedMs, durationMs: available, difficulty: level, speed }) =>
        log.step(day.elapsedMs, {
          customerId: attempt.customerId,
          step: attempt.step,
          product: attempt.product,
          success,
          playedMs,
          durationMs: available,
          difficulty: level,
          speed,
          dark: day.isActive('blackout'),
          shaking: day.isActive('quake'),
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
    const flow = createDayFlow({
      intro: intro && !freePlay,
      pressGuardMs: DAY_UI.pressGuardMs,
      bossOutroMs: Object.values(BOSS_UI.outro).reduce((sum, ms) => sum + ms, 0),
    });
    const hud = new Hud(this, DEPTH.hud);
    const paperView = new PaperView(this, DEPTH.bubble, PAPER.rolls);
    Object.assign(this, { shop, day, log, launcher, runner, flow, hud, paperView });
    connectShopSounds(bus, this.audio);
    this.connectPansin(bus);
    this.connectVoices(bus);

    bus.on('customerArrived', ({ customer }) => log.arrived(day.elapsedMs, customer));
    bus.on('customerServed', ({ customer }) => {
      log.left(day.elapsedMs, customer.id, 'served', customer.patienceRatio);
      this.queue.leave(customer.id, 'served');
    });
    bus.on('customerLost', ({ customer, reason }) => {
      log.left(day.elapsedMs, customer.id, reason, customer.patienceRatio);
      this.queue.leave(customer.id, 'lost');
    });
    bus.on('moneyEarned', ({ total, speedTip, perfectTip, incidentTip }) => {
      // Donde estaba el bocadillo: encima del cliente taparía su cara contenta.
      const x = BUBBLE.x + BUBBLE.width / 2;
      hud.float(x, 58, `+${money(total)}`, 26);
      const tip = speedTip + perfectTip + incidentTip;
      if (tip > 0) hud.float(x, 82, es.day.tip(tip), 13);
    });
    bus.on('reputationChanged', ({ from, to }) => hud.flash(to > from));
    bus.on('goalReached', () => hud.notice(es.day.goalReached));
    bus.on('eventStarted', ({ kind }) => {
      hud.announce(ANNOUNCE[kind]);
      if (kind === 'blackout') this.sinceLightsMs = 0;
      if (kind === 'quake') this.sinceQuakeMs = 0;
      if (kind === 'paper') paperView.reset();
    });
    bus.on('eventEnded', ({ kind }) => {
      if (kind === 'blackout') this.sinceLightsMs = 0;
    });
    bus.on('paperEnded', ({ delivered }) =>
      hud.notice(delivered ? es.day.paperDelivered : es.day.paperMissed),
    );
    bus.on('dwarfsLeft', ({ clue, stolen }) => {
      if (clue) hud.announce(es.day.clue);
      else hud.announce(stolen > 0 ? es.day.robbed(stolen) : es.day.dwarfsAway);
    });
    bus.on('streakChanged', ({ from, to }) => hud.streakChanged(from, to));
    bus.on('bossArrived', () => {
      // Los que quedaban ya no cuentan: se guarda dónde estaban, para verlos huir, y se corta lo que hubiera a medias.
      this.cut = {
        actors: this.queue.actors.map((actor) => ({ ...actor })),
        nowMs: this.clock.nowMs,
      };
      // Solo aquí se deja caer: en los demás cortes, se quita como siempre.
      this.dismissing = true;
      runner.abort();
      this.dismissing = false;
      flow.bossArrives();
    });
    bus.on('dayEnded', ({ cancelledAttemptId }) => {
      // Con `?microgame=` se está probando uno suelto: no se le pone la evaluación encima.
      if (freePlay) return;
      // Si había un paso a medias, se corta; si no, se deja ver su resultado.
      if (cancelledAttemptId !== null) runner.abort();
      flow.end();
    });

    // Los dos avisos de la historia valen solo para la primera presentación que la sigue.
    const fromStory = this.registry.get('fromStory') === true;
    if (this.registry.get('panelGuard') === true) this.panelGuardMs = STORY.tapGuardMs;
    this.registry.set('fromStory', false);
    this.registry.set('panelGuard', false);
    if (flow.phase === 'intro') {
      // Pansin acaba de salir corriendo: ni aparece ni hace falta que diga dónde está.
      const speech = fromStory ? undefined : es.day.openings[number - 1]!;
      if (speech) this.talk.say(pansinLine(speech));
      const { facts } = es.day;
      this.closePanel = showPansinPanel(this, DEPTH.panel, {
        title: es.day.title(number),
        facts: [
          { value: money(goal), label: facts.goal, coin: true },
          { value: remainingText(0, durationMs), label: facts.time },
        ],
        // El primer día el bote está vacío: el rescate ya lo ha contado la historia.
        ...(number > 1 && { ransom: { pot, price: ransomPrice(this.campaign.clue) } }),
        ...(speech && { speech }),
        action: 'open',
        mouth: this.pansinMouth,
      });
      if (!fromStory) this.audio.play(MOMENTS.pansinComesOut);
    }
  }

  /** Cae la persiana, el jefe la abre, se presenta, se pelea, se despide y vuelve a caer. */
  private tickBoss(gameMs: number): void {
    const flow = this.flow!;
    // El que se está yendo no estorba: se monta ya y cae mientras los clientes siguen quietos.
    const free = !this.launcher?.busy || this.leaving !== undefined;
    if (flow?.phase === 'bossIntro' && !this.boss && free && this.hasEverything()) this.openBoss();
    if (!this.boss) return;
    const { boss, bossGame, bossIntro, bossView, cinematic, shutter } = this;
    if (flow.phase === 'bossIntro') {
      for (const sound of bossIntro!.advance(gameMs)) this.audio.play(sound);
      const frame = bossIntro!.frame;
      if (bossIntro!.done) flow.fight();
      cinematic!.showIntro(frame, this.clock.nowMs);
      shutter!.show(frame.curtain);
      this.shutterShake = frame.shake;
      this.missing?.show(frame.missing);
      if (frame.stage === 'missing' && !this.missed) {
        this.missed = true;
        this.talk.say(pansinLine(es.boss.missing));
      }
      // Se apartó antes de que acabara la frase: que la termine.
      if (frame.talking) this.bossSays('enter');
      bossView!.setSeated(frame.seated);
      bossGame?.setVisible(frame.seated);
      if (!SHOP_STILL_SEEN.includes(frame.stage)) this.enterBossWorld();
      if (frame.music) this.audio.music(BOSS_MUSIC[this.bossId]);
      this.bossStage!.zoom(frame.zoom);
      this.riseBoss(frame.rise);
    }
    if (flow.phase === 'boss') {
      cinematic!.hide();
      shutter!.show(null);
      // Antes de que corra su reloj, todo en su sitio exacto.
      this.bossStage!.zoom(1);
      this.riseBoss(1);
      this.shutterShake = 0;
      this.bossSays(undefined);
      this.bossRunner?.tick(gameMs);
    }
    bossGame?.tick(gameMs, flow.phase === 'boss');
    const over = flow.phase === 'results';
    if (over || (flow.phase === 'wrapUp' && !this.launcher!.busy)) {
      const before = this.outroMs;
      // En la evaluación la persiana ya está abajo, aunque el último fotograma haya quedado corto.
      this.outroMs = over
        ? Math.max(before, outroCloseAt() + BOSS_UI.outro.closeMs)
        : before + gameMs;
      for (const sound of outroSounds(before, this.outroMs)) this.audio.play(sound);
      const frame = outroFrame(this.outroMs);
      if (frame.enter > 0) bossView!.leave();
      const { completed } = boss.result!;
      cinematic!.showOutro(frame, completed, this.clock.nowMs);
      shutter!.show(frame.curtain);
      this.shutterShake = frame.shake;
      if (frame.talking && !over) this.bossSays(completed ? 'won' : 'lost');
    }
    bossView!.update(boss.pieces, gameMs);
  }

  /** Quién viene hoy, según el sorteo de la partida (GDD §6.3) o el que pida la dirección de prueba. */
  private get bossId(): BossId {
    return this.setup.bossId ?? bossForDay(this.campaign.seed, this.campaign.day);
  }

  private openBoss(): void {
    const bus = createEventBus<BossEvents>();
    const id = this.bossId;
    const ownGame = this.setup.boss === 'orders' ? undefined : BOSS_GAMES[id];
    this.bossStage = new BossStage(this, DEPTH.boss, { id, niche: !ownGame });
    if (ownGame) {
      const before = new Set(this.children.list);
      this.openBossGame(ownGame, bus);
      const drawings = this.children.list.filter((object) => !before.has(object));
      this.bossDrawings = groupByDepth(this, drawings);
    } else this.openBossOrders(bus);
    const bossView = new BossView(this, DEPTH.boss + 1, { id, statue: !ownGame });
    this.bossView = bossView;
    const { cast } = es.boss;
    const rules = ownGame?.rules ?? cast[id].rules;
    this.cinematic = new CinematicView(this, DEPTH.panel, id, rules);
    this.shutter = new ShutterView(this, DEPTH.shutter, OPENINGS[id]);
    // Solo se le echa en falta al primero: después ya se sabe quién viene.
    const first = this.campaign.day === 1 && this.setup.intro;
    if (first) this.missing = new MissingView(this, DEPTH.lesson, this.pansinMouth);
    const enterVoice = speechSound(id, cast[id].enter, 'tranquilo');
    this.bossIntro = createBossIntro(
      OPENINGS[id],
      DAY_UI.pressGuardMs,
      readingMs(cast[id].enter, enterVoice.totalS * 1000),
      first,
    );

    bus.on('pieceEaten', () => bossView.quirk());
    bus.on('bossEnded', ({ completed, coins, pieces, total }) => {
      const { x, y } = (this.bossGame ?? bossView).paymentAt;
      if (coins > 0) {
        this.hud!.float(x, y, `+${money(coins)}`, 30);
        this.audio.play(MOMENTS.coins);
      }
      this.day!.finishBoss({ coins, pieces, total });
      this.hud!.notice(completed ? cast[id].completed : es.boss.timeUp);
    });
  }

  /** Las frases largas tardan segundos en calcularse: se empieza al abrir el día, en otro hilo. */
  private prepareBossVoice(): void {
    const id = this.bossId;
    for (const line of ['enter', 'won', 'lost'] as const) {
      const mood = line === 'lost' ? 'enfadado' : 'tranquilo';
      const { sound } = speechSound(id, es.boss.cast[id][line], mood);
      this.audio.prepareSpeech(`${id}/${line}`, sound);
    }
  }

  private openBossGame(definition: BossGameDefinition, bus: EventBus<BossEvents>): void {
    const game = definition.create({
      scene: this,
      depth: DEPTH.boss + 1,
      input: this.registry.get('input') as InputManager,
      bus,
      rng: createRng(`${daySeed(this.campaign)}/jefe`),
      speed: this.setup.speed,
      playSound: (name) => {
        // Como en los microjuegos: así las pruebas cazan los que estén mal escritos.
        if (definition.sounds.includes(name)) this.audio.play(name, 0, 'action');
        else console.error(`El juego de ${this.bossId} no declara el sonido "${name}"`);
      },
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => game.destroy());
    this.bossGame = game;
    this.boss = game.fight;
  }

  /** Un pedido tras otro: para los jefes que aún no tienen juego propio. */
  private openBossOrders(bus: EventBus<BossEvents>): void {
    const { microgames, speed } = this.setup;
    const { difficulty } = this.plan;
    const seed = `${daySeed(this.campaign)}/jefe`;
    const products = this.productsToday();
    const boss = createBoss({ bus, rng: createRng(seed), products });
    const launcher = createMicrogameLauncher({
      microgames,
      seed,
      difficulty,
      speed,
      zone: 'boss',
      open: (launch) => openMicrogame(this.game, launch),
      stop: () => this.dismissMicrogame(),
      report: ({ attempt, success, playedMs, durationMs, difficulty: level, speed }) =>
        this.log!.step(this.day!.elapsedMs + BOSS.durationMs - boss.leftMs, {
          customerId: attempt.customerId,
          step: attempt.step,
          product: attempt.product,
          success,
          playedMs,
          durationMs,
          difficulty: level,
          speed,
        }),
    });
    this.boss = boss;
    this.launcher = launcher;
    this.bossRunner = createBossRunner({ boss, launcher });
  }

  private enterBossWorld(): void {
    if (this.inBossWorld) return;
    this.inBossWorld = true;
    this.bossStage!.show();
    this.hud!.hideReputation();
  }

  /** Se llama en cada fotograma: solo habla o se calla cuando cambia la frase. */
  private bossSays(line: typeof this.bossLine): void {
    if (line === this.bossLine) return;
    this.bossLine = line;
    if (line) this.audio.say(`${this.bossId}/${line}`);
    else this.audio.hush();
  }

  private quietBoss(): void {
    this.bossSays(undefined);
    this.audio.music(null);
  }

  /** Si los jefes y los finales ya se han descargado (`LaterScene`). Mientras no, lo dice en pantalla. */
  private hasEverything(): boolean {
    const ready = this.registry.get(LATER_READY) === true;
    if (!ready) {
      this.loadingText ??= addText(this, GAME_WIDTH / 2, GAME_HEIGHT / 2, es.loading, {
        ...SHOUT,
        fontSize: '40px',
        color: COLORS.text,
        stroke: '#1e130f',
        strokeThickness: 9,
      })
        .setOrigin(0.5)
        .setDepth(DEPTH.panel);
    } else {
      this.loadingText?.destroy();
      this.loadingText = undefined;
    }
    return ready;
  }

  /** El final, por el mismo camino que la historia; al acabar o saltarlo, el resumen de la semana. */
  private openEnding(): void {
    this.inStory = true;
    if (!this.hasEverything()) {
      this.endingWaits = true;
      return;
    }
    this.endingWaits = false;
    const { pot, clue } = this.campaign;
    const data: StoryData = {
      steps: endingSteps(endingFor(pot, clue), pot, ransomPrice(clue)),
      onGuidedOrder: () => {},
      isWaitingForTap: () => false,
      onFinished: () => {
        this.inStory = false;
        this.audio.cut();
        this.scene.stop(StoryScene.KEY);
        this.showWeekOver();
        // El toque que cierra la viñeta no empieza otra semana.
        this.panelGuardMs = DAY_UI.pressGuardMs;
      },
    };
    this.scene.launch(StoryScene.KEY, data);
  }

  /** El final o, con `confirming`, la pregunta antes de borrarlo. */
  private showWeekOver(confirming = false): void {
    const { pot, clue } = this.campaign;
    const { title, text } = es.day.endings[endingFor(pot, clue)];
    if (!confirming) this.talk.say(pansinLine(text));
    this.closePanel = showPansinPanel(this, DEPTH.panel, {
      title,
      facts: [],
      ransom: { pot, price: ransomPrice(clue) },
      speech: confirming ? es.save.confirm : text,
      action: confirming ? 'confirm' : 'restart',
      mouth: this.pansinMouth,
    });
  }

  private showResults(): void {
    this.resultsShown = true;
    const { day, log, flow, campaign } = this;
    const summary = day!.summary!;
    this.quietBoss();
    const save = this.registry.get('save') as GameSave;
    save.dayEnded(campaign, summary);
    // Lo que se elija manda sobre lo guardado al cerrar: repetir lo devuelve a este día.
    const goOn = (next: Campaign, kept = next) => {
      save.store(kept);
      this.startDay(next);
    };
    const data: ResultsData = {
      day: campaign.day,
      summary,
      clue: campaign.clue || summary.clue,
      bossName: es.boss.cast[this.bossId].summary,
      mouth: this.pansinMouth,
      ...(import.meta.env.DEV && { report: log!.text(summary) }),
      canPress: () => flow!.canPress,
      onRepeat: () => goOn(repeatDay(campaign), campaign),
      onNext: () => goOn(nextDay(campaign, summary)),
    };
    if (data.report) {
      console.log(data.report);
      saveReport(data.report);
    }
    this.scene.launch('results', data);
    this.talk.say(pansinLine(verdict(summary)));
  }

  private askRestart(confirming: boolean): void {
    this.audio.play(MOMENTS.button);
    this.closePanel?.();
    this.confirmingRestart = confirming;
    this.showWeekOver(confirming);
    // Que un doble toque no conteste a la pregunta.
    this.panelGuardMs = DAY_UI.pressGuardMs;
  }

  private startDay(campaign: Campaign): void {
    this.registry.set('campaign', campaign);
    if (this.boss) this.registry.set('shutterDown', this.bossId);
    this.scene.stop('results');
    this.scene.restart();
  }

  /** Tocar al atendido (o su bocadillo) empieza el pedido; tocar a otro lo pasa delante. */
  private tap(position: PointerPosition): void {
    if (this.inStory) {
      // En el pedido guiado solo vale empezar el pedido; lo demás es de la historia.
      const attended = this.shop?.customers[0];
      if (!attended || isInside(position, SKIP_BUTTON) || !this.queue.hasArrived(attended.id))
        return;
      const touched = isInside(position, slotRect(0)) || isInside(position, BUBBLE);
      if (touched && this.runner!.start()) this.audio.play(MOMENTS.takeOrder);
      return;
    }
    if (isWeekOver(this.campaign)) {
      if (this.panelGuardMs > 0) return;
      if (!this.confirmingRestart) {
        if (isInside(position, RESTART_BUTTON)) this.askRestart(true);
      } else if (isInside(position, RESTART_CONFIRM.cancel)) {
        this.askRestart(false);
      } else if (isInside(position, RESTART_CONFIRM.erase)) {
        this.audio.play(MOMENTS.button);
        (this.registry.get('save') as GameSave).erase();
        // Como una partida nueva: «Anoche» y la historia, que se pueden saltar.
        const from = STORY_STEPS.findIndex(({ id }) => id === 'anoche');
        this.registry.set('introSteps', STORY_STEPS.slice(from));
        this.registry.set('storyPending', true);
        this.startDay(restartCampaign(this.campaign));
      }
      return;
    }
    if (this.flow?.phase === 'intro') {
      if (this.panelGuardMs > 0) return;
      this.audio.play(MOMENTS.button);
      this.flow.open();
      this.closePanel?.();
      this.closePanel = undefined;
      return;
    }
    if (this.flow?.phase === 'bossIntro') {
      // El guion sabe cuándo un toque es machaque y no cuenta.
      this.bossIntro?.skip();
      return;
    }
    if (this.flow?.phase === 'wrapUp') {
      const { lookMs, enterMs, closeMs } = BOSS_UI.outro;
      const closeAt = outroCloseAt();
      // Un toque corta la despedida, pero la persiana cae igual.
      if (this.outroMs > lookMs + enterMs + DAY_UI.pressGuardMs && this.outroMs < closeAt) {
        this.outroMs = closeAt;
        this.flow.skipOutro(closeMs);
      }
      return;
    }
    if (this.flow?.phase !== 'service') return;
    const { day, paperView } = this;
    if (this.awaitingPaper) {
      // Hasta que tenga sus rollos no se atiende a nadie: si no, el encargo se podría saltar.
      if (paperView!.throwAt(position)) {
        day!.throwPaper();
        this.audio.play(MOMENTS.throwPaper);
      }
      return;
    }
    const customers = this.shop!.customers;
    const attended = customers[0];
    if (!attended) return;
    if (isInside(position, slotRect(0)) || isInside(position, BUBBLE)) {
      // Mientras lo explica, solo vale colar a otro.
      if (this.lesson) return;
      if (this.queue.hasArrived(attended.id) && this.runner!.start()) {
        this.audio.play(MOMENTS.takeOrder);
      }
      return;
    }
    if (this.lesson && this.lessonGuardMs > 0) return;
    const chosen = customers.find((_, slot) => slot > 0 && isInside(position, slotRect(slot)));
    if (!chosen) return;
    if (this.runner!.choose(chosen.id)) {
      this.audio.play(MOMENTS.chooseCustomer);
      this.lesson?.destroy();
      this.lesson = undefined;
    } else {
      this.queue.refuse(chosen.id);
      this.audio.play(MOMENTS.refuse);
    }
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
