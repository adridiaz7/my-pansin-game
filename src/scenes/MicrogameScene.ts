import * as Phaser from 'phaser';
import type { GameAudio, HeldSound } from '../audio/gameAudio';
import { MOMENTS } from '../audio/moments';
import {
  BLACKOUT,
  COLORS,
  GAME_HEIGHT,
  GAME_WIDTH,
  MAX_GAME_WIDTH,
  MICROGAME,
  MICROGAME_AREA,
} from '../config';
import type { Clock } from '../core/clock';
import { es } from '../i18n/es';
import { planMicrogame, type MicrogameOrder, type MicrogamePlan } from '../microgames/launch';
import type {
  MicrogameContext,
  MicrogameDefinition,
  MicrogameInstance,
  MicrogameResult,
} from '../microgames/types';
import type { InputManager } from '../ui/InputManager';
import { followSafeZone } from '../ui/safeZone';
import type { Rect } from '../ui/coords';
import { lightSpot, type Lights } from '../ui/shop/blackout';
import { Darkness, DARK_TOP } from '../ui/shop/Darkness';
import { createScopedInput, type ScopedInput } from '../ui/scopedInput';
import { addText } from '../ui/text';
import { SHOUT } from '../ui/fonts';

export interface MicrogameLaunch extends MicrogameOrder {
  definition: MicrogameDefinition;
  /** Se llama una vez, cuando ya se ha limpiado todo. */
  onResult?(result: MicrogameResult): void;
  /** Cuánto se ve la instrucción; por defecto, `MICROGAME.introMs`. */
  introMs?: number;
  /** Es parte de una escena: al acabar se cierra sin cartel ni sonido de resultado. */
  seamless?: boolean;
  /**
   * Se llama en cuanto se decide el resultado, sin esperar a que se vea: quien lleva la cuenta no
   * puede arriesgarse a que la paciencia se agote con el "¡BIEN!" en pantalla. Si la pantalla se cierra
   * sin resultado, se llama con `false`. Puede decir cómo enseñar el resultado.
   */
  settle?(success: boolean, playedMs: number): ResultStyle | void;
  /** La pantalla ya está cerrada, haya habido resultado o no. */
  onClosed?(): void;
  /** Solo para el test de contrato: la escena se queda abierta al acabar, para poder revisarla. */
  hold?: boolean;
}

export interface ResultStyle {
  outcomeMs: number;
  /** Rótulo pequeño, para los pasos intermedios. */
  compact: boolean;
}

type Phase = 'intro' | 'playing' | 'outcome' | 'closed';

/** Capas de la mancha de harina, de fuera adentro: cada una suma un poco y el borde queda suave. */
const FLOUR_LAYERS = Array.from({ length: 14 }, (_, i) => 1 - i * 0.026);
const FLOUR_ALPHA = 0.024;
/** Distancia del rótulo de resultado al borde superior: así no tapa el dibujo. */
const RESULT_TOP = 44;
/** Barra de tiempo: en el hueco entre el borde del mostrador y la zona del microjuego. */
const TIMER_HEIGHT = 4;
/** Lo que asoma a cada lado en las pantallas más anchas. */
const SIDE = (MAX_GAME_WIDTH - GAME_WIDTH) / 2;
/** Por encima de lo que dibuje el microjuego. */
const LABEL_DEPTH = 1_000_000;
/** La oscuridad tapa el microjuego, pero no los rótulos ni la barra de tiempo. */
const DARKNESS_DEPTH = LABEL_DEPTH - 1;

/** Lanza un microjuego encima de la tienda y devuelve su resultado. Se abre con `openMicrogame`. */
export class MicrogameScene extends Phaser.Scene {
  phase: Phase = 'closed';
  /** Tiempo jugado, sin contar la instrucción. */
  playedMs = 0;
  result: MicrogameResult | undefined;
  instance: MicrogameInstance | undefined;
  plan!: MicrogamePlan;
  scopedInput!: ScopedInput;

  private launch!: MicrogameLaunch;
  private clock!: Clock;
  private inputManager!: InputManager;
  private audio!: GameAudio;
  private lastMs = 0;
  private phaseMs = 0;
  private readonly held: HeldSound[] = [];
  private settled = false;
  private broken = false;
  private outcomeMs = MICROGAME.outcomeMs;
  private timer!: Phaser.GameObjects.Graphics;
  private darkness!: Darkness;
  private lighting!: Lights;
  private label!: Phaser.GameObjects.Text;

  static readonly KEY = 'microgame';

  constructor() {
    super(MicrogameScene.KEY);
  }

