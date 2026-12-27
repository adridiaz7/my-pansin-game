import * as Phaser from 'phaser';
import type { GameAudio } from '../audio/gameAudio';
import { MOMENTS, STORY_STEP_SOUNDS, storySound } from '../audio/moments';
import { RECORDED_NAMES } from '../audio/recorded';
import { createTalk, pansinLine, type Talk } from '../audio/talk';
import {
  ANOCHE,
  AUDIO,
  COLORS,
  DAY,
  ENTRADA,
  GAME_HEIGHT,
  GAME_WIDTH,
  MAX_GAME_WIDTH,
  PORTAZO,
  RENDER_SCALE,
  REPUTATION,
  STORY,
} from '../config';
import type { Clock } from '../core/clock';
import type { PointerPosition } from '../core/input';
import { anocheFrame, anocheSounds } from '../ui/story/anoche';
import { AnocheView } from '../ui/story/AnocheView';
import { entradaFrame, entradaSounds } from '../ui/story/entrada';
import { EntradaView } from '../ui/story/EntradaView';
import { moveMustache } from '../ui/story/mustache';
import { endingEndMs, endingFrame, endingSounds } from '../ui/story/ending';
import { EndingView } from '../ui/story/EndingView';
import { isInside, type Point, type Rect } from '../ui/coords';
import { drawBubble } from '../ui/bubble';
import { isShout } from '../ui/bubbleShape';
import { Hud } from '../ui/day/Hud';
import { inkText, lineText } from '../ui/day/panelParts';
import { remainingText } from '../ui/day/dayText';
import type { InputManager } from '../ui/InputManager';
import { followSafeZone } from '../ui/safeZone';
import { BOOK, BOOK_SCALE, createBook, createPage, drawTurningPage } from '../ui/story/bookArt';
import { drawSkipIcon, placeControls } from '../ui/story/controls';
import { drawHand } from '../ui/story/hand';
import { drawShade } from '../ui/story/shade';
import { portazoFrame, portazoSounds } from '../ui/story/portazo';
import { PortazoView } from '../ui/story/PortazoView';
import {
  HAND_TIP,
  LESSON_CUE,
  NEXT_CUE,
  OPTION_BUBBLES,
  OPTION_BUTTONS,
  OPTION_TAILS,
  PAIR_SPOTLIGHT,
  POINTERS,
  QUESTION_BOX,
  SPOTLIGHT,
  SHOUT_BOX,
  STORY_CONTROLS,
  TEACHER,
  TEACHER_BOX,
  TEACHER_TAIL,
  TEXT_BOX,
  type ControlsPlace,
} from '../ui/story/storyLayout';
import { createStoryPlayer, type StoryPlayer } from '../ui/story/storyPlayer';
import {
  BATHROOM_TEXTURE,
  EMPTY_SHOP_TEXTURE,
  PANEL_RECT,
  PANSIN_POSES,
  STORY_STEPS,
  type Bubble,
  type Layer,
  type Lesson,
  type StoryStep,
} from '../ui/story/storySteps';
import { addText } from '../ui/text';
import { SHOUT } from '../ui/fonts';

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
  /** Cuántos clientes del pedido guiado se han servido ya: cada uno tiene su pista. */
  servedCount(): number;
  onFinished(skipped: boolean): void;
}

/** De cuántos pasos se va calculando la voz por adelantado. */
const VOICES_AHEAD = 6;

/** Para encontrar el libro cuando la viñeta encoge hasta él. */
const BOOK_NAME = 'book';

/** Al cruzar de un decorado a otro sin cortes, el que queda puesto. */
const LANDS_ON: Readonly<Record<string, string>> = {
  entrada: BATHROOM_TEXTURE,
  portazo: EMPTY_SHOP_TEXTURE,
};

/**
 * La historia del principio, paso a paso, por encima de la tienda. Durante el pedido guiado se hace
 * transparente y solo deja el grito de Pansin y el botón de saltar.
 */
export class StoryScene extends Phaser.Scene {
  static readonly KEY = 'story';

