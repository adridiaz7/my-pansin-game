/** Une las reglas de «Ramen contra ventanas» con su dibujo, los gestos del dedo y los sonidos. */
import type { BossEvents } from '../../core/boss';
import type { EventBus } from '../../core/events';
import { es } from '../../i18n/es';
import type { Point } from '../../ui/coords';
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
import { createRamen, type Ingredient, type RamenEvents } from './logic';
import { RamenView } from './view';

/** Los fotogramas que deja el bot entre gesto y gesto. */
const BOT_FRAMES = 5;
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
  bus: shared,
  rng,
  speed,
  playSound,
}: BossGameContext): BossGame {
  // El mismo bus, con los avisos que solo entiende este juego.
  const bus = shared as EventBus<BossEvents & RamenEvents>;
  const fight = createRamen({ bus, rng, speed, texts: es.boss.informatico });
  const view = new RamenView(scene, depth, fight);
  const touches = new Map<number, Touch>();
  let playing = false;
  let frame = 0;
  let botHolding = false;
  let botSide = 1;
  /** Las que había antes del último paso del tiempo: un «¡ERROR!» las borra y hay que pintar cómo se van. */
  let lastPopups = fight.popups;

  /** Deja de arrastrar, remover y verter. */
  const release = () => {
    touches.clear();
    fight.hold(false);
    view.setDrag(undefined);
  };

  bus.on('working', ({ ingredient }) => {
    playSound(ingredient === 'broth' ? 'coger' : 'plop');
  });
  bus.on('worked', () => {
    release();
    playSound('lista');
  });
  bus.on('added', ({ ingredient }) => {
    view.added(ingredient);
    playSound('plop');
  });
  bus.on('removed', ({ ingredient }) => view.removed(ingredient));
  bus.on('wrong', () => {
    view.wrong();
    playSound('error');
  });
  bus.on('popupOut', () => playSound('tocarBoton'));
  bus.on('popupClosed', ({ popup }) => {
    view.popupClosed(popup);
    playSound('apartar');
  });
  bus.on('dodged', ({ popup }) => {
    view.dodged(popup);
    playSound('aire');
  });
  bus.on('crashed', () => {
    release();
    view.crashed(lastPopups);
    playSound('derrumbe');
  });
  bus.on('answered', () => playSound('apartar'));
  bus.on('hung', () => {
    view.hung();
    playSound('derrumbe');
  });
  bus.on('bossEnded', ({ completed }) => {
    release();
    if (!completed) return;
    view.completed();
    playSound('encajar');
  });

  const tap = () => {
    if (fight.tap()) playSound('picotazo');
  };

  const offs = [
    input.on('pointerDown', ({ x, y, pointerId }) => {
      if (!playing) return;
      const at = { x, y };
      const { finale, work } = fight;
      if (finale) {
        const button = BUTTONS.findIndex((rect) => contains(rect, at));
        if (button >= 0) fight.answer((button === 0) === finale.yesFirst);
        return;
      }
      // Las ventanas tapan: la de encima se queda el toque.
      const popup = [...fight.popups].reverse().find((item) => contains(popupRect(item), at));
      if (popup) {
        if (contains(closeRect(popup), at)) fight.pressClose(popup.id);
        return;
      }
      if (fight.stunned) return;
      if (work) {
        if (!contains(BOWL_ZONE, at)) return;
        if (work.gesture === 'tap') tap();
        else if (work.gesture === 'stir')
          touches.set(pointerId, { kind: 'stir', stirrer: createStirrer(x) });
        else {
          touches.set(pointerId, { kind: 'hold' });
          fight.hold(true);
          playSound('chorro');
        }
        return;
      }
      const ingredient = fight.tray.find(
        (item, slot) => item !== null && contains(cellRect(slot), at),
      );
      if (!ingredient) return;
      touches.set(pointerId, { kind: 'drag', ingredient });
      view.setDrag({ ingredient, at });
      playSound('coger');
    }),
    input.on('pointerMove', ({ x, y, pointerId }) => {
      const touch = touches.get(pointerId);
      if (!playing || !touch) return;
      const at = { x, y };
      if (touch.kind === 'drag') view.setDrag({ ingredient: touch.ingredient, at });
      else if (touch.kind === 'hold') fight.hold(contains(BOWL_ZONE, at));
      else if (contains(BOWL_ZONE, at) && touch.stirrer(x) && fight.stir()) playSound('chof');
    }),
    input.on('pointerUp', ({ pointerId, x, y, cancelled }) => {
      const touch = touches.get(pointerId);
      if (!touch) return;
      touches.delete(pointerId);
      if (touch.kind === 'hold') fight.hold(false);
      if (touch.kind !== 'drag') return;
      view.setDrag(undefined);
      if (playing && !cancelled && contains(BOWL_ZONE, { x, y })) fight.drop(touch.ingredient);
    }),
  ];

  const press = (bot: Parameters<BossGame['playToWin']>[0], at: Point) => {
    bot.pointerDown({ ...at, ...BOT });
    bot.pointerUp({ ...at, ...BOT });
  };

  return {
    fight,
    setVisible: (visible) => view.setVisible(visible),
    tick(dtMs, isPlaying) {
      playing = isPlaying;
      if (playing) {
        lastPopups = [...fight.popups];
        fight.advance(dtMs);
      }
      view.update(dtMs, playing);
    },
    paymentAt: { x: 700, y: 380 },
    playToWin(bot) {
      if (frame++ % BOT_FRAMES > 0) return;
      const { finale, work } = fight;
      const popup = fight.popups.at(-1);
      // Antes de ir a por otra cosa, suelta lo que vertía.
      if (botHolding && (popup || work?.gesture !== 'hold')) {
        botHolding = false;
        bot.pointerUp({ ...BOWL, ...BOT });
      }
      if (finale) {
        if (!finale.ready) return;
        press(bot, centerOf(BUTTONS[finale.question.yes === finale.yesFirst ? 0 : 1]));
      } else if (popup) press(bot, centerOf(closeRect(popup)));
      else if (fight.stunned) return;
      else if (work?.gesture === 'tap') press(bot, BOWL);
      else if (work?.gesture === 'stir') {
        botSide = -botSide;
        bot.pointerDown({ x: BOWL.x, y: BOWL.y, ...BOT });
        bot.pointerMove({ x: BOWL.x + botSide * STIR_PASS, y: BOWL.y, ...BOT });
        bot.pointerUp({ x: BOWL.x + botSide * STIR_PASS, y: BOWL.y, ...BOT });
      } else if (work) {
        if (!botHolding) bot.pointerDown({ ...BOWL, ...BOT });
        botHolding = true;
      } else if (fight.next) {
        const from = centerOf(cellRect(fight.tray.indexOf(fight.next)));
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
  ],
  create: createRamenGame,
};
