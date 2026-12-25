import { es } from '../../i18n/es';
import type { MicrogameDefinition, MicrogameResult } from '../types';
import { BASE_DURATION_MS, createSugaring, VARIANTS, type Point } from './logic';
import { SugarView } from './view';

/** El bot agita con trazos de este ancho, avanzando esto en cada fotograma. */
const BOT = { swing: 45, step: 11, travel: 32 };

/** Une la lógica y la vista de "¡Espolvorea!" y cumple el contrato. */
export const espolvorear: MicrogameDefinition = {
  kind: 'step',
  id: 'espolvorear',
  ...es.microgames.espolvorear,
  usesActionButton: false,
  needsFullWidth: true,
  variants: VARIANTS.length,
  sounds: ['agitar', 'lista', 'enterrada'],
  products: ['caja_rosquillas'],
  baseDurationMs: BASE_DURATION_MS,

  // Todo se dibuja por código: no hay assets que cargar.
  preload() {},

  create({ scene, difficulty, variant, durationMs, rng, input, area, playSound }) {
    const { width, height } = area;
    const game = createSugaring({ difficulty, variant, durationMs, rng, width, height });
    const { conveyor } = VARIANTS[variant]!;
    const view = new SugarView(scene, area, game);
    view.draw(game, conveyor, 0);

    let resolve!: (result: MicrogameResult) => void;
    const result = new Promise<MicrogameResult>((done) => (resolve = done));
    let timeMs = 0;
    let ended = false;
    let shakes = 0;
    let readies = 0;

    const local = ({ x, y }: Point): Point => ({ x: x - area.x, y: y - area.y });
    /** Suena lo que haya cambiado y, si ya está decidido, remata. */
    const check = () => {
      if (ended) return;
      if (game.shakes > shakes) playSound('agitar');
      shakes = game.shakes;
      const ready = game.donuts.filter((donut) => donut.ready).length;
      if (ready > readies) playSound('lista');
      readies = ready;
      if (!game.result) return;
      ended = true;
      if (game.buried !== undefined) playSound('enterrada');
      view.finish(game, conveyor, timeMs);
      resolve(game.result);
    };

    const offs = [
      input.on('pointerDown', (data) => {
        game.press(data.pointerId, local(data));
        if (game.activePointer === data.pointerId) view.pointAt(local(data));
      }),
      input.on('pointerMove', (data) => {
        if (ended || game.activePointer !== data.pointerId) return;
        game.drag(data.pointerId, local(data));
        view.pointAt(local(data));
        check();
      }),
      // Da igual si lo suelta el jugador o se cancela: se deja el azucarero.
      input.on('pointerUp', ({ pointerId }) => game.release(pointerId)),
    ];

    // El bot: dónde tiene el dedo y hacia qué lado va.
    let finger: Point | undefined;
    let side = 1;

    return {
      start() {
        game.start();
      },
      update(dtMs) {
        game.update(dtMs);
        if (ended) return;
        timeMs += dtMs;
        check();
        if (!ended) view.draw(game, conveyor, timeMs);
      },
      result,
      destroy() {
        for (const off of offs) off();
        view.destroy();
      },
      testHooks: {
        // El bot va a la primera que no esté lista y agita encima, sin pararse a enterrarla.
        playToWin(bot) {
          const donut = game.donuts.find((item) => !item.ready);
          if (game.result || !donut) return;
          const y = donut.y - donut.ry - 30;
          const send = (at: Point) => ({ x: area.x + at.x, y: area.y + at.y, pointerId: 1 });
          if (!finger || game.activePointer === undefined) {
            finger = { x: donut.x, y };
            bot.pointerDown(send(finger));
            return;
          }
          const away = donut.x - finger.x;
          if (Math.abs(away) > donut.rx * 0.7) {
            finger = { x: finger.x + Math.sign(away) * BOT.travel, y };
          } else {
            if ((finger.x - donut.x) * side >= BOT.swing) side = -side;
            finger = { x: finger.x + side * BOT.step, y };
          }
          bot.pointerMove(send(finger));
        },
      },
    };
  },
};
