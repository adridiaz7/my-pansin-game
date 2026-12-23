import { es } from '../../i18n/es';
import type { MicrogameDefinition, MicrogameResult } from '../types';
import { BASE_DURATION_MS, createDoor, VARIANTS, type DoorMood } from './logic';
import { DoorView } from './view';

/** Cada cuánto empuja el bot: de 5,5 a 7 veces por segundo, al alcance de una persona. */
const BOT_WAIT_MS = { 1: 180, 2: 160, 3: 140 };

/** Une la lógica y la vista de "¡Aguanta!" y cumple el contrato. */
export const aguantar: MicrogameDefinition = {
  kind: 'incident',
  id: 'aguantar',
  ...es.microgames.aguantar,
  usesActionButton: true,
  variants: VARIANTS.length,
  sounds: ['empujon', 'embestida', 'pestillo', 'abierta'],
  baseDurationMs: BASE_DURATION_MS,

  // Todo se dibuja por código: no hay assets que cargar.
  preload() {},

  create({ scene, difficulty, variant, durationMs, rng, input, area, playSound }) {
    const door = createDoor({ difficulty, variant, durationMs, rng });
    const view = new DoorView(scene, area);
    let timeMs = 0;
    let started = false;
    let finished = false;
    let mood: DoorMood = 'calm';
    view.draw(door, 0);

    let resolve!: (result: MicrogameResult) => void;
    const result = new Promise<MicrogameResult>((done) => (resolve = done));

    const refresh = () => {
      view.draw(door, timeMs);
      if (!door.result) return;
      finished = true;
      playSound(door.result.success ? 'pestillo' : 'abierta');
      view.finish(door.result.success);
      resolve(door.result);
    };

    const push = () => {
      if (!started || finished || !door.press()) return;
      playSound('empujon');
      refresh();
    };
    // El botón (o Espacio) y tocar la puerta valen lo mismo. Ninguna pulsación llega por los dos.
    const offs = [
      input.on('action', push),
      input.on('pointerDown', ({ x, y }) => {
        if (view.target.contains(x, y)) push();
      }),
    ];
    let taps = 0;

    return {
      start() {
        started = true;
      },
      update(dtMs) {
        if (finished) return;
        timeMs += dtMs;
        door.update(dtMs);
        if (door.mood === 'lunge' && mood !== 'lunge' && !door.result) playSound('embestida');
        mood = door.mood;
        refresh();
      },
      result,
      destroy() {
        for (const off of offs) off();
        view.destroy();
      },
      testHooks: {
        // El bot alterna botón y toque, para que el contrato pruebe las dos formas de jugar.
        playToWin(bot) {
          if (door.result || (door.presses > 0 && door.idleMs < BOT_WAIT_MS[difficulty])) return;
          if (taps++ % 2 === 0) {
            bot.action();
          } else {
            const position = { x: view.target.centerX, y: view.target.centerY, pointerId: 1 };
            bot.pointerDown(position);
            bot.pointerUp(position);
          }
        },
      },
    };
  },
};
