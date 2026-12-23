import * as Phaser from 'phaser';
import { BLACKOUT, COLORS, GAME_HEIGHT, MAX_GAME_WIDTH, MICROGAME_AREA } from '../../config';
import type { Point, Rect } from '../coords';

/** Dónde empieza: justo sobre la zona del microjuego. La cola solo queda en penumbra. */
export const DARK_TOP = MICROGAME_AREA.normal.full.y;

const TEXTURE = 'apagon';
/** La oscuridad es un degradado suave: se dibuja pequeña y se amplía sin que se note. */
const TEXEL = 4;
/** El doble de la pantalla: con el hueco en una esquina, sigue tapándola entera. */
const SIZE = { width: MAX_GAME_WIDTH * 2 + 80, height: GAME_HEIGHT * 2 + 80 };

/**
 * Una mancha oscura con un hueco de luz. Es una sola imagen que se mueve con el dedo y se recorta a la
 * zona que toca tapar; más barato que redibujar una máscara en cada fotograma.
 */
export class Darkness {
  private readonly image: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, depth: number) {
    if (!scene.textures.exists(TEXTURE)) paint(scene);
    this.image = scene.add.image(0, 0, TEXTURE).setDepth(depth).setVisible(false);
  }

  hide(): void {
    this.image.setVisible(false);
  }

  /** Tapa `rect` con `alpha`, dejando un hueco en `spot`. */
  cover(rect: Rect, spot: Point & { radius: number }, alpha: number): void {
    const scale = (TEXEL * spot.radius) / BLACKOUT.radius;
    const left = spot.x - (SIZE.width / TEXEL / 2) * scale;
    const top = spot.y - (SIZE.height / TEXEL / 2) * scale;
    this.image
      .setVisible(alpha > 0)
      .setAlpha(alpha)
      .setPosition(spot.x, spot.y)
      .setScale(scale)
      .setCrop(
        (rect.x - left) / scale,
        (rect.y - top) / scale,
        rect.width / scale,
        rect.height / scale,
      );
  }
}

function paint(scene: Phaser.Scene): void {
  const [width, height] = [SIZE.width / TEXEL, SIZE.height / TEXEL];
  const texture = scene.textures.createCanvas(TEXTURE, width, height)!;
  const context = texture.getContext();
  const { red: r, green: g, blue: b } = Phaser.Display.Color.IntegerToColor(COLORS.outline);
  const radius = BLACKOUT.radius / TEXEL;
  const [x, y] = [width / 2, height / 2];
  const gradient = context.createRadialGradient(x, y, radius * 0.6, x, y, radius);
  gradient.addColorStop(0, `rgba(${r},${g},${b},0)`);
  gradient.addColorStop(1, `rgba(${r},${g},${b},1)`);
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);
  texture.refresh();
}
