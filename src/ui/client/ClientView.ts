import * as Phaser from 'phaser';
import { COLORS, RENDER_SCALE } from '../../config';
import type { MoodState } from '../../core/patience';
import { CLIENT_SPRITE, type ClientArt } from './clientArt';
import { INK_WIDTH, smokePuffs, sweatShape } from './effectShapes';
import { moodEffects, type MoodEffects } from './moodEffects';

/** Lo que la vista necesita saber de un cliente en cada fotograma. */
export interface ClientPose {
  mood: MoodState;
  /** Se va con su pedido. */
  served?: boolean;
  timeMs: number;
  /** Cuánto se ha hundido, de 0 a 1. */
  drop: number;
  swayX: number;
  /** Centro del sprite, si el cliente se ha movido. */
  centerX?: number;
}

/**
 * Dibuja un cliente: el sprite de su estado y, encima, el sudor o el humo.
 * `centerX` y `bottom` son el centro y la base del sprite cuando está quieto.
 */
export class ClientView {
  private readonly image: Phaser.GameObjects.Image;
  private readonly overlay: Phaser.GameObjects.Graphics;
  private left: number;
  private readonly top: number;
  private drawn = '';

  constructor(
    scene: Phaser.Scene,
    private readonly art: ClientArt,
    centerX: number,
    bottom: number,
  ) {
    this.left = centerX - CLIENT_SPRITE.width / 2;
    this.top = bottom - CLIENT_SPRITE.height;
    // El archivo mide el doble que en el juego: con la cámara ampliada queda a tamaño real.
    this.image = scene.add
      .image(this.left, this.top, art.sprites.calm)
      .setOrigin(0)
      .setScale(1 / RENDER_SCALE);
    this.overlay = scene.add.graphics();
  }

  /** Clave de la textura que se está viendo. */
  get texture(): string {
    return this.image.texture.key;
  }

  setDepth(depth: number): this {
    this.image.setDepth(depth);
    // A la misma profundidad y creado después: se pinta encima del sprite.
    this.overlay.setDepth(depth);
    return this;
  }

  destroy(): void {
    this.image.destroy();
    this.overlay.destroy();
  }

  update({ mood, served, timeMs, drop, swayX, centerX }: ClientPose): void {
    if (centerX !== undefined) this.left = centerX - CLIENT_SPRITE.width / 2;
    const effects = moodEffects(mood, timeMs);
    const x = this.left + effects.offsetX + swayX;
    const y = this.top + effects.offsetY + drop * CLIENT_SPRITE.height;
    const { sprites } = this.art;
    const texture = (served && sprites.happy) || sprites[mood];
    if (this.texture !== texture) this.image.setTexture(texture);
    this.image.setPosition(x, y);
    this.overlay.setPosition(x, y);
    this.drawEffects(effects);
  }

  /** Solo se redibuja cuando cambia la forma, no la posición. */
  private drawEffects({ sweatDrop, smokeFrame }: MoodEffects): void {
    const signature = [sweatDrop, smokeFrame].join();
    if (signature === this.drawn) return;
    this.drawn = signature;

    const g = this.overlay.clear();
    if (sweatDrop !== null && this.art.sweat) {
      const { outline, shine } = sweatShape(this.art.sweat, sweatDrop);
      const points = outline.map(({ x, y }) => new Phaser.Math.Vector2(x, y));
      g.fillStyle(COLORS.sweat).fillPoints(points, true);
      g.lineStyle(INK_WIDTH, COLORS.ink).strokePoints(points, true, true);
      g.fillStyle(COLORS.sweatShine).fillCircle(shine.x, shine.y, shine.radius);
    }
    if (smokeFrame !== null) {
      for (const ear of this.art.smoke ?? []) {
        const puffs = smokePuffs(ear, smokeFrame);
        // Primero toda la tinta y después los rellenos: las que se solapan forman una sola nube.
        g.fillStyle(COLORS.ink);
        for (const { x, y, radius } of puffs) g.fillCircle(x, y, radius + INK_WIDTH);
        g.fillStyle(COLORS.smoke);
        for (const { x, y, radius } of puffs) g.fillCircle(x, y, radius);
      }
    }
  }
}
