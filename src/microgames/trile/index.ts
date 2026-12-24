import { es } from '../../i18n/es';
import type { MicrogameDefinition, MicrogameResult } from '../types';
import { createShell, VARIANTS } from './logic';
import { preloadShell, ShellView } from './view';

/** Une la lógica y la vista de "Trile de váteres" y cumple el contrato. */
export const trile: MicrogameDefinition = {
  kind: 'incident',
  id: 'trile',
  ...es.microgames.trile,
  usesActionButton: false,
  variants: VARIANTS.length,
  sounds: ['portazo', 'plop', 'encontrar', 'chof'],
  baseDurationMs: 6000,

  preload: preloadShell,

  create({ scene, difficulty, variant, durationMs, rng, input, area, playSound }) {
    const { width, height } = area;
    const shell = createShell({ difficulty, variant, durationMs, rng, width, height });
    const view = new ShellView(scene, area, shell);
    view.draw();

    let resolve!: (result: MicrogameResult) => void;
    const result = new Promise<MicrogameResult>((done) => (resolve = done));
    let started = false;
    let ended = false;
    let closed = false;
    let landed = 0;

    const refresh = () => {
      if (ended) return;
      if (!closed && shell.lidOpen === 0) {
        closed = true;
        playSound('portazo');
      }
      if (shell.landed > landed) playSound('plop');
      landed = shell.landed;
      if (!shell.result) {
        view.draw();
        return;
      }
      ended = true;
      view.finish();
      if (shell.result.success) playSound('encontrar');
      else if (shell.choice !== undefined) playSound('chof');
      resolve(shell.result);
    };

    const off = input.on('pointerDown', ({ x, y }) => {
      if (!started) return;
      shell.tap({ x: x - area.x, y: y - area.y });
      refresh();
    });

    return {
      start() {
        started = true;
      },
      update(dtMs) {
        shell.update(dtMs);
        refresh();
      },
      result,
      destroy() {
        off();
        view.destroy();
      },
      testHooks: {
        // El bot espera a que se paren y toca el váter de Pansín, como haría quien no le ha quitado ojo.
        playToWin(bot) {
          if (shell.phase !== 'choose') return;
          const { x, y } = shell.pose(shell.pansin);
          const position = { x: area.x + x, y: area.y + y, pointerId: 1 };
          bot.pointerDown(position);
          bot.pointerUp(position);
        },
      },
    };
  },
};
