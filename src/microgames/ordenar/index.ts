import { es } from '../../i18n/es';
import { runPointerGame } from '../pointerGame';
import type { MicrogameDefinition } from '../types';
import { createLaundryBot } from './bot';
import { BASE_DURATION_MS, createLaundry, VARIANTS } from './logic';
import { preloadLaundry, LaundryView } from './view';

/** Une la lógica y la vista de "¡Ordena!" y cumple el contrato. */
export const ordenar: MicrogameDefinition = {
  kind: 'incident',
  id: 'ordenar',
  ...es.microgames.ordenar,
  usesActionButton: false,
  variants: VARIANTS.length,
  sounds: ['coger', 'apartar', 'chof'],
  baseDurationMs: BASE_DURATION_MS,

  preload: preloadLaundry,

  create(context) {
    const { scene, difficulty, variant, durationMs, rng, area, playSound } = context;
    const { width, height } = area;
    const game = createLaundry({ difficulty, variant, durationMs, rng, width });
    let holding = false;
    let worsened = false;

    return runPointerGame({
      context,
      logic: game,
      view: new LaundryView(scene, area, game),
      dragging: true,
      bot: createLaundryBot(game, height / 2),
      listen() {
        const now = game.held !== undefined;
        if (now !== holding) playSound(now ? 'coger' : 'apartar');
        if (game.worsened && !worsened) playSound('chof');
        holding = now;
        worsened = game.worsened;
      },
    });
  },
};
