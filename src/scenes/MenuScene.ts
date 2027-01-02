/**
 * La entrada del juego: «Toca», «Anoche» la primera vez, el título que cae sobre la fachada y el menú
 * (GDD §2.3). Por dónde va lo decide `menuFlow`; aquí se pinta, suena y se hace lo que pide.
 */
import * as Phaser from 'phaser';
import type { GameAudio } from '../audio/gameAudio';
import { MOMENTS } from '../audio/moments';
import { MENU_MUSIC } from '../audio/music';
import { RECORDED_NAMES } from '../audio/recorded';
import { ANOCHE, COLORS, GAME_HEIGHT, GAME_WIDTH, MAX_GAME_WIDTH, MENU } from '../config';
import { STORY_FINISHED_DAY } from '../core/save';
import type { Clock } from '../core/clock';
import type { PointerPosition } from '../core/input';
import type { Storage } from '../platform/storage';
import { createRng } from '../core/rng';
import { es } from '../i18n/es';
import { isInside, type Rect } from '../ui/coords';
import type { Campaign } from '../ui/day/campaign';
import { drawBox, inkText, signText } from '../ui/day/panelParts';
import { INFINITE_LEARNED } from '../ui/infinite/learned';
import type { InputManager } from '../ui/InputManager';
import {
  createMenuFlow,
  type MenuButton,
  type MenuEffect,
  type MenuFlow,
} from '../ui/menu/menuFlow';
import {
  CONFIRM_BUTTONS,
  CREDITS_PANEL,
  SETTINGS_BUTTONS,
  SHOE_BUTTON,
  SHOE_MOUTH,
  SHOE_TAG,
  signItems,
  signRects,
  type SignId,
} from '../ui/menu/menuLayout';
import { createPansinNoises, type PansinNoises } from '../ui/menu/pansinNoises';
import { TITLE_MUSIC_MS, titleDropFrame, titleSounds } from '../ui/menu/titleDrop';
import { createSign, TitleView } from '../ui/menu/TitleView';
import { followSafeZone } from '../ui/safeZone';
import type { GameSave } from '../ui/save/gameSave';
import { anocheFrame, anocheSounds } from '../ui/story/anoche';
import { ART } from '../ui/story/anocheLayout';
import { AnocheView } from '../ui/story/AnocheView';
import { drawSkipIcon, placeControls } from '../ui/story/controls';
import { createStars, LOOK_UP, NIGHT } from '../ui/LoadingRoll';
import { SKIP_BUTTON } from '../ui/story/storyLayout';
import { createDawn } from '../ui/story/dawn';
import { STORY_STEPS } from '../ui/story/storySteps';

const LEFT = -(MAX_GAME_WIDTH - GAME_WIDTH) / 2;
const QUESTION_BOX: Rect = { x: 300, y: 170, width: 540, height: 110 };
const SETTINGS_TITLE: Rect = { x: 370, y: 150, width: 220, height: 56 };
/** Lo que tardan los ajustes en salir del zapato. */
const POP_MS = 320;
/** De vez en cuando el zapato da un brinco: que se vea que se toca. */
const HOP = { everyMs: 4200, ms: 420, px: 12 };
const LACE = 0xf7dcc0;
/** La mano que invita a tocar: el mismo dibujo que usa el juego del gigante. */
export const TAP_HAND = 'menu-mano';
/** Dónde toca, cada cuánto y cuánto se retira. */
const INVITE = {
  x: GAME_WIDTH / 2,
  y: 225,
  scale: 0.34,
  /** La punta del dedo en el dibujo, que señala a la derecha: se gira para que señale arriba. */
  tip: { x: 0.95, y: 0.36 },
  turn: -Math.PI / 2 - 0.3,
  everyMs: 1500,
  touchMs: 260,
  lift: 22,
  reach: 34,
};

export class MenuScene extends Phaser.Scene {
  static readonly KEY = 'menu';

