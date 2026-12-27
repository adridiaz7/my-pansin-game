import type * as Phaser from 'phaser';
import type { HeldSound } from '../audio/gameAudio';
import type { InputSource, SimulatedInput } from '../core/input';
import type { ProductId } from '../core/recipes';
import type { Rng } from '../core/rng';

/** Contrato de microjuego (ESPECIFICACIONES §6). */

export type Difficulty = 1 | 2 | 3;

export interface MicrogameResult {
  success: boolean;
  score: number;
  timeLeftMs: number;
}

/** Lo que tienen en común todas las fichas. */
interface BaseDefinition {
  /** Igual que el nombre de su carpeta: 'hornear', 'amasar'… */
  id: string;
  /** Nombre visible. */
  name: string;
  /** De 1 a 3 palabras en pantalla: "¡SÁCALO!". */
  instruction: string;
  /** true si usa la acción de pulsar o machacar (Espacio o botón táctil). */
  usesActionButton: boolean;
  /**
   * No cabe en la zona del jefe, más estrecha: allí se dibuja a su tamaño de siempre y se encoge entero.
   * Lo que se encoge también es más difícil de tocar: solo si no hay más remedio.
   */
  needsFullWidth?: boolean;
  /** Cuántas variantes tiene (al menos 2); `ctx.variant` va de 0 a `variants - 1`. */
  variants: number;
  /** Nombres de los sonidos que pide con `ctx.playSound`; vacío si no usa ninguno. */
  sounds: readonly string[];
  /** Duración a dificultad 1. */
  baseDurationMs: number;
  /** Hasta qué velocidad se puede ganar, si acelerar solo le quita tiempo; sin él, no hay tope. */
  maxSpeed?: number;
  /** Pedido especial de fin de jornada (más largo). */
  isBoss?: boolean;
  /** Tempo, si va al ritmo de la música. */
  bpm?: number;
  /** Carga sus propios assets. */
  preload(scene: Phaser.Scene): void;
}

/** Un paso de una receta: prepara algo, así que declara qué sabe preparar. */
export interface StepDefinition extends BaseDefinition {
  kind: 'step';
  /** La tienda no le pedirá otros. */
  products: readonly ProductId[];
  create(ctx: StepContext): MicrogameInstance;
}

/** Un imprevisto (GDD §6.7): irrumpe en cualquier pedido y no sabe cuál es. */
export interface IncidentDefinition extends BaseDefinition {
  kind: 'incident';
  create(ctx: MicrogameContext): MicrogameInstance;
}

/** Ficha de un microjuego: qué es y cómo se crea. `kind` dice de cuál de los dos tipos es. */
export type MicrogameDefinition = StepDefinition | IncidentDefinition;

/** Todo lo que el juego le presta al microjuego. */
export interface MicrogameContext {
  scene: Phaser.Scene;
  /** Más dificultad: más velocidad, menos margen y más distracciones. */
  difficulty: Difficulty;
  /** Multiplicador global de tempo; sube durante la jornada. */
  speed: number;
  /** Azar con semilla: nada de Math.random(). */
  rng: Rng;
  input: InputSource;
  /** Única zona donde puede dibujar; el resto muestra la tienda. */
  area: Phaser.Geom.Rectangle;
  /** Variante sorteada (dirección, obstáculos, aspecto…). */
  variant: number;
  durationMs: number;
  /** Hace sonar uno de los declarados en `sounds`. Hasta la T1.13 no se oye nada. */
  playSound(name: string): void;
  /** Uno de los declarados, sin parar hasta que se pare (al cerrar, se para solo). */
  holdSound(name: string): HeldSound;
}

export interface StepContext extends MicrogameContext {
  /** Qué se está preparando: siempre uno de los declarados en `products`. */
  product: ProductId;
}

/** Una partida concreta de un microjuego. */
export interface MicrogameInstance {
  start(): void;
  update(dtMs: number): void;
  /** Se resuelve una sola vez, al acertar, fallar o agotar el tiempo. */
  result: Promise<MicrogameResult>;
  /** Limpia todo lo que creó: objetos, tweens, sonidos y eventos. */
  destroy(): void;
  /**
   * Solo para tests: el bot gana usando la misma entrada abstracta que el jugador.
   * Se llama una vez por fotograma, antes de `update`: mira el estado y decide si actúa ahora.
   */
  testHooks: {
    playToWin(input: SimulatedInput): void;
  };
}
