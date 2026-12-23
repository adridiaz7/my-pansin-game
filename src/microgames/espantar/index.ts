import { es } from '../../i18n/es';
import type { MicrogameDefinition, MicrogameResult } from '../types';
import { createFlock, VARIANTS } from './logic';
import { FlockView } from './view';

/** El bot tarda esto en ver una paloma y no da dos manotazos más seguidos. */
const BOT = { reactionMs: 200, gapMs: 180 };

/** Une la lógica y la vista de "¡Espanta!" y cumple el contrato. */
export const espantar: MicrogameDefinition = {
  kind: 'incident',
  id: 'espantar',
  ...es.microgames.espantar,
  usesActionButton: false,
  variants: VARIANTS.length,
  sounds: ['zureo', 'plaf', 'aire', 'picotazo', 'suspiro'],
  baseDurationMs: 6000,

  // Todo se dibuja por código: no hay assets que cargar.
  preload() {},

  create({ scene, difficulty, variant, durationMs, rng, input, area, playSound }) {
    const { width, height } = area;
    const flock = createFlock({ difficulty, variant, durationMs, rng, width, height });
    const view = new FlockView(scene, area, flock, playSound);
    view.draw(0);

    let resolve!: (result: MicrogameResult) => void;
    const result = new Promise<MicrogameResult>((done) => (resolve = done));
    let started = false;
    let ended = false;

    const refresh = () => {
      if (ended) return;
      view.draw(flock.elapsedMs);
      if (!flock.result) return;
      ended = true;
      view.finish();
      resolve(flock.result);
    };

    const off = input.on('pointerDown', (data) => {
      if (!started || ended) return;
      const x = data.x - area.x;
      const y = data.y - area.y;
      view.slap(flock.tap(x, y), x, y);
      refresh();
    });

    /** Cuándo ha visto el bot cada paloma, y cuándo dio el último manotazo. */
    const seen = new Map<number, number>();
    let botTapMs = -Infinity;

    return {
      start() {
        started = true;
      },
      update(dtMs) {
        flock.update(dtMs);
        refresh();
      },
      result,
      destroy() {
        off();
        view.destroy();
      },
      testHooks: {
        // El bot mira las palomas y le da a la que antes va a picar. A la mensajera la deja pasar.
        playToWin(bot) {
          const now = flock.elapsedMs;
          const out = flock.pigeons.filter((p) => p.state === 'walking' || p.state === 'aiming');
          for (const p of out) if (!seen.has(p.id)) seen.set(p.id, now);
          if (now - botTapMs < BOT.gapMs) return;
          const [next] = out
            .filter((p) => p.kind !== 'messenger' && !p.dazed)
            .filter((p) => now - seen.get(p.id)! >= BOT.reactionMs)
            .sort((a, b) => a.msToPeck - b.msToPeck);
          if (!next) return;
          botTapMs = now;
          const position = { x: area.x + next.x, y: area.y + next.y, pointerId: 1 };
          bot.pointerDown(position);
          bot.pointerUp(position);
        },
      },
    };
  },
};