  private player!: StoryPlayer;
  private story!: StoryData;
  private clock!: Clock;
  private talk!: Talk;
  /** Ya se ha dicho la frase del paso. */
  private spoken = false;
  /** En el pedido guiado, si la pista se veía ya: la dice cada vez que sale. */
  private hinting = false;
  private lastMs = 0;
  private drawn = '';
  private objects: Phaser.GameObjects.GameObject[] = [];
  private hint: Phaser.GameObjects.GameObject[] = [];
  private cue: Phaser.GameObjects.Graphics | undefined;
  /** Dónde está quieto el triangulito de seguir; da saltitos sobre ese punto. */
  private cueY = 0;
  /** El marcador de verdad, al explicarlo. */
  private hud: { view: Hud; lesson: Lesson } | undefined;
  private hand: Phaser.GameObjects.Graphics | undefined;
  private handY = 0;
  /** Qué pista está puesta. */
  private hintIndex = 0;
  private controls: ControlsPlace = 'top';
  /** Lo que se mueve en este paso; van con el reloj del juego, así que la pausa los para. */
  private moves: (() => void)[] = [];
  private stepId = '';
  private stepSinceMs = 0;
  /** Cuántas onomatopeyas del paso han sonado ya. */
  private heard = 0;
  private finished = false;
  /** El decorado del último paso, para saber si el siguiente cambia de sitio. */
  private arrival = { id: '', backdrop: '', isNew: false };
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
    this.talk = createTalk(this.audio, () => this.clock.nowMs);
    this.spoken = this.hinting = false;
    this.lastMs = this.clock.nowMs;
    this.drawn = '';
    this.objects = [];
    this.hint = [];
    this.cue = this.hud = this.hand = undefined;
    this.finished = false;
    this.moves = [];
    this.stepId = '';
    this.heard = 0;
    this.arrival = { id: '', backdrop: '', isNew: false };

