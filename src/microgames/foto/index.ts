import { es } from '../../i18n/es';
import { runPointerGame } from '../pointerGame';
import type { MicrogameDefinition } from '../types';
import { createPhotoBot } from './bot';
import { BASE_DURATION_MS, createPhoto, VARIANTS } from './logic';
import { preloadPhoto, PhotoView } from './view';

/** Une la lógica y la vista de "¡Foto!" y cumple el contrato. */
export const foto: MicrogameDefinition = {
  kind: 'incident',
  id: 'foto',
  ...es.microgames.foto,
  usesActionButton: false,
  variants: VARIANTS.length,
  sounds: ['foto', 'aire'],
  baseDurationMs: BASE_DURATION_MS,

  preload: preloadPhoto,

  create(context) {
    const { scene, difficulty, variant, durationMs, rng, area, playSound } = context;
    const { width, height } = area;
    const game = createPhoto({ difficulty, variant, durationMs, rng });
    let shots = 0;
    let moment = game.now;

    return runPointerGame({
      context,
      logic: game,
      view: new PhotoView(scene, area, game),
      dragging: false,
      bot: createPhotoBot(game, { x: width / 2, y: height / 2 }),
      listen() {
        if (game.shots > shots) playSound('foto');
        // Los pedos se oyen: es la pista de que esa no vale.
        else if (game.now !== moment && game.now.poses.includes('fart')) playSound('aire');
        shots = game.shots;
        moment = game.now;
      },
    });
  },
};
