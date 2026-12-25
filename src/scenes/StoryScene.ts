import * as Phaser from 'phaser';
import type { GameAudio } from '../audio/gameAudio';
import { MOMENTS, STORY_STEP_SOUNDS, storySound } from '../audio/moments';
import { RECORDED_NAMES } from '../audio/recorded';
import {
  ANOCHE,
  AUDIO,
  COLORS,
  COUNTER_TOP,
  DAY,
  GAME_HEIGHT,
  GAME_WIDTH,
  MAX_GAME_WIDTH,
  RENDER_SCALE,
  STORY,
} from '../config';
import type { Clock } from '../core/clock';
import type { PointerPosition } from '../core/input';
import { es } from '../i18n/es';
import { anocheFrame, anocheSounds } from '../ui/story/anoche';
import { AnocheView } from '../ui/story/AnocheView';
import { endingEndMs, endingFrame, endingSounds } from '../ui/story/ending';
import { EndingView } from '../ui/story/EndingView';
import { isInside, type Rect } from '../ui/coords';
import { drawBox, inkText } from '../ui/day/panelParts';
import { remainingText } from '../ui/day/dayText';
import { PANSIN_TEXTURE } from '../ui/day/IntroPanel';
import { createRollView, type RollView } from '../ui/day/reputationRoll';
import type { InputManager } from '../ui/InputManager';
import { followSafeZone } from '../ui/safeZone';
import { BOOK, createBook, createPage, drawTurningPage } from '../ui/story/bookArt';
import { drawHand } from '../ui/story/hand';
import {
  HAND_TIP,
  HINT_BOX,
  NEXT_CUE,
  OPTION_BUTTONS,
  QUESTION_BOX,
  SKIP_BUTTON,
  SPOTLIGHT,
  TEXT_BOX,
} from '../ui/story/storyLayout';
import { createStoryPlayer, type StoryPlayer } from '../ui/story/storyPlayer';
import {
  PANEL_RECT,
  STORY_STEPS,
  type Bubble,
  type Layer,
  type StoryStep,
} from '../ui/story/storySteps';
import { addText } from '../ui/text';

type CutsceneStep = Extract<StoryStep, { kind: 'cutscene' }>;

/** Una escena que corre sola: qué suena entre dos instantes, cómo se pinta uno y cuándo acaba. */
interface Cutscene {
  ms: number;
  readonly endMs: number;
  sounds(fromMs: number, toMs: number): string[];
  show(ms: number): void;
  destroy(): void;
}

export type GuidedStep = Extract<StoryStep, { kind: 'guidedOrder' }>;

/** Lo que la historia le pide a la tienda, que es quien la abre. */
export interface StoryData {
  /** Otros pasos en lugar de la historia entera; para ver una escena suelta. */
  steps?: readonly StoryStep[];
  onGuidedOrder(step: GuidedStep): void;
  /** true mientras el bocadillo espera a que lo toquen: solo entonces grita Pansin. */
  isWaitingForTap(): boolean;
  onFinished(skipped: boolean): void;
}

/** Para encontrar el libro cuando la viñeta encoge hasta él. */
const BOOK_NAME = 'book';

/** Donde Pansin grita durante el pedido guiado: sobre el mostrador, como un cliente más. */
const SHOUTING_PANSIN_X = 790;

/**
 * La historia del principio, paso a paso, por encima de la tienda. Durante el pedido guiado se hace
 * transparente y solo deja el grito de Pansin y el botón de saltar.
 */
export class StoryScene extends Phaser.Scene {
  static readonly KEY = 'story';

