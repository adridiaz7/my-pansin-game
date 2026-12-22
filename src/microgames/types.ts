import type * as Phaser from 'phaser';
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

/** Ficha de un microjuego: qué es y cómo se crea. */
export interface MicrogameDefinition {
  /** Igual que el nombre de su carpeta: 'hornear', 'amasar'… */
  id: string;
  /** Nombre visible. */
  name: string;
  /** De 1 a 3 palabras en pantalla: "¡SÁCALO!". */
  instruction: string;
  /** true si usa la acción de pulsar o machacar (Espacio o botón táctil). */
  usesActionButton: boolean;
  /** Cuántas variantes tiene (al menos 2); `ctx.variant` va de 0 a `variants - 1`. */
  variants: number;
  /** Productos que sabe preparar; la tienda no le pedirá otros. */
  products: readonly ProductId[];
  /** Duración a dificultad 1. */
  baseDurationMs: number;
  /** Pedido especial de fin de jornada (más largo). */
  isBoss?: boolean;
  /** Tempo, si va al ritmo de la música. */
  bpm?: number;
  /** Carga sus propios assets. */
  preload(scene: Phaser.Scene): void;
  create(ctx: MicrogameContext): MicrogameInstance;
}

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
  /** Qué se está preparando: siempre uno de los declarados en `products`. */
  product: ProductId;
  /** Variante sorteada (dirección, obstáculos, aspecto…). */
  variant: number;
  durationMs: number;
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
