import { es } from '../../i18n/es';
import type { MicrogameDefinition, MicrogameResult } from '../types';
import { createAutopilot, createTower, VARIANTS } from './logic';
import { TowerView } from './view';

/** Duración a dificultad 1. */
const BASE_DURATION_MS = 6000;
/** Fotograma que supone el bot: el banco de pruebas avanza a 60 por segundo. */
const BOT_FRAME_MS = 1000 / 60;

/** Une la lógica y la vista de "¡Equilibra!" y cumple el contrato. */
export const equilibrar: MicrogameDefinition = {
  kind: 'step',
  id: 'equilibrar',
  ...es.microgames.equilibrar,
  usesActionButton: false,
  variants: VARIANTS.length,
  sounds: ['plop', 'chof', 'derrumbe'],
  products: ['torre_profiteroles'],
  baseDurationMs: BASE_DURATION_MS,

  // Todo se dibuja por código: no hay assets que cargar.
  preload() {},

  create({ scene, difficulty, variant, durationMs, rng, input, area, playSound }) {
    const { width, height } = area;
    const tower = createTower({ difficulty, variant, durationMs, rng, width, height });
    const view = new TowerView(scene, area);
    view.draw(tower, 0);

    let resolve!: (result: MicrogameResult) => void;
    const result = new Promise<MicrogameResult>((done) => (resolve = done));
    let timeMs = 0;
    let started = false;
    let ended = false;
    let caught = 0;
    let missed = 0;

    const offs = [
      input.on('pointerDown', ({ x, pointerId }) => {
        if (!started || ended) return;
        tower.press(pointerId, x - area.x);
        view.touch();
      }),
      input.on('pointerMove', ({ x, pointerId }) => {
        if (!ended) tower.drag(pointerId, x - area.x);
      }),
      input.on('pointerUp', ({ pointerId }) => tower.release(pointerId)),
    ];

    const pilot = createAutopilot(tower);
    let botX = area.centerX;
    let botDown = false;

    return {
      start() {
        started = true;
      },
      update(dtMs) {
        if (ended) return;
        timeMs += dtMs;
        tower.update(dtMs);
        if (tower.stack.length > caught) playSound('plop');
        if (tower.missed > missed) playSound('chof');
        caught = tower.stack.length;
        missed = tower.missed;
        if (!tower.result) return view.draw(tower, timeMs);
        ended = true;
        if (tower.collapsed) playSound('derrumbe');
        view.finish(tower, tower.result.success, timeMs);
        resolve(tower.result);
      },
      result,
      destroy() {
        for (const off of offs) off();
        view.destroy();
      },
      testHooks: {
        // El bot pone el dedo y lo desliza sin tirones hacia el siguiente profiterol.
        playToWin(bot) {
          if (tower.result) return;
          const position = () => ({ x: botX, y: area.bottom - 20, pointerId: 1 });
          if (!botDown) {
            botDown = true;
            bot.pointerDown(position());
          }
          botX += pilot.move(BOT_FRAME_MS);
          bot.pointerMove(position());
        },
      },
    };
  },
};