  private player!: StoryPlayer;
  private story!: StoryData;
  private clock!: Clock;
  private lastMs = 0;
  private drawn = '';
  private objects: Phaser.GameObjects.GameObject[] = [];
  private hint: Phaser.GameObjects.GameObject[] = [];
  private cue: Phaser.GameObjects.Graphics | undefined;
  /** El rollo que se gasta al explicar la reputación, y desde cuándo. */
  private roll: { view: RollView; sinceMs: number } | undefined;
  private hand: Phaser.GameObjects.Graphics | undefined;
  /** Lo que se mueve en este paso; van con el reloj del juego, así que la pausa los para. */
  private moves: (() => void)[] = [];
  private stepId = '';
  private stepSinceMs = 0;
  /** Cuántas onomatopeyas del paso han sonado ya. */
  private heard = 0;
  private finished = false;
  /** «Anoche» o un final, mientras está en pantalla. */
  private cutscene: Cutscene | undefined;

  constructor() {
    super(StoryScene.KEY);
  }

  create(data: StoryData): void {
    followSafeZone(this);
    this.story = data;
    this.audio.load(RECORDED_NAMES);
    this.player = createStoryPlayer(data.steps ?? STORY_STEPS);
    this.cutscene = undefined;
    this.clock = this.registry.get('clock') as Clock;
    this.lastMs = this.clock.nowMs;
    this.drawn = '';
    this.objects = [];
    this.hint = [];
    this.cue = this.roll = this.hand = undefined;
    this.finished = false;
    this.moves = [];
    this.stepId = '';
    this.heard = 0;

    const input = this.registry.get('input') as InputManager;
    const off = input.on('pointerDown', (position) => this.tap(position));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, off);
    this.refresh();
  }

  update(): void {
    const dtMs = this.clock.nowMs - this.lastMs;
    this.player.advance(dtMs);
    this.lastMs = this.clock.nowMs;
    this.tickCutscene(dtMs);
    this.refresh();
    const now = this.clock.nowMs;
    this.cue?.setY(NEXT_CUE.y + Math.sin(now / 180) * 3);
    // La mano da toquecitos: sube hasta el bocadillo y se retira.
    this.hand?.setY(HAND_TIP.y + Math.abs(Math.sin(now / 260)) * 16);
    this.drainRoll();
    for (const move of this.moves) move();
  }

  /** Va con el reloj del juego, así que la pausa la para. */
  private tickCutscene(dtMs: number): void {
    const scene = this.cutscene;
    if (!scene || this.finished) return;
    const from = scene.ms;
    scene.ms += dtMs;
    for (const sound of scene.sounds(from, scene.ms)) this.audio.play(sound);
    scene.show(scene.ms);
    if (scene.ms >= scene.endMs) this.player.finishCutscene();
  }

  private openCutscene({ ending: money }: CutsceneStep): Cutscene {
    if (money) {
      const { ending } = money;
      const view = new EndingView(this, money);
      return {
        ms: 0,
        endMs: endingEndMs(ending),
        sounds: (from, to) => endingSounds(ending, from, to),
        show: (ms) => view.show(endingFrame(ending, ms)),
        destroy: () => view.destroy(),
      };
    }
    const view = new AnocheView(this);
    return {
      ms: 0,
      endMs: ANOCHE.at.end,
      sounds: anocheSounds,
      show: (ms) => view.show(anocheFrame(ms)),
      destroy: () => view.destroy(),
    };
  }

  /** Saltada: que no sigan los grillos. */
  private leaveCutscene(): void {
    this.audio.cut();
    this.player.finishCutscene();
  }

  /** Avance de 0 a 1 desde que empezó el paso, frenando al final. */
  private eased(durationMs: number): number {
    const left = 1 - Math.min(1, (this.clock.nowMs - this.stepSinceMs) / durationMs);
    return 1 - left * left;
  }

  /** Se gasta hasta el cartón, espera un poco y vuelve a estar entero. */
  private drainRoll(): void {
    if (!this.roll) return;
    const { view, sinceMs } = this.roll;
    const progress = ((this.clock.nowMs - sinceMs) / STORY.rollDrainMs) % 1.35;
    view.show(Math.max(0, 1 - progress));
  }

  /** La abuela ya está servida: sigue la historia. */
  finishGuidedOrder(): void {
    this.player.finishGuidedOrder();
    this.refresh();
  }

  /** Lo que se ve ahora, para los tests en navegador. */
  snapshot() {
    const { step } = this.player;
    const ms = this.cutscene?.ms;
    return (
      step && {
        id: step.id,
        kind: step.kind,
        sounds: this.player.visibleSounds,
        ...(ms !== undefined && { ms }),
      }
    );
  }

  private tap(position: PointerPosition): void {
    if (this.finished) return;
    if (isInside(position, SKIP_BUTTON)) {
      this.audio.play(MOMENTS.button);
      // En una escena, saltar lleva a las viñetas; en ellas, a lo que venga después.
      if (this.player.step?.kind === 'cutscene') this.leaveCutscene();
      else this.player.skip();
    } else {
      const option = OPTION_BUTTONS.findIndex((button) => isInside(position, button));
      if (option !== -1 && this.player.step?.kind === 'choice') this.audio.play(MOMENTS.button);
      this.player.tap(option === -1 ? undefined : (option as 0 | 1));
    }
    this.refresh();
  }

  /** Redibuja al cambiar de paso o al salir otra onomatopeya. */
  private refresh(): void {
    if (this.finished) return;
    const { step } = this.player;
    if (!step) {
      this.finished = true;
      this.story.onFinished(this.player.skipped);
      return;
    }
    for (const object of this.hint) {
      (object as Phaser.GameObjects.Image).setVisible(this.story.isWaitingForTap());
    }
    const signature = `${step.id}/${this.player.visibleSounds}`;
    if (signature === this.drawn) return;
    this.drawn = signature;
    // Al salir otro ruido se redibuja el mismo paso: lo que se movía sigue por donde iba.
    if (step.id !== this.stepId) {
      this.stepSinceMs = this.clock.nowMs;
      this.heard = 0;
      const sound = STORY_STEP_SOUNDS[step.id];
      if (sound) this.audio.play(sound);
    }
    this.stepId = step.id;
    this.playNewSounds(step);
    this.moves = [];

    for (const object of [...this.objects, ...this.hint]) object.destroy();
    this.objects = [];
    this.hint = [];
    this.cue = this.roll = this.hand = undefined;
    this.cutscene?.destroy();
    this.cutscene = undefined;
    if (step.kind === 'cutscene') {
      this.cutscene = this.openCutscene(step);
      this.cutscene.show(0);
      this.drawSkip();
    } else if (step.kind === 'guidedOrder') {
      this.drawHint(step.hint);
      this.drawSkip();
      this.story.onGuidedOrder(step);
    } else {
      this.drawStep(step);
      this.drawSkip();
    }
  }

  private get audio(): GameAudio {
    return this.registry.get('audio') as GameAudio;
  }

  /** Lo que acaba de salir escrito; si salen varias a la vez, una detrás de otra. */
  private playNewSounds(step: StoryStep): void {
    if (step.kind !== 'show') return;
    const written = step.sounds?.slice(this.heard, this.player.visibleSounds) ?? [];
    this.heard = this.player.visibleSounds;
    written.forEach(({ text }, i) => {
      const effect = storySound(text);
      if (effect) this.audio.play(effect, i * AUDIO.delayMs.story);
    });
  }

  private drawStep(step: Extract<StoryStep, { kind: 'show' | 'choice' }>): void {
    this.graphics()
      .fillStyle(COLORS.outline)
      .fillRect(-(MAX_GAME_WIDTH - GAME_WIDTH) / 2, 0, MAX_GAME_WIDTH, GAME_HEIGHT);
    for (const layer of step.layers) this.drawLayer(layer);

    if (step.kind === 'choice') {
      this.drawBubble(step.bubble?.rect ?? QUESTION_BOX, step.text, step.bubble ? 23 : 28);
      step.options.forEach((label, i) => {
        const rect = OPTION_BUTTONS[i]!;
        this.drawBubble(rect, label, 24, COLORS.timer);
      });
      return;
    }
    const first = this.objects.length;
    for (const sound of step.sounds?.slice(0, this.player.visibleSounds) ?? []) {
      this.drawSound(sound.text, sound.x, sound.y);
    }
    // Las frases largas, más pequeñas: en tres líneas rozarían el triangulito de seguir.
    if (step.text && step.bubble) this.drawSpeech(step.bubble, step.text);
    else if (step.text) this.drawBubble(TEXT_BOX, step.text, step.text.length > 90 ? 20 : 26);
    if (step.prompt) {
      this.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, step.prompt, 20, COLORS.text);
      return;
    }
    // Con ruidos por salir, el toque los enseña: aún no se puede seguir.
    const waiting = this.player.visibleSounds === (step.sounds?.length ?? 0);
    // Los pasos que avanzan solos no piden toque.
    if (waiting && step.autoMs === undefined) this.drawCue(!!step.text && !step.bubble);
    if (step.fadeInMs !== undefined || step.fadeOutMs !== undefined) this.drawFade(step);
    if (step.zoomOut) this.drawZoomOut(step.zoomOut, this.objects.slice(first));
  }

  /** Un bocadillo con rabito, hacia quien habla sin que se le vea. */
  private drawSpeech({ rect, tail }: Bubble, content: string): void {
    if (tail) {
      const right = rect.x + rect.width;
      const middle = rect.y + rect.height / 2;
      // Primero la tinta y, tras la caja, el relleno que tapa el borde.
      const back = this.graphics()
        .fillStyle(COLORS.ink)
        .fillTriangle(right - 8, middle - 20, tail.x, tail.y, right - 8, middle + 26);
      drawBox(back, rect, COLORS.bubble, 24);
      this.graphics()
        .fillStyle(COLORS.bubble)
        .fillTriangle(right - 8, middle - 12, tail.x - 12, tail.y - 2, right - 8, middle + 18);
    } else drawBox(this.graphics(), rect, COLORS.bubble, 24);
    const { x, y, width, height } = rect;
    const size = content.length < 30 ? 30 : 23;
    this.objects.push(inkText(this, x + width / 2, y + height / 2, content, size, width - 40));
  }

  /** Del negro a la escena, o de la escena al negro justo antes de avanzar. */
  private drawFade({ fadeInMs, fadeOutMs, autoMs }: Extract<StoryStep, { kind: 'show' }>): void {
    const black = this.graphics()
      .fillStyle(COLORS.outline)
      .fillRect(-(MAX_GAME_WIDTH - GAME_WIDTH) / 2, 0, MAX_GAME_WIDTH, GAME_HEIGHT);
    this.animate(() => {
      const ms = this.clock.nowMs - this.stepSinceMs;
      const entering = fadeInMs === undefined ? 0 : 1 - ms / fadeInMs;
      const leaving =
        fadeOutMs === undefined || autoMs === undefined ? 0 : 1 - (autoMs - ms) / fadeOutMs;
      black.setAlpha(Phaser.Math.Clamp(Math.max(entering, leaving), 0, 1));
    });
  }

  /**
   * El plano se aleja: la última viñeta encoge hasta perderse en el libro que Pansin tiene en las manos.
   * El texto no sale hasta que llega.
   */
  private drawZoomOut(texture: string, later: Phaser.GameObjects.GameObject[]): void {
    const book = this.objects.find((object) => object.name === BOOK_NAME) as
      Phaser.GameObjects.Container | undefined;
    if (!book) return;
    const black = this.graphics()
      .fillStyle(COLORS.outline)
      .fillRect(-(MAX_GAME_WIDTH - GAME_WIDTH) / 2, 0, MAX_GAME_WIDTH, GAME_HEIGHT);
    const page = createPage(this, texture, PANEL_RECT);
    this.objects.push(page);
    const from = { x: page.x, y: page.y };
    const to = { x: book.x, y: book.y - BOOK.height / 2 };
    const small = BOOK.width / (PANEL_RECT.width + 80);
    this.animate(() => {
      const t = Math.min(1, (this.clock.nowMs - this.stepSinceMs) / STORY.zoomOutMs);
      const eased = Phaser.Math.Easing.Sine.InOut(t);
      page
        .setPosition(
          Phaser.Math.Linear(from.x, to.x, eased),
          Phaser.Math.Linear(from.y, to.y, eased),
        )
        .setScale(Phaser.Math.Linear(1, small, eased))
        // Al final se funde con la tapa.
        .setAlpha(Math.min(1, (1 - t) / 0.25))
        .setVisible(t < 1);
      black.setAlpha(Math.max(0, 1 - t / 0.45));
      for (const object of later) (object as Phaser.GameObjects.Image).setVisible(t >= 1);
    });
  }

  /** El triangulito de "sigue": en tinta sobre la caja de texto, y claro sobre el negro. */
  private drawCue(onBubble: boolean): void {
    this.cue = this.graphics()
      .fillStyle(onBubble ? COLORS.ink : COLORS.bubble)
      .fillTriangle(-10, -7, 10, -7, 0, 8)
      .setPosition(NEXT_CUE.x, NEXT_CUE.y);
  }

  private drawLayer(layer: Layer): void {
    if (layer.kind === 'backdrop') {
      const image = this.add
        .image(GAME_WIDTH / 2, layer.y, layer.texture)
        .setOrigin(0.5, 0)
        .setScale(1 / RENDER_SCALE);
      this.objects.push(image);
      if (layer.approach) {
        const { zoom, ms } = STORY.approach;
        this.animate(() => image.setScale((1 + zoom * this.eased(ms)) / RENDER_SCALE));
      }
      return;
    }
    if (layer.kind === 'reputationRoll') {
      const view = createRollView(this, layer.x, layer.y, layer.scale);
      this.objects.push(view.container);
      this.roll = { view, sinceMs: this.clock.nowMs };
      this.drainRoll();
      return;
    }
    if (layer.kind === 'board') {
      this.drawBoard(layer);
      return;
    }
    if (layer.kind === 'panel') {
      this.objects.push(createPage(this, layer.texture, layer.rect));
      return;
    }
    if (layer.kind === 'book') {
      this.drawBook(layer);
      return;
    }
    if (layer.kind === 'sprite') {
      const { x, y, fromY } = layer;
      const image = this.add
        .image(x, y, layer.texture)
        .setOrigin(0.5, 1)
        .setScale(1 / RENDER_SCALE);
      this.objects.push(image);
      if (fromY !== undefined) {
        this.animate(() => image.setY(fromY + (y - fromY) * this.eased(STORY.slideMs)));
      }
    }
  }

  private drawBook({ x, y, fromY, turnPage }: Extract<Layer, { kind: 'book' }>): void {
    // La hoja, antes que el libro: queda detrás.
    if (turnPage) {
      const page = this.graphics().setPosition(x, y);
      const { delayMs, ms } = STORY.pageTurn;
      this.animate(() => {
        drawTurningPage(page, (this.clock.nowMs - this.stepSinceMs - delayMs) / ms);
      });
    }
    const book = createBook(this, x, y).setName(BOOK_NAME);
    this.objects.push(book);
    if (fromY !== undefined) {
      this.animate(() => book.setY(fromY + (y - fromY) * this.eased(STORY.slideMs)));
    }
  }

  /** El mismo marcador de la tienda, más grande; la racha, debajo y dando brincos. */
  private drawBoard({ x, y, earned, leftMs, streak }: Extract<Layer, { kind: 'board' }>): void {
    const rect = { x: x - 150, y: y - 55, width: 300, height: 110 };
    const g = this.graphics();
    drawBox(g, rect, streak === null ? COLORS.bubble : COLORS.good, 22);
    g.fillStyle(COLORS.ink).fillCircle(rect.x + 40, y - 20, 20);
    g.fillStyle(COLORS.coin).fillCircle(rect.x + 40, y - 20, 16);
    this.objects.push(
      inkText(this, x + 22, y - 20, `${earned} / ${DAY.goal}`, 36),
      inkText(this, x, y + 25, remainingText(0, leftMs), 30),
    );
    if (streak === null) return;
    const label = this.text(x, y + 88, es.day.streak(streak), 38, '#e0c060');
    this.animate(() => label.setScale(1 + 0.08 * Math.sin(this.clock.nowMs / 160)));
  }

  private animate(move: () => void): void {
    move();
    this.moves.push(move);
  }

  private drawBubble(rect: Rect, content: string, size: number, color = COLORS.bubble): void {
    drawBox(this.graphics(), rect, color);
    const { x, y, width, height } = rect;
    this.objects.push(inkText(this, x + width / 2, y + height / 2, content, size, width - 40));
  }

  /** Una onomatopeya de cómic: grande, torcida y con borde de tinta. */
  private drawSound(content: string, x: number, y: number): void {
    const tilt = (Math.round(x + y) % 2 ? 1 : -1) * 0.12;
    this.text(x, y, content, 52, '#e0c060').setRotation(tilt);
  }

  /** Oscurece la tienda salvo la abuela y su bocadillo, y una mano enseña dónde tocar. */
  private drawSpotlight(): Phaser.GameObjects.Graphics[] {
    const { x, y, width, height } = SPOTLIGHT;
    const left = -(MAX_GAME_WIDTH - GAME_WIDTH) / 2;
    const right = left + MAX_GAME_WIDTH;
    const shade = this.add.graphics().fillStyle(COLORS.outline, 0.68);
    shade.fillRect(left, 0, MAX_GAME_WIDTH, y);
    shade.fillRect(left, y, x - left, height);
    shade.fillRect(x + width, y, right - x - width, height);
    shade.fillRect(left, y + height, MAX_GAME_WIDTH, GAME_HEIGHT - y - height);
    this.hand = this.add.graphics().setPosition(HAND_TIP.x, HAND_TIP.y);
    drawHand(this.hand);
    return [shade, this.hand];
  }

  private drawHint(content: string): void {
    const spotlight = this.drawSpotlight();
    const pansin = this.add
      .image(SHOUTING_PANSIN_X, COUNTER_TOP.normal, PANSIN_TEXTURE)
      .setOrigin(0.5, 1)
      .setScale(1 / RENDER_SCALE);
    const back = this.add.graphics();
    drawBox(back, HINT_BOX, COLORS.bubble);
    const { x, y, width, height } = HINT_BOX;
    const label = inkText(this, x + width / 2, y + height / 2, content, 19, width - 24);
    this.hint = [...spotlight, pansin, back, label];
    for (const object of this.hint) {
      (object as Phaser.GameObjects.Image).setVisible(this.story.isWaitingForTap());
    }
  }

  private drawSkip(): void {
    const first = this.objects.length;
    this.drawBubble(SKIP_BUTTON, es.story.skip, 17, COLORS.button);
    // Por encima de la escena de entrada.
    for (const object of this.objects.slice(first)) (object as Phaser.GameObjects.Text).setDepth(1);
  }

  private graphics(): Phaser.GameObjects.Graphics {
    const g = this.add.graphics();
    this.objects.push(g);
    return g;
  }

  private text(x: number, y: number, content: string, size: number, color: string) {
    const text = addText(this, x, y, content, {
      fontFamily: 'monospace',
      fontStyle: 'bold',
      fontSize: `${size}px`,
      color,
      stroke: '#1e130f',
      strokeThickness: Math.round(size / 5),
    }).setOrigin(0.5);
    this.objects.push(text);
    return text;
  }
}
