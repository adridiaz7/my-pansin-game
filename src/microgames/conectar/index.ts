import { es } from '../../i18n/es';
import { runPointerGame } from '../pointerGame';
import type { MicrogameDefinition } from '../types';
import { createPlumbingBot } from './bot';
import { BASE_DURATION_MS, createPlumbing, VARIANTS } from './logic';
import { preloadPlumbing, PlumbingView } from './view';

/** Une la lógica y la vista de "¡Conecta!" y cumple el contrato. */
export const conectar: MicrogameDefinition = {
  kind: 'incident',
  id: 'conectar',
  ...es.microgames.conectar,
  usesActionButton: false,
  variants: VARIANTS.length,
  sounds: ['encajar', 'abierta', 'rebosar', 'chorro'],
  baseDurationMs: BASE_DURATION_MS,

  preload: preloadPlumbing,

  create(context) {
    const { scene, difficulty, variant, durationMs, rng, area, playSound } = context;
    const { width, height } = area;
    const game = createPlumbing({ difficulty, variant, durationMs, rng, width, height });
    let turns = 0;
    let slipped = false;

    return runPointerGame({
      context,
      logic: game,
      view: new PlumbingView(scene, area, game),
      dragging: false,
      bot: createPlumbingBot(game),
      listen() {
        if (game.turnsMade > turns) playSound('encajar');
        if (game.slipped && !slipped) playSound('abierta');
        turns = game.turnsMade;
        slipped = game.slipped;
        if (game.spilled !== undefined) playSound('rebosar');
        else if (game.result?.success) playSound('chorro');
      },
    });
  },
};
