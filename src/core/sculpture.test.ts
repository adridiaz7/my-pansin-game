import { describe, expect, it } from 'vitest';
import { SCULPTURE } from '../config';
import type { BossEvents } from './boss';
import { createEventBus } from './events';
import { createRng } from './rng';
import { createSculpture, STATUE_PARTS, type Sculpture, type SculptureEvents } from './sculpture';

function setup(rules: Partial<typeof SCULPTURE> = {}, seed = 'estatua', speed = 1) {
  const bus = createEventBus<BossEvents & SculptureEvents>();
  const log: [string, unknown][] = [];
  for (const name of [
    'pieceAdded',
    'pieceEaten',
    'bossEnded',
    'chipped',
    'slapped',
    'wrong',
  ] as const)
    bus.on(name, (data) => log.push([name, data]));
  const game = createSculpture({
    bus,
    rng: createRng(seed),
    rules: { ...SCULPTURE, ...rules },
    speed,
  });
  const names = () => log.map(([name]) => name);
  return { game, log, names };
}

const good = (game: Sculpture) => game.marks.find(({ trap }) => !trap)!;
const carve = (game: Sculpture, parts = 1) => {
  for (const goal = game.pieces + parts; game.pieces < goal;) game.hit(good(game).id);
};
const calm = { handFrom: 99, trapsFrom: 99 };

describe('esculpir la estatua: cincelar', () => {
  it('cada parte lleva sus golpes, y al acabarla pide otra que falte', () => {
    const { game, names } = setup(calm);
    const { part } = game.order!;
    for (let i = 1; i < SCULPTURE.hitsPerPart; i++) {
      expect(game.hit(good(game).id)).toBe(true);
      expect(game.pieces).toBe(0);
      expect(game.order!.part).toBe(part);
    }
    game.hit(good(game).id);
    expect(game.done[part]).toBe(true);
    expect(game.pieces).toBe(1);
    expect(game.order!.part).not.toBe(part);
    expect(names().at(-1)).toBe('pieceAdded');
  });

  it('una marca ya golpeada no vale, y la siguiente sale en otro sitio', () => {
    const { game } = setup(calm);
    const first = good(game);
    game.hit(first.id);
    expect(game.hit(first.id)).toBe(false);
    expect(good(game).spot).not.toBe(first.spot);
  });

  it('el orden de las partes depende de la semilla, y se repite con la misma', () => {
    const orderOf = (seed: string) => {
      const { game } = setup(calm, seed);
      const parts = [];
      while (game.phase === 'sculpt') {
        parts.push(game.order!.part);
        carve(game);
      }
      return parts.join();
    };
    expect(orderOf('a')).toBe(orderOf('a'));
    expect(new Set(['a', 'b', 'c', 'd', 'e'].map(orderOf)).size).toBeGreaterThan(1);
  });
});

describe('esculpir la estatua: cambia de opinión', () => {
  it('hay dos marcas, y la orden dice cuál no', () => {
    const { game } = setup({ ...calm, trapsFrom: 0 });
    const trap = game.marks.find((mark) => mark.trap)!;
    expect(game.marks).toHaveLength(2);
    expect(trap.part).toBe(game.order!.not);
    expect(trap.part).not.toBe(game.order!.part);
  });

  it('golpear donde no era no estropea nada, pero te deja un momento parado', () => {
    const { game, names } = setup({ ...calm, trapsFrom: 0 });
    const trap = game.marks.find((mark) => mark.trap)!;
    game.hit(trap.id);
    expect(game.done[trap.part]).toBe(false);
    expect(names()).toEqual(['wrong']);
    expect(game.hit(good(game).id)).toBe(false);
    game.advance(SCULPTURE.stunMs);
    expect(game.hit(good(game).id)).toBe(true);
  });
});

