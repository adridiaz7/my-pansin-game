import { es } from '../../i18n/es';
import { runPointerGame } from '../pointerGame';
import type { MicrogameDefinition } from '../types';
import { createChoirBot } from './bot';
import { BASE_DURATION_MS, createChoir, VARIANTS } from './logic';
import { preloadChoir, ChoirView } from './view';

/** Lo que canta cada culo, de grave a agudo. */
const NOTES = ['culo1', 'culo2', 'culo3', 'culo4'] as const;

/** Une la lógica y la vista de "¡Repite!" y cumple el contrato. */
export const repetir: MicrogameDefinition = {
  kind: 'incident',
  id: 'repetir',
  ...es.microgames.repetir,
  usesActionButton: false,
  variants: VARIANTS.length,
  sounds: [...NOTES, 'culo5', 'error'],
  baseDurationMs: BASE_DURATION_MS,

  preload: preloadChoir,

  create(context) {
    const { scene, difficulty, variant, durationMs, rng, area, playSound } = context;
    const { width, height } = area;
    const game = createChoir({ difficulty, variant, durationMs, rng, width });
    /** El que se cambia de sitio, además, desafina. */
    const noteOf = (butt: number) => (butt === game.mover ? 'culo5' : NOTES[butt]!);
    let heard = 0;
    let sung = 0;
    let mistakes = 0;

    return runPointerGame({
      context,
      logic: game,
      view: new ChoirView(scene, area, game),
      dragging: false,
      bot: createChoirBot(game, width, height),
      listen() {
        if (game.heard > heard) playSound(noteOf(game.song[heard]!));
        if (game.sung > sung) playSound(noteOf(game.song[sung]!));
        if (game.mistakes > mistakes) playSound('error');
        heard = game.heard;
        sung = game.sung;
        mistakes = game.mistakes;
      },
    });
  },
};
