import type { BossGame, BossGameContext, BossGameDefinition } from '../../../bossgames/types';
import { SCULPTURE } from '../../../config';
import type { BossEvents } from '../../../core/boss';
import type { EventBus } from '../../../core/events';
import { createSculpture, type SculptureEvents, type StatuePart } from '../../../core/sculpture';
import { es } from '../../../i18n/es';
import type { Point } from '../../coords';
import { handAt, markAt, markUnder, STATUE, touchesHand } from './layout';
import { SculptureView } from './SculptureView';

/** Los fotogramas que deja el bot entre golpe y golpe. */
const BOT_FRAMES = 9;

/** Une las reglas de la estatua con su dibujo, los toques y los sonidos. */
function createSculptureGame({
  scene,
  depth,
  input,
  bus: shared,
  rng,
  speed,
  playSound,
}: BossGameContext): BossGame {
  // El mismo bus, con los avisos que solo entiende este juego.
  const bus = shared as EventBus<BossEvents & SculptureEvents>;
  const fight = createSculpture({ bus, rng, speed });
  const view = new SculptureView(scene, depth, fight);
  let playing = false;
  let dragging: { id: number; at: Point } | undefined;
  let carving: StatuePart | undefined;
  let frame = 0;

  bus.on('chipped', (mark) => {
    carving = mark.part;
    view.chip(markAt(mark));
    view.pop(mark.part);
    playSound('encajar');
  });
  bus.on('pieceAdded', () => {
    if (carving) {
      view.pop(carving);
      view.chip(markAt({ part: carving, spot: 2 }), 14);
    }
    playSound(fight.phase === 'sheet' ? 'aire' : 'plop');
  });
  bus.on('wrong', (mark) => {
    view.shout(es.boss.sculpture.wrong, { x: STATUE.x, y: markAt(mark).y });
    // Se deforma en el acto: si no, al acabarla parecería mal dibujada.
    view.pop(mark.part);
    view.shake();
    playSound('error');
  });
  bus.on('slapped', () => playSound('plaf'));
  bus.on('pieceEaten', () => playSound('chof'));
  bus.on('bossEnded', ({ completed }) => {
    if (completed) view.shout(es.boss.sculpture.reveal, { x: STATUE.x, y: 160 });
  });

  const offs = [
    input.on('pointerDown', ({ x, y, pointerId }) => {
      if (!playing) return;
      const at = { x, y };
      if (fight.phase === 'sheet') {
        dragging = { id: pointerId, at };
        return;
      }
      // La mano pasa por delante de las marcas: el manotazo manda.
      if (touchesHand(at, fight.hand)) {
        const palm = handAt(fight.hand!);
        view.slapped(palm);
        view.shout(es.boss.sculpture.slap, palm);
        fight.slap();
        return;
      }
      const mark = markUnder(at, fight.marks);
      if (mark) fight.hit(mark.id);
    }),
    input.on('pointerMove', ({ x, y, pointerId }) => {
      if (dragging?.id !== pointerId) return;
      const { at } = dragging;
      dragging = { id: pointerId, at: { x, y } };
      if (playing) fight.pull(Math.hypot(x - at.x, y - at.y));
    }),
    input.on('pointerUp', ({ pointerId }) => {
      if (dragging?.id === pointerId) dragging = undefined;
    }),
  ];

  return {
    fight,
    setVisible: (visible) => view.setVisible(visible),
    tick(dtMs, isPlaying) {
      playing = isPlaying;
      if (playing) fight.advance(dtMs);
      view.update(dtMs, playing);
    },
    paymentAt: { x: STATUE.x + 150, y: 190 },
    playToWin(bot) {
      if (frame++ % BOT_FRAMES > 0) return;
      const tap = (at: Point) => {
        bot.pointerDown({ ...at, pointerId: 1 });
        bot.pointerUp({ ...at, pointerId: 1 });
      };
      if (fight.phase === 'sheet') {
        const start = { x: STATUE.x, y: 260, pointerId: 1 };
        bot.pointerDown(start);
        bot.pointerMove({ ...start, y: start.y + SCULPTURE.pullPx });
        bot.pointerUp({ ...start, y: start.y + SCULPTURE.pullPx });
      } else if (fight.hand) tap(handAt(fight.hand));
      else {
        const mark = fight.marks.find(({ trap }) => !trap);
        if (mark && !fight.stunned) tap(markAt(mark));
      }
    },
    destroy() {
      for (const off of offs) off();
    },
  };
}

export const sculptureGame: BossGameDefinition = {
  rules: es.boss.sculpture.rules,
  sounds: ['encajar', 'aire', 'plop', 'error', 'plaf', 'chof'],
  create: createSculptureGame,
};
