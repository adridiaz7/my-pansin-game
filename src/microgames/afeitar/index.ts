import { es } from '../../i18n/es';
import { runPointerGame } from '../pointerGame';
import type { MicrogameDefinition } from '../types';
import { createShaveBot } from './bot';
import { BASE_DURATION_MS, createShave, VARIANTS } from './logic';
import { preloadShave, ShaveView } from './view';

/** Une la lógica y la vista de "¡Afeita!" y cumple el contrato. */
export const afeitar: MicrogameDefinition = {
  kind: 'incident',
  id: 'afeitar',
  ...es.microgames.afeitar,
  usesActionButton: false,
  variants: VARIANTS.length,
  sounds: ['corte', 'error'],
  baseDurationMs: BASE_DURATION_MS,

  preload: preloadShave,

  create(context) {
    const { scene, difficulty, variant, durationMs, rng, area, playSound } = context;
    const { width, height } = area;
    const game = createShave({ difficulty, variant, durationMs, rng, width, height });
    let shaved = 0;
    let cuts = 0;

    return runPointerGame({
      context,
      logic: game,
      view: new ShaveView(scene, area, game),
      dragging: true,
      bot: createShaveBot(game),
      listen() {
        if (game.cuts > cuts) playSound('error');
        else if (game.shaved > shaved) playSound('corte');
        cuts = game.cuts;
        shaved = game.shaved;
      },
    });
  },
};
