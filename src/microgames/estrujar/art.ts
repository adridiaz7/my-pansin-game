import type * as Phaser from 'phaser';
import roomUrl from '../../../assets/backgrounds/historia_tienda.webp';
import angryUrl from '../../../assets/sprites/final_amada_enfadada.webp';
import brownUrl from '../../../assets/sprites/gas_marron.webp';
import brownCurlUrl from '../../../assets/sprites/gas_marron_voluta.webp';
import greenUrl from '../../../assets/sprites/gas_verde.webp';
import greenCurlUrl from '../../../assets/sprites/gas_verde_voluta.webp';
import bellyUrl from '../../../assets/sprites/historia_pansin_barriga.webp';
import shrugUrl from '../../../assets/sprites/historia_pansin_drama.webp';
import { COLORS, RENDER_SCALE } from '../../config';
import type { Rect } from '../../ui/coords';

/** Los dibujos del abrazo. Los usan el microjuego y la bronca de antes (`ui/infinite/QuarrelView.ts`). */
export const HUG_ART = {
  room: 'estrujar-tienda',
  eloise: 'estrujar-eloise',
  arms: 'estrujar-brazos',
  belly: 'estrujar-barriga',
  shrug: 'estrujar-hombros',
};
/** El gas de Pansin, en verde y en marrón. */
export const GAS_ART = {
  green: 'gas-verde',
  greenCurl: 'gas-verde-voluta',
  brown: 'gas-marron',
  brownCurl: 'gas-marron-voluta',
};
const URLS: Readonly<Record<string, string>> = {
  [HUG_ART.room]: roomUrl,
  [HUG_ART.eloise]: angryUrl,
  [HUG_ART.belly]: bellyUrl,
  [HUG_ART.shrug]: shrugUrl,
  [GAS_ART.green]: greenUrl,
  [GAS_ART.greenCurl]: greenCurlUrl,
  [GAS_ART.brown]: brownUrl,
  [GAS_ART.brownCurl]: brownCurlUrl,
};

/** Sus brazos cruzados, en píxeles del dibujo: recortados, pasan por delante de la barriga de Pansin. */
const ARMS = [
  [0, 206],
  [29, 188],
  [72, 188],
  [122, 212],
  [175, 206],
  [246, 196],
  [277, 222],
  [270, 266],
  [227, 295],
  [175, 290],
  [124, 271],
  [60, 282],
  [14, 272],
] as const;
export const ARMS_CENTER = { x: 138, y: 242 };
/** Pansin va por franjas, para poder apretarle la barriga. */
export const SLICE = 10;

export function loadHugArt(scene: Phaser.Scene): void {
  for (const [key, url] of Object.entries(URLS)) {
    if (!scene.textures.exists(key)) scene.load.image(key, url);
  }
}

/** Lo que sale de los dibujos cargados; se hace una sola vez. */
export function prepareHugArt(scene: Phaser.Scene): void {
  if (scene.textures.exists(HUG_ART.arms)) return;
  const source = scene.textures.get(HUG_ART.eloise).getSourceImage() as HTMLImageElement;
  const arms = scene.textures.createCanvas(HUG_ART.arms, source.width, source.height)!;
  arms.context.beginPath();
  for (const [x, y] of ARMS) arms.context.lineTo(x, y);
  arms.context.closePath();
  arms.context.clip();
  arms.context.drawImage(source, 0, 0);
  arms.refresh();

  const belly = scene.textures.get(HUG_ART.belly);
  const { width, height } = belly.getSourceImage();
  for (let y = 0; y < height; y += SLICE) {
    // Un píxel de más, para que no se vean las juntas.
    belly.add(`franja-${y / SLICE}`, 0, 0, y, width, Math.min(SLICE + 1, height - y));
  }
}

let painted = 0;

/** La tienda de noche, recortada a la zona; la textura se borra con la imagen. */
export function createRoom(scene: Phaser.Scene, area: Rect): Phaser.GameObjects.Image {
  const { x, y, width, height } = area;
  // Una por imagen: la bronca sigue detrás mientras se juega, y cada una borra la suya.
  const key = `estrujar-fondo-${painted++}`;
  const canvas = scene.textures.createCanvas(key, width * RENDER_SCALE, height * RENDER_SCALE)!;
  const c = canvas.context;
  c.scale(RENDER_SCALE, RENDER_SCALE);
  c.beginPath();
  c.roundRect(4, 4, width - 8, height - 8, 18);
  c.save();
  c.clip();
  const room = scene.textures.get(HUG_ART.room).getSourceImage() as HTMLImageElement;
  const scale = Math.max(width / room.width, (height * 1.25) / room.height);
  const [w, h] = [room.width * scale, room.height * scale];
  c.drawImage(room, (width - w) / 2, height - h, w, h);
  c.globalCompositeOperation = 'multiply';
  c.fillStyle = '#a9b2f2';
  c.fillRect(0, 0, width, height);
  c.restore();
  c.lineWidth = 5;
  c.strokeStyle = `#${COLORS.ink.toString(16).padStart(6, '0')}`;
  c.stroke();
  canvas.refresh();
  const image = scene.make.image({ x, y, key }, false);
  image.setOrigin(0).setScale(1 / RENDER_SCALE);
  image.once('destroy', () => {
    if (scene.textures.exists(key)) scene.textures.remove(key);
  });
  return image;
}
