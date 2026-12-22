import * as Phaser from 'phaser';
import { COLORS, MICROGAME } from '../config';
import type { Clock } from '../core/clock';
import { es } from '../i18n/es';
import { planMicrogame, type MicrogameOrder, type MicrogamePlan } from '../microgames/launch';
import type { MicrogameDefinition, MicrogameInstance, MicrogameResult } from '../microgames/types';
import type { InputManager } from '../ui/InputManager';
import { followSafeZone } from '../ui/safeZone';
import { createScopedInput, type ScopedInput } from '../ui/scopedInput';
import { addText } from '../ui/text';

export interface MicrogameLaunch extends MicrogameOrder {
  definition: MicrogameDefinition;
  /** Se llama una vez, cuando ya se ha limpiado todo. */
  onResult?(result: MicrogameResult): void;
  /** Solo para el test de contrato: la escena se queda abierta al acabar, para poder revisarla. */
  hold?: boolean;
}

type Phase = 'intro' | 'playing' | 'outcome' | 'closed';

const PANEL_BORDER = 3;
/** Barra de tiempo: en el hueco entre el borde del mostrador y la zona del microjuego. */
const TIMER_HEIGHT = 4;
/** Por encima de lo que dibuje el microjuego. */
const LABEL_DEPTH = 1_000_000;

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
  private lastMs = 0;
  private phaseMs = 0;
  private timer!: Phaser.GameObjects.Graphics;
  private label!: Phaser.GameObjects.Text;

  constructor() {
    super('microgame');
  }

  init(launch: MicrogameLaunch): void {
    this.launch = launch;
    this.clock = this.registry.get('clock') as Clock;
    this.inputManager = this.registry.get('input') as InputManager;
    this.plan = planMicrogame(launch.definition, launch);
    this.result = undefined;
    this.instance = undefined;
    this.playedMs = 0;
    this.phase = 'closed';
  }

  preload(): void {
    this.launch.definition.preload(this);
  }

  create(): void {
    const { definition, product, difficulty, speed } = this.launch;
    const { area, durationMs, variant, rng } = this.plan;
    followSafeZone(this);
    this.add
      .graphics()
      .fillStyle(COLORS.ink)
      .fillRect(area.x, area.y, area.width, area.height)
      .fillStyle(COLORS.microgamePanel)
      .fillRect(
        area.x + PANEL_BORDER,
        area.y + PANEL_BORDER,
        area.width - PANEL_BORDER * 2,
        area.height - PANEL_BORDER * 2,
      );
    this.timer = this.add.graphics();
    this.label = addText(
      this,
      area.x + area.width / 2,
      area.y + area.height / 2,
      definition.instruction,
      {
        fontFamily: 'monospace',
        fontStyle: 'bold',
        fontSize: '64px',
        color: COLORS.text,
        stroke: '#1e130f',
        strokeThickness: 12,
      },
    )
      .setOrigin(0.5)
      .setDepth(LABEL_DEPTH);

    this.inputManager.setActionButtonDeclared(definition.usesActionButton);
    this.scopedInput = createScopedInput(this.inputManager, area);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanUp());

    this.lastMs = this.clock.nowMs;
    this.setPhase('intro');
    this.drawTimer();
    // Avisa a quien quiera mirar la escena antes de que exista el microjuego (test de contrato).
    this.events.emit('before-microgame');
    this.instance = definition.create({
      scene: this,
      difficulty,
      speed,
      rng,
      product,
      variant,
      durationMs,
      input: this.scopedInput,
      area: new Phaser.Geom.Rectangle(area.x, area.y, area.width, area.height),
    });
    void this.instance.result.then((result) => this.finish(result));
  }

  update(): void {
    this.tick();
  }

  /**
   * Avanza lo mismo que haya avanzado el reloj de la tienda, que es quien lo mueve. Así la pausa y la
   * cámara lenta afectan a los dos por igual.
   */
  tick(): void {
    const dtMs = this.clock.nowMs - this.lastMs;
    this.lastMs = this.clock.nowMs;
    // Los tweens y temporizadores de Phaser van con tiempo real: siguen al reloj por su escala.
    const timeScale = this.clock.paused ? 0 : this.clock.timeScale;
    this.tweens.timeScale = timeScale;
    this.time.timeScale = timeScale;
    if (dtMs <= 0 || this.phase === 'closed') return;

    this.phaseMs += dtMs;
    if (this.phase === 'intro') {
      if (this.phaseMs < MICROGAME.introMs) return;
      this.setPhase('playing');
      this.label.setVisible(false);
      this.instance!.start();
    } else if (this.phase === 'playing') {
      this.playedMs += dtMs;
      this.instance!.update(dtMs);
      this.drawTimer();
      if (this.playedMs > this.plan.durationMs + MICROGAME.overtimeMs) {
        console.error(`El microjuego ${this.launch.definition.id} no se resuelve a tiempo`);
        this.finish({ success: false, score: 0, timeLeftMs: 0 });
      }
    } else if (this.phaseMs >= MICROGAME.outcomeMs && !this.launch.hold) {
      this.close();
    }
  }

  /** Destruye el microjuego y corta su entrada. */
  cleanUp(): void {
    this.instance?.destroy();
    this.instance = undefined;
    this.scopedInput.close();
    this.inputManager.setActionButtonDeclared(false);
    this.phase = 'closed';
  }

  private finish(result: MicrogameResult): void {
    if (this.phase !== 'playing') return;
    this.result = result;
    this.setPhase('outcome');
    this.label.setText(result.success ? es.microgameSuccess : es.microgameFailure).setVisible(true);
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
