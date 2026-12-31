import { es } from '../../i18n/es';
import { runFloaters, SOUNDS } from '../cazar/game';
import { VARIANTS } from '../cazar/logic';
import type { MicrogameDefinition } from '../types';
import { COMMANDER_FIGHT, type CommanderFight } from './events';
import { WAVES } from './logic';

/** El minijuego del miniboss: lo mismo que piden sus esbirros, a lo bestia y lanzado por él. */
export const bombardeo: MicrogameDefinition = {
  kind: 'step',
  id: 'bombardeo',
  ...es.microgames.bombardeo,
  usesActionButton: false,
  variants: VARIANTS.length,
  sounds: [...SOUNDS, 'portazo'],
  products: ['bombardeo'],
  baseDurationMs: 18_000,
  // Son muchos toques: más deprisa ya no da tiempo.
  maxSpeed: 1.25,
  isBoss: true,
  preload() {},
  create(context) {
    const { scene, area, playSound } = context;
    let heard = 0;
    return runFloaters(context, WAVES[context.difficulty], (game, { x, y }) => {
      const { windUp, thrown, slams, mistakes, caught, total } = game;
      if (slams > heard) playSound('portazo');
      heard = slams;
      const touch = { x: area.x + x, y: area.y + y };
      const fight: CommanderFight = { windUp, thrown, slams, mistakes, caught, total, touch };
      scene.events.emit(COMMANDER_FIGHT, fight);
    });
  },
};
