import { es } from '../../i18n/es';
import { runPointerGame } from '../pointerGame';
import type { MicrogameDefinition } from '../types';
import { createPlungerBot } from './bot';
import { BASE_DURATION_MS, createPlunger, VARIANTS } from './logic';
import { preloadPlunger, PlungerView } from './view';

/** Une la lógica y la vista de "¡Desatasca!" y cumple el contrato. */
export const desatascar: MicrogameDefinition = {
  kind: 'incident',
  id: 'desatascar',
  ...es.microgames.desatascar,
  usesActionButton: false,
  variants: VARIANTS.length,
  sounds: ['plop', 'empujon', 'chorro'],
  baseDurationMs: BASE_DURATION_MS,

  preload: preloadPlunger,

  create(context) {
    const { scene, difficulty, variant, durationMs, rng, area, playSound } = context;
    const { width, height } = area;
    const game = createPlunger({ difficulty, variant, durationMs, rng });
    let pumps = 0;
    let tugs = 0;

    return runPointerGame({
      context,
      logic: game,
      view: new PlungerView(scene, area, game),
      dragging: true,
      bot: createPlungerBot(game, { x: width * 0.42, y: height * 0.3 }),
      listen() {
        if (game.tugs > tugs) playSound('empujon');
        else if (game.pumps > pumps) playSound('plop');
        tugs = game.tugs;
        pumps = game.pumps;
        if (game.result?.success) playSound('chorro');
      },
    });
  },
};
