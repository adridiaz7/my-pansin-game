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
