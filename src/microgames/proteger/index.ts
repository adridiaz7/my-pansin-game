import { es } from '../../i18n/es';
import type { MicrogameDefinition, MicrogameResult } from '../types';
import { createShield, VARIANTS } from './logic';
import { ShieldView } from './view';

/** A qué distancia de la tarta pone el bot el puntero. */
const BOT_RADIUS = 100;

/** Une la lógica y la vista de "¡Protege!" y cumple el contrato. */
export const proteger: MicrogameDefinition = {
  kind: 'incident',
  id: 'proteger',
  ...es.microgames.proteger,
  usesActionButton: false,
  variants: VARIANTS.length,
  sounds: ['banoPansin', 'plop', 'rebosar', 'aire', 'plaf'],
  baseDurationMs: 5500,

  // Todo se dibuja por código: no hay assets que cargar.
  preload() {},

  create({ scene, difficulty, variant, durationMs, rng, input, area, playSound }) {
    const { width, height } = area;
    const game = createShield({ difficulty, variant, durationMs, rng, width, height });
    const view = new ShieldView(scene, area, game);
    view.draw(game);

    let resolve!: (result: MicrogameResult) => void;
    const result = new Promise<MicrogameResult>((done) => (resolve = done));
    let started = false;
    let ended = false;
    /** Manda el primer dedo; con el ratón, sigue al puntero también sin pulsar. */
    let finger: number | undefined;
    const heard = { launched: 0, blocked: 0, stains: 0, gusting: false };

    const aim = ({ x, y }: { x: number; y: number }) => {
      game.aim({ x: x - area.x, y: y - area.y });
      view.touched();
    };

    /** Suena lo que haya cambiado. */
    const listen = () => {
      const launched = game.splashes.filter(({ state }) => state !== 'waiting').length;
      const blocked = game.splashes.filter(({ state }) => state === 'blocked').length;
      if (launched > heard.launched) playSound('banoPansin');
      if (blocked > heard.blocked) playSound('plop');
      if (game.stains > heard.stains) playSound('rebosar');
      if (game.gusting && !heard.gusting) playSound('aire');
      Object.assign(heard, { launched, blocked, stains: game.stains, gusting: game.gusting });
    };

    const offs = [
      input.on('pointerDown', (data) => {
        if (!started || ended) return;
        game.tap();
        finger ??= data.pointerId;
        if (finger === data.pointerId) aim(data);
      }),
      input.on('pointerMove', (data) => {
        if (!started || ended) return;
        if (finger === undefined || finger === data.pointerId) aim(data);
      }),
      input.on('pointerUp', ({ pointerId }) => {
        if (finger === pointerId) finger = undefined;
      }),
    ];

    return {
      start() {
        started = true;
      },
      update(dtMs) {
        if (ended) return;
        game.update(dtMs);
        listen();
        if (!game.result) return view.draw(game);
        ended = true;
        if (game.result.success) playSound('plaf');
        view.finish(game);
        resolve(game.result);
      },
      result,
      destroy() {
        for (const off of offs) off();
        view.destroy();
      },
      testHooks: {
        // El bot mira cuál viene y pone ahí el puntero; si el paraguas está del revés, toca.
        playToWin(bot) {
          if (game.result) return;
          const splash = game.splashes.find(
            ({ state }) => state === 'waiting' || state === 'flying',
          );
          if (!splash) return;
          const rad = (splash.angle * Math.PI) / 180;
          const position = {
            x: area.x + game.cake.x + Math.cos(rad) * BOT_RADIUS,
            y: area.y + game.cake.y - Math.sin(rad) * BOT_RADIUS,
            pointerId: 1,
          };
          bot.pointerMove(position);
          if (game.inverted) {
            bot.pointerDown(position);
            bot.pointerUp(position);
          }
        },
      },
    };
  },
};
