import { es } from '../../i18n/es';
import type { MicrogameDefinition, MicrogameResult } from '../types';
import { DUEL_FIGHT, type DuelFight } from './events';
import { ENTRY } from './film';
import {
  createDuel,
  MAX_SPEED,
  PARRIES,
  pointOn,
  VARIANTS,
  type DuelEvent,
  type DuelPhase,
} from './logic';
import { DuelView, loadDuelArt } from './view';

/** Lo que suena con cada cosa que pasa. */
const SOUNDS: Partial<Record<DuelEvent['kind'], string>> = {
  parry: 'sable.choque',
  hurt: 'corte',
  recover: 'sable.enciende',
  shove: 'sable.chispa',
};
/** La música sigue la pelea: baja un poco cuando te quita la barra, sube en el choque y se corta al acabar. */
const MUSIC: Record<DuelPhase, number> = {
  enter: 1.4,
  single: 1.4,
  pairs: 1.4,
  steal: 0.9,
  clash: 1.9,
  won: 0,
  lost: 0,
};
/** El bot machaca cada tantos fotogramas, como una persona. */
const BOT_FRAMES = 9;
/** En la pelea, cada cuánto se le oye respirar si no pasa nada más. */
const BREATH_MS = 4_000;
const BREATH = 'duelo.respira';

/** El duelo a barrazos: el juego del jefe de la dimensión espacial. */
export const duelo: MicrogameDefinition = {
  kind: 'step',
  id: 'duelo',
  ...es.microgames.duelo,
  usesActionButton: false,
  variants: VARIANTS.length,
  sounds: [
    BREATH,
    'sable.choque',
    'sable.enciende',
    'sable.chispa',
    'sable.barrido',
    'corte',
    'portazo',
  ],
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
    let quietMs = 0;
    /** Lo que ya ha sonado de la entrada. */
    const done = new Set<number>();

    const cue = (atS: number, sound: string) => {
      if (duel.phase !== 'enter' || duel.phaseMs < atS * 1_000 || done.has(atS)) return;
      done.add(atS);
      playSound(sound);
    };
    const breathe = (dtMs: number) => {
      quietMs += dtMs;
      if (quietMs < BREATH_MS || (duel.phase !== 'single' && duel.phase !== 'pairs')) return;
      quietMs = 0;
      playSound(BREATH);
    };

    const listen = () => {
      for (const event of duel.drain()) {
        view.react(event);
        const sound = SOUNDS[event.kind];
        if (sound) playSound(sound);
        else if (event.kind === 'phase' && event.phase === 'won') playSound('sable.choque');
        else if (event.kind === 'phase' && event.phase === 'steal') {
          playSound(BREATH);
          quietMs = 0;
        }
      }
      const falling = duel.cuts.find(({ ms, warnMs, hitMs }) => hitMs === 0 && ms > warnMs - 180);
      if (falling && falling !== heard) playSound('sable.barrido');
      heard = falling ?? heard;
      if (view.clangs > clangs && clangs === 0) playSound('portazo');
      clangs = view.clangs;
      const fight: DuelFight = {
        music:
          duel.phase === 'enter' && duel.phaseMs < ENTRY.red * 1_000 ? null : MUSIC[duel.phase],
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
      },
      update(dtMs) {
        if (duel.result) return;
        duel.update(dtMs);
        cue(ENTRY.breathe, BREATH);
        cue(ENTRY.red, 'sable.enciende');
        cue(ENTRY.blue, 'sable.enciende');
        breathe(dtMs);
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
