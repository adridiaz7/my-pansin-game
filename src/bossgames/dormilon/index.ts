/** Une las reglas de «Adivina el sueño» con su dibujo, los toques y los sonidos. */
import { pick } from '../../core/rng';
import { es } from '../../i18n/es';
import type { Point } from '../../ui/coords';
import type { ShowStage } from '../shared/show';
import { ShowView } from '../shared/ShowView';
import type { BossGame, BossGameContext, BossGameDefinition } from '../types';
import { addClock, poseClock, preloadNight } from './art';
import { SHEEP } from './encore';
import { createNight } from './fight';
import { alarmAt, cardAt, cardRects, SLOTS } from './layout';
import { SheepView } from './sheep';
import { SleeperView } from './view';

/** Los fotogramas que deja el bot entre toque y toque. */
const BOT_FRAMES = 6;
/** Cada cuánto vuelven a sonar los despertadores. */
const RING_MS = 650;
/** El bot, en fotogramas: lo que mira el intermedio y cada cuánto cuenta una oveja. */
const BOT_SKIP = 60;
const BOT_COUNT = 24;

function createSleeperGame({
  scene,
  depth,
  input,
  bus,
  rng,
  speed,
  playSound,
}: BossGameContext): BossGame {
  const { show, events, sleeper, sheep, fight } = createNight({ bus, rng, speed });
  const view = new SleeperView(scene, depth, sleeper);
  const sheepView = new SheepView(scene, depth);
  const { intermission, encore } = es.boss.dormilon;
  // Lo que toca ahora, en un dibujo: un despertador sonando.
  const clock = addClock(scene);
  poseClock(clock, { x: 0, y: 6 }, { ringing: true, runner: false, timeMs: 0 });
  const showView = new ShowView(
    scene,
    depth + 5,
    'dormilon',
    {
      gag: intermission.gag,
      lines: intermission.lines,
      next: intermission.next,
      skip: intermission.skip,
      encore: encore.shout,
      prize: encore.prize,
      counter: encore.counter,
      full: encore.full,
    },
    show,
    scene.add.container(0, 0, [clock.root]),
  );
  let stage: ShowStage = 'fight';
  let playing = false;
  let waited = 0;
  let ringMs = 0;
  let frame = 0;

  events.on('picked', () => {
    view.picked();
    playSound('encontrar');
  });
  events.on('guessed', () => view.guessed());
  events.on('pieceAdded', () => playSound('plop'));
  events.on('wrong', ({ card }) => {
    view.wrongCard(card);
    playSound('error');
  });
  events.on('gone', () => {
    view.gone();
    playSound('suspiro');
  });
  events.on('silenced', () => playSound('cerrar'));
  events.on('jumped', ({ alarm, from }) => {
    view.jumped(alarm, from);
    playSound('saltar');
  });
  events.on('woke', () => {
    view.woke();
    playSound('portazo');
  });
  events.on('bossEnded', ({ completed }) => {
    if (!completed) return;
    view.completed();
    playSound('encajar');
  });

  const off = input.on('pointerDown', ({ x, y }) => {
    if (!playing) return;
    const at = { x, y };
    if (show.tap()) {
      // En el intermedio salta; en el bis cuenta.
      if (show.stage === 'encore' && sheep.tap(x, y)) {
        show.earn(SHEEP.coins);
        sheepView.counted(at, sheep.counted);
        playSound('moneda_coger');
      }
      return;
    }
    if (sleeper.alarms) sleeper.silence(alarmAt(sleeper.alarms, at));
    else if (sleeper.dream) sleeper.choose(cardAt(sleeper.dream.cards.length, at));
  });

  /** Lo que suena y se dice al empezar cada etapa. */
  const enter = (now: ShowStage) => {
    stage = now;
    if (now === 'intermission') {
      showView.say(pick(rng, intermission.lines));
      playSound('suspiro');
    } else if (now === 'announce') {
      playSound('racha');
    } else if (now === 'done' && show.extra > 0) {
      playSound('caja');
    }
  };

  return {
    fight,
    setVisible: (visible) => view.setVisible(visible),
    tick(dtMs, isPlaying) {
      playing = isPlaying;
      if (playing) {
        fight.advance(dtMs);
        if (show.stage === 'fight' && sleeper.alarms && !sleeper.result) {
          ringMs -= dtMs;
          if (ringMs <= 0) {
            ringMs = RING_MS;
            playSound('campanilla');
          }
        }
      }
      if (show.stage !== stage) enter(show.stage);
      // Con la pelea parada o en el bis, la mesa no se mueve.
      view.update(dtMs, playing && stage === 'fight');
      view.setHidden(stage === 'encore');
      sheepView.update(stage === 'encore' ? sheep : null, dtMs);
      showView.update(dtMs, fight.leftMs);
    },
    paymentAt: { x: 886, y: 250 },
    playToWin(bot) {
      const tap = ({ x, y }: Point) => {
        bot.pointerDown({ x, y, pointerId: 1 });
        bot.pointerUp({ x, y, pointerId: 1 });
      };
      frame++;
      if (show.stage !== 'fight') {
        waited++;
        if (show.stage === 'intermission' && waited % BOT_SKIP === 0) tap({ x: 480, y: 270 });
        else if (show.stage === 'encore' && frame % BOT_COUNT === 0) {
          const next = sheep.sheep.find(({ air }) => air);
          if (next) tap(next);
        }
        return;
      }
      if ((frame - 1) % BOT_FRAMES > 0) return;
      const { alarms, dream } = sleeper;
      if (alarms) {
        const alarm = alarms.find(({ ringing }) => ringing);
        if (alarm) tap(SLOTS[alarm.slot]!);
        return;
      }
      if (!dream || sleeper.outcome !== null) return;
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
  preload: preloadNight,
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
    'racha',
    'caja',
    'moneda_coger',
  ],
  create: createSleeperGame,
};
