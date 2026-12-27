import type * as Phaser from 'phaser';

interface StampLook {
  angle?: number;
  alpha?: number;
  tint?: number;
}

/**
 * Un dibujo que se repite un número variable de veces en cada fotograma: las bocanadas de humo, los golpes de
 * crema. En vez de crear y destruir imágenes, se reaprovechan las del fotograma anterior.
 */
export class Stamps {
  readonly layer: Phaser.GameObjects.Container;
  private readonly images: Phaser.GameObjects.Image[] = [];
  private used = 0;

  constructor(private readonly scene: Phaser.Scene) {
    this.layer = scene.add.container(0, 0);
  }

  /** Empieza de cero: lo que no se vuelva a poner deja de verse. */
  clear(): this {
    this.used = 0;
    for (const image of this.images) image.setVisible(false);
    return this;
  }

  /** Con el centro en (x, y). */
  put(
    key: string,
    x: number,
    y: number,
    width: number,
    height: number,
    { angle = 0, alpha = 1, tint = 0xffffff }: StampLook = {},
  ): void {
    let image = this.images[this.used];
    if (!image) {
      image = this.scene.add.image(0, 0, key);
      this.images.push(image);
      this.layer.add(image);
    }
    this.used++;
    image
      .setTexture(key)
      .setPosition(x, y)
      .setDisplaySize(width, height)
      .setAngle(angle)
      .setAlpha(alpha)
      .setTint(tint)
      .setVisible(true);
  }

  /** Las imágenes van dentro de la capa: se destruyen con ella. */
  destroy(): void {
    this.layer.destroy();
  }
}
