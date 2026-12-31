import { es } from '../../i18n/es';
import { runPointerGame } from '../pointerGame';
import type { MicrogameDefinition } from '../types';
import { createHug, VARIANTS } from './logic';
import { HugView, loadAssets } from './view';

/** El primero del modo infinito: enseña a mantener pulsado, que es como se suelta luego el pedo dimensional. */
export const estrujar: MicrogameDefinition = {
  kind: 'step',
  id: 'estrujar',
  ...es.microgames.estrujar,
  usesActionButton: false,
  variants: VARIANTS.length,
  sounds: ['pedoSismico', 'empujon', 'error'],
  products: ['abrazo'],
  baseDurationMs: 16_000,
  preload: loadAssets,
  create(context) {
    const { scene, area, difficulty, variant, durationMs, playSound } = context;
    const hug = createHug({ difficulty, variant, durationMs });
    let heard = 0;
    return runPointerGame({
      context,
      logic: {
        get result() {
          return hug.result;
        },
        update: (dtMs) => hug.update(dtMs),
        press: () => hug.press(),
        drag() {},
        release: () => hug.release(),
      },
      view: new HugView(scene, area, hug),
      dragging: false,
      listen() {
        if (!hug.last || hug.last.count === heard) return;
        heard = hug.last.count;
        playSound({ fart: 'pedoSismico', weak: 'error', burst: 'empujon' }[hug.last.kind]);
      },
      bot(hand) {
        const middle = { x: area.width / 2, y: area.height / 2 };
        if (hug.ready) hand.up();
        // Espera a que afloje, como quien mira la barra.
        else if (!hug.held && hug.squeeze === 0 && !hand.at) hand.down(middle);
        else if (!hug.held && hand.at) hand.up();
      },
    });
  },
};
