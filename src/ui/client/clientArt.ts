import type { Point, Rect } from '../coords';

/**
 * Datos de dibujo de un cliente, en píxeles de su sprite (GUIA-ARTE §4.2).
 * Solo `texture` es obligatorio: un efecto sin datos no se dibuja.
 */
export interface ClientArt {
  texture: string;
  /** Zonas de piel que se enrojecen al enfadarse. */
  skin?: Rect[];
  brows?: {
    lines: BrowLine[];
    /** Para borrar las cejas originales. */
    erase?: PixelErase[];
  };
  mouth?: {
    /** Centro de la boca. */
    x: number;
    y: number;
    /** Media anchura de la boca gritando. */
    halfWidth: number;
    erase?: PixelErase[];
  };
  /** Esquina superior izquierda de la gota de sudor. */
  sweat?: Point;
  /** Salidas de humo; `direction` es hacia dónde se aleja: -1 izquierda, 1 derecha. */
  smoke?: (Point & { direction: -1 | 1 })[];
}

export interface BrowLine {
  /** Extremo junto a la sien: sube al enfadarse. */
  outerX: number;
  /** Extremo junto a la nariz. */
  innerX: number;
  /** Fila inferior del extremo interior. */
  y: number;
}

/** Cambia por `fill` los píxeles de `area` que tengan alguno de `colors` (hex sin `#`). */
export interface PixelErase {
  area: Rect;
  colors: string[];
  fill: string;
}
