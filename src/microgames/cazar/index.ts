import { es } from '../../i18n/es';
import type { MicrogameDefinition } from '../types';
import { runFloaters, SOUNDS } from './game';
import { BASE_DURATION_MS, LEVELS, VARIANTS } from './logic';

/** Lo que piden los esbirros de la dimensión sin gravedad. */
export const cazar: MicrogameDefinition = {
  kind: 'step',
  id: 'cazar',
  ...es.microgames.cazar,
  usesActionButton: false,
  variants: VARIANTS.length,
  sounds: SOUNDS,
  products: ['flotantes'],
  baseDurationMs: BASE_DURATION_MS,
  // Todo se dibuja por código: no hay assets que cargar.
  preload() {},
  create: (context) => runFloaters(context, LEVELS[context.difficulty]),
};
