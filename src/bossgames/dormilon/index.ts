/** Une las reglas de «Adivina el sueño» con su dibujo, los toques y los sonidos. */
import type { BossEvents } from '../../core/boss';
import type { EventBus } from '../../core/events';
import { es } from '../../i18n/es';
import type { Point } from '../../ui/coords';
import type { BossGame, BossGameContext, BossGameDefinition } from '../types';
import { alarmAt, cardAt, cardRects, SLOTS } from './layout';
import { createSleeper, type SleeperEvents } from './logic';
import { SleeperView } from './view';

/** Los fotogramas que deja el bot entre toque y toque. */
const BOT_FRAMES = 6;
/** Cada cuánto vuelven a sonar los despertadores. */
const RING_MS = 650;

function createSleeperGame({
  scene,
  depth,
  input,
  bus: shared,
  rng,
  speed,
  playSound,
}: BossGameContext): BossGame {
  // El mismo bus, con los avisos que solo entiende este juego.
  const bus = shared as EventBus<BossEvents & SleeperEvents>;
  const fight = createSleeper({ bus, rng, speed });
  const view = new SleeperView(scene, depth, fight);
  let playing = false;
  let ringMs = 0;
  let frame = 0;

  bus.on('picked', () => {
    view.picked();
    playSound('encontrar');
  });
  bus.on('guessed', () => view.guessed());
  bus.on('pieceAdded', () => playSound('plop'));
  bus.on('wrong', ({ card }) => {
    view.wrongCard(card);
    playSound('error');
  });
  bus.on('gone', () => {
    view.gone();
    playSound('suspiro');
  });
  bus.on('silenced', () => playSound('cerrar'));
  bus.on('jumped', ({ alarm, from }) => {
    view.jumped(alarm, from);
    playSound('saltar');
  });
  bus.on('woke', () => {
    view.woke();
    playSound('portazo');
  });
  bus.on('bossEnded', ({ completed }) => {
    if (!completed) return;
    view.completed();
    playSound('encajar');
  });

  const off = input.on('pointerDown', ({ x, y }) => {
    if (!playing) return;
    const at = { x, y };
    if (fight.alarms) fight.silence(alarmAt(fight.alarms, at));
    else if (fight.dream) fight.choose(cardAt(fight.dream.cards.length, at));
  });

  return {
    fight,
    setVisible: (visible) => view.setVisible(visible),
    tick(dtMs, isPlaying) {
      playing = isPlaying;
      if (playing) {
        fight.advance(dtMs);
        if (fight.alarms && !fight.result) {
          ringMs -= dtMs;
          if (ringMs <= 0) {
            ringMs = RING_MS;
            playSound('campanilla');
          }
        }
      }
      view.update(dtMs, playing);
    },
    paymentAt: { x: 886, y: 250 },
    playToWin(bot) {
      if (frame++ % BOT_FRAMES > 0) return;
      const tap = (at: Point) => {
        bot.pointerDown({ ...at, pointerId: 1 });
        bot.pointerUp({ ...at, pointerId: 1 });
      };
      const { alarms, dream } = fight;
      if (alarms) {
        const alarm = alarms.find(({ ringing }) => ringing);
        if (alarm) tap(SLOTS[alarm.slot]!);
        return;
      }
      if (!dream || fight.outcome !== null) return;
      const card = dream.cards.findIndex(
        (thing) => dream.answer.includes(thing) && !dream.picked.includes(thing),
      );
      const rect = cardRects(dream.cards.length)[card];
      if (rect) tap({ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 });
    },
    destroy() {
      off();
    },
  };
}

export const bossGame: BossGameDefinition = {
  rules: es.boss.dormilon.rules,
  sounds: [
    'encontrar',
    'plop',
    'error',
    'suspiro',
    'cerrar',
    'saltar',
    'portazo',
    'campanilla',
    'encajar',
  ],
  create: createSleeperGame,
};
