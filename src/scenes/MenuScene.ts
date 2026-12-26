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
import { createRng } from '../core/rng';
import { es } from '../i18n/es';
import type { Storage } from '../platform/storage';
import { isInside, type Rect } from '../ui/coords';
import type { Campaign } from '../ui/day/campaign';
import { drawBox, inkText } from '../ui/day/panelParts';
import type { InputManager } from '../ui/InputManager';
import {
  createMenuFlow,
  type MenuButton,
  type MenuEffect,
  type MenuFlow,
} from '../ui/menu/menuFlow';
import {
  CONFIRM_BUTTONS,
  SETTINGS_BUTTONS,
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
import { SKIP_BUTTON } from '../ui/story/storyLayout';
import { STORY_STEPS } from '../ui/story/storySteps';
import { addText } from '../ui/text';

export const ANOCHE_SEEN_KEY = 'pansin.anoche.seen';
/** Tras «Toca», la calle sale del negro en esto. */
const REVEAL_MS = 300;
const LEFT = -(MAX_GAME_WIDTH - GAME_WIDTH) / 2;
const QUESTION_BOX: Rect = { x: 300, y: 170, width: 540, height: 110 };
const SETTINGS_TITLE: Rect = { x: 440, y: 150, width: 240, height: 56 };

export class MenuScene extends Phaser.Scene {
  static readonly KEY = 'menu';

  private flow!: MenuFlow;
  private noises!: PansinNoises;
  private clock!: Clock;
  private signs: SignId[] = [];
  private street!: AnocheView;
  private title!: TitleView;
  private black!: Phaser.GameObjects.Container;
  private skip!: Phaser.GameObjects.Container;
  private dawn!: Phaser.GameObjects.Graphics;
  private fade!: Phaser.GameObjects.Graphics;
  private panel: Phaser.GameObjects.GameObject[] = [];
  /** Qué panel hay dibujado, para no rehacerlo cada fotograma. */
  private panelKey = '';
  /** Si se llegó a la calle desde el negro de «Toca». */
  private fromBlack = false;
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
      seenAnoche:
        this.registry.get('menuAsked') === true || this.preferences.get(ANOCHE_SEEN_KEY) === '1',
      saved: saved !== null,
      settled: this.registry.get('menuWanted') !== true,
    });
    const seed = (this.registry.get('campaign') as Campaign).seed;
    this.noises = createPansinNoises(createRng(`${seed}/menu`));
    this.panel = [];
    this.panelKey = '';
    this.fromBlack = this.dawning = false;
    this.build(saved);
    this.audio.load(RECORDED_NAMES);

    const input = this.registry.get('input') as InputManager;
    const offs = [
      input.on('pointerDown', (position) => this.tap(position)),
      input.on('action', () => this.apply(this.flow.action())),
    ];
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      for (const off of offs) off();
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
    if (['menu', 'confirm', 'settings'].includes(this.flow.phase)) {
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

  private get preferences(): Storage {
    return this.registry.get('preferences') as Storage;
  }

  private play(sounds: string[]): void {
    for (const sound of sounds) this.audio.play(sound);
  }

  /** La sintonía, desde el golpe de SHITTY hasta que amanece; entonces, el gallo. */
  private playMusic(): void {
    const { phase, dropMs } = this.flow;
    if (phase === 'dawn' && !this.dawning) this.audio.play('intro.amanece');
    this.dawning = phase === 'dawn';
    const showing = ['drop', 'menu', 'confirm', 'settings'].includes(phase);
    this.audio.music(showing && dropMs >= TITLE_MUSIC_MS ? MENU_MUSIC : null);
  }

  private tap(position: PointerPosition): void {
    const before = this.flow.phase;
    this.apply(this.flow.press(this.buttonAt(position)));
    // Saltada: que no sigan los grillos.
    if (before === 'anoche' && this.flow.phase !== 'anoche') this.audio.cut();
    if (before === 'toca' && this.flow.phase === 'drop') this.fromBlack = true;
  }

  private buttonAt(position: PointerPosition): MenuButton | null {
    const rects: [MenuButton, Rect][] = [];
    const { phase } = this.flow;
    if (phase === 'anoche') rects.push(['skip', SKIP_BUTTON]);
    if (phase === 'menu') {
      signRects(this.signs.length).forEach((rect, i) => rects.push([this.signs[i]!, rect]));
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
      else if (effect === 'wobble') this.audio.play('intro.obras');
      else if (effect === 'toggleSound') {
        this.audio.toggleMuted();
        this.audio.play(MOMENTS.button);
        this.panelKey = '';
      } else if (effect === 'anocheSeen') this.preferences.set(ANOCHE_SEEN_KEY, '1');
      else if (effect === 'erase') this.save.erase();
      else if (effect === 'continue') this.resume();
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
    const from = STORY_STEPS.findIndex(({ id }) => id === 'negro');
    this.registry.set('introSteps', STORY_STEPS.slice(from));
    this.registry.set('storyPending', true);
    this.openShop();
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
    this.street = new AnocheView(this);
    this.dawn = cover(0xf29a5c).setBlendMode(Phaser.BlendModes.SCREEN);
    const rects = signRects(this.signs.length);
    const label = (id: SignId): string => {
      if (id === 'continue') {
        const { day } = saved!;
        return day === STORY_FINISHED_DAY ? es.save.ending : es.save.continue(day);
      }
      if (id === 'newGame') return es.save.newGame;
      if (id === 'story') return es.menu.story;
      return id === 'settings' ? es.menu.settings : es.menu.infinite;
    };
    this.title = new TitleView(
      this,
      this.signs.map((id, i) => ({ id, label: label(id), rect: rects[i]! })),
    );
    const back = this.add.graphics();
    drawBox(back, SKIP_BUTTON, COLORS.button);
    this.skip = this.add.container(0, 0, [
      back,
      inkText(
        this,
        SKIP_BUTTON.x + SKIP_BUTTON.width / 2,
        SKIP_BUTTON.y + SKIP_BUTTON.height / 2,
        es.story.skip,
        17,
      ),
    ]);
    this.black = this.add.container(0, 0, [
      cover(COLORS.outline),
      addText(this, GAME_WIDTH / 2, GAME_HEIGHT / 2, es.story.tap, {
        fontFamily: 'monospace',
        fontStyle: 'bold',
        fontSize: '20px',
        color: COLORS.text,
      }).setOrigin(0.5),
    ]);
    this.fade = cover(COLORS.outline);
  }

  private draw(): void {
    const { phase, phaseMs, dropMs, wobbleMs } = this.flow;
    const inStreet = phase !== 'toca' && phase !== 'anoche';
    const title = inStreet ? titleDropFrame(dropMs, this.signs.length) : null;

    if (phase === 'anoche') this.street.show(anocheFrame(phaseMs));
    else {
      // La calle tal como la deja «Anoche», con Pansin a lo suyo.
      const still = anocheFrame(ANOCHE.at.end);
      const { hunch, shake, words } = this.noises.frame();
      const flush = title && title.flush > 0 ? [{ id: 'flush' as const, amount: title.flush }] : [];
      this.street.show({
        ...still,
        ms: dropMs,
        windowShake: shake,
        pansin: { ...still.pansin, hunch },
        words: [...words, ...flush],
      });
    }
    this.street.container.setPosition(title?.shake.x ?? 0, title?.shake.y ?? 0);
    this.title.show(title, wobbleMs === null ? null : { ms: wobbleMs, lasts: MENU.wobbleMs });
    this.black.setVisible(phase === 'toca');
    this.skip.setVisible(phase === 'anoche');

    const sunrise = phase === 'dawn' ? Math.min(1, phaseMs / MENU.dawnMs) : 0;
    this.dawn.setAlpha(sunrise * 0.75);
    const toBlack = phase === 'dawn' ? (phaseMs - MENU.dawnMs) / MENU.fadeMs : 0;
    const reveal = this.fromBlack && phase === 'drop' ? 1 - dropMs / REVEAL_MS : 0;
    this.fade.setAlpha(Phaser.Math.Clamp(Math.max(toBlack, reveal), 0, 1));
    this.drawPanel();
  }

  /** La confirmación de «Partida nueva» y los ajustes, sobre la calle oscurecida. */
  private drawPanel(): void {
    const { phase } = this.flow;
    const key = phase === 'confirm' || phase === 'settings' ? phase : '';
    if (key === this.panelKey) return;
    this.panelKey = key;
    for (const object of this.panel) object.destroy();
    this.panel = [];
    if (!key) return;

    const shade = this.add
      .graphics()
      .fillStyle(COLORS.outline, 0.72)
      .fillRect(LEFT, 0, MAX_GAME_WIDTH, GAME_HEIGHT);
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
    const { sound, replay, back: leave } = SETTINGS_BUTTONS;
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
            createSign(this, ART.signs.small, leave, es.menu.back, 17),
          ];
    this.panel = [shade, ...buttons, back, text];
    // El fundido, siempre por encima.
    this.children.bringToTop(this.fade);
  }
}