  init(launch: MicrogameLaunch): void {
    this.launch = launch;
    // Lo primero: si algo falla después, al cerrar se avisa igualmente.
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cleanUp();
      this.audio.focus(false);
      launch.onClosed?.();
    });
    this.clock = this.registry.get('clock') as Clock;
    this.inputManager = this.registry.get('input') as InputManager;
    this.audio = this.registry.get('audio') as GameAudio;
    this.audio.focus(true);
    this.plan = planMicrogame(launch.definition, launch);
    this.result = undefined;
    this.instance = undefined;
    this.playedMs = 0;
    this.phase = 'closed';
    this.settled = false;
    this.outcomeMs = MICROGAME.outcomeMs;
  }

  preload(): void {
    this.broken = false;
    try {
      this.launch.definition.preload(this);
    } catch (error) {
      console.error(`El microjuego ${this.launch.definition.id} no ha podido cargar`, error);
      this.broken = true;
    }
  }

  create(): void {
    if (this.broken) {
      this.scene.stop();
      return;
    }
    const { definition, product, difficulty, speed } = this.launch;
    const { area, view, durationMs, variant, rng } = this.plan;
    followSafeZone(this, view);
    this.drawFlour(area);
    this.timer = this.add.graphics().setDepth(LABEL_DEPTH);
    this.darkness = new Darkness(this, DARKNESS_DEPTH);
    this.lighting = this.registry.get('lights') as Lights;
    // Con el dedo, la luz se habría quedado arriba, donde se tocó el pedido.
    if (this.lighting.touch) {
      this.lighting.pointer = { x: area.x + area.width / 2, y: area.y + area.height / 2 };
    }
    this.drawDarkness();
    this.label = addText(
      this,
      area.x + area.width / 2,
      area.y + area.height / 2,
      definition.instruction,
      {
        ...SHOUT,
        fontSize: '64px',
        color: COLORS.text,
        stroke: '#1e130f',
        strokeThickness: 12,
      },
    )
      .setOrigin(0.5)
      .setDepth(LABEL_DEPTH)
      // Sin presentación no hay cartel, ni un fotograma.
      .setVisible(this.launch.introMs !== 0);

    this.inputManager.setActionButtonDeclared(definition.usesActionButton);
    this.scopedInput = createScopedInput(this.inputManager, area, view);

    this.lastMs = this.clock.nowMs;
    this.setPhase('intro');
    this.drawTimer();
    // Avisa a quien quiera mirar la escena antes de que exista el microjuego (test de contrato).
    this.events.emit('before-microgame');
    try {
      const context: MicrogameContext = {
        scene: this,
        difficulty,
        speed,
        rng,
        variant,
        durationMs,
        input: this.scopedInput,
        area: new Phaser.Geom.Rectangle(area.x, area.y, area.width, area.height),
        playSound: (name) => this.playSound(name),
        holdSound: (name) => this.holdSound(name),
      };
      // El plan ya ha comprobado que un paso trae su producto.
      this.instance =
        definition.kind === 'step'
          ? definition.create({ ...context, product: product! })
          : definition.create(context);
    } catch (error) {
      console.error(`El microjuego ${definition.id} no se ha podido crear`, error);
      this.scene.stop();
      return;
    }
    const instance = this.instance;
    // La escena se reutiliza: el resultado de una partida ya destruida no puede cerrar la siguiente.
    void instance.result.then((result) => {
      if (this.instance === instance) this.finish(result);
    });
  }

  update(): void {
    this.tick();
  }

  /**
   * Avanza lo mismo que haya avanzado el reloj de la tienda, que es quien lo mueve. Así la pausa y la
   * cámara lenta afectan a los dos por igual.
   */
  tick(): void {
    this.drawDarkness();
    const dtMs = this.clock.nowMs - this.lastMs;
    this.lastMs = this.clock.nowMs;
    // Los tweens y temporizadores de Phaser van con tiempo real: siguen al reloj por su escala.
    const timeScale = this.clock.paused ? 0 : this.clock.timeScale;
    this.tweens.timeScale = timeScale;
    this.time.timeScale = timeScale;
    if (dtMs <= 0 || this.phase === 'closed' || !this.instance) return;

    this.phaseMs += dtMs;
    if (this.phase === 'intro') {
      if (this.phaseMs < (this.launch.introMs ?? MICROGAME.introMs)) return;
      this.setPhase('playing');
      this.label.setVisible(false);
      this.instance!.start();
    } else if (this.phase === 'playing') {
      // Se mira antes de avanzar: el resultado llega por una promesa, ya pasado el fotograma, y después de
      // un salto de tiempo parecería colgado uno que acaba de terminar.
      if (this.playedMs > this.plan.durationMs + MICROGAME.overtimeMs) {
        console.error(`El microjuego ${this.launch.definition.id} no se resuelve a tiempo`);
        this.finish({ success: false, score: 0, timeLeftMs: 0 });
        return;
      }
      this.playedMs += dtMs;
      this.instance!.update(dtMs);
      this.drawTimer();
    } else if (this.phaseMs >= this.outcomeMs && !this.launch.hold) {
      this.close();
    }
  }

  /** Destruye el microjuego y corta su entrada. */
  cleanUp(): void {
    this.instance?.destroy();
    for (const sound of this.held.splice(0)) sound.stop();
    this.instance = undefined;
    this.scopedInput?.close();
    this.inputManager.setActionButtonDeclared(false);
    this.phase = 'closed';
    if (!this.settled) {
      this.settled = true;
      this.launch.settle?.(false, this.playedMs);
    }
  }

  private finish(result: MicrogameResult): void {
    if (this.phase !== 'playing') return;
    this.result = result;
    this.setPhase('outcome');
    this.settled = true;
    const style = this.launch.settle?.(result.success, this.playedMs);
    if (this.launch.seamless) {
      this.outcomeMs = 0;
      return;
    }
    this.outcomeMs = style?.outcomeMs ?? MICROGAME.outcomeMs;
    this.audio.play(result.success ? MOMENTS.success : MOMENTS.failure, 0, 'action');
    this.label
      .setText(result.success ? es.microgameSuccess : es.microgameFailure)
      .setFontSize(style?.compact ? 36 : 48)
      .setY(this.plan.area.y + RESULT_TOP)
      .setVisible(true);
  }

  private close(): void {
    this.cleanUp();
    const { onResult } = this.launch;
    const result = this.result!;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => onResult?.(result));
    this.scene.stop();
  }

  private setPhase(phase: Phase): void {
    this.phase = phase;
    this.phaseMs = 0;
  }

  /** Solo los declarados: así el test de contrato caza los que estén mal escritos. */
  private playSound(name: string): void {
    const { id, sounds } = this.launch.definition;
    if (sounds.includes(name)) this.audio.play(name, 0, 'action');
    else console.error(`El microjuego ${id} no declara el sonido "${name}"`);
  }

  private holdSound(name: string): HeldSound {
    const { id, sounds } = this.launch.definition;
    if (!sounds.includes(name)) {
      console.error(`El microjuego ${id} no declara el sonido "${name}"`);
    }
    const sound = this.audio.hold(name);
    this.held.push(sound);
    return sound;
  }

  /** Superficie común bajo cualquier microjuego, directamente sobre la madera del mostrador. */
  private drawFlour({ x, y, width, height }: MicrogamePlan['area']): void {
    const g = this.add.graphics().fillStyle(COLORS.flour, FLOUR_ALPHA);
    for (const size of FLOUR_LAYERS) {
      const [w, h] = [width * size, height * size];
      g.fillRoundedRect(x + (width - w) / 2, y + (height - h) / 2, w, h, h * 0.45);
    }
  }

  /** La zona que oscurece esta escena; el resto le toca a la tienda, que tiene el botón de acción. */
  static darkRect(usesActionButton: boolean): Rect {
    const { withButton } = MICROGAME_AREA.normal;
    const right = usesActionButton ? withButton.x + withButton.width : GAME_WIDTH + SIDE;
    return { x: -SIDE, y: DARK_TOP, width: right + SIDE, height: GAME_HEIGHT - DARK_TOP };
  }

  private drawDarkness(): void {
    const { level, touch } = this.lighting;
    if (level === 0 || this.phase === 'closed') return this.darkness.hide();
    const { id, usesActionButton } = this.launch.definition;
    const spot = lightSpot(this.lighting, { id, usesActionButton, area: this.plan.area });
    const alpha = level * (touch ? BLACKOUT.alpha.touch : BLACKOUT.alpha.mouse);
    this.darkness.cover(MicrogameScene.darkRect(usesActionButton), spot, alpha);
  }

  /** Para que la tienda no oscurezca lo mismo otra vez. */
  get usesActionButton(): boolean {
    return this.launch.definition.usesActionButton;
  }

  private drawTimer(): void {
    const { area, durationMs } = this.plan;
    const left = Phaser.Math.Clamp(1 - this.playedMs / durationMs, 0, 1);
    const y = area.y - TIMER_HEIGHT - 1;
    this.timer
      .clear()
      .fillStyle(COLORS.ink)
      .fillRect(area.x, y, area.width, TIMER_HEIGHT)
      .fillStyle(left > 0.3 ? COLORS.timer : COLORS.timerLow)
      .fillRect(area.x, y, area.width * left, TIMER_HEIGHT);
  }
}

/** Abre un microjuego encima de la tienda, que sigue en marcha. */
export function openMicrogame(game: Phaser.Game, launch: MicrogameLaunch): void {
  game.scene.start('microgame', launch);
}
