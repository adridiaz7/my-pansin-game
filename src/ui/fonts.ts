import balooUrl from '../../assets/fonts/baloo2-bold.woff2';
import ranchersUrl from '../../assets/fonts/ranchers.woff2';

/** Las dos letras del juego, elegidas por el autor: una para gritar y otra para leer. */

/** Gritos, rótulos, botones y números. Ya es gorda de por sí: en negrita, el navegador la emborrona. */
export const SHOUT = { fontFamily: 'Ranchers, "Arial Black", sans-serif', fontStyle: '' };
/** Todo lo que se lee: frases y explicaciones. */
export const TEXT = { fontFamily: '"Baloo 2", Verdana, sans-serif', fontStyle: 'bold' };

export const FONT_FILES = [
  { family: 'Ranchers', url: ranchersUrl, weight: '400' },
  { family: 'Baloo 2', url: balooUrl, weight: '700' },
];
