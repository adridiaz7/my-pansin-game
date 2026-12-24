/**
 * Entrada abstracta (ESPECIFICACIONES §3.1): el juego recibe acciones, no teclas ni eventos del navegador.
 * Aquí solo están los tipos; las implementaciones llegan en T0.4.
 */

/** Posición en píxeles de juego (0–960, 0–540), no de pantalla. */
export interface PointerPosition {
  x: number;
  y: number;
  /** Distingue los dedos en pantallas multitáctiles. */
  pointerId: number;
}

export type Direction = -1 | 0 | 1;

/** Datos que acompañan a cada acción. */
export interface InputEvents {
  pointerDown: PointerPosition;
  pointerMove: PointerPosition;
  pointerUp: PointerPosition & {
    /** true si no lo soltó el jugador (pérdida de foco, gesto del sistema…): no cuenta como jugada. */
    cancelled?: boolean;
  };
  /** Flechas o A y D: -1 izquierda, 1 derecha, 0 al soltar. Es una comodidad: todo se juega con puntero. */
  steer: { direction: Direction };
  /** Pulsar o machacar: Espacio o botón táctil. No lleva datos. */
  action: undefined;
}

export type InputEventName = keyof InputEvents;

/** Lo que ve un microjuego: solo puede escuchar. */
export interface InputSource {
  /** Se suscribe a una acción y devuelve la función que cancela la suscripción. */
  on<K extends InputEventName>(event: K, handler: (data: InputEvents[K]) => void): () => void;
}

/** Entrada para tests y bot: además de escuchar, permite simular al jugador. */
export interface SimulatedInput extends InputSource {
  pointerDown(position: PointerPosition): void;
  pointerMove(position: PointerPosition): void;
  pointerUp(position: PointerPosition): void;
  steer(direction: Direction): void;
  action(): void;
}
