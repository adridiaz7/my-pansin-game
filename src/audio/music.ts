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
  pirata: 'Cattails',
  informatico: 'Mega Hyper Ultrastorm',
  dormilon: 'Enchanted Valley',
};

/** La sintonía: el título y el menú. */
export const MENU_MUSIC = 'Farting Around';

/**
 * Cuánto se baja cada tema para que todos suenen parecido: unos vienen grabados mucho más fuertes que
 * otros. Los que no están se quedan igual.
 */
export const MUSIC_GAIN: Readonly<Record<string, number>> = {
  Vadodora: 0.5,
  'Minstrel Guild': 0.5,
  Cattails: 0.65,
  'Mega Hyper Ultrastorm': 0.5,
};