    const input = this.registry.get('input') as InputManager;
    const off = input.on('pointerDown', (position) => this.tap(position));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      off();
      placeControls(this, undefined);
    });
    this.refresh();
  }

  update(): void {
    const dtMs = this.clock.nowMs - this.lastMs;
    this.player.advance(dtMs);
    this.lastMs = this.clock.nowMs;
    this.tickCutscene(dtMs);
    this.refresh();
    this.speak();
    const now = this.clock.nowMs;
    this.cue?.setY(this.cueY + Math.sin(now / 180) * 3);
    // La mano da toquecitos: sube hasta lo que señala y se retira.
    this.hand?.setY(this.handY + Math.abs(Math.sin(now / 260)) * 16);
    this.updateHud(dtMs);
    for (const move of this.moves) move();
  }

  /** Todo lo que se lee en la historia lo dice Pansin. */
  private speak(): void {
    const { step } = this.player;
    if (this.finished || !step || step.kind === 'cutscene') return;
    if (step.kind === 'guidedOrder') {
      const waiting = this.story.isWaitingForTap();
      if (waiting && !this.hinting) this.talk.say(pansinLine(step.hints[this.hintIndex]!));
      this.hinting = waiting;
      return;
    }
    // Con el plano alejándose, el bocadillo aún no se ve.
    const zooming = step.kind === 'show' && step.zoomOut !== undefined;
    const readyMs = this.stepSinceMs + (zooming ? STORY.zoomOutMs : 0);
    if (this.spoken || !step.text || this.clock.nowMs < readyMs) return;
    this.spoken = true;
    this.talk.say(pansinLine(step.text));
  }

  /** Las de los pasos que vienen, para que estén listas al llegar. */
  private prepareVoices(steps: readonly StoryStep[], from: number): void {
    for (const step of steps.slice(from, from + VOICES_AHEAD)) {
      const text = 'text' in step ? step.text : undefined;
      const lines = step.kind === 'guidedOrder' ? step.hints : text ? [text] : [];
      for (const line of lines) this.talk.prepare(pansinLine(line));
    }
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

  private openCutscene({ id, ending: money }: CutsceneStep): Cutscene {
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
    if (id === 'entrada') {
      const view = new EntradaView(this);
      return {
        ms: 0,
        endMs: ENTRADA.at.end,
        sounds: entradaSounds,
        show: (ms) => view.show(entradaFrame(ms)),
        destroy: () => view.destroy(),
      };
    }
    if (id === 'portazo') {
      const view = new PortazoView(this);
      return {
        ms: 0,
        endMs: PORTAZO.at.end,
        sounds: portazoSounds,
        show: (ms) => view.show(portazoFrame(ms)),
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

  /** El marcador, quieto salvo el rollo: se gasta hasta el cartón, espera un poco y vuelve a estar entero. */
  private updateHud(dtMs: number): void {
    if (!this.hud) return;
    const { view, lesson } = this.hud;
    const { points, earned, leftMs, streak } = lesson;
    const progress = ((this.clock.nowMs - this.stepSinceMs) / STORY.rollDrainMs) % 1.35;
    const left = points === 'reputation' ? Math.max(0, 1 - progress) : 1;
    view.update(
      {
        reputation: REPUTATION.max * left,
        earned,
        goal: DAY.goal,
        time: remainingText(0, leftMs),
        closed: false,
        hurry: false,
        streak,
        rush: false,
      },
      dtMs,
    );
  }

  /** Ya están todos servidos: sigue la historia. */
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
    if (isInside(position, STORY_CONTROLS[this.controls].skip.zone)) {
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
      this.talk.hush();
      this.story.onFinished(this.player.skipped);
      return;
    }
    // Servido uno, la pista del siguiente.
    if (step.kind === 'guidedOrder' && step.id === this.stepId) {
      const served = Math.min(this.story.servedCount(), step.hints.length - 1);
      if (served !== this.hintIndex) this.drawHint(step, served);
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
      if (this.spoken) this.talk.hush();
      this.spoken = false;
      const steps = this.story.steps ?? STORY_STEPS;
      this.prepareVoices(steps, steps.indexOf(step));
      const sound = STORY_STEP_SOUNDS[step.id];
      if (sound) this.audio.play(sound);
    }
    this.stepId = step.id;
    this.playNewSounds(step);
    this.moves = [];

    for (const object of [...this.objects, ...this.hint]) object.destroy();
    this.objects = [];
    this.hint = [];
    this.cue = this.hud = this.hand = undefined;
    this.cutscene?.destroy();
    this.cutscene = undefined;
    // El marcador ocupa la esquina de los botones: al explicarlo, se apartan.
    this.controls = step.kind === 'show' && step.lesson ? 'low' : 'top';
    placeControls(this, this.controls);
    if (step.kind === 'cutscene') {
      this.cutscene = this.openCutscene(step);
      this.cutscene.show(0);
      this.arrival = { id: step.id, backdrop: LANDS_ON[step.id] ?? '', isNew: false };
      this.drawSkip();
    } else if (step.kind === 'guidedOrder') {
      this.drawHint(step, 0);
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
    if (step.kind === 'show' && step.lesson) {
      this.drawLesson(step.lesson, step.text!);
      return;
    }
    this.graphics()
      .fillStyle(COLORS.outline)
      .fillRect(-(MAX_GAME_WIDTH - GAME_WIDTH) / 2, 0, MAX_GAME_WIDTH, GAME_HEIGHT);
    for (const layer of step.layers) this.drawLayer(layer);

    this.drawArrival(step);
    if (step.kind === 'choice') {
      const first = this.objects.length;
      this.drawLine(step.bubble?.rect ?? QUESTION_BOX, step.text, step.bubble ? 26 : 32);
      step.options.forEach((label, i) => {
        const { x, y, width, height } = OPTION_BUBBLES[i]!;
        drawBubble(this.graphics(), OPTION_BUBBLES[i]!, { tail: OPTION_TAILS[i]! });
        this.objects.push(inkText(this, x + width / 2, y + height / 2 - 3, label, 21));
      });
      this.riseFrom(first);
      return;
    }
    const first = this.objects.length;
    for (const sound of step.sounds?.slice(0, this.player.visibleSounds) ?? []) {
      this.drawSound(sound.text, sound.x, sound.y);
    }
    // Las frases largas, más pequeñas: en tres líneas rozarían el triangulito de seguir.
    const bubble = this.objects.length;
    if (step.text && step.bubble) this.drawSpeech(step.bubble, step.text);
    else if (step.text) this.drawLine(TEXT_BOX, step.text, step.text.length > 90 ? 24 : 31);
    // Al alejarse del libro, el texto ya espera a que llegue el plano.
    if (step.text && !step.zoomOut) this.riseFrom(bubble);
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

  /** Sobre la tienda y el marcador de verdad: todo a oscuras menos lo que se explica. */
  private drawLesson(lesson: Lesson, content: string): void {
    this.arrival = { id: '', backdrop: '', isNew: false };
    const before = new Set(this.children.list);
    const view = new Hud(this, 0);
    this.objects.push(...this.children.list.filter((object) => !before.has(object)));
    this.hud = { view, lesson };
    this.updateHud(0);
    const { light, hand } = POINTERS[lesson.points];
    const pansin = this.drawTeacher();
    this.objects.push(drawShade(this, light), pansin, this.drawPointer(hand));
    // La mano y la sombra se crean después: Pansin, por encima de la sombra.
    this.children.bringToTop(pansin);
    moveMustache(this, pansin, () => this.talk.mouth('pansin'));
    const first = this.objects.length;
    this.drawSpeech({ rect: TEACHER_BOX, tail: TEACHER_TAIL }, content);
    this.riseFrom(first);
    this.drawCue(true, LESSON_CUE);
  }

  /** Decorado nuevo: sale de la oscuridad. Si es el mismo, sigue todo como estaba. */
  private drawArrival(step: Extract<StoryStep, { kind: 'show' | 'choice' }>): void {
    const backdrop = step.layers.find((layer) => layer.kind === 'backdrop')?.texture ?? '';
    if (step.id !== this.arrival.id) {
      this.arrival = { id: step.id, backdrop, isNew: backdrop !== this.arrival.backdrop };
    }
    const slow =
      step.kind === 'show' && (step.zoomOut !== undefined || step.fadeInMs !== undefined);
    if (!this.arrival.isNew || !backdrop || slow) return;
    const black = this.graphics()
      .fillStyle(COLORS.outline)
      .fillRect(-(MAX_GAME_WIDTH - GAME_WIDTH) / 2, 0, MAX_GAME_WIDTH, GAME_HEIGHT);
    this.animate(() => black.setAlpha(1 - this.eased(STORY.enter.sceneMs)));
  }

  /** Un bocadillo con rabito, hacia quien habla sin que se le vea. */
  private drawSpeech({ rect, tail }: Bubble, content: string): void {
    drawBubble(this.graphics(), rect, { ...(tail && { tail }), shout: isShout(content) });
    const { x, y, width, height } = rect;
    const size = content.length < 30 ? 34 : content.length < 100 ? 27 : 23;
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
    const to = { x: book.x, y: book.y - (BOOK.height * BOOK_SCALE) / 2 };
    const small = (BOOK.width * BOOK_SCALE) / (PANEL_RECT.width + 80);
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
  private drawCue(onBubble: boolean, { x, y } = NEXT_CUE): void {
    this.cueY = y;
    this.cue = this.graphics()
      .fillStyle(onBubble ? COLORS.ink : COLORS.bubble)
      .fillTriangle(-10, -7, 10, -7, 0, 8)
      .setPosition(x, y);
  }

  private drawLayer(layer: Layer): void {
    if (layer.kind === 'backdrop') {
      const image = this.add
        .image(GAME_WIDTH / 2, layer.y, layer.texture)
        .setOrigin(0.5, 0)
        .setScale(1 / RENDER_SCALE);
      if (layer.fromY !== undefined) {
        const from = (layer.fromY - layer.y) * RENDER_SCALE;
        image.setCrop(0, from, image.width, image.height - from);
      }
      this.objects.push(image);
      return;
    }
    if (layer.kind === 'panel') {
      this.turnTo(createPage(this, layer.texture, layer.rect));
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
      moveMustache(this, image, () => this.talk.mouth('pansin'));
      this.objects.push(image);
      if (fromY !== undefined) {
        this.animate(() => image.setY(fromY + (y - fromY) * this.eased(STORY.slideMs)));
      }
    }
  }

  /** Cada viñeta entra desde la derecha, como al pasar la página. */
  private turnTo(page: Phaser.GameObjects.Container): void {
    const { pageMs, pagePx } = STORY.enter;
    const { x } = page;
    this.objects.push(page);
    this.animate(() => {
      const t = this.eased(pageMs);
      page
        .setX(x + pagePx * (1 - t))
        .setAngle(3 * (1 - t))
        .setAlpha(t);
    });
  }

  /** Lo pintado desde `first` sube a su sitio al empezar el paso. */
  private riseFrom(first: number): void {
    const { bubbleMs, bubblePx } = STORY.enter;
    const rising = this.objects.slice(first).map((object) => {
      const item = object as Phaser.GameObjects.Text;
      return { item, y: item.y };
    });
    this.animate(() => {
      const t = this.eased(bubbleMs);
      for (const { item, y } of rising) item.setY(y + bubblePx * (1 - t)).setAlpha(t);
    });
  }

  private drawBook({ x, y, fromY, turnPage }: Extract<Layer, { kind: 'book' }>): void {
    // La hoja, antes que el libro: queda detrás.
    if (turnPage) {
      const page = this.graphics().setPosition(x, y).setScale(BOOK_SCALE);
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

  private animate(move: () => void): void {
    move();
    this.moves.push(move);
  }

  /** Lo que se dice. */
  private drawLine(rect: Rect, content: string, size: number): void {
    drawBubble(this.graphics(), rect, { shout: isShout(content) });
    const { x, y, width, height } = rect;
    this.objects.push(lineText(this, x + width / 2, y + height / 2, content, size, width - 50));
  }

  /** Una onomatopeya de cómic: grande, torcida y con borde de tinta. */
  private drawSound(content: string, x: number, y: number): void {
    const tilt = (Math.round(x + y) % 2 ? 1 : -1) * 0.12;
    this.text(x, y, content, 52, '#e0c060').setRotation(tilt);
  }

  /** Pansin, asomado de cuerpo entero para explicar algo. */
  private drawTeacher(): Phaser.GameObjects.Image {
    return this.add
      .image(TEACHER.x, TEACHER.y, PANSIN_POSES.calm)
      .setOrigin(0.5, 1)
      .setScale(1 / RENDER_SCALE);
  }

  /** Una mano que da toquecitos en `tip`. */
  private drawPointer(tip: Point): Phaser.GameObjects.Graphics {
    this.hand = this.add.graphics().setPosition(tip.x, tip.y);
    this.handY = tip.y;
    drawHand(this.hand);
    return this.hand;
  }

  /** La pista del cliente número `index`: a quién mirar, dónde tocar y lo que dice Pansin. */
  private drawHint({ clients, hints }: GuidedStep, index: number): void {
    for (const object of this.hint) object.destroy();
    this.hintIndex = index;
    const content = hints[index]!;
    const waiting = clients.length - index > 1;
    const lights = [
      drawShade(this, waiting ? PAIR_SPOTLIGHT : SPOTLIGHT),
      this.drawPointer(HAND_TIP),
    ];
    const pansin = this.drawTeacher();
    moveMustache(this, pansin, () => this.talk.mouth('pansin'));
    const back = this.add.graphics();
    const box = isShout(content) ? SHOUT_BOX : TEACHER_BOX;
    drawBubble(back, box, { tail: TEACHER_TAIL, shout: isShout(content) });
    const { x, y, width, height } = box;
    const label = lineText(this, x + width / 2, y + height / 2, content, 26, width - 44);
    this.hint = [...lights, pansin, back, label];
  }

  private drawSkip(): void {
    // Por encima de las escenas.
    this.objects.push(drawSkipIcon(this, this.controls).setDepth(1));
  }

  private graphics(): Phaser.GameObjects.Graphics {
    const g = this.add.graphics();
    this.objects.push(g);
    return g;
  }

  private text(x: number, y: number, content: string, size: number, color: string) {
    const text = addText(this, x, y, content, {
      ...SHOUT,
      fontSize: `${size}px`,
      color,
      stroke: '#1e130f',
      strokeThickness: Math.round(size / 5),
    }).setOrigin(0.5);
    this.objects.push(text);
    return text;
  }
}
