import type * as Phaser from 'phaser';
import relicUrl from '../../../assets/sprites/infinito_reliquia.webp';
import shatteredUrl from '../../../assets/sprites/infinito_reliquia_rota.webp';
import sandwichUrl from '../../../assets/sprites/infinito_bocata.webp';
import turdUrl from '../../../assets/sprites/infinito_zurullo.webp';
import worriedUrl from '../../../assets/sprites/infinito_vater_agobiado.webp';
import smugUrl from '../../../assets/sprites/infinito_vater_chulo.webp';
import panicUrl from '../../../assets/sprites/infinito_vater_panico.webp';
import stopUrl from '../../../assets/sprites/infinito_ventosin_alto.webp';
import quietUrl from '../../../assets/sprites/infinito_ventosin_calla.webp';
import awakeUrl from '../../../assets/sprites/infinito_ventosin_carga.webp';
import talkUrl from '../../../assets/sprites/infinito_ventosin_habla.webp';
import burstingUrl from '../../../assets/sprites/infinito_ventosin_lleno.webp';
import pointUrl from '../../../assets/sprites/infinito_ventosin_senala.webp';
import dozingUrl from '../../../assets/sprites/infinito_ventosin_vacio.webp';

/** Los dibujos comunes a todas las dimensiones: Ventosín, la reliquia, el bocata y el váter. */

/** Ventosín de cuerpo entero. */
export const VENTOSIN = {
  quiet: 'ventosin_calla',
  talk: 'ventosin_habla',
  point: 'ventosin_senala',
  stop: 'ventosin_alto',
} as const;
export type VentosinPose = keyof typeof VENTOSIN;
/** Su cara en el botón, según lo cargado que esté. */
export const VENTOSIN_FACE = {
  dozing: 'ventosin_vacio',
  awake: 'ventosin_carga',
  bursting: 'ventosin_lleno',
} as const;
/** El desatascador cósmico, entero y hecho añicos. Él y el bocata son también el dibujo de su pedido. */
export const RELIC = { whole: 'producto_disparos', shattered: 'reliquia_rota' } as const;
export const SANDWICH = 'producto_bocata';
export const TURD_IMAGE = 'zurullo_pintado';
export const TOILET_MOODS = {
  smug: 'vater_chulo',
  worried: 'vater_agobiado',
  panic: 'vater_panico',
};

const URLS: Readonly<Record<string, string>> = {
  [VENTOSIN.quiet]: quietUrl,
  [VENTOSIN.talk]: talkUrl,
  [VENTOSIN.point]: pointUrl,
  [VENTOSIN.stop]: stopUrl,
  [VENTOSIN_FACE.dozing]: dozingUrl,
  [VENTOSIN_FACE.awake]: awakeUrl,
  [VENTOSIN_FACE.bursting]: burstingUrl,
  [RELIC.whole]: relicUrl,
  [RELIC.shattered]: shatteredUrl,
  [SANDWICH]: sandwichUrl,
  [TURD_IMAGE]: turdUrl,
  [TOILET_MOODS.smug]: smugUrl,
  [TOILET_MOODS.worried]: worriedUrl,
  [TOILET_MOODS.panic]: panicUrl,
};

export function loadCommonArt(scene: Phaser.Scene): void {
  for (const [key, url] of Object.entries(URLS)) scene.load.image(key, url);
}

export const sourceOf = (scene: Phaser.Scene, key: string) =>
  scene.textures.get(key).getSourceImage() as HTMLImageElement;

/** Su cara en el botón, blanca del susto. */
export const paleKey = (face: keyof typeof VENTOSIN_FACE): string =>
  `${VENTOSIN_FACE[face]}_palido`;
export function bakePaleFaces(scene: Phaser.Scene): void {
  for (const face of Object.keys(VENTOSIN_FACE) as (keyof typeof VENTOSIN_FACE)[]) {
    const key = paleKey(face);
    if (scene.textures.exists(key)) continue;
    const source = sourceOf(scene, VENTOSIN_FACE[face]);
    const texture = scene.textures.createCanvas(key, source.width, source.height)!;
    texture.context.filter = 'saturate(.18) brightness(1.4)';
    texture.context.drawImage(source, 0, 0);
    texture.refresh();
  }
}
