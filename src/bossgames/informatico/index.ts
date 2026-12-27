/** Une las reglas de «Ramen contra ventanas» con su dibujo, los gestos del dedo y los sonidos. */
import { pick } from '../../core/rng';
import { es } from '../../i18n/es';
import type { Point } from '../../ui/coords';
import { ShowView } from '../shared/ShowView';
import type { ShowStage } from '../shared/show';
import type { BossGame, BossGameContext, BossGameDefinition } from '../types';
import {
  BOWL,
  BOWL_ZONE,
  BUTTONS,
  cellRect,
  centerOf,
  closeRect,
  contains,
  createStirrer,
  popupRect,
  STIR_PASS,
} from './layout';
import { drawAnswers, preloadRamen } from './art';
import { CASCADE } from './encore';
import { CascadeView } from './encoreView';
import { createInformatico } from './fight';
import type { Ingredient } from './logic';
import { RamenView } from './view';

/** Los fotogramas que deja el bot entre gesto y gesto, antes de saltar el intermedio y entre ventanas. */
const BOT_FRAMES = 5;
const BOT_SKIP_FRAMES = 60;
const BOT_POP_FRAMES = 20;
const BOT = { pointerId: 1 };

/** Lo que está haciendo un dedo. */
type Touch =
  | { kind: 'drag'; ingredient: Ingredient }
  | { kind: 'stir'; stirrer: (x: number) => boolean }
  | { kind: 'hold' };

