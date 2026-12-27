/** Une las reglas de «Señales de humo» con su dibujo, el dedo y los sonidos. */
import { pick } from '../../core/rng';
import { es } from '../../i18n/es';
import type { Point } from '../../ui/coords';
import type { ShowStage } from '../shared/show';
import { ShowView } from '../shared/ShowView';
import type { BossGame, BossGameContext, BossGameDefinition } from '../types';
import { drawHand, preloadArt } from './art';
import { RINGS } from './encore';
import { createPirata } from './fight';
import { SmokeView } from './view';

/**
 * El bot, en fotogramas: cada cuánto repasa un punto o frota, lo que tarda en saltar el intermedio y cada
 * cuánto revienta un aro.
 */
const BOT = { stepEvery: 2, skipAfter: 60, popEvery: 24, rub: 24 };
/** Cada cuántos puntos repasados suena el humo. */
const DOTS_PER_SOUND = 8;

function createSmokeGame({
  scene,
  depth,
  input,
  bus,
  rng,
  speed,
  playSound,
}: BossGameContext): BossGame {
  const { show, events, smoke, rings, fight } = createPirata({ bus, rng, speed });
  const view = new SmokeView(scene, depth, smoke);
  const texts = es.boss.pirata;
  const { intermission, encore } = texts;
  // Lo que toca ahora, en un dibujo.
  const hand = scene.add.graphics();
  drawHand(hand, 0.32);
  const showView = new ShowView(
    scene,
    depth + 5,
    'pirata',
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
    scene.add.container(0, 0, [hand]),
  );
  let stage: ShowStage = 'fight';
  let playing = false;
  /** Dónde estaba cada dedo apoyado. */
  const fingers = new Map<number, Point>();
  let drawn = 0;
  let frame = 0;
  let waited = 0;

  const drag = (from: Point, to: Point) => {
    const id = smoke.signal?.id;
    smoke.drag(from, to);
    const { signal } = smoke;
    if (!signal || signal.id !== id) return;
    const dots = signal.head + signal.tail;
    if (Math.floor(dots / DOTS_PER_SOUND) > Math.floor(drawn / DOTS_PER_SOUND)) playSound('plop');
    drawn = dots;
  };

  events.on('signalSent', ({ signal }) => {
    drawn = 0;
    view.sent(signal, smoke.phase === 'finale');
    playSound(smoke.phase === 'finale' ? 'caja' : 'aire');
  });
  events.on('pieceAdded', () => playSound('encajar'));
  events.on('coughWarn', () => playSound('suspiro'));
  events.on('coughed', () => {
    view.coughed();
    playSound('estornudo');
  });
  events.on('cleared', ({ at }) => {
    view.shout(texts.clean, at);
    playSound('apartar');
  });
  events.on('spoiled', () => {
    view.spoiled();
    playSound('chof');
  });
  events.on('windWarn', () => playSound('agitar'));
  events.on('windBlew', () => playSound('aire'));
  events.on('drowned', () => {
    view.shout(texts.drowned);
    playSound('error');
  });

  const offs = [
    input.on('pointerDown', ({ x, y, pointerId }) => {
      if (!playing) return;
      if (show.tap()) {
        // En el intermedio salta; en el bis revienta aros.
        if (show.stage === 'encore' && rings.tap(x, y)) {
          const before = show.extra;
          show.earn(RINGS.coins);
          const added = show.extra - before;
          view.popped({ x, y }, added > 0 ? encore.catch(added) : encore.enough);
          playSound('moneda_coger');
        }
        return;
      }
      fingers.set(pointerId, { x, y });
      drag({ x, y }, { x, y });
    }),
    // Solo con el dedo apoyado: repasar es arrastrar.
    input.on('pointerMove', ({ x, y, pointerId }) => {
      if (!playing || show.stage !== 'fight') return;
      const from = fingers.get(pointerId);
      if (!from) return;
      fingers.set(pointerId, { x, y });
      drag(from, { x, y });
    }),
    // Levantar el dedo no borra nada.
    input.on('pointerUp', ({ pointerId }) => void fingers.delete(pointerId)),
  ];

  /** Lo que suena y se dice al empezar cada etapa. */
  const enter = (now: ShowStage) => {
    stage = now;
    fingers.clear();
    if (now === 'intermission') {
      showView.say(pick(rng, intermission.lines));
      playSound('estornudo');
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
      const step = smoke.step;
      if (playing) fight.advance(dtMs);
      if (step !== 'reply' && smoke.step === 'reply') playSound('portazo');
      if (show.stage !== stage) enter(show.stage);
      // Con la pelea parada o en el bis, la mesa no se mueve.
      view.update(dtMs, playing && stage === 'fight');
      view.drawRings(stage === 'encore' ? rings.rings : null, dtMs);
      showView.update(dtMs, fight.leftMs);
    },
    paymentAt: { x: 872, y: 340 },
    playToWin(bot) {
      frame++;
      const swipe = (from: Point, to: Point) => {
        bot.pointerDown({ ...from, pointerId: 1 });
        bot.pointerMove({ ...to, pointerId: 1 });
        bot.pointerUp({ ...to, pointerId: 1 });
      };
      if (show.stage !== 'fight') {
        waited++;
        if (show.stage === 'intermission' && waited % BOT.skipAfter === 0) {
          swipe({ x: 480, y: 270 }, { x: 480, y: 270 });
        } else if (show.stage === 'encore' && frame % BOT.popEvery === 0) {
          const [ring] = [...rings.rings].sort((a, b) => b.x - a.x);
          if (ring) swipe(ring, ring);
        }
        return;
      }
      const { signal, blots, step } = smoke;
      if (frame % BOT.stepEvery || step !== 'draw' || !signal) return;
      const [blot] = blots;
      if (blot) {
        swipe({ x: blot.x - BOT.rub, y: blot.y }, { x: blot.x + BOT.rub, y: blot.y });
        return;
      }
      const { dots, head, tail } = signal;
      const last = dots.length - 1 - tail;
      swipe(dots[Math.min(head, last)]!, dots[Math.min(head + 1, last)]!);
    },
    destroy() {
      for (const off of offs) off();
      fingers.clear();
    },
  };
}

export const bossGame: BossGameDefinition = {
  rules: es.boss.pirata.rules,
  preload: preloadArt,
  sounds: [
    'plop',
    'aire',
    'caja',
    'encajar',
    'suspiro',
    'estornudo',
    'apartar',
    'chof',
    'agitar',
    'error',
    'portazo',
    'racha',
    'moneda_coger',
  ],
  create: createSmokeGame,
};
