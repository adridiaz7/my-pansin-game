import type { MoodState } from '../../core/patience';
import type { Point } from '../coords';

/** Tamaño de un cliente en el juego; su archivo mide el doble (ESPECIFICACIONES §7). */
export const CLIENT_SPRITE = { width: 132, height: 108 };

/**
 * Datos de dibujo de un cliente (GUIA-ARTE §4.2). Las posiciones van en píxeles de juego dentro
 * del sprite, con (0, 0) arriba a la izquierda. Solo `sprites` es obligatorio: un efecto sin datos
 * no se dibuja.
 */
export interface ClientArt {
  /**
   * Clave de la textura de cada estado; el gesto ya viene dibujado en ella. `happy`: al irse servido; si
   * falta, se va con la cara tranquila.
   */
  sprites: Record<MoodState, string> & { happy?: string };
  /** Punta superior de la gota de sudor. */
  sweat?: Point;
  /** Salidas de humo; `direction` es hacia dónde se aleja: -1 izquierda, 1 derecha. */
  smoke?: (Point & { direction: -1 | 1 })[];
}
