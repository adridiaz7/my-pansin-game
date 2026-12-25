import { describe, expect, it } from 'vitest';
import type { BossEvents } from '../../core/boss';
import { createEventBus } from '../../core/events';
import { createRng } from '../../core/rng';
import { es } from '../../i18n/es';
import { createStirrer } from './layout';
import {
  createRamen,
  INGREDIENTS,
  RAMEN,
  type Ramen,
  type RamenEvents,
  type RamenRules,
} from './logic';

const TEXTS = es.boss.informatico;

function setup({
  rules = {},
  seed = 'ramen',
  speed = 1,
}: { rules?: Partial<RamenRules>; seed?: string; speed?: number } = {}) {
  const bus = createEventBus<BossEvents & RamenEvents>();
  const log: [string, unknown][] = [];
  for (const name of [
    'pieceAdded',
    'pieceEaten',
    'bossEnded',
    'working',
    'wrong',
    'popupOut',
    'popupClosed',
    'dodged',
    'crashed',
    'hung',
  ] as const)
    bus.on(name, (data) => log.push([name, data]));
  const game = createRamen({
    bus,
    rng: createRng(seed),
    speed,
    texts: TEXTS,
    rules: { ...RAMEN, ...rules },
  });
  const names = () => log.map(([name]) => name);
  return { game, log, names };
}

/** Pasa el tiempo en fotogramas hasta que se cumpla, con un tope por si nunca ocurre. */
const until = (game: Ramen, done: () => boolean, stepMs = 10) => {
  for (let ms = 0; !done(); ms += stepMs) {
    if (ms > 120_000) throw new Error('No ha ocurrido');
    game.advance(stepMs);
  }
};
const closeAll = (game: Ramen) => {
  while (game.popups.length) game.pressClose(game.popups.at(-1)!.id);
};
/** Echa el que toca y hace su gesto, sin que pase apenas tiempo. */
const cook = (game: Ramen) => {
  until(game, () => !game.stunned);
  game.drop(game.next!);
  while (game.work) {
    const { gesture } = game.work;
    if (gesture === 'tap') game.tap();
    else if (gesture === 'stir') game.stir();
    else {
      game.hold(true);
      game.advance(100);
    }
  }
};
const earn = (game: Ramen, pieces: number) => {
  while (game.pieces < pieces) {
    closeAll(game);
    cook(game);
  }
};
const other = (game: Ramen) => INGREDIENTS.find((item) => item !== game.next)!;
/** Sin ventanas, para probar la receta a solas. */
const calm = { firstPopupMs: 1_000_000 };

