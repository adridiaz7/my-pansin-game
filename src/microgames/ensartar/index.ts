import { es } from '../../i18n/es';
import type { MicrogameDefinition, MicrogameResult } from '../types';
import { createAutopilot, createSkewer, VARIANTS, type Item } from './logic';
import { SkewerView } from './view';

/** Une la lógica y la vista de "¡Ensarta!" y cumple el contrato. */
export const ensartar: MicrogameDefinition = {
  kind: 'step',
  id: 'ensartar',
  ...es.microgames.ensartar,
  usesActionButton: false,
  variants: VARIANTS.length,
  sounds: ['encajar', 'chof', 'aire', 'zureo'],
  products: ['brocheta'],
  baseDurationMs: 6000,

  // Todo se dibuja por código: no hay assets que cargar.
  preload() {},

  create({ scene, difficulty, variant, durationMs, rng, input, area, playSound }) {
    const { width, height } = area;
    const game = createSkewer({ difficulty, variant, durationMs, rng, width, height });
    const view = new SkewerView(scene, area, game);
    view.draw(game);

    let resolve!: (result: MicrogameResult) => void;
    const result = new Promise<MicrogameResult>((done) => (resolve = done));
    let ended = false;
    /** Las piezas que ya han sonado al cruzar. */
    const heard = new Set<Item>();

    // Solo cuenta la altura: da igual dónde se ponga el dedo, y con el ratón no hace falta pulsar.
    const point = ({ y }: { y: number }) => {
      if (ended) return;
      game.point(y - area.y);
      view.touch();
    };
    const offs = [input.on('pointerDown', point), input.on('pointerMove', point)];

    const listen = () => {
      for (const item of game.items) {
        if (item.state === 'waiting' || item.state === 'flying' || heard.has(item)) continue;
        heard.add(item);
        if (item.state === 'skewered') playSound('encajar');
        else if (item.state === 'bounced') playSound('chof');
        else playSound('aire');
        if (item.state === 'popped') playSound('zureo');
      }
    };

    const pilot = createAutopilot(game);
    let botDown = false;

    return {
      // El reloj de las reglas solo avanza con `update`, que no se llama antes de empezar.
      start() {},
      update(dtMs) {
        if (ended) return;
        game.update(dtMs);
        listen();
        if (!game.result) return view.draw(game);
        ended = true;
        view.finish(game);
        resolve(game.result);
      },
      result,
      destroy() {
        for (const off of offs) off();
        view.destroy();
      },
      testHooks: {
        // El bot pone el puntero a la altura de la siguiente rosquilla y se aparta del pato.
        playToWin(bot) {
          if (game.result) return;
          const position = { x: area.x + 60, y: area.y + pilot.target(), pointerId: 1 };
          if (!botDown) {
            botDown = true;
            bot.pointerDown(position);
          }
          bot.pointerMove(position);
        },
      },
    };
  },
};
