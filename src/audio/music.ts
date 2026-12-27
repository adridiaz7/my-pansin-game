/**
 * Los temas de cada jefe, elegidos por el autor en `mesa-musica.html`. Son de Kevin MacLeod
 * (incompetech.com), CC BY 4.0: ver `CREDITOS.md`.
 */
import type { BossId } from '../core/bosses';

export const BOSS_MUSIC: Readonly<Record<BossId, string>> = {
  alcalde: 'Waunobe March',
  bohemio: 'Vadodora',
  escritor: 'Spy Glass',
  gigante: 'Minstrel Guild',
  pirata: 'One-eyed Maestro',
  informatico: 'Mega Hyper Ultrastorm',
  dormilon: 'Enchanted Valley',
};

/** La sintonía: el título y el menú. */
export const MENU_MUSIC = 'Farting Around';

/** El día a día de la tienda. Se calla cuando llega el jefe, que trae la suya. */
export const SHOP_MUSIC = 'Goblin Tinker Soldier Spy';

/**
 * Cuánto se baja cada tema para que todos suenen parecido: unos vienen grabados mucho más fuertes que
 * otros. Los que no están se quedan igual.
 */
export const MUSIC_GAIN: Readonly<Record<string, number>> = {
  // De fondo: se oye durante minutos y no debe tapar los avisos.
  [SHOP_MUSIC]: 0.6,
  Vadodora: 0.5,
  'Minstrel Guild': 0.5,
  'One-eyed Maestro': 0.6,
  'Mega Hyper Ultrastorm': 0.5,
};