describe('la receta', () => {
  it('son siete ingredientes distintos, y el orden y la bandeja cambian con la semilla', () => {
    const { game } = setup();
    expect(new Set(game.order).size).toBe(7);
    expect(game.tray.filter(Boolean)).toHaveLength(7);
    expect(game.tray).toHaveLength(RAMEN.slots);
    expect(setup().game.order).toEqual(game.order);
    const seeds = ['a', 'b', 'c', 'd'].map((seed) => setup({ seed }).game);
    expect(new Set(seeds.map((g) => g.order.join())).size).toBeGreaterThan(1);
    expect(new Set(seeds.map((g) => g.tray.join())).size).toBeGreaterThan(1);
  });

  it('la bandeja se recoloca con cada trozo', () => {
    const { game } = setup({ rules: calm });
    const seen = new Set([game.tray.join()]);
    for (let i = 1; i <= 4; i++) {
      earn(game, i);
      seen.add(game.tray.join());
    }
    expect(seen.size).toBeGreaterThan(3);
  });

  it('el que toca se echa y, hecho su gesto, es un trozo', () => {
    const { game, names } = setup({ rules: calm });
    for (let i = 1; i <= 7; i++) {
      cook(game);
      expect(game.pieces).toBe(i);
    }
    expect(names().filter((name) => name === 'pieceAdded')).toHaveLength(7);
  });

  it('con golpes o removiendo no cuenta otro gesto', () => {
    const { game } = setup({
      rules: {
        ...calm,
        recipe: Object.fromEntries(
          INGREDIENTS.map((item) => [item, { gesture: 'tap', needed: 3 }]),
        ) as RamenRules['recipe'],
      },
    });
    game.drop(game.next!);
    expect(game.stir()).toBe(false);
    game.tap();
    game.tap();
    expect(game.work!.progress).toBeCloseTo(2 / 3);
    expect(game.pieces).toBe(0);
    game.tap();
    expect(game.work).toBeNull();
    expect(game.pieces).toBe(1);
  });

  it('el caldo solo sube mientras se mantiene, y más deprisa con más velocidad', () => {
    for (const speed of [1, 2]) {
      const { game } = setup({ rules: calm, speed });
      while (game.next !== 'broth') cook(game);
      const before = game.pieces;
      game.drop('broth');
      game.hold(true);
      game.advance(1_000);
      expect(game.work?.progress ?? 1).toBeCloseTo(Math.min(1, (1_000 * speed) / 2_000));
      game.hold(false);
      game.advance(5_000);
      game.hold(true);
      game.advance(1_000);
      expect(game.pieces).toBe(before + 1);
    }
  });

  it('echar el que no toca quita el último trozo y aturde', () => {
    const { game, log } = setup({ rules: calm });
    earn(game, 2);
    const last = game.order[1];
    game.drop(other(game));
    expect(game.pieces).toBe(1);
    expect(game.next).toBe(last);
    expect(game.stunned).toBe(true);
    expect(log.at(-1)).toEqual(['pieceEaten', { pieces: 1, reason: 'failure' }]);
    expect(game.drop(game.next!)).toBe(false);
    game.advance(RAMEN.stunMs);
    expect(game.drop(game.next!)).toBe(true);
  });

  it('sin trozos no hay nada que perder', () => {
    const { game, names } = setup();
    game.drop(other(game));
    expect(game.pieces).toBe(0);
    expect(names()).toEqual(['wrong']);
  });
});

describe('fase 1: ventanas de una en una', () => {
  it('sale la primera al poco, y la siguiente solo cuando se cierra', () => {
    const { game } = setup();
    game.advance(RAMEN.firstPopupMs - 10);
    expect(game.popups).toHaveLength(0);
    game.advance(10);
    expect(game.popups).toHaveLength(1);
    expect(game.popups[0]!.dodges).toBe(0);
    game.advance(15_000);
    expect(game.popups).toHaveLength(1);
    expect(game.pressClose(game.popups[0]!.id)).toBe('closed');
    game.advance(RAMEN.learnGapMs - 10);
    expect(game.popups).toHaveLength(0);
    game.advance(10);
    expect(game.popups).toHaveLength(1);
  });
});

/** Fase 2 con una ventana recién salida. */
const inTwist = (rules: Partial<RamenRules> = {}) => {
  const all = setup({ rules: { durationMs: 1_000_000, ...rules } });
  earn(all.game, RAMEN.learnPieces);
  expect(all.game.phase).toBe('twist');
  closeAll(all.game);
  until(all.game, () => all.game.popups.length === 1);
  return all;
};

