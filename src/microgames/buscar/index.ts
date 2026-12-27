import { es } from '../../i18n/es';
import type { MicrogameDefinition, MicrogameResult } from '../types';
import { preloadArt } from './art';
import { preloadFaces } from './faces';
import { createSearch, DRAG, VARIANTS, type Point } from './logic';
import { SearchView } from './view';

/** Lo que tarda el bot en "ver" el objeto, como tardaría una persona muy rápida. */
const BOT_LOOK_MS = 500;

/** Une la lógica y la vista de "¡Busca!" y cumple el contrato. */
export const buscar: MicrogameDefinition = {
  kind: 'incident',
  id: 'buscar',
  ...es.microgames.buscar,
  usesActionButton: false,
  variants: VARIANTS.length,
  sounds: ['encontrar', 'error', 'apartar'],
  baseDurationMs: 7500,

  preload(scene) {
    preloadArt(scene);
    preloadFaces(scene);
  },

  create({ scene, difficulty, variant, durationMs, rng, input, area, playSound }) {
    const { width, height } = area;
    const search = createSearch({ difficulty, variant, durationMs, rng, width, height });
    const view = new SearchView(scene, area, search);
    view.draw(search, 0);

    let resolve!: (result: MicrogameResult) => void;
    const result = new Promise<MicrogameResult>((done) => (resolve = done));
    let timeMs = 0;
    let started = false;
    let ended = false;
    let errors = 0;
    let removed = 0;

    const local = ({ x, y }: Point): Point => ({ x: x - area.x, y: y - area.y });
    const refresh = () => {
      view.draw(search, timeMs);
      if (search.errors > errors) playSound('error');
      errors = search.errors;
      const gone = search.items.filter((item) => item.gone).length;
      if (gone > removed) playSound('apartar');
      removed = gone;
      if (ended || !search.result) return;
      ended = true;
      if (search.result.success) playSound('encontrar');
      resolve(search.result);
    };

    const offs = [
      input.on('pointerDown', (data) => {
        if (!started) return;
        search.press(data.pointerId, local(data));
        refresh();
      }),
      input.on('pointerMove', (data) => {
        search.drag(data.pointerId, local(data));
        refresh();
      }),
      input.on('pointerUp', (data) => {
        search.release(data.pointerId, local(data), data.cancelled);
        refresh();
      }),
    ];

    /** Por qué paso va el bot al apartar un bulto. */
    let botDrag = 0;

    return {
      start() {
        started = true;
      },
      update(dtMs) {
        timeMs += dtMs;
        search.update(dtMs);
        refresh();
      },
      result,
      destroy() {
        for (const off of offs) off();
        view.destroy();
      },
      testHooks: {
        // El bot aparta el bulto bueno, si lo hay, y toca el objeto.
        playToWin(bot) {
          if (search.result || search.elapsedMs < BOT_LOOK_MS) return;
          const pair = search.lost.find((other) => other.kind === 'real')!;
          const item = search.items[pair.item]!;
          const at = ({ x, y }: Point) => ({ x: area.x + x, y: area.y + y, pointerId: 1 });
          if (!search.covered || item.gone) {
            bot.pointerDown(at(pair));
            bot.pointerUp(at(pair));
            return;
          }
          const inwards = item.y > height / 2 ? -1 : 1;
          const away = at({ x: item.x, y: item.y + inwards * DRAG.remove * 1.5 });
          if (botDrag === 0) bot.pointerDown(at(item));
          else if (botDrag === 1) bot.pointerMove(away);
          else bot.pointerUp(away);
          botDrag++;
        },
      },
    };
  },
};
