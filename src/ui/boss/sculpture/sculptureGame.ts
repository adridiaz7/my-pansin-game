import type { ShowStage } from '../../../bossgames/shared/show';
import { ShowView } from '../../../bossgames/shared/ShowView';
import type { BossGame, BossGameContext, BossGameDefinition } from '../../../bossgames/types';
import { SCULPTURE } from '../../../config';
import type { StatuePart } from '../../../core/sculpture';
import { pick } from '../../../core/rng';
import { es } from '../../../i18n/es';
import { BOSS_ANGRY } from '../BossView';
import type { Point } from '../../coords';
import { drawNext } from './art';
import { DOVES } from './encore';
import { createMayor } from './fight';
import { handAt, markAt, markUnder, STATUE, touchesHand } from './layout';
import { SculptureView } from './SculptureView';

/** Los fotogramas que deja el bot entre golpe y golpe. */
const BOT_FRAMES = 9;

/** En el bis: cada cuánto cambia de grito, y los fotogramas que deja el bot. */
const OUTRAGE_MS = 2_600;
/** Lo que le dura la cara de enfado cuando le dan donde no es. */
const ANGRY_MS = 900;
const BOT_SKIP = 60;
const BOT_SHOO = 24;

/** Une las reglas de la estatua con su dibujo, los toques y los sonidos. */
function createSculptureGame({
  scene,
  depth,
  input,
  bus,
  rng,
  speed,
  playSound,
}: BossGameContext): BossGame {
  const { show, events, sculpture, doves, fight } = createMayor({ bus, rng, speed });
  const view = new SculptureView(scene, depth, sculpture);
  const { intermission, encore } = es.boss.sculpture;
  const showView = new ShowView(
    scene,
    depth + 5,
    'alcalde',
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
    drawNext(scene),
  );
  let stage: ShowStage = 'fight';
  let outrageMs = 0;
  let angryMs = 0;
  let landed = 0;
  let waited = 0;
  let playing = false;
  let dragging: { id: number; at: Point } | undefined;
  let carving: StatuePart | undefined;
  let frame = 0;

  events.on('chipped', (mark) => {
    carving = mark.part;
    view.chip(markAt(mark));
    view.pop(mark.part);
    playSound('encajar');
  });
  events.on('pieceAdded', () => {
    if (carving) {
      view.pop(carving);
      view.chip(markAt({ part: carving, spot: 2 }), 14);
    }
    playSound(sculpture.phase === 'sheet' ? 'aire' : 'plop');
  });
  events.on('wrong', (mark) => {
    view.shout(es.boss.sculpture.wrong, { x: STATUE.x, y: markAt(mark).y });
    view.shake();
    angryMs = ANGRY_MS;
    playSound('error');
  });
  events.on('slapped', () => playSound('plaf'));
  events.on('pieceEaten', () => playSound('chof'));
  events.on('bossEnded', ({ completed }) => {
    if (completed) view.shout(es.boss.sculpture.reveal, { x: STATUE.x, y: 160 });
  });

  const offs = [
    input.on('pointerDown', ({ x, y, pointerId }) => {
      if (!playing) return;
      const at = { x, y };
      if (show.tap()) {
        // En el intermedio salta; en el bis espanta.
        const dove = show.stage === 'encore' ? doves.tap(x, y) : undefined;
        if (dove) {
          const before = show.extra;
          show.earn(DOVES.coins);
          const added = show.extra - before;
          view.shooed(at, dove.dir, added > 0 ? encore.catch(added) : encore.enough);
          playSound('moneda_coger');
        }
        return;
      }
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
      if (playing && show.stage === 'fight') fight.pull(Math.hypot(x - at.x, y - at.y));
    }),
    input.on('pointerUp', ({ pointerId }) => {
      if (dragging?.id === pointerId) dragging = undefined;
    }),
  ];

  const shout = (lines: readonly string[]) => {
    view.complain(pick(rng, lines));
    outrageMs = OUTRAGE_MS;
  };

  /** Lo que suena y se dice al empezar cada etapa. */
  const enter = (now: ShowStage) => {
    stage = now;
    dragging = undefined;
    if (now === 'intermission') {
      showView.say(pick(rng, intermission.lines));
      playSound('campanilla');
    } else if (now === 'announce') {
      playSound('racha');
    } else if (now === 'encore') {
      shout(encore.outrage);
      playSound('zureo');
    } else if (now === 'done') {
      view.complain('');
      if (show.extra > 0) playSound('caja');
    }
  };

  return {
    fight,
    setVisible: (visible) => view.setVisible(visible),
    tick(dtMs, isPlaying) {
      playing = isPlaying;
      if (playing) fight.advance(dtMs);
      if (show.stage !== stage) enter(show.stage);
      view.update(dtMs, playing);
      angryMs = Math.max(0, angryMs - dtMs);
      // Con el tenedor fuera no: sale de su puño, que en la otra pose está en otro sitio.
      scene.events.emit(BOSS_ANGRY, stage === 'encore' || (angryMs > 0 && !fight.hand));
      if (stage === 'encore') {
        outrageMs -= dtMs;
        if (doves.landed > landed) {
          landed = doves.landed;
          shout(encore.landed);
          playSound('chof');
        } else if (outrageMs <= 0) shout(encore.outrage);
      }
      view.drawBirds(stage === 'encore' ? doves.doves : null, doves.blots, dtMs);
      showView.update(dtMs, fight.leftMs);
    },
    paymentAt: { x: STATUE.x + 150, y: 190 },
    playToWin(bot) {
      frame++;
      const tap = (at: Point) => {
        bot.pointerDown({ ...at, pointerId: 1 });
        bot.pointerUp({ ...at, pointerId: 1 });
      };
      if (show.stage !== 'fight') {
        waited++;
        if (show.stage === 'intermission' && waited % BOT_SKIP === 0) tap({ x: 480, y: 270 });
        else if (show.stage === 'encore' && waited % BOT_SHOO === 0) {
          const dove = doves.doves.find(({ perched }) => !perched);
          if (dove) tap(dove);
        }
        return;
      }
      if (frame % BOT_FRAMES > 0) return;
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
  sounds: [
    'encajar',
    'aire',
    'plop',
    'error',
    'plaf',
    'chof',
    'campanilla',
    'racha',
    'zureo',
    'moneda_coger',
    'caja',
  ],
  create: createSculptureGame,
};
