import type * as Phaser from 'phaser';
import type { ProductId } from '../../core/recipes';

/** Sitio para el producto dentro del bocadillo, por encima de los puntos de los pasos. */
export const ICON_BOX = { width: 78, height: 64 };

/**
 * La imagen de cada producto, centrada en (0, 0): `assets/sprites/producto_<id>.webp`, que se genera
 * con su ficha de `tools/objetos/`. Entra entera en `ICON_BOX` sin deformarse y sin ampliarse.
 */
export function productIcon(scene: Phaser.Scene, product: ProductId): Phaser.GameObjects.Image {
  const icon = scene.add.image(0, 0, `producto_${product}`);
  // Los archivos van al doble de su tamaño en el juego: de ahí el tope de 0,5.
  return icon.setScale(Math.min(0.5, ICON_BOX.width / icon.width, ICON_BOX.height / icon.height));
}