describe('esculpir la estatua: su mano', () => {
  const eager = { trapsFrom: 99, handFrom: 1, handEveryMs: 1_000, handReachMs: 2_000 };

  it('no sale hasta que hay algo que comer', () => {
    const { game } = setup(eager);
    game.advance(10_000);
    expect(game.hand).toBeNull();
  });

  it('si llega, se come esa parte y hay que repetirla', () => {
    const { game, log } = setup(eager);
    carve(game, 2);
    game.advance(1_000);
    const { part } = game.hand!;
    expect(game.done[part]).toBe(true);
    game.advance(1_999);
    expect(game.pieces).toBe(2);
    game.advance(1);
    expect(game.pieces).toBe(1);
    expect(game.done[part]).toBe(false);
    expect(game.hand).toBeNull();
    expect(log.at(-1)).toEqual(['pieceEaten', { pieces: 1, reason: 'hunger' }]);
  });

  it('un manotazo la aparta, y tarda en volver', () => {
    const { game, names } = setup(eager);
    expect(game.slap()).toBe(false);
    carve(game);
    game.advance(1_500);
    expect(game.slap()).toBe(true);
    expect(game.hand).toBeNull();
    expect(names().at(-1)).toBe('slapped');
    game.advance(999);
    expect(game.hand).toBeNull();
    game.advance(1);
    expect(game.hand).not.toBeNull();
    expect(game.pieces).toBe(1);
  });

  it('con más velocidad llega antes', () => {
    const { game } = setup(eager, 'estatua', 2);
    carve(game);
    game.advance(500);
    expect(game.hand).not.toBeNull();
    game.advance(1_000);
    expect(game.pieces).toBe(0);
  });
});

describe('esculpir la estatua: el final', () => {
  it('con todas las partes sale la sábana, y el reloj y la mano se paran', () => {
    const { game } = setup({ trapsFrom: 99, handFrom: 1 });
    carve(game, STATUE_PARTS.length);
    expect(game).toMatchObject({ phase: 'sheet', hand: null, order: null, result: null });
    expect(game.marks).toEqual([]);
    const { leftMs } = game;
    game.advance(1_000);
    expect(game.leftMs).toBe(leftMs);
  });

  it('se inaugura tirando de ella, y paga entera aunque haya quedado mal', () => {
    const { game, log } = setup({ ...calm, trapsFrom: 0 });
    game.hit(game.marks.find((mark) => mark.trap)!.id);
    game.advance(SCULPTURE.stunMs);
    carve(game, STATUE_PARTS.length);
    game.pull(SCULPTURE.pullPx - 1);
    expect(game.result).toBeNull();
    game.pull(1);
    expect(game.phase).toBe('ended');
    expect(game.result).toMatchObject({ completed: true, pieces: 7, coins: SCULPTURE.reward });
    expect(log.at(-1)).toEqual(['bossEnded', game.result]);
  });

  it('si nadie tira, se cae sola: no se pierde lo ganado', () => {
    const { game } = setup(calm);
    carve(game, STATUE_PARTS.length);
    game.advance(SCULPTURE.sheetMs);
    expect(game.result).toMatchObject({ completed: true });
  });

  it('si se acaba el tiempo, paga en proporción', () => {
    const { game } = setup(calm);
    carve(game, 3);
    game.advance(SCULPTURE.durationMs);
    expect(game.result).toMatchObject({ completed: false, pieces: 3, leftMs: 0, coins: 34 });
    expect(game.marks).toEqual([]);
    expect(game.hit(1)).toBe(false);
  });

  it('un salto grande de tiempo da lo mismo que muchos fotogramas', () => {
    const rules = { trapsFrom: 99, handFrom: 1 };
    const [jump, steps] = [setup(rules).game, setup(rules).game];
    for (const game of [jump, steps]) carve(game, 4);
    jump.advance(24_000);
    for (let i = 0; i < 2_400; i++) steps.advance(10);
    expect(jump.done).toEqual(steps.done);
    expect(jump.leftMs).toBeCloseTo(steps.leftMs);
  });
});
