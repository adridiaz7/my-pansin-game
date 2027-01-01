/**
 * Los temas de cada jefe, elegidos por el autor. Son de Kevin MacLeod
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

/** El Duelo a barrazos, contra el pirata oscuro. El archivo ya empieza donde arranca con fuerza. */
export const DUEL_MUSIC = 'Final Count';

/**
 * Lo que dura el silencio con que acaba cada tema, en segundos (medido en el archivo). La vuelta siguiente
 * empieza ahí mismo, encima de esa cola, y así no se oye el hueco. Los demás temas acaban sonando.
 */
export const MUSIC_TAIL_S: Readonly<Record<string, number>> = {
  [MENU_MUSIC]: 3.1,
  [SHOP_MUSIC]: 5.4,
};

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
