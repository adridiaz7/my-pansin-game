/**
 * Saca de un recipiente dibujado (un cubo, un cuenco) su parte de delante, para meter cosas dentro sin otra
 * imagen: copia la textura y borra lo que queda por encima de la boca y el hueco de dentro.
 */
import type * as Phaser from 'phaser';

/** La boca por dentro, en píxeles de la imagen: su centro y sus radios. */
export interface Mouth {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

export function addFrontTexture(
  scene: Phaser.Scene,
  source: string,
  key: string,
  { cx, cy, rx, ry }: Mouth,
): string {
  // Las texturas son de todo el juego: con una vez basta.
  if (scene.textures.exists(key)) return key;
  const image = scene.textures.get(source).getSourceImage() as HTMLImageElement;
  const texture = scene.textures.createCanvas(key, image.width, image.height)!;
  const { context } = texture;
  context.drawImage(image, 0, 0);
  context.globalCompositeOperation = 'destination-out';
  context.fillRect(0, 0, image.width, cy);
  context.beginPath();
  context.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  context.fill();
  texture.refresh();
  return key;
}

/** Copia la textura con el hueco de dentro en sombra: el recipiente puesto boca abajo. */
export function addHollowTexture(
  scene: Phaser.Scene,
  source: string,
  key: string,
  { cx, cy, rx, ry }: Mouth,
): string {
  if (scene.textures.exists(key)) return key;
  const image = scene.textures.get(source).getSourceImage() as HTMLImageElement;
  const texture = scene.textures.createCanvas(key, image.width, image.height)!;
  const { context } = texture;
  context.drawImage(image, 0, 0);
  context.fillStyle = 'rgba(30, 19, 15, 0.7)';
  context.beginPath();
  context.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  context.fill();
  texture.refresh();
  return key;
}

/** Copia la textura fundida hacia el borde: `solid` es la parte del radio que se ve entera, de 0 a 1. */
export function addFadedTexture(
  scene: Phaser.Scene,
  source: string,
  key: string,
  solid: number,
): string {
  if (scene.textures.exists(key)) return key;
  const image = scene.textures.get(source).getSourceImage() as HTMLImageElement;
  const { width, height } = image;
  const texture = scene.textures.createCanvas(key, width, height)!;
  const { context } = texture;
  context.drawImage(image, 0, 0);
  const radius = Math.min(width, height) / 2;
  const fade = context.createRadialGradient(
    width / 2,
    height / 2,
    radius * solid,
    width / 2,
    height / 2,
    radius * 0.97,
  );
  fade.addColorStop(0, 'black');
  fade.addColorStop(1, 'transparent');
  context.globalCompositeOperation = 'destination-in';
  context.fillStyle = fade;
  context.fillRect(0, 0, width, height);
  texture.refresh();
  return key;
}
