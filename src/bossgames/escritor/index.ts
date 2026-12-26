/** Une las reglas de «Tacha la frase» con su dibujo, los trazos del dedo y los sonidos. */
import type { BossEvents } from '../../core/boss';
import type { EventBus } from '../../core/events';
import { es } from '../../i18n/es';
import type { Point } from '../../ui/coords';
import type { BossGame, BossGameContext, BossGameDefinition } from '../types';
import { preloadArt } from './art';
import { createStroke, ENDING, THIEF_REACH, thiefAt } from './layout';
import { createWriter, type WriterEvents } from './logic';
import { WriterView } from './view';

/** Los fotogramas que deja el bot entre gesto y gesto. */
const BOT_FRAMES = 6;

interface Stroke {
  pointerId: number;
  last: Point;
  /** La frase que se está cruzando: si cambia a medio trazo, se empieza de cero. */
  lineId?: number;
  tracker?: ReturnType<typeof createStroke>;
  crossed: number[];
  /** Ya ha contado: el mismo trazo no tacha dos veces. */
  spent: boolean;
}

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

function createWriterGame({
  scene,
  depth,
  input,
  bus: shared,
  rng,
  speed,
  playSound,
}: BossGameContext): BossGame {
  // El mismo bus, con los avisos que solo entiende este juego.
  const bus = shared as EventBus<BossEvents & WriterEvents>;
  const fight = createWriter({ bus, rng, speed, phrases: es.boss.escritor });
  const view = new WriterView(scene, depth, fight);
  let playing = false;
  let stroke: Stroke | undefined;
  let dragging: number | undefined;
  let thiefSeen: Point = thiefAt(0);
  let frame = 0;

  bus.on('saved', ({ word }) => {
    view.strike(word, true);
    playSound('apartar');
  });
  bus.on('wrong', ({ word }) => {
    view.strike(word, false);
    playSound('error');
  });
  bus.on('pieceAdded', () => playSound('plop'));
  bus.on('fell', ({ line }) => {
    view.fell(line.words[line.target!]!.clean);
    playSound('chof');
  });
  bus.on('thiefOut', ({ line }) => {
    thiefSeen = thiefAt(0);
    view.thiefOut(line.words[line.target!]!.clean);
    playSound('aire');
  });
  bus.on('caught', () => {
    view.thiefGone(thiefSeen, false);
    playSound('plaf');
  });
  bus.on('pieceEaten', ({ reason }) => {
    if (reason !== 'hunger') return;
    view.thiefGone(thiefAt(1), true);
    playSound('chof');
  });
  bus.on('slammed', () => {
    view.slam();
    playSound('portazo');
  });
  bus.on('bossEnded', ({ completed }) => {
    dragging = stroke = undefined;
    view.drag(undefined);
    if (!completed) return;
    view.completed();
    playSound('encajar');
  });

  /** El dedo toca al ladrón: se le atrapa. */
  const catchAt = (at: Point) => {
    if (!fight.thief) return false;
    const thief = thiefAt(fight.thief.progress);
    if (distance(at, thief) > THIEF_REACH) return false;
    thiefSeen = thief;
    return fight.catchThief();
  };

  const onTarget = (at: Point) => distance(at, ENDING.target) <= ENDING.reach;

  const offs = [
    input.on('pointerDown', ({ x, y, pointerId }) => {
      if (!playing) return;
      const at = { x, y };
      if (fight.finale) {
        if (distance(at, ENDING.scrap) <= ENDING.reach + 20) {
          dragging = pointerId;
          view.drag(at);
        }
        return;
      }
      stroke = { pointerId, last: at, crossed: [], spent: catchAt(at) };
      view.drawTrail(at, true);
    }),
    input.on('pointerMove', ({ x, y, pointerId }) => {
      if (!playing) return;
      const at = { x, y };
      if (dragging === pointerId) {
        view.drag(at);
        if (onTarget(at)) fight.addEnding();
        return;
      }
      if (stroke?.pointerId !== pointerId) return;
      const from = stroke.last;
      stroke.last = at;
      view.drawTrail(at);
      if (catchAt(at)) stroke.spent = true;
      const { line } = fight;
      if (!line) return;
      if (stroke.lineId !== line.id) {
        stroke.lineId = line.id;
        stroke.tracker = createStroke(view.boxesOf(line));
        stroke.crossed = [];
        stroke.spent = false;
      }
      stroke.crossed = stroke.tracker!.move(from, at);
      if (!stroke.spent && fight.strike(stroke.crossed, false)) stroke.spent = true;
    }),
    input.on('pointerUp', ({ pointerId, x, y, cancelled }) => {
      if (dragging === pointerId) {
        dragging = undefined;
        if (playing && !cancelled && onTarget({ x, y })) fight.addEnding();
        view.drag(undefined);
        return;
      }
      if (stroke?.pointerId !== pointerId) return;
      const { crossed, spent, lineId } = stroke;
      stroke = undefined;
      if (playing && !cancelled && !spent && lineId === fight.line?.id) fight.strike(crossed, true);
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
    paymentAt: { x: 790, y: 360 },
    playToWin(bot) {
      if (frame++ % BOT_FRAMES > 0 || fight.stunned) return;
      const swipe = (from: Point, to: Point) => {
        bot.pointerDown({ ...from, pointerId: 1 });
        bot.pointerMove({ ...to, pointerId: 1 });
        bot.pointerUp({ ...to, pointerId: 1 });
      };
      const { line, thief } = fight;
      if (fight.finale) swipe(ENDING.scrap, ENDING.target);
      else if (thief) swipe(thiefAt(thief.progress), thiefAt(thief.progress));
      else if (line && line.target !== null && fight.outcome === null) {
        if (!fight.wordWritten(line.target)) return;
        const box = view.boxesOf(line)[line.target]!;
        const y = box.y + box.height / 2;
        swipe({ x: box.x + 2, y }, { x: box.x + box.width - 2, y });
      }
    },
    destroy() {
      for (const off of offs) off();
    },
  };
}

export const bossGame: BossGameDefinition = {
  rules: es.boss.escritor.rules,
  preload: preloadArt,
  sounds: ['apartar', 'error', 'plop', 'chof', 'aire', 'plaf', 'portazo', 'encajar'],
  create: createWriterGame,
};