  private flow!: MenuFlow;
  private noises!: PansinNoises;
  private clock!: Clock;
  private signs: SignId[] = [];
  private street!: AnocheView;
  private title!: TitleView;
  /** «Toca»: la noche de la pantalla de carga, y una mano que da toquecitos. */
  private invite!: Phaser.GameObjects.Container;
  private hand!: Phaser.GameObjects.Image;
  private ripple!: Phaser.GameObjects.Graphics;
  private skip!: Phaser.GameObjects.Graphics;
  private dawn!: Phaser.GameObjects.Graphics;
  private stars!: Phaser.GameObjects.Graphics;
  private panel: Phaser.GameObjects.GameObject[] = [];
  /** Los ajustes que salen del zapato, sus cordones y él mismo, por encima de la sombra. */
  private popping: { signs: Phaser.GameObjects.Container[]; laces: Phaser.GameObjects.Graphics }[] =
    [];
  private shoeTag!: Phaser.GameObjects.Container;
  /** Qué panel hay dibujado, para no rehacerlo cada fotograma. */
  private panelKey = '';
  private dawning = false;

  constructor() {
    super(MenuScene.KEY);
  }

  create(): void {
    followSafeZone(this);
    this.clock = this.registry.get('clock') as Clock;
    const saved = this.save.saved;
    this.signs = signItems(saved !== null);
    this.flow = createMenuFlow({
      skipAnoche: this.registry.get('menuAsked') === true,
      saved: saved !== null,
      settled: this.registry.get('menuWanted') !== true,
    });
    const seed = (this.registry.get('campaign') as Campaign).seed;
    this.noises = createPansinNoises(createRng(`${seed}/menu`));
    this.panel = [];
    this.popping = [];
    this.panelKey = '';
    this.dawning = false;
    this.build(saved);
    this.audio.load(RECORDED_NAMES);

    const input = this.registry.get('input') as InputManager;
    const offs = [
      input.on('pointerDown', (position) => this.tap(position)),
      input.on('action', () => this.apply(this.flow.action())),
    ];
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      for (const off of offs) off();
      placeControls(this, undefined);
    });
    this.draw();
  }

  update(_time: number, delta: number): void {
    this.tick(delta);
  }

  /** Pasa tiempo real; el reloj decide cuánto es de juego. */
  tick(dtMs: number): void {
    const gameMs = this.clock.advance(dtMs);
    const { phase, phaseMs, dropMs } = this.flow;
    const effects = this.flow.advance(gameMs);
    if (phase === 'anoche') this.play(anocheSounds(phaseMs, phaseMs + gameMs));
    else if (phase !== 'toca') {
      this.play(titleSounds(dropMs, this.flow.dropMs, this.signs.length));
    }
    if (['menu', 'confirm', 'settings', 'credits'].includes(this.flow.phase)) {
      const sound = this.noises.advance(gameMs);
      if (sound) this.play([sound]);
    }
    this.apply(effects);
    this.playMusic();
    this.draw();
  }

  /** Lo que se ve ahora, para los tests en navegador. */
  snapshot() {
    const { phase, phaseMs, dropMs } = this.flow;
    return { phase, phaseMs, dropMs };
  }

  private get save(): GameSave {
    return this.registry.get('save') as GameSave;
  }

  private get audio(): GameAudio {
    return this.registry.get('audio') as GameAudio;
  }

  private play(sounds: string[]): void {
    for (const sound of sounds) this.audio.play(sound);
  }

  /** La sintonía, desde el golpe de SHITTY hasta que amanece; entonces, el gallo. */
  private playMusic(): void {
    const { phase, dropMs } = this.flow;
    if (phase === 'dawn' && !this.dawning) this.audio.play('intro.amanece');
    this.dawning = phase === 'dawn';
    const showing = ['drop', 'menu', 'confirm', 'settings', 'credits'].includes(phase);
    this.audio.music(showing && dropMs >= TITLE_MUSIC_MS ? MENU_MUSIC : null);
  }

  private tap(position: PointerPosition): void {
    const before = this.flow.phase;
    this.apply(this.flow.press(this.buttonAt(position)));
    // Saltada: que no sigan los grillos.
    if (before === 'anoche' && this.flow.phase !== 'anoche') this.audio.cut();
  }

  private buttonAt(position: PointerPosition): MenuButton | null {
    const rects: [MenuButton, Rect][] = [];
    const { phase } = this.flow;
    if (phase === 'anoche') rects.push(['skip', SKIP_BUTTON]);
    if (phase === 'menu') {
      signRects(this.signs.length).forEach((rect, i) => rects.push([this.signs[i]!, rect]));
      rects.push(['settings', SHOE_BUTTON]);
    }
    if (phase === 'confirm') {
      rects.push(...(Object.entries(CONFIRM_BUTTONS) as [MenuButton, Rect][]));
    }
    if (phase === 'settings') {
      rects.push(...(Object.entries(SETTINGS_BUTTONS) as [MenuButton, Rect][]));
    }
    return rects.find(([, rect]) => isInside(position, rect))?.[0] ?? null;
  }

  private apply(effects: MenuEffect[]): void {
    for (const effect of effects) {
      if (effect === 'button') this.audio.play(MOMENTS.button);
      else if (effect === 'toggleSound') {
        this.audio.toggleMuted();
        this.audio.play(MOMENTS.button);
        this.panelKey = '';
      } else if (effect === 'erase') this.save.erase();
      else if (effect === 'continue') this.resume();
      else if (effect === 'infinite') this.startInfinite();
      else this.startStory();
    }
    if (effects.length > 0) this.draw();
  }

  /** Sin historia: ya se vio al empezar esta partida. */
  private resume(): void {
    this.registry.set('campaign', this.save.saved);
    this.registry.set('storyPending', false);
    this.openShop();
  }

  /** La intro, sin el «Toca» ni «Anoche», que ya han salido aquí. */
  private startStory(): void {
    const from = STORY_STEPS.findIndex(({ id }) => id === 'entrada');
    this.registry.set('introSteps', STORY_STEPS.slice(from));
    this.registry.set('storyPending', true);
    this.openShop();
  }

  /** El modo infinito. La primera vez, con la bronca de Eloise y el tutorial; después, directo a la carta. */
  private startInfinite(): void {
    const first = (this.registry.get('preferences') as Storage).get(INFINITE_LEARNED) === null;
    this.registry.set('infiniteGuide', first);
    this.registry.set('infiniteStart', { lateCard: first });
    this.audio.music(null);
    this.scene.start('infinito');
  }

  private openShop(): void {
    this.audio.music(null);
    // Que un doble toque no abra el día sin leer su presentación.
    this.registry.set('panelGuard', true);
    this.scene.start('shop');
  }

  private build(saved: Campaign | null): void {
    const cover = (color: number) =>
      this.add
        .graphics()
        .fillStyle(color)
        .fillRect(LEFT - 24, -24, MAX_GAME_WIDTH + 48, GAME_HEIGHT + 48);
    cover(NIGHT);
    this.stars = createStars(this);
    this.street = new AnocheView(this);
    this.dawn = createDawn(this);
    const rects = signRects(this.signs.length);
    const label = (id: SignId): string => {
      if (id === 'continue') {
        const { day } = saved!;
        return day === STORY_FINISHED_DAY ? es.save.ending : es.save.continue(day);
      }
      if (id === 'newGame') return es.save.newGame;
      if (id === 'story') return es.menu.story;
      return es.menu.infinite;
    };
    this.title = new TitleView(
      this,
      this.signs.map((id, i) => ({ id, label: label(id), rect: rects[i]! })),
    );
    const tag = this.add.graphics();
    drawBox(tag, SHOE_TAG, COLORS.bubble, 9);
    this.shoeTag = this.add.container(0, 0, [
      tag,
      signText(
        this,
        SHOE_TAG.x + SHOE_TAG.width / 2,
        SHOE_TAG.y + SHOE_TAG.height / 2,
        es.menu.settings,
        17,
      ),
    ]);
    this.skip = drawSkipIcon(this, 'top');
    this.ripple = this.add.graphics();
    const { scale, tip, turn } = INVITE;
    this.hand = this.add.image(0, 0, TAP_HAND).setOrigin(tip.x, tip.y);
    this.hand.setScale(scale).setRotation(turn);
    this.invite = this.add.container(0, 0, [this.ripple, this.hand]);
  }

  private draw(): void {
    const { phase, phaseMs, dropMs } = this.flow;
    const lookingUp = phase === 'toca' || phase === 'pan';
    const inStreet = !lookingUp && phase !== 'anoche';
    const title = inStreet ? titleDropFrame(dropMs, this.signs.length) : null;

    if (phase === 'anoche') this.street.show(anocheFrame(phaseMs));
    else if (lookingUp && !this.flow.toTitle) this.street.show({ ...anocheFrame(0), card: 0 });
    else {
      // La calle tal como la deja «Anoche», con Pansin a lo suyo.
      const still = anocheFrame(ANOCHE.at.end);
      const { hunch, shake, words } = this.noises.frame();
      const flush = title && title.flush > 0 ? [{ id: 'flush' as const, amount: title.flush }] : [];
      this.street.show({
        ...still,
        ms: dropMs,
        shoe: still.shoe && { ...still.shoe, y: still.shoe.y - this.shoeHop() },
        windowShake: shake,
        pansin: { ...still.pansin, hunch },
        words: [...words, ...flush],
      });
    }
    // Del cielo a la panadería: frena al llegar.
    const down = phase === 'toca' ? 0 : phase === 'pan' ? Math.min(1, phaseMs / MENU.panMs) : 1;
    const up = LOOK_UP * (1 - Phaser.Math.Easing.Sine.InOut(down));
    this.stars.setY(up - LOOK_UP);
    this.street.container.setPosition(title?.shake.x ?? 0, (title?.shake.y ?? 0) + up);
    this.title.show(title);
    // Con el sol, el título se va hacia arriba y deja la calle libre: la entrada empieza en ella.
    const leaving = Phaser.Math.Clamp((phaseMs - MENU.dawnMs) / MENU.fadeMs, 0, 1);
    if (phase === 'dawn') this.title.lift(leaving ** 2 * GAME_HEIGHT * 1.3);
    this.invite.setVisible(phase === 'toca');
    if (phase === 'toca') this.drawInvite(phaseMs);
    this.shoeTag.setVisible(phase === 'menu');
    this.skip.setVisible(phase === 'anoche');
    placeControls(this, phase === 'anoche' ? 'top' : undefined);

    const sunrise = phase === 'dawn' ? Math.min(1, phaseMs / MENU.dawnMs) : 0;
    this.dawn.setAlpha(sunrise * MENU.dawn.alpha);
    this.drawPanel();
    this.popSettings();
  }

  /** La mano baja, toca y suelta una onda; y vuelta a empezar. */
  private drawInvite(ms: number): void {
    const { x, y, everyMs, touchMs, lift, reach } = INVITE;
    const now = ms % everyMs;
    // Llega deprisa y se retira más despacio.
    const near = now < touchMs ? (now / touchMs) ** 2 : 1 - (now - touchMs) / (touchMs * 2);
    this.hand.setPosition(x, y + lift * (1 - Math.max(0, near)));
    const wave = Phaser.Math.Clamp((now - touchMs) / (everyMs - touchMs), 0, 1);
    this.ripple.clear();
    if (wave <= 0) return;
    for (const late of [0, 0.25]) {
      const t = Phaser.Math.Clamp((wave - late) / (1 - late), 0, 1);
      if (t > 0) this.ripple.lineStyle(5, COLORS.flour, 1 - t).strokeCircle(x, y, 10 + reach * t);
    }
  }

  /** Cuánto se levanta el zapato ahora. */
  private shoeHop(): number {
    const { phase, phaseMs } = this.flow;
    if (phase !== 'menu') return 0;
    const since = (phaseMs % HOP.everyMs) - (HOP.everyMs - HOP.ms);
    // Dos brincos, el segundo más bajo.
    const jump = Math.abs(Math.sin((since / HOP.ms) * Math.PI * 2));
    return since < 0 ? 0 : jump * HOP.px * (since < HOP.ms / 2 ? 1 : 0.5);
  }

  /** Los carteles salen de la boca del zapato, creciendo, y se quedan atados a ella. */
  private popSettings(): void {
    for (const { signs, laces } of this.popping) {
      const t = Phaser.Math.Easing.Back.Out(Math.min(1, this.flow.phaseMs / POP_MS), 1.4);
      laces.clear();
      for (const sign of signs) {
        const { x, y } = sign.getData('at') as { x: number; y: number };
        sign
          .setPosition(
            Phaser.Math.Linear(SHOE_MOUTH.x, x, t),
            Phaser.Math.Linear(SHOE_MOUTH.y, y, t),
          )
          .setScale(Math.max(0.05, t));
        const end = { x: sign.x, y: sign.y + (sign.getData('bottom') as number) * t };
        const curve = new Phaser.Curves.QuadraticBezier(
          new Phaser.Math.Vector2(SHOE_MOUTH.x, SHOE_MOUTH.y),
          new Phaser.Math.Vector2((SHOE_MOUTH.x + end.x * 2) / 3, SHOE_MOUTH.y - 8),
          new Phaser.Math.Vector2(end.x, end.y),
        );
        for (const [width, color] of [
          [8, COLORS.ink],
          [4, LACE],
        ] as const) {
          laces.lineStyle(width, color).strokePoints(curve.getPoints(20));
        }
      }
    }
  }

  /** La confirmación de «Partida nueva» y los ajustes, sobre la calle oscurecida. */
  private drawPanel(): void {
    const { phase } = this.flow;
    const key = phase === 'confirm' || phase === 'settings' || phase === 'credits' ? phase : '';
    if (key === this.panelKey) return;
    this.panelKey = key;
    for (const object of this.panel) object.destroy();
    this.panel = [];
    this.popping = [];
    if (!key) return;

    const shade = this.add
      .graphics()
      .fillStyle(COLORS.outline, 0.72)
      .fillRect(LEFT, 0, MAX_GAME_WIDTH, GAME_HEIGHT);
    if (key === 'credits') {
      this.panel = [shade, ...this.creditsSheet()];
      return;
    }
    const laces = this.add.graphics();
    const heading = key === 'confirm' ? QUESTION_BOX : SETTINGS_TITLE;
    const back = this.add.graphics();
    drawBox(back, heading, COLORS.bubble);
    const text = inkText(
      this,
      heading.x + heading.width / 2,
      heading.y + heading.height / 2,
      key === 'confirm' ? es.save.confirm : es.menu.settings,
      key === 'confirm' ? 22 : 28,
      heading.width - 40,
    );
    const { erase, cancel } = CONFIRM_BUTTONS;
    const { sound, replay, credits, back: leave } = SETTINGS_BUTTONS;
    const buttons =
      key === 'confirm'
        ? [
            createSign(this, ART.signs.plain, erase, es.save.erase),
            createSign(this, ART.signs.wavy, cancel, es.save.cancel, 21),
          ]
        : [
            createSign(
              this,
              ART.signs.plain,
              sound,
              this.audio.muted ? es.menu.soundOff : es.menu.soundOn,
              21,
            ),
            createSign(this, ART.signs.wavy, replay, es.menu.replay, 19),
            // Detrás del de «Anoche», que es de donde cuelga.
            createSign(this, ART.signs.wavy, credits, es.menu.credits, 19),
            createSign(this, ART.signs.small, leave, es.menu.back, 17),
          ];
    this.panel = [shade, laces, ...buttons, back, text];
    if (key === 'settings') {
      const rects = [sound, replay, credits, leave];
      buttons.forEach((sign, i) => {
        sign.setData({ at: { x: sign.x, y: sign.y }, bottom: rects[i]!.height + 40 });
      });
      this.popping = [{ signs: buttons, laces }];
      const shoe = anocheFrame(ANOCHE.at.end).shoe!;
      this.panel.push(this.add.image(shoe.x, shoe.y, ART.shoe).setOrigin(0.5, 1).setScale(0.5));
    }
  }

  /** De quién es lo que no es nuestro. */
  private creditsSheet(): Phaser.GameObjects.GameObject[] {
    const { x, y, width, height } = CREDITS_PANEL;
    const back = this.add.graphics();
    drawBox(back, CREDITS_PANEL, COLORS.bubble);
    const line = (at: number, content: string, size: number) =>
      inkText(this, x + width / 2, y + at, content, size, width - 70);
    const { music, sounds, rest, close } = es.credits;
    return [
      back,
      line(34, es.menu.credits, 28),
      line(135, music, 17),
      line(266, sounds, 16),
      line(380, rest, 16),
      line(height - 28, close, 17),
    ];
  }
}