describe('fase 2: se multiplican', () => {
  it('sin cerrarlas se juntan hasta cuatro, avisan y dan «¡ERROR!»', () => {
    const { game, names, log } = inTwist();
    until(game, () => game.popups.length === RAMEN.maxPopups);
    expect(game.crash).toBeCloseTo(1, 1);
    expect(game.pieces).toBe(3);
    game.advance(RAMEN.crashMs - 40);
    expect(game.popups).toHaveLength(RAMEN.maxPopups);
    expect(game.crash).toBeLessThan(0.1);
    game.advance(40);
    expect(game.popups).toHaveLength(0);
    expect(game.crash).toBeNull();
    expect(game.pieces).toBe(2);
    expect(names()).toContain('crashed');
    expect(log.at(-1)).toEqual(['pieceEaten', { pieces: 2, reason: 'hunger' }]);
  });

  it('cerrar una a tiempo desarma la cuenta atrás', () => {
    const { game } = inTwist({ dodgeMix: [0] });
    until(game, () => game.popups.length === RAMEN.maxPopups);
    game.pressClose(game.popups.at(-1)!.id);
    expect(game.crash).toBeNull();
    expect(game.pieces).toBe(3);
  });

  it('la X huye las veces que le toque, a otra esquina, y luego se rinde', () => {
    const { game } = inTwist({ dodgeMix: [2] });
    const { id } = game.popups[0]!;
    for (let i = 0; i < 2; i++) {
      const { corner } = game.popups[0]!;
      expect(game.pressClose(id)).toBe('dodged');
      expect(game.popups[0]!.corner).not.toBe(corner);
    }
    expect(game.pressClose(id)).toBe('closed');
    expect(game.pressClose(id)).toBeNull();
  });
});

const toFinale = (options: Parameters<typeof setup>[0] = {}) => {
  const all = setup(options);
  earn(all.game, RAMEN.total);
  return all;
};
const right = (game: Ramen) => {
  game.advance(RAMEN.guardMs);
  return game.answer(game.finale!.question.yes);
};

describe('fase 3: las preguntas', () => {
  it('para el reloj, quita las ventanas y empieza por «¿Seguro que quieres ganar?»', () => {
    const { game } = toFinale();
    expect(game.phase).toBe('finale');
    expect(game.popups).toHaveLength(0);
    expect(game.finale!.question).toEqual(TEXTS.lastQuestion);
    const { leftMs } = game;
    game.advance(3_000);
    expect(game.leftMs).toBe(leftMs);
    expect(game.result).toBeNull();
  });

  it('las tres bien: ramen entero, 80 monedas', () => {
    const { game, log } = toFinale();
    for (let i = 0; i < 3; i++) expect(right(game)).toBe(true);
    expect(game.result).toMatchObject({ completed: true, pieces: 7, coins: RAMEN.reward });
    expect(log.at(-1)).toEqual(['bossEnded', game.result]);
    expect(game.answer(true)).toBe(false);
  });

  it('no se contesta sin haber podido leerla', () => {
    const { game } = toFinale();
    expect(game.finale!.ready).toBe(false);
    expect(game.answer(false)).toBe(false);
    expect(game.phase).toBe('finale');
  });

  it('una mal o el tiempo agotado cuelgan el sistema', () => {
    for (const miss of [true, false]) {
      const { game, names } = toFinale();
      game.advance(RAMEN.guardMs);
      if (miss) game.answer(!game.finale!.question.yes);
      else game.advance(RAMEN.finaleMs);
      expect(game.result).toMatchObject({ completed: false, pieces: 6, eaten: 1, coins: 69 });
      expect(names().slice(-3)).toEqual(['hung', 'pieceEaten', 'bossEnded']);
    }
  });
});

describe('las preguntas y las ventanas', () => {
  it('hay unos 14 textos de ventana, cortos', () => {
    expect(TEXTS.popups.length).toBeGreaterThanOrEqual(14);
    for (const { title, body } of TEXTS.popups) {
      expect(title.length, title).toBeLessThanOrEqual(16);
      expect(body.length, body).toBeLessThanOrEqual(48);
    }
    for (const { text } of [TEXTS.lastQuestion, ...TEXTS.questions])
      expect(text.length, text).toBeLessThanOrEqual(32);
  });
});

describe('remover', () => {
  it('cuenta una pasada por cada ida o vuelta larga', () => {
    const stirrer = createStirrer(400);
    expect(stirrer(430)).toBe(false);
    expect(stirrer(480)).toBe(true);
    expect(stirrer(540)).toBe(false);
    expect(stirrer(520)).toBe(false);
    expect(stirrer(470)).toBe(true);
    expect(stirrer(450)).toBe(false);
  });
});

