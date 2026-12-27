/** Une las reglas de «Pollo a la fuga» con su dibujo, el dedo y los sonidos. */
import { pick } from '../../core/rng';
import { es } from '../../i18n/es';
import type { Point } from '../../ui/coords';
import { ShowView } from '../shared/ShowView';
import type { ShowStage } from '../shared/show';
import type { BossGame, BossGameContext, BossGameDefinition } from '../types';
import { MOUTH_Y, RUN_Y, sweepZone, sweptLength } from './layout';
import { addBucket, addRunner, bucketTextures, preloadChicken } from './art';
import { FLOCK } from './encore';
import { createBohemio } from './fight';
import { ChickenView } from './view';

/** El bot, en fotogramas: cada cuánto mueve el dedo al barrer y lo que espera para plantar el cubo. */
const BOT = { sweepEvery: 6, sweepReach: 90, slamAfter: 25, skipAfter: 60, catchEvery: 24 };

function createChickenGame({
  scene,
  depth,
  input,
  bus,
  rng,
  speed,
  playSound,
}: BossGameContext): BossGame {
  const { show, events, chicken, birds, fight } = createBohemio({ bus, rng, speed });
  const view = new ChickenView(scene, depth, chicken);
  const texts = es.boss.bohemio;
  const { intermission, encore } = texts;
  // Lo que toca ahora, en un dibujo: el cubo boca abajo sobre el pollo.
  const next = addRunner(scene).setScale(0.55).setPosition(0, 22);
  const trap = addBucket(scene, bucketTextures(scene).hollow)
    .setRotation(Math.PI)
    .setScale(0.28)
    .setPosition(0, 2);
  const showView = new ShowView(
    scene,
    depth + 5,
    'bohemio',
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
    scene.add.container(0, 0, [next, trap]),
  );
  let stage: ShowStage = 'fight';
  let playing = false;
  /** Dónde estaba cada dedo: para medir lo que barre. */
  const fingers = new Map<number, Point>();
  let frame = 0;
  let waited = 0;

  events.on('thrown', () => {
    view.thrown();
    playSound('saltar');
  });
  events.on('caught', ({ toX }) => {
    view.caught(toX);
    playSound('plop');
  });
  events.on('dropped', ({ toX }) => {
    view.dropped(toX);
    playSound('chof');
  });
  events.on('bounced', ({ toX }) => {
    view.bounced(toX);
    playSound('plaf');
  });
  events.on('pieceAdded', () => {
    view.completedPiece();
    playSound('encajar');
  });
  events.on('laughWarn', () => playSound('agitar'));
  events.on('laughed', () => {
    view.laughed();
    playSound('derrumbe');
  });
  events.on('cleaned', () => {
    view.cleaned();
    playSound('apartar');
  });
  events.on('spoiled', () => {
    view.spoiled();
    playSound('error');
  });
  events.on('finaleStarted', () => {
    view.chickenSays(texts.chicken.start);
    playSound('zureo');
  });
  events.on('slipped', ({ hits }) => {
    view.slam();
    view.chickenSays(texts.chicken.slips[hits - 1]!);
    playSound('aire');
  });
  events.on('missed', () => {
    view.missed();
    playSound('plaf');
  });
  events.on('pinned', () => {
    view.chickenSays(texts.chicken.pinned);
    playSound('caja');
  });
  events.on('fled', () => {
    view.chickenSays(texts.chicken.fled);
    playSound('zureo');
  });

  const offs = [
    input.on('pointerDown', ({ x, y, pointerId }) => {
      if (!playing) return;
      if (show.tap()) {
        // En el intermedio salta; en el bis atrapa.
        if (show.stage === 'encore' && birds.tap(x, y)) {
          const before = show.extra;
          show.earn(FLOCK.coins);
          const added = show.extra - before;
          view.grabbed({ x, y }, added > 0 ? encore.catch(added) : encore.enough);
          playSound('moneda_coger');
        }
        return;
      }
      fingers.set(pointerId, { x, y });
      if (chicken.phase === 'finale') chicken.slam(x);
      else chicken.moveTo(x);
    }),
    // Con el ratón basta con moverlo, sin pulsar.
    input.on('pointerMove', ({ x, y, pointerId }) => {
      if (!playing || show.stage !== 'fight') return;
      const at = { x, y };
      const from = fingers.get(pointerId);
      fingers.set(pointerId, at);
      // El mismo dedo: con pelos barre, y sin ellos lleva el cubo.
      if (!chicken.hairy) chicken.moveTo(x);
      else if (from) chicken.sweep(sweptLength(from, at, sweepZone(chicken.bucketX)));
    }),
    // Al levantar el dedo, volver a tocar en otro sitio no cuenta como barrido.
    input.on('pointerUp', ({ pointerId }) => void fingers.delete(pointerId)),
  ];

  /** Lo que suena y se dice al empezar cada etapa. */
  const enter = (now: ShowStage) => {
    stage = now;
    fingers.clear();
    if (now === 'intermission') {
      showView.say(pick(rng, intermission.lines));
      playSound('derrumbe');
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
      if (playing) fight.advance(dtMs);
      if (show.stage !== stage) enter(show.stage);
      // Con la pelea parada o en el bis, la mesa no se mueve.
      view.update(dtMs, playing && stage === 'fight');
      view.drawBirds(stage === 'encore' ? birds.chickens : null, dtMs);
      showView.update(dtMs, fight.leftMs);
    },
    paymentAt: { x: 790, y: 330 },
    playToWin(bot) {
      frame++;
      const touch = (x: number, y: number) => bot.pointerMove({ x, y, pointerId: 1 });
      if (show.stage !== 'fight') {
        waited++;
        if (show.stage === 'intermission' && waited % BOT.skipAfter === 0) {
          bot.pointerDown({ x: 480, y: 270, pointerId: 1 });
          bot.pointerUp({ x: 480, y: 270, pointerId: 1 });
        } else if (show.stage === 'encore' && frame % BOT.catchEvery === 0) {
          const [bird] = birds.chickens;
          if (!bird) return;
          bot.pointerDown({ x: bird.x, y: bird.y, pointerId: 1 });
          bot.pointerUp({ x: bird.x, y: bird.y, pointerId: 1 });
        }
      } else if (chicken.phase === 'finale') {
        const { runner } = chicken;
        waited = runner?.state === 'run' ? waited + 1 : 0;
        if (waited < BOT.slamAfter) return;
        waited = 0;
        bot.pointerDown({ x: runner!.x, y: RUN_Y, pointerId: 1 });
        bot.pointerUp({ x: runner!.x, y: RUN_Y, pointerId: 1 });
      } else if (chicken.hairy) {
        if (frame % BOT.sweepEvery) return;
        const side = (frame / BOT.sweepEvery) % 2 ? 1 : -1;
        touch(chicken.bucketX + side * BOT.sweepReach, MOUTH_Y);
      } else {
        const next = [...chicken.flying].sort((a, b) => a.landsInMs - b.landsInMs)[0];
        if (next) touch(next.toX, MOUTH_Y);
      }
    },
    destroy() {
      for (const off of offs) off();
      fingers.clear();
    },
  };
}

export const bossGame: BossGameDefinition = {
  rules: es.boss.bohemio.rules,
  preload: preloadChicken,
  sounds: [
    'saltar',
    'plop',
    'chof',
    'plaf',
    'encajar',
    'agitar',
    'derrumbe',
    'apartar',
    'error',
    'zureo',
    'aire',
    'caja',
    'racha',
    'moneda_coger',
  ],
  create: createChickenGame,
};
