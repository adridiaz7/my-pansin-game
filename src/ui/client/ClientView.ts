import * as Phaser from 'phaser';
import type { MoodState } from '../../core/patience';
import type { ClientArt } from './clientArt';
import { composeFrame, FRAME_PADDING, type Bitmap } from './composeFrame';
import { moodEffects } from './moodEffects';

/** Lo que la vista necesita saber de un cliente en cada fotograma. */
export interface ClientPose {
  mood: MoodState;
  timeMs: number;
  /** Cuánto se ha hundido, de 0 a 1. */
  drop: number;
  swayX: number;
}

/**
 * Dibuja un cliente: compone sprite y efectos en una textura propia y la coloca.
 * `centerX` y `bottom` son el centro y la base del sprite cuando está quieto.
 */
export class ClientView {
  private readonly base: Bitmap;
  private readonly texture: Phaser.Textures.CanvasTexture;
  private readonly image: Phaser.GameObjects.Image;
  private readonly left: number;
  private readonly top: number;
  private drawn = '';

  constructor(
    scene: Phaser.Scene,
    private readonly art: ClientArt,
    centerX: number,
    bottom: number,
  ) {
    this.base = readPixels(scene, art.texture);
    const { width, height } = this.base;
    this.left = Math.round(centerX - width / 2) - FRAME_PADDING;
    this.top = bottom - height;

    const key = `${art.texture}:client`;
    if (scene.textures.exists(key)) scene.textures.remove(key);
    this.texture = scene.textures.createCanvas(key, width + FRAME_PADDING * 2, height)!;
    this.image = scene.add.image(this.left, this.top, key).setOrigin(0);
  }

  setDepth(depth: number): this {
    this.image.setDepth(depth);
    return this;
  }

  update({ mood, timeMs, drop, swayX }: ClientPose): void {
    const effects = moodEffects(mood, timeMs);
    this.image.setPosition(
      this.left + effects.offsetX + swayX,
      this.top + effects.offsetY + Math.round(drop * this.base.height),
    );

    // Solo se recompone cuando cambia algo del dibujo, no la posición.
    const { brows, mouth, flush, sweatDrop, smokeFrame } = effects;
    const signature = [brows, mouth, flush, sweatDrop, smokeFrame].join();
    if (signature === this.drawn) return;
    this.drawn = signature;

    const frame = composeFrame(this.base, this.art, effects);
    const context = this.texture.getContext();
    const pixels = context.createImageData(frame.width, frame.height);
    pixels.data.set(frame.data);
    context.putImageData(pixels, 0, 0);
    this.texture.refresh();
  }
}

function readPixels(scene: Phaser.Scene, key: string): Bitmap {
  const source = scene.textures.get(key).getSourceImage() as HTMLImageElement;
  const canvas = document.createElement('canvas');
  canvas.width = source.width;
  canvas.height = source.height;
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.drawImage(source, 0, 0);
  return context.getImageData(0, 0, canvas.width, canvas.height);
}
