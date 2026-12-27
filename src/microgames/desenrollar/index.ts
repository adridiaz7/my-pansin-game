import { es } from '../../i18n/es';
import { runPointerGame } from '../pointerGame';
import type { MicrogameDefinition } from '../types';
import { createRollBot } from './bot';
import { BASE_DURATION_MS, createRoll, VARIANTS } from './logic';
import { preloadRoll, RollView } from './view';

/** Une la lógica y la vista de "¡Desenrolla!" y cumple el contrato. */
export const desenrollar: MicrogameDefinition = {
  kind: 'incident',
  id: 'desenrollar',
  ...es.microgames.desenrollar,
  usesActionButton: false,
  variants: VARIANTS.length,
  sounds: ['agitar', 'rasgar', 'encontrar'],
  baseDurationMs: BASE_DURATION_MS,

  preload: preloadRoll,

  create(context) {
    const { scene, difficulty, variant, durationMs, area, playSound } = context;
    const { width, height } = area;
    const game = createRoll({ difficulty, variant, durationMs, width, height });
    let halves = 0;

    return runPointerGame({
      context,
      logic: game,
      view: new RollView(scene, area, game, variant === 1),
      dragging: true,
      bot: createRollBot(game),
      listen() {
        const now = Math.floor(Math.abs(game.turned) * 2);
        if (now > halves) playSound('agitar');
        halves = Math.max(halves, now);
        if (game.ripped) playSound('rasgar');
        else if (game.result?.success) playSound('encontrar');
      },
    });
  },
};
