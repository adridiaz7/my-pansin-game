import type * as Phaser from 'phaser';
import { RENDER_SCALE } from '../config';
import tilesUrl from './assets/pared_azulejos.webp';
import tilesFloorUrl from './assets/pared_azulejos_suelo.webp';
import paperUrl from './assets/pared_papel.webp';
import paperFloorUrl from './assets/pared_papel_suelo.webp';

/**
 * La pared del fondo de los microjuegos: azulejos de baño o papel pintado. Las imágenes son de color crema y
 * cada microjuego las tiñe del suyo, así que con dos dibujos salen todas las habitaciones.
 */
export type Wallpaper = 'tiles' | 'paper';

const IMAGES: Record<Wallpaper, { wall: string; floor: string }> = {
  tiles: { wall: tilesUrl, floor: tilesFloorUrl },
  paper: { wall: paperUrl, floor: paperFloorUrl },
};
const keyOf = (paper: Wallpaper, part: 'wall' | 'floor') => `pared-${paper}-${part}`;

/** Se quedan cargadas de un microjuego a otro. */
export function loadWall(scene: Phaser.Scene, paper: Wallpaper): void {
  scene.load.image(keyOf(paper, 'wall'), IMAGES[paper].wall);
  scene.load.image(keyOf(paper, 'floor'), IMAGES[paper].floor);
}

export interface WallOptions {
  paper: Wallpaper;
  /** El color de la pared; el suelo no se tiñe. */
  tint: number;
  width: number;
  height: number;
  /** Dónde acaba la pared. Sin él, no hay suelo. */
  floorY?: number;
  /** Lo que se separa del borde de la zona y lo que se redondean sus esquinas. */
  inset?: number;
  radius?: number;
  /** Un hueco por el que se ve lo de detrás. */
  hole?: { x: number; y: number; width: number; height: number };
}

let painted = 0;

/**
 * Pinta la pared una vez, en una textura propia, y la devuelve con el origen arriba a la izquierda. Hace falta
 * un lienzo porque una imagen suelta no se puede redondear ni agujerear. La textura se borra con la imagen.
 */
export function createWall(scene: Phaser.Scene, options: WallOptions): Phaser.GameObjects.Image {
  const { paper, tint, width, height, inset = 4, radius = 18, hole } = options;
  const floorY = options.floorY ?? height;
  const key = `pared-pintada-${painted++}`;
  const canvas = scene.textures.createCanvas(key, width * RENDER_SCALE, height * RENDER_SCALE)!;
  const g = canvas.context;
  g.scale(RENDER_SCALE, RENDER_SCALE);
  g.beginPath();
  g.roundRect(inset, inset, width - inset * 2, height - inset * 2, radius);
  g.clip();

  const source = (part: 'wall' | 'floor') =>
    scene.textures.get(keyOf(paper, part)).getSourceImage() as HTMLImageElement;
  const wall = source('wall');
  // Llena la pared sin deformarse, pegada al suelo: lo que sobra se va por arriba y por los lados.
  const scale = Math.max(width / wall.width, floorY / wall.height);
  const [w, h] = [wall.width * scale, wall.height * scale];
  g.drawImage(wall, (width - w) / 2, floorY - h, w, h);
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = `#${tint.toString(16).padStart(6, '0')}`;
  g.fillRect(0, 0, width, floorY);
  g.globalCompositeOperation = 'source-over';
  if (floorY < height) g.drawImage(source('floor'), 0, floorY, width, height - floorY);
  if (hole) g.clearRect(hole.x, hole.y, hole.width, hole.height);
  canvas.refresh();

  const image = scene.make.image({ x: 0, y: 0, key }, false);
  image.setOrigin(0).setScale(1 / RENDER_SCALE);
  image.once('destroy', () => {
    if (scene.textures.exists(key)) scene.textures.remove(key);
  });
  return image;
}
