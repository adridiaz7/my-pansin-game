import type { PointerPosition } from '../../core/input';
import { es } from '../../i18n/es';
import { trackHeld } from '../heldPointer';
import type { MicrogameDefinition, MicrogameResult } from '../types';
import { aimAt, createSling, VARIANTS, type Outcome } from './logic';
import { preloadSling, SlingView } from './view';

/** El bot lanza siempre con este vuelo. */
const BOT_FLIGHT_MS = 600;
/** Cómo suena cada forma de acabar un tiro. Los que pasan por encima, en silencio. */
const OUTCOME_SOUND: Partial<Record<Outcome, string>> = {
  eaten: 'plop',
  spit: 'estornudo',
  teeth: 'error',
  face: 'error',
  floor: 'chof',
};

/** Une la lógica y la vista de "¡Alimenta!" y cumple el contrato. */
export const alimentar: MicrogameDefinition = {
  kind: 'incident',
  id: 'alimentar',
  ...es.microgames.alimentar,
  usesActionButton: false,
  variants: VARIANTS.length,
  sounds: ['coger', 'saltar', 'plop', 'estornudo', 'error', 'chof', 'listo'],
  baseDurationMs: 7000,

  preload: preloadSling,

  create({ scene, difficulty, variant, durationMs, rng, input, area, playSound }) {
    const { width, height } = area;
    const sling = createSling({ difficulty, variant, durationMs, rng, width, height });
    const view = new SlingView(scene, area, sling);
    view.draw();

    let resolve!: (result: MicrogameResult) => void;
    const result = new Promise<MicrogameResult>((done) => (resolve = done));
    let started = false;
    let ended = false;
    let fired = 0;
    let landed = 0;

    const held = trackHeld(input);
    const onDown = ({ x, y, pointerId }: PointerPosition) => {
      if (!started || ended) return;
      sling.press(pointerId, x - area.x, y - area.y);
      if (sling.loaded) playSound('coger');
      view.touch();
      view.draw();
    };
    const offs = [
      input.on('pointerDown', onDown),
      input.on('pointerMove', ({ x, y, pointerId }) => {
        if (ended) return;
        sling.drag(pointerId, x - area.x, y - area.y);
      }),
      input.on('pointerUp', ({ pointerId, cancelled }) => {
        if (ended) return;
        sling.release(pointerId, cancelled);
        if (sling.shots.length > fired) playSound('saltar');
        fired = sling.shots.length;
      }),
    ];

    return {
      start() {
        started = true;
        const finger = held.take();
        if (finger) onDown(finger);
      },
      update(dtMs) {
        if (ended) return;
        sling.update(dtMs);
        const outcome = sling.shots[landed]?.outcome;
        if (outcome) {
          landed++;
          const sound = OUTCOME_SOUND[outcome];
          if (sound) playSound(sound);
        }
        if (!sling.result) return view.draw();
        ended = true;
        if (sling.result.success) playSound('listo');
        view.finish(sling.result.success);
        resolve(sling.result);
      },
      result,
      destroy() {
        held.take();
        for (const off of offs) off();
        view.destroy();
      },
      testHooks: {
        // El bot espera a que la boca vaya a estar abierta al llegar; los quemados los tira al suelo.
        playToWin(bot) {
          if (sling.result || !sling.loaded) return;
          const arrival = sling.elapsedMs + BOT_FLIGHT_MS;
          if (sling.loaded === 'good' && !sling.mouthOpenAt(arrival)) return;
          const aim =
            sling.loaded === 'burnt'
              ? { x: 30, y: 0 }
              : aimAt(
                  sling.anchor,
                  { x: sling.mouthX, y: sling.mouthYAt(arrival) },
                  BOT_FLIGHT_MS / 1000,
                );
          const start = { x: area.x + sling.anchor.x, y: area.y + sling.anchor.y, pointerId: 1 };
          const end = { x: start.x - aim.x, y: start.y - aim.y, pointerId: 1 };
          bot.pointerDown(start);
          bot.pointerMove(end);
          bot.pointerUp(end);
        },
      },
    };
  },
};
