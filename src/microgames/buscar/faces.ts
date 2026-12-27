import type * as Phaser from 'phaser';
import { SOUGHT, type Sought } from './logic';
import grannyUrl from './assets/buscar_abuela.webp';
import nunUrl from './assets/buscar_monja.webp';
import wrestlerUrl from './assets/buscar_luchador.webp';

/** Quién ha perdido el objeto. Lo que se pone al acabar son otras imágenes, encima (art.ts). */

export type Mood = 'seeking' | 'happy' | 'failed';

type Owner = (typeof SOUGHT)[Sought]['owner'];
const URLS: Record<Owner, string> = { granny: grannyUrl, nun: nunUrl, wrestler: wrestlerUrl };
const keyOf = (owner: Owner) => `buscar-dueno-${owner}`;
/** Del centro de la cabeza al borde de abajo de la zona. */
const BASE_Y = 118;

export function preloadFaces(scene: Phaser.Scene): void {
  for (const owner of Object.keys(URLS) as Owner[]) scene.load.image(keyOf(owner), URLS[owner]);
}

/** De cintura para arriba, apoyado en el borde de la zona. */
export const ownerArt = (scene: Phaser.Scene, sought: Sought): Phaser.GameObjects.Image =>
  scene.add.image(0, BASE_Y, keyOf(SOUGHT[sought].owner)).setOrigin(0.5, 1).setScale(0.5);
