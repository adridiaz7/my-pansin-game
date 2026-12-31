import * as Phaser from 'phaser';
import type { C } from '../art';

export interface SheetBox {
  width: number;
  height: number;
  /** Dónde cae el (0, 0) de lo que se dibuja. */
  originX: number;
  originY: number;
}

/**
 * Un lienzo que se repinta a mano y se coloca donde haga falta. Un píxel suyo es `scale` píxeles de juego. Subirlo a la
 * gráfica cuesta, así que solo se pinta justo antes de verse, aunque se le pida varias veces.
 */
export class Sheet {
  readonly image: Phaser.GameObjects.Image;
  private readonly texture: Phaser.Textures.CanvasTexture;
  private pending: ((c: C) => void) | undefined;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly key: string,
    private readonly box: SheetBox,
    depth: number,
    scale: number,
  ) {
    const { width, height, originX, originY } = box;
    if (scene.textures.exists(key)) scene.textures.remove(key);
    this.texture = scene.textures.createCanvas(key, width, height)!;
    this.image = scene.add
      .image(0, 0, key)
      .setOrigin(originX / width, originY / height)
      .setScale(scale)
      .setDepth(depth)
      .setVisible(false);
    scene.events.on(Phaser.Scenes.Events.PRE_RENDER, this.flush, this);
  }

  paint(draw: (c: C) => void): void {
    this.pending = draw;
  }

  private flush(): void {
    const draw = this.pending;
    if (!draw || !this.image.visible) return;
    this.pending = undefined;
    const { context } = this.texture;
    context.clearRect(0, 0, this.box.width, this.box.height);
    context.save();
    context.translate(this.box.originX, this.box.originY);
    draw(context);
    context.restore();
    this.texture.refresh();
  }

  destroy(): void {
    this.scene.events.off(Phaser.Scenes.Events.PRE_RENDER, this.flush, this);
    this.image.destroy();
    this.scene.textures.remove(this.key);
  }
}
