import * as Phaser from 'phaser';
import type { Pen } from './pen';
import type { Point } from './pointerGame';

/** Píxeles del lienzo por cada medida de la escena: 1,5 da los 1920×1080 de la pantalla. */
const DETAIL = 1.5;

export interface SceneCanvasOptions {
  key: string;
  /** Las medidas en que se pinta; en pantalla se ve entera y centrada, quepa donde quepa. */
  size: { width: number; height: number };
  /** Si tapa todo su rectángulo, se pinta más deprisa. */
  opaque: boolean;
  depth?: number;
  paint(pen: Pen): void;
}

/** Un lienzo 2D dentro de Phaser, que se pinta una vez por fotograma de verdad aunque el tiempo avance a saltos. */
export class SceneCanvas {
  private readonly pen: Pen;
  private readonly texture: Phaser.Textures.CanvasTexture;
  private readonly image: Phaser.GameObjects.Image;
  private readonly scale: number;

  constructor(
    private readonly scene: Phaser.Scene,
    area: Phaser.Geom.Rectangle,
    private readonly options: SceneCanvasOptions,
  ) {
    const { key, size, opaque, depth = 0 } = options;
    // Se crea aquí, y no con `createCanvas`, porque Phaser lo pide para leer y entonces el navegador lo pinta sin la
    // tarjeta gráfica: iba a un fotograma por segundo.
    const canvas = document.createElement('canvas');
    canvas.width = size.width * DETAIL;
    canvas.height = size.height * DETAIL;
    this.pen = canvas.getContext('2d', { alpha: !opaque })!;
    this.texture = scene.textures.addCanvas(key, canvas)!;
    this.scale = Math.min(area.width / size.width, area.height / size.height);
    this.image = scene.add.image(area.centerX, area.centerY, key).setScale(this.scale / DETAIL);
    this.image.setDepth(depth);
    scene.events.on(Phaser.Scenes.Events.PRE_RENDER, this.paint, this);
  }

  /** De la pantalla a la escena. */
  toScene({ x, y }: Point): Point {
    const { image, scale, options } = this;
    return {
      x: (x - image.x) / scale + options.size.width / 2,
      y: (y - image.y) / scale + options.size.height / 2,
    };
  }

  toArea({ x, y }: Point): Point {
    const { image, scale, options } = this;
    return {
      x: (x - options.size.width / 2) * scale + image.x,
      y: (y - options.size.height / 2) * scale + image.y,
    };
  }

  private paint(): void {
    this.pen.setTransform(DETAIL, 0, 0, DETAIL, 0, 0);
    this.options.paint(this.pen);
    this.texture.refresh();
  }

  destroy(): void {
    this.scene.events.off(Phaser.Scenes.Events.PRE_RENDER, this.paint, this);
    this.image.destroy();
    // Puede llamarse dos veces: la segunda ya no encuentra la textura.
    const { key } = this.options;
    if (this.scene.textures.exists(key)) this.scene.textures.remove(key);
  }
}
