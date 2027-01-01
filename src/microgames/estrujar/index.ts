import { es } from '../../i18n/es';
import { runPointerGame } from '../pointerGame';
import type { MicrogameDefinition } from '../types';
import { createHug, NEEDED, VARIANTS } from './logic';
import { loadHugArt } from './art';
import { HugView } from './view';

/** El primero del modo infinito: enseña a mantener pulsado, que es como se suelta luego el pedo dimensional. */
export const estrujar: MicrogameDefinition = {
  kind: 'step',
  id: 'estrujar',
  ...es.microgames.estrujar,
  usesActionButton: false,
  variants: VARIANTS.length,
  sounds: ['pedoSismico', 'banoPansin', 'derrumbe', 'tripas', 'empujon', 'error', 'encajar'],
  products: ['abrazo'],
  // Las reacciones no gastan tiempo, pero el final tiene que caber.
  baseDurationMs: 34_000,
  // Es una escena: no se acelera.
  maxSpeed: 1,
  preload: loadHugArt,
  create(context) {
    const { scene, area, difficulty, variant, durationMs, playSound } = context;
    const hug = createHug({ difficulty, variant, durationMs });
    const view = new HugView(scene, area, hug);
    let heard = 0;
    let shot = hug.shot;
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
      view,
      dragging: false,
      listen() {
        if (hug.shot !== shot) {
          ({ shot } = hug);
          if (shot === 'eyes') playSound('tripas');
          if (shot === 'fart') {
            playSound('pedoSismico');
            playSound('derrumbe');
          }
        }
        if (!hug.last || hug.last.count === heard) return;
        heard = hug.last.count;
        if (hug.last.kind === 'weak') playSound('error');
        else if (hug.last.kind === 'burst') playSound('empujon');
        else if (hug.done < NEEDED) {
          playSound(hug.done === 1 ? 'banoPansin' : 'pedoSismico');
          // El botón del chaleco.
          playSound('encajar');
        }
      },
      bot(hand) {
        const middle = { x: area.width / 2, y: area.height / 2 };
        if (hug.ready) hand.up();
        // Espera a que afloje, como quien mira la barra.
        else if (!hug.busy && !hug.held && hug.squeeze === 0 && !hand.at) hand.down(middle);
        else if (!hug.held && hand.at) hand.up();
      },
    });
  },
};
