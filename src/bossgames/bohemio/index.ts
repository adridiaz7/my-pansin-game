/** Une las reglas de «Pollo a la fuga» con su dibujo, el dedo y los sonidos. */
import type { BossEvents } from '../../core/boss';
import type { EventBus } from '../../core/events';
import { es } from '../../i18n/es';
import type { Point } from '../../ui/coords';
import type { BossGame, BossGameContext, BossGameDefinition } from '../types';
import { MOUTH_Y, RUN_Y, sweepZone, sweptLength } from './layout';
import { createChicken, type ChickenEvents } from './logic';
import { ChickenView } from './view';

/** El bot, en fotogramas: cada cuánto mueve el dedo al barrer y lo que espera para plantar el cubo. */
const BOT = { sweepEvery: 6, sweepReach: 90, slamAfter: 25 };

function createChickenGame({
  scene,
  depth,
  input,
  bus: shared,
  rng,
  speed,
  playSound,
}: BossGameContext): BossGame {
  // El mismo bus, con los avisos que solo entiende este juego.
  const bus = shared as EventBus<BossEvents & ChickenEvents>;
  const fight = createChicken({ bus, rng, speed });
  const view = new ChickenView(scene, depth, fight);
  const texts = es.boss.bohemio;
  let playing = false;
  /** Dónde estaba cada dedo: para medir lo que barre. */
  const fingers = new Map<number, Point>();
  let frame = 0;
  let waited = 0;

  bus.on('thrown', () => {
    view.thrown();
    playSound('saltar');
  });
  bus.on('caught', ({ toX }) => {
    view.caught(toX);
    playSound('plop');
  });
  bus.on('dropped', ({ toX }) => {
    view.dropped(toX);
    playSound('chof');
  });
  bus.on('bounced', ({ toX }) => {
    view.bounced(toX);
    playSound('plaf');
  });
  bus.on('pieceAdded', () => {
    view.completedPiece();
    playSound('encajar');
  });
  bus.on('laughWarn', () => playSound('agitar'));
  bus.on('laughed', () => {
    view.laughed();
    playSound('derrumbe');
  });
  bus.on('cleaned', () => {
    view.cleaned();
    playSound('apartar');
  });
  bus.on('spoiled', () => {
    view.spoiled();
    playSound('error');
  });
  bus.on('finaleStarted', () => {
    view.chickenSays(texts.chicken.start);
    playSound('zureo');
  });
  bus.on('slipped', ({ hits }) => {
    view.slam();
    view.chickenSays(texts.chicken.slips[hits - 1]!);
    playSound('aire');
  });
  bus.on('missed', () => {
    view.missed();
    playSound('plaf');
  });
  bus.on('pinned', () => {
    view.chickenSays(texts.chicken.pinned);
    playSound('caja');
  });
  bus.on('fled', () => {
    view.chickenSays(texts.chicken.fled);
    playSound('zureo');
  });

  const offs = [
    input.on('pointerDown', ({ x, y, pointerId }) => {
      if (!playing) return;
      fingers.set(pointerId, { x, y });
      if (fight.phase === 'finale') fight.slam(x);
      else fight.moveTo(x);
    }),
    // Con el ratón basta con moverlo, sin pulsar.
    input.on('pointerMove', ({ x, y, pointerId }) => {
      if (!playing) return;
      const at = { x, y };
      const from = fingers.get(pointerId);
      fingers.set(pointerId, at);
      // El mismo dedo: con pelos barre, y sin ellos lleva el cubo.
      if (!fight.hairy) fight.moveTo(x);
      else if (from) fight.sweep(sweptLength(from, at, sweepZone(fight.bucketX)));
    }),
    // Al levantar el dedo, volver a tocar en otro sitio no cuenta como barrido.
    input.on('pointerUp', ({ pointerId }) => void fingers.delete(pointerId)),
  ];

  return {
    fight,
    setVisible: (visible) => view.setVisible(visible),
    tick(dtMs, isPlaying) {
      playing = isPlaying;
      if (playing) fight.advance(dtMs);
      view.update(dtMs, playing);
    },
    paymentAt: { x: 790, y: 330 },
    playToWin(bot) {
      frame++;
      const touch = (x: number, y: number) => bot.pointerMove({ x, y, pointerId: 1 });
      if (fight.phase === 'finale') {
        const { runner } = fight;
        waited = runner?.state === 'run' ? waited + 1 : 0;
        if (waited < BOT.slamAfter) return;
        waited = 0;
        bot.pointerDown({ x: runner!.x, y: RUN_Y, pointerId: 1 });
        bot.pointerUp({ x: runner!.x, y: RUN_Y, pointerId: 1 });
      } else if (fight.hairy) {
        if (frame % BOT.sweepEvery) return;
        const side = (frame / BOT.sweepEvery) % 2 ? 1 : -1;
        touch(fight.bucketX + side * BOT.sweepReach, MOUTH_Y);
      } else {
        const next = [...fight.flying].sort((a, b) => a.landsInMs - b.landsInMs)[0];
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
  ],
  create: createChickenGame,
};
