import type * as Phaser from 'phaser';
import brownUrl from '../../../assets/sprites/gas_marron.webp';
import brownCurlUrl from '../../../assets/sprites/gas_marron_voluta.webp';
import greenUrl from '../../../assets/sprites/gas_verde.webp';
import greenCurlUrl from '../../../assets/sprites/gas_verde_voluta.webp';
import hamsterUrl from '../../../assets/sprites/hamster_tranquilo.webp';
import standingUrl from '../../../assets/sprites/historia_pansin_barriga.webp';
import bowlUrl from '../../../assets/sprites/infinito_pecera.webp';
import loafUrl from '../../../assets/sprites/producto_barra.webp';
import coffeeUrl from '../../../assets/sprites/producto_cafe.webp';
import muffinUrl from '../../../assets/sprites/producto_magdalena.webp';
import grabUrl from './assets/abrazo_agarra.webp';
import looseUrl from './assets/abrazo_cerca_1.webp';
import tightUrl from './assets/abrazo_cerca_2.webp';
import eloiseUrl from './assets/abrazo_eloise.webp';
import squeezeUrl from './assets/abrazo_estruja.webp';
import swollenUrl from './assets/abrazo_hinchado.webp';
import eyesUrl from './assets/abrazo_ojos.webp';
import pansinUrl from './assets/abrazo_pansin.webp';
import releaseUrl from './assets/abrazo_suelta.webp';
import roomUrl from './assets/abrazo_tienda.webp';

/** Los dibujos del abrazo. Los usan el microjuego y la escena de antes y después (`ui/infinite/QuarrelView.ts`). */

/** El gas de Pansin, en verde y en marrón. */
export const GAS_ART = {
  green: 'gas-verde',
  greenCurl: 'gas-verde-voluta',
  brown: 'gas-marron',
  brownCurl: 'gas-marron-voluta',
};
const GAS_URLS: Readonly<Record<keyof typeof GAS_ART, string>> = {
  green: greenUrl,
  greenCurl: greenCurlUrl,
  brown: brownUrl,
  brownCurl: brownCurlUrl,
};
const URLS = {
  tienda: roomUrl,
  eloise: eloiseUrl,
  pansin: pansinUrl,
  dePie: standingUrl,
  hinchado: swollenUrl,
  ojos: eyesUrl,
  /** Los dos abrazados, de cuerpo entero. */
  agarra: grabUrl,
  estruja: squeezeUrl,
  suelta: releaseUrl,
  /** La barriga de cerca: el mismo encuadre, flojo y apretando. */
  flojo: looseUrl,
  apretado: tightUrl,
  hamster: hamsterUrl,
  pecera: bowlUrl,
  barra: loafUrl,
  magdalena: muffinUrl,
  cafe: coffeeUrl,
};
type Picture = CanvasImageSource & { width: number; height: number };
export type HugArt = Readonly<Record<keyof typeof URLS | keyof typeof GAS_ART, Picture>>;
const keyOf = (name: string) => `abrazo_${name}`;

export function loadGasArt(scene: Phaser.Scene): void {
  for (const [name, key] of Object.entries(GAS_ART)) {
    const url = GAS_URLS[name as keyof typeof GAS_ART];
    if (!scene.textures.exists(key)) scene.load.image(key, url);
  }
}
/** Se quedan cargados: la escena de después del microjuego los vuelve a usar. */
export function loadHugArt(scene: Phaser.Scene): void {
  loadGasArt(scene);
  for (const [name, url] of Object.entries(URLS)) {
    if (!scene.textures.exists(keyOf(name))) scene.load.image(keyOf(name), url);
  }
}
export function hugArt(scene: Phaser.Scene): HugArt {
  const source = (key: string) => scene.textures.get(key).getSourceImage() as Picture;
  return Object.fromEntries([
    ...Object.keys(URLS).map((name) => [name, source(keyOf(name))]),
    ...Object.entries(GAS_ART).map(([name, key]) => [name, source(key)]),
  ]) as HugArt;
}