describe('el reloj', () => {
  it('sin tocar nada se acaba por tiempo, sin fallos, y avisa una sola vez', () => {
    const { game, names } = setup();
    game.advance(RAMEN.durationMs);
    game.advance(RAMEN.durationMs);
    expect(game.result).toMatchObject({ completed: false, leftMs: 0, eaten: 0, coins: 0 });
    expect(names().filter((name) => name === 'bossEnded')).toHaveLength(1);
    expect(game.drop('egg')).toBe(false);
  });

  it('un salto grande de tiempo da lo mismo que muchos fotogramas', () => {
    const [jump, steps] = [setup().game, setup().game];
    for (const game of [jump, steps]) earn(game, RAMEN.learnPieces);
    jump.advance(12_000);
    for (let i = 0; i < 1_200; i++) steps.advance(10);
    expect(jump.pieces).toBe(steps.pieces);
    expect(jump.popups.map(({ id }) => id)).toEqual(steps.popups.map(({ id }) => id));
    expect(jump.leftMs).toBeCloseTo(steps.leftMs);
  });
});

/**
 * Un jugador sin prisas: 1,6 s para leer la nota, buscar y arrastrar; 0,6 para arrancar el gesto y luego un
 * golpe o pasada cada 0,3; 0,9 para cada X y 0,5 para volver a por una que huye. Tras cerrar retoma lo que
 * hacía en al menos 0,5. Se equivoca de ingrediente `misses` veces. Devuelve lo que sobra, o `null`.
 */
function ordinaryPlayer(seed: string, misses = 0): number | null {
  const { game } = setup({ seed });
  const pending = new Map<string, number>();
  let task = '';
  let missed = 0;
  while (game.phase === 'learn' || game.phase === 'twist') {
    const popup = game.popups.at(-1);
    const now = popup
      ? `x${popup.id}-${popup.dodges}`
      : game.work
        ? `w${game.work.ingredient}`
        : `d${game.pieces}-${missed}`;
    if (now !== task) {
      task = now;
      const known = pending.get(task);
      const fresh = popup ? (popup.corner ? 500 : 900) : game.work ? 600 : 1_600;
      pending.set(task, known === undefined ? fresh : Math.max(known, 500));
      game.hold(false);
    }
    const waitMs = pending.get(task)! - 10;
    pending.set(task, waitMs);
    if (waitMs <= 0) {
      if (popup) game.pressClose(popup.id);
      else if (game.work) {
        if (game.work.gesture === 'hold') game.hold(true);
        else {
          if (game.work.gesture === 'tap') game.tap();
          else game.stir();
          pending.set(task, 300);
        }
      } else if (!game.stunned) {
        const miss = missed < misses && game.pieces >= 2 + missed;
        if (miss) missed++;
        game.drop(miss ? other(game) : game.next!);
        pending.delete(task);
        task = '';
      }
    }
    game.advance(10);
  }
  return game.phase === 'finale' ? game.leftMs : null;
}

describe('el ritmo', () => {
  const seeds = Array.from({ length: 60 }, (_, i) => `ritmo-${i}`);
  const play = (misses: number) => seeds.map((seed) => ordinaryPlayer(seed, misses));
  const lost = (misses: number) =>
    play(misses).filter((spare) => spare === null).length / seeds.length;
  const mean = (misses: number) =>
    play(misses).reduce((sum: number, ms) => sum + (ms ?? 0), 0) / seeds.length;

  it('quien no falla llega al final con tiempo de sobra, pero sin relajarse', () => {
    expect(Math.min(...play(0).map((ms) => ms ?? 0))).toBeGreaterThan(10_000);
    // Es un jugador de reloj: a una persona le sobra algo menos, unos 10-15 s.
    expect(mean(0)).toBeGreaterThan(13_000);
    expect(mean(0)).toBeLessThan(17_000);
  });

  it('dos fallos se perdonan, y tres ponen en peligro el final', () => {
    expect(lost(2)).toBeLessThan(0.1);
    expect(lost(3)).toBeGreaterThan(0.5);
  });
});