function createRamenGame({
  scene,
  depth,
  input,
  bus,
  rng,
  speed,
  playSound,
}: BossGameContext): BossGame {
  const texts = es.boss.informatico;
  const { show, events, ramen, cascade, fight } = createInformatico({ bus, rng, speed, texts });
  const view = new RamenView(scene, depth, ramen);
  const windows = new CascadeView(scene, depth);
  const { intermission, encore } = texts;
  const answers = scene.add.container(0, 0);
  drawAnswers(scene, answers, texts.yes, texts.no);
  const showView = new ShowView(
    scene,
    depth + 5,
    'informatico',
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
    answers,
  );
  let stage: ShowStage = 'fight';
  let onStage = false;
  let waited = 0;
  const touches = new Map<number, Touch>();
  let playing = false;
  let frame = 0;
  let botHolding = false;
  let botSide = 1;
  /** Las que había antes del último paso del tiempo: un «¡ERROR!» las borra y hay que pintar cómo se van. */
  let lastPopups = ramen.popups;

  /** Deja de arrastrar, remover y verter. */
  const release = () => {
    touches.clear();
    ramen.hold(false);
    view.setDrag(undefined);
  };

  events.on('working', ({ ingredient }) => {
    playSound(ingredient === 'broth' ? 'coger' : 'plop');
  });
  events.on('worked', () => {
    release();
    playSound('lista');
  });
  events.on('added', ({ ingredient }) => {
    view.added(ingredient);
    playSound('plop');
  });
  events.on('removed', ({ ingredient }) => view.removed(ingredient));
  events.on('wrong', () => {
    view.wrong();
    playSound('error');
  });
  events.on('popupOut', () => playSound('tocarBoton'));
  events.on('popupClosed', ({ popup }) => {
    view.popupClosed(popup);
    playSound('apartar');
  });
  events.on('dodged', ({ popup }) => {
    view.dodged(popup);
    playSound('aire');
  });
  events.on('crashed', () => {
    release();
    view.crashed(lastPopups);
    playSound('derrumbe');
  });
  events.on('answered', () => playSound('apartar'));
  events.on('hung', () => {
    view.hung();
    playSound('derrumbe');
  });
  events.on('bossEnded', ({ completed }) => {
    release();
    if (!completed) return;
    view.completed();
    playSound('encajar');
  });

  const tap = () => {
    if (ramen.tap()) playSound('picotazo');
  };

  const pop = (x: number, y: number) => {
    const notice = cascade.tap(x, y);
    if (!notice) return;
    const before = show.extra;
    show.earn(CASCADE.coins);
    const added = show.extra - before;
    windows.popped(notice, added > 0 ? encore.catch(added) : encore.enough);
    playSound(added > 0 ? 'plop' : 'apartar');
  };

  /** Lo que suena y se dice al empezar cada etapa. */
  const enter = (now: ShowStage) => {
    stage = now;
    release();
    if (now === 'intermission') {
      showView.say(pick(rng, intermission.lines));
      playSound('lista');
    } else if (now === 'announce') {
      playSound('racha');
    } else if (now === 'encore') {
      playSound('tocarBoton');
    } else if (now === 'done' && show.extra > 0) {
      playSound('caja');
    }
  };

  const offs = [
    input.on('pointerDown', ({ x, y, pointerId }) => {
      if (!playing) return;
      // En el intermedio salta; en el bis revienta.
      if (show.tap()) {
        if (show.stage === 'encore') pop(x, y);
        return;
      }
      const at = { x, y };
      const { finale, work } = ramen;
      if (finale) {
        const button = BUTTONS.findIndex((rect) => contains(rect, at));
        if (button >= 0) ramen.answer((button === 0) === finale.yesFirst);
        return;
      }
      // Las ventanas tapan: la de encima se queda el toque.
      const popup = [...ramen.popups].reverse().find((item) => contains(popupRect(item), at));
      if (popup) {
        if (contains(closeRect(popup), at)) ramen.pressClose(popup.id);
        return;
      }
      if (ramen.stunned) return;
      if (work) {
        if (!contains(BOWL_ZONE, at)) return;
        if (work.gesture === 'tap') tap();
        else if (work.gesture === 'stir')
          touches.set(pointerId, { kind: 'stir', stirrer: createStirrer(x) });
        else {
          touches.set(pointerId, { kind: 'hold' });
          ramen.hold(true);
          playSound('chorro');
        }
        return;
      }
      const ingredient = ramen.tray.find(
        (item, slot) => item !== null && contains(cellRect(slot), at),
      );
      if (!ingredient) return;
      touches.set(pointerId, { kind: 'drag', ingredient });
      view.setDrag({ ingredient, at });
      playSound('coger');
    }),
    input.on('pointerMove', ({ x, y, pointerId }) => {
      const touch = touches.get(pointerId);
      if (!playing || !touch || show.stage !== 'fight') return;
      const at = { x, y };
      if (touch.kind === 'drag') view.setDrag({ ingredient: touch.ingredient, at });
      else if (touch.kind === 'hold') ramen.hold(contains(BOWL_ZONE, at));
      else if (contains(BOWL_ZONE, at) && touch.stirrer(x) && ramen.stir()) playSound('chof');
    }),
    input.on('pointerUp', ({ pointerId, x, y, cancelled }) => {
      const touch = touches.get(pointerId);
      if (!touch) return;
      touches.delete(pointerId);
      if (touch.kind === 'hold') ramen.hold(false);
      if (touch.kind !== 'drag') return;
      view.setDrag(undefined);
      if (playing && !cancelled && contains(BOWL_ZONE, { x, y })) ramen.drop(touch.ingredient);
    }),
  ];

  const press = (bot: Parameters<BossGame['playToWin']>[0], at: Point) => {
    bot.pointerDown({ ...at, ...BOT });
    bot.pointerUp({ ...at, ...BOT });
  };

  return {
    fight,
    setVisible(visible) {
      onStage = visible;
      view.setVisible(visible);
    },
    tick(dtMs, isPlaying) {
      playing = isPlaying;
      if (playing) {
        lastPopups = [...ramen.popups];
        fight.advance(dtMs);
      }
      if (show.stage !== stage) enter(show.stage);
      // Con la pelea parada o en el bis, la mesa no se mueve; en el bis, además, se despeja.
      view.setVisible(onStage && stage !== 'encore');
      view.update(dtMs, playing && stage === 'fight');
      windows.update(stage === 'encore' ? cascade.windows : null, dtMs);
      showView.update(dtMs, fight.leftMs);
    },
    paymentAt: { x: 790, y: 470 },
    playToWin(bot) {
      frame++;
      if (show.stage !== 'fight') {
        if (botHolding) {
          botHolding = false;
          bot.pointerUp({ ...BOWL, ...BOT });
        }
        waited++;
        if (show.stage === 'intermission' && waited % BOT_SKIP_FRAMES === 0) press(bot, BOWL);
        else if (show.stage === 'encore' && frame % BOT_POP_FRAMES === 0) {
          const top = cascade.windows.at(-1);
          if (top) press(bot, centerOf(top));
        }
        return;
      }
      if (frame % BOT_FRAMES > 0) return;
      const { finale, work } = ramen;
      const popup = ramen.popups.at(-1);
      // Antes de ir a por otra cosa, suelta lo que vertía.
      if (botHolding && (popup || work?.gesture !== 'hold')) {
        botHolding = false;
        bot.pointerUp({ ...BOWL, ...BOT });
      }
      if (finale) {
        if (!finale.ready) return;
        press(bot, centerOf(BUTTONS[finale.question.yes === finale.yesFirst ? 0 : 1]));
      } else if (popup) press(bot, centerOf(closeRect(popup)));
      else if (ramen.stunned) return;
      else if (work?.gesture === 'tap') press(bot, BOWL);
      else if (work?.gesture === 'stir') {
        botSide = -botSide;
        bot.pointerDown({ x: BOWL.x, y: BOWL.y, ...BOT });
        bot.pointerMove({ x: BOWL.x + botSide * STIR_PASS, y: BOWL.y, ...BOT });
        bot.pointerUp({ x: BOWL.x + botSide * STIR_PASS, y: BOWL.y, ...BOT });
      } else if (work) {
        if (!botHolding) bot.pointerDown({ ...BOWL, ...BOT });
        botHolding = true;
      } else if (ramen.next) {
        const from = centerOf(cellRect(ramen.tray.indexOf(ramen.next)));
        bot.pointerDown({ ...from, ...BOT });
        bot.pointerMove({ ...BOWL, ...BOT });
        bot.pointerUp({ ...BOWL, ...BOT });
      }
    },
    destroy() {
      for (const off of offs) off();
    },
  };
}

export const bossGame: BossGameDefinition = {
  rules: es.boss.informatico.rules,
  preload: preloadRamen,
  sounds: [
    'tocarBoton',
    'apartar',
    'aire',
    'coger',
    'plop',
    'chorro',
    'chof',
    'picotazo',
    'lista',
    'error',
    'derrumbe',
    'encajar',
    'racha',
    'caja',
  ],
  create: createRamenGame,
};
