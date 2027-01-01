import { es } from '../../i18n/es';
import type { MicrogameDefinition, MicrogameResult } from '../types';
import { DUEL_FIGHT, type DuelFight } from './events';
import { createDuel, MAX_SPEED, PARRIES, pointOn, VARIANTS, type DuelEvent } from './logic';
import { DuelView, loadDuelArt } from './view';

/** Lo que suena con cada cosa que pasa. */
const SOUNDS: Partial<Record<DuelEvent['kind'], string>> = {
  parry: 'sable.choque',
  hurt: 'corte',
  recover: 'sable.enciende',
  shove: 'sable.chispa',
};
/** El bot machaca cada tantos fotogramas, como una persona. */
const BOT_FRAMES = 9;

/** El duelo a barrazos: el juego del jefe de la dimensión espacial. */
export const duelo: MicrogameDefinition = {
  kind: 'step',
  id: 'duelo',
  ...es.microgames.duelo,
  usesActionButton: false,
  variants: VARIANTS.length,
  sounds: ['sable.choque', 'sable.enciende', 'sable.chispa', 'sable.barrido', 'corte', 'portazo'],
  products: ['duelo'],
  baseDurationMs: 75_000,
  maxSpeed: MAX_SPEED,
  isBoss: true,
  preload: loadDuelArt,
  create({ scene, area, difficulty, speed, variant, durationMs, rng, input, playSound }) {
    const duel = createDuel({ difficulty, speed, variant, durationMs, rng });
    const view = new DuelView(scene, area, duel);
    let resolve!: (result: MicrogameResult) => void;
    const result = new Promise<MicrogameResult>((done) => (resolve = done));
    let started = false;
    let frames = 0;
    let clangs = 0;
    /** El corte cuyo silbido ya ha sonado. */
    let heard: object | undefined;

    const listen = () => {
      for (const event of duel.drain()) {
        view.react(event);
        const sound = SOUNDS[event.kind];
        if (sound) playSound(sound);
        else if (event.kind === 'phase' && event.phase === 'won') playSound('sable.choque');
        else if (event.kind === 'phase' && event.phase === 'steal') playSound('sable.barrido');
      }
      const falling = duel.cuts.find(({ ms, warnMs, hitMs }) => hitMs === 0 && ms > warnMs - 180);
      if (falling && falling !== heard) playSound('sable.barrido');
      heard = falling ?? heard;
      if (view.clangs > clangs && clangs === 0) playSound('portazo');
      clangs = view.clangs;
      const fight: DuelFight = {
        damage: duel.phase === 'won' ? 1 : Math.min(1, duel.parries / (PARRIES + 2)),
      };
      scene.events.emit(DUEL_FIGHT, fight);
    };
    // El ratón manda aunque no se pulse; el dedo, mientras arrastra.
    const offs = [
      input.on('pointerMove', (at) => duel.aim(view.toScene(at))),
      input.on('pointerDown', (at) => {
        if (started) duel.press(view.toScene(at));
      }),
    ];

    return {
      start() {
        started = true;
        playSound('sable.enciende');
      },
      update(dtMs) {
        if (duel.result) return;
        duel.update(dtMs);
        listen();
        view.advance(dtMs);
        if (duel.result) resolve(duel.result);
      },
      result,
      destroy() {
        for (const off of offs) off();
        view.destroy();
      },
      testHooks: {
        // El bot mira la línea, como el jugador, y pone la barra encima.
        playToWin(bot) {
          const tap = { ...view.toArea({ x: 560, y: 420 }), pointerId: 1 };
          const cut = duel.cuts.find(({ hitMs, ms }) => hitMs === 0 && ms > 0);
          if (cut) bot.pointerMove({ ...view.toArea(pointOn(cut.line, 150)), pointerId: 1 });
          if (++frames % BOT_FRAMES !== 0) return;
          const at = duel.phase === 'steal' ? { ...tap, ...view.toArea(duel.stolen) } : tap;
          if (duel.phase !== 'steal' && duel.phase !== 'clash') return;
          bot.pointerDown(at);
          bot.pointerUp(at);
        },
      },
    };
  },
};
