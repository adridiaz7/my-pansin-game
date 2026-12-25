import type * as Phaser from 'phaser';
import type { BossEvents, BossFight } from '../core/boss';
import type { EventBus } from '../core/events';
import type { InputSource, SimulatedInput } from '../core/input';
import type { Rng } from '../core/rng';
import type { Point } from '../ui/coords';

/**
 * Contrato del juego propio de un jefe (GDD §6.3): uno largo, de unos 45 s y tres fases. Se parece al de
 * los microjuegos, pero aquí el juego lleva su reloj, sus trozos y su pago, y dibuja directamente en la
 * escena de la tienda, encima de la mesa del jefe.
 */
export interface BossGameDefinition {
  /** Cómo se juega, en una o dos frases: se lee antes de empezar. */
  rules: string;
  /** Los sonidos que pide con `ctx.playSound`. */
  sounds: readonly string[];
  /** Carga sus propios dibujos, al arrancar el juego. */
  preload?(scene: Phaser.Scene): void;
  create(ctx: BossGameContext): BossGame;
}

export interface BossGameContext {
  scene: Phaser.Scene;
  /** Su capa: el jefe está en la siguiente, y lo que deba taparlo va de `depth + 4` en adelante. */
  depth: number;
  input: InputSource;
  /**
   * Aquí se avisa de lo que pasa, y la tienda hace el resto:
   * - `pieceAdded`: un trozo más.
   * - `pieceEaten`: uno menos. El jefe hace su manía y suelta su grito, arriba, hacia (500, 60).
   * - `bossEnded`, una sola vez: se cobra, sale el aviso y empieza la despedida.
   *
   * Para añadir avisos propios se convierte de tipo, como en `sculptureGame.ts`.
   */
  bus: EventBus<BossEvents>;
  /** Azar con semilla: nada de Math.random(). */
  rng: Rng;
  /** Multiplicador de tempo del día. */
  speed: number;
  playSound(name: string): void;
}

/** Una pelea en marcha. */
export interface BossGame {
  /** Las reglas, sin Phaser. `phase` es solo para las pruebas y para mirarlo desde fuera. */
  readonly fight: BossFight & { readonly phase: string };
  /** Se ve desde que él se sienta. */
  setVisible(visible: boolean): void;
  /**
   * `playing`: si ya se juega. Antes y después solo se dibuja: en la despedida se sigue viendo la mesa, así
   * que lo que la tape tiene que quitarse solo.
   */
  tick(dtMs: number, playing: boolean): void;
  /** Dónde sale lo que paga. */
  readonly paymentAt: Point;
  /** Un fotograma del bot: juega por la entrada, como un jugador. */
  playToWin(input: SimulatedInput): void;
  /** Suelta la entrada; los dibujos los borra la escena al cerrarse. */
  destroy(): void;
}
