import type { PointerPosition } from '../../core/input';
import { es } from '../../i18n/es';
import { trackHeld } from '../heldPointer';
import type { MicrogameDefinition, MicrogameResult } from '../types';
import { BASE_DURATION_MS, createPilot, createRocket, VARIANTS, type DoorState } from './logic';
import { preloadRocket, RocketView } from './view';

/** Cada cuánto suena el chorro mientras se mantiene pulsado, y lo mínimo entre dos golpes. */
const JET_EVERY_MS = 450;
const SPLAT_EVERY_MS = 150;

/** Une la lógica y la vista de "¡Pilótalo!" y cumple el contrato. */
export const pilotar: MicrogameDefinition = {
  kind: 'incident',
  id: 'pilotar',
  ...es.microgames.pilotar,
  usesActionButton: false,
  variants: VARIANTS.length,
  sounds: ['chorro', 'aire', 'plaf', 'cerrar', 'saltar', 'portazo', 'chof'],
  baseDurationMs: BASE_DURATION_MS,
  // Pansin no vuela más deprisa: jugando perfecto, alcanzar la puerta que huye lleva 4,6 s.
  maxSpeed: 1.25,

  preload: preloadRocket,

  create({ scene, difficulty, variant, durationMs, rng, input, area, playSound }) {
    const { width, height } = area;
    const rocket = createRocket({ difficulty, variant, durationMs, rng, width, height });
    const view = new RocketView(scene, area);
    view.draw(rocket, 0);

    let resolve!: (result: MicrogameResult) => void;
    const result = new Promise<MicrogameResult>((done) => (resolve = done));
    let timeMs = 0;
    let started = false;
    let jetMs = -Infinity;
    let splatMs = -Infinity;
    let bounces = 0;
    let door: DoorState = 'waiting';

    const held = trackHeld(input);
    const onDown = ({ x, y, pointerId }: PointerPosition) => {
      if (!started || rocket.result || rocket.thrusting) return;
      rocket.press(pointerId, x - area.x, y - area.y);
      playSound('chorro');
      jetMs = timeMs;
    };
    const offs = [
      input.on('pointerDown', onDown),
      input.on('pointerMove', ({ x, y, pointerId }) => {
        rocket.drag(pointerId, x - area.x, y - area.y);
      }),
      input.on('pointerUp', ({ pointerId }) => rocket.release(pointerId)),
    ];

    const pilot = createPilot(rocket);
    let botDown = false;

    return {
      start() {
        started = true;
        const finger = held.take();
        if (finger) onDown(finger);
      },
      update(dtMs) {
        if (rocket.result) return;
        timeMs += dtMs;
        rocket.update(dtMs);
        if (rocket.thrusting && timeMs - jetMs >= JET_EVERY_MS) {
          playSound('aire');
          jetMs = timeMs;
        }
        if (rocket.bounces > bounces && timeMs - splatMs >= SPLAT_EVERY_MS) {
          playSound('plaf');
          splatMs = timeMs;
        }
        bounces = rocket.bounces;
        if (rocket.door.state !== door) {
          door = rocket.door.state;
          if (door === 'crouching') playSound('cerrar');
          if (door === 'jumping') playSound('saltar');
        }
        // Se vuelve a leer: TypeScript no sabe que `update` puede haberlo resuelto.
        const done = rocket.result as MicrogameResult | undefined;
        if (!done) return view.draw(rocket, timeMs);
        playSound(done.success ? 'portazo' : 'chof');
        view.finish(rocket, done.success, timeMs);
        resolve(done);
      },
      result,
      destroy() {
        held.take();
        for (const off of offs) off();
        view.destroy();
      },
      testHooks: {
        // El bot pone el dedo una vez y lo va deslizando un poco más allá de la puerta.
        playToWin(bot) {
          if (rocket.result) return;
          const aim = pilot.aim();
          // Un píxel dentro de la zona: en el borde mismo, la pulsación sería de la tienda.
          const position = {
            x: area.x + Math.min(width - 1, Math.max(1, aim.x)),
            y: area.y + Math.min(height - 1, Math.max(1, aim.y)),
            pointerId: 1,
          };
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
