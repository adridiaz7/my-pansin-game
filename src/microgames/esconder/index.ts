import type { PointerPosition } from '../../core/input';
import { es } from '../../i18n/es';
import { trackHeld } from '../heldPointer';
import type { MicrogameDefinition, MicrogameResult } from '../types';
import { BASE_DURATION_MS, createHiding, VARIANTS, type InspectorState, type Point } from './logic';
import { HidingView, preloadHiding } from './view';

/** Lo que avanza el dedo del bot en cada fotograma. */
const BOT_STEP = 60;

/** Une la lógica y la vista de "¡Escóndelas!" y cumple el contrato. */
export const esconder: MicrogameDefinition = {
  kind: 'incident',
  id: 'esconder',
  ...es.microgames.esconder,
  usesActionButton: false,
  variants: VARIANTS.length,
  sounds: ['coger', 'plop', 'aire', 'estornudo', 'error', 'apartar'],
  baseDurationMs: BASE_DURATION_MS,

  preload: preloadHiding,

  create({ scene, difficulty, variant, durationMs, rng, input, area, playSound }) {
    const { width, height } = area;
    const hiding = createHiding({ difficulty, variant, durationMs, rng, width, height });
    const view = new HidingView(scene, area);
    let timeMs = 0;
    view.draw(hiding, timeMs);

    let resolve!: (result: MicrogameResult) => void;
    const result = new Promise<MicrogameResult>((done) => (resolve = done));
    let ended = false;
    let state: InspectorState = hiding.inspector;
    let hidden = 0;
    /** Dónde tiene el bot el dedo; sin valor, levantado. */
    let finger: Point | undefined;

    const local = ({ x, y }: Point): Point => ({ x: x - area.x, y: y - area.y });
    /** Suena y pinta lo que haya cambiado en la lógica. */
    const refresh = () => {
      if (ended) return;
      const inside = hiding.bugs.filter((bug) => bug.hidden).length;
      if (inside > hidden) playSound('plop');
      hidden = inside;
      if (hiding.result) {
        ended = true;
        if (hiding.caught !== undefined) playSound('error');
        view.finish(hiding, hiding.result.success);
        resolve(hiding.result);
        return;
      }
      if (hiding.inspector !== state) {
        state = hiding.inspector;
        if (state === 'warning') playSound('aire');
        if (state === 'sneezing') playSound('estornudo');
      }
      view.draw(hiding, timeMs);
    };

    const held = trackHeld(input);
    const onDown = (data: PointerPosition) => {
      if (ended || hiding.activePointer !== undefined) return;
      hiding.press(data.pointerId, local(data));
      if (hiding.activePointer !== undefined) playSound('coger');
      refresh();
    };
    const offs = [
      input.on('pointerDown', onDown),
      input.on('pointerMove', (data) => {
        if (ended || hiding.activePointer !== data.pointerId) return;
        hiding.drag(data.pointerId, local(data));
        refresh();
      }),
      input.on('pointerUp', (data) => {
        if (ended || hiding.activePointer !== data.pointerId) return;
        const before = hidden;
        hiding.release(data.pointerId, local(data), data.cancelled);
        if (hiding.bugs.filter((bug) => bug.hidden).length === before) playSound('apartar');
        refresh();
      }),
    ];

    return {
      start() {
        hiding.start();
        const finger = held.take();
        if (finger) onDown(finger);
      },
      update(dtMs) {
        timeMs += dtMs;
        hiding.update(dtMs);
        refresh();
      },
      result,
      destroy() {
        held.take();
        for (const off of offs) off();
        view.destroy();
      },
      testHooks: {
        // El bot mira al inspector, como el jugador: desde el aviso no mueve el dedo.
        playToWin(bot) {
          if (hiding.result) return;
          if (hiding.inspector === 'warning' || hiding.inspector === 'looking') return;
          const screen = ({ x, y }: Point) => ({ x: area.x + x, y: area.y + y, pointerId: 1 });
          if (!finger) {
            const bug = hiding.bugs.find((other) => !other.hidden);
            if (!bug) return;
            finger = { x: bug.x, y: bug.y };
            return bot.pointerDown(screen(finger));
          }
          // El gorro ya se lo ha tragado: toca levantar el dedo.
          if (!hiding.held) {
            bot.pointerUp(screen(finger));
            finger = undefined;
            return;
          }
          const { hat } = hiding;
          const left = Math.hypot(hat.x - finger.x, hat.y - finger.y);
          const share = Math.min(1, BOT_STEP / left);
          finger = {
            x: finger.x + (hat.x - finger.x) * share,
            y: finger.y + (hat.y - finger.y) * share,
          };
          bot.pointerMove(screen(finger));
        },
      },
    };
  },
};
