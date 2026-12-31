import { describe, expect, it } from 'vitest';
import { INFINITE, SHOP } from '../../config';
import type { Customer } from '../shop';
import type { CardId } from './cards';
import { createInfiniteRun, type CardPlay, type InfiniteRun, type InfiniteRunOptions } from './run';

/** Cada carta, en una partida de verdad en la que solo se lleva esa (o esas). */

const { cards } = INFINITE;

function open(hand: CardId[], start: InfiniteRunOptions['start'] = {}, seed = 'cartas') {
  const run = createInfiniteRun({
    seed,
    clientTypes: ['abuela', 'rana', 'monja', 'vater'],
    products: ['cafe'],
    start: { ...start, hand },
  });
  const plays: CardPlay[] = [];
  run.plays.on('played', (play) => plays.push(play));
  run.skipCard();
  return { run, plays };
}

const customers = (run: InfiniteRun) => run.shop!.customers;
const find = (run: InfiniteRun, id: number) => customers(run).find((one) => one.id === id);
const ratio = (run: InfiniteRun, id: number) => find(run, id)!.patienceRatio;
const waitFor = (run: InfiniteRun, done: () => boolean, stepMs = 50) => {
  for (let i = 0; !done(); i++) {
    if (i > 4_000) throw new Error('No pasa nunca');
    run.advance(stepMs);
  }
};
const queueOf = (run: InfiniteRun, count: number) =>
  waitFor(run, () => customers(run).length >= count);
const step = (run: InfiniteRun, success: boolean) =>
  run.resolveStep(run.shop!.startStep()!.id, success);
const serve = (run: InfiniteRun) => {
  const { id } = customers(run)[0]!;
  while (run.shop && find(run, id)) step(run, true);
};
const worst = (list: readonly Customer[]) =>
  [...list].sort((a, b) => a.patienceRatio - b.patienceRatio)[0]!;

describe('Calma', () => {
  it('Mano sin lavar: al servir, calma al más desesperado de los que quedan, y a nadie más', () => {
    const { run, plays } = open(['mano']);
    queueOf(run, 3);
    run.advance(15_000);
    const target = worst(customers(run).slice(1));
    const other = customers(run)
      .slice(1)
      .find(({ id }) => id !== target.id)!;
    serve(run);
    expect(plays).toEqual([{ card: 'mano', customerId: target.id }]);
    // La palmada tarda un poco en llegar.
    expect(ratio(run, target.id)).toBe(target.patienceRatio);
    run.advance(cards.mano.hitMs);
    expect(ratio(run, target.id)).toBeGreaterThan(target.patienceRatio + cards.mano.calm / 2);
    expect(ratio(run, other.id)).toBeLessThan(other.patienceRatio);
  });

  it('Mano sin lavar: si no queda nadie, no pasa nada', () => {
    const { run, plays } = open(['mano']);
    queueOf(run, 1);
    serve(run);
    expect(plays).toEqual([]);
  });

  it('Al buche: se traga al que se pone rojo y lo devuelve con la misma paciencia', () => {
    const { run, plays } = open(['buche']);
    waitFor(run, () => plays.length > 0);
    const { customerId: id } = plays[0]!;
    expect(find(run, id!)).toMatchObject({ mood: 'angry', held: true });
    // Al que se está atendiendo no se lo traga.
    expect(customers(run)[0]!.id).not.toBe(id);
    const before = ratio(run, id!);
    expect(run.shop!.choose(id!)).toBe(false);
    run.advance(cards.buche.ms - 60);
    expect(ratio(run, id!)).toBe(before);
    run.advance(60);
    expect(find(run, id!)!.held).toBeFalsy();
    expect(ratio(run, id!)).toBeCloseTo(before);
  });

  it('Al buche: solo cabe uno, y a cada cliente se lo traga una sola vez', () => {
    const { run, plays } = open(['buche']);
    for (let i = 0; run.phase === 'service' && i < 4_000; i++) {
      run.advance(50);
      if (run.shop) expect(customers(run).filter(({ held }) => held).length).toBeLessThan(2);
    }
    const ids = plays.map(({ customerId }) => customerId);
    expect(ids.length).toBeGreaterThan(1);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('Salpicadura: cuando alguien cae al váter, la cola se queda parada un rato', () => {
    const { run, plays } = open(['salpicadura']);
    waitFor(run, () => run.clog === 1, 20);
    expect(plays).toEqual([{ card: 'salpicadura' }]);
    const before = customers(run).map(({ patienceRatio }) => patienceRatio);
    run.advance(cards.salpicadura.ms - 20);
    expect(customers(run).map(({ patienceRatio }) => patienceRatio)).toEqual(before);
    run.advance(500);
    expect(customers(run)[0]!.patienceRatio).toBeLessThan(before[0]!);
  });
});

describe('Dinero', () => {
  /** Lo que se cobra por servir al primero cuando está así de enfadado. */
  const paid = (hand: CardId[], angry: boolean) => {
    const { run, plays } = open(hand);
    queueOf(run, 1);
    if (angry) waitFor(run, () => customers(run)[0]!.mood === 'angry');
    const before = run.money;
    serve(run);
    return { amount: run.money - before, plays };
  };

  it('Estornudo de oro: quien se va servido estando rojo paga el doble', () => {
    const plain = paid([], true);
    const golden = paid(['estornudo'], true);
    expect(golden.amount).toBe(plain.amount * cards.estornudo.pay);
    expect(golden.plays).toHaveLength(1);
    expect(paid(['estornudo'], false)).toEqual({ ...paid([], false), plays: [] });
  });

  it('Ojo al platillo: cada uno que llega deja propina', () => {
    const { run, plays } = open(['ojo']);
    queueOf(run, 2);
    run.advance(cards.ojo.afterMs);
    expect(plays.length).toBeGreaterThanOrEqual(2);
    expect(run.money).toBeGreaterThanOrEqual(2 * cards.ojo.tip);
    expect(run.money % cards.ojo.tip).toBe(0);
  });

  it('Fontanero en negro: con dinero bastante, saca uno del váter y lo cobra', () => {
    const { run, plays } = open(['fontanero'], { money: cards.fontanero.price + 7, clog: 2 });
    waitFor(run, () => plays.length > 0);
    expect(plays).toEqual([{ card: 'fontanero' }]);
    expect(run.clog).toBe(1);
    expect(run.money).toBe(7);
    run.advance(3_000);
    expect(run.clog).toBe(1);
  });

  it('Fontanero en negro: con el váter vacío no cobra', () => {
    const { run, plays } = open(['fontanero'], { money: 500 });
    run.advance(5_000);
    expect(plays).toEqual([]);
    expect(run.money).toBe(500);
  });
});

describe('Chapuza', () => {
  it('Calcetín en la cabeza: el primer fallo de cada pedido no enfada ni gasta intento', () => {
    const { run, plays } = open(['calcetin']);
    queueOf(run, 1);
    const [before] = customers(run);
    step(run, false);
    expect(plays).toEqual([{ card: 'calcetin', customerId: before!.id }]);
    expect(customers(run)[0]).toEqual(before);
    step(run, false);
    expect(plays).toHaveLength(1);
    expect(customers(run)[0]!.patienceRatio).toBeCloseTo(
      before!.patienceRatio - SHOP.failurePenalty,
    );
    expect(customers(run)[0]!.retriesLeft).toBe(SHOP.retriesPerOrder - 1);
  });

  it('Arte moderno: cada fallo se cobra', () => {
    const { run, plays } = open(['arte']);
    queueOf(run, 1);
    step(run, false);
    step(run, false);
    expect(plays).toHaveLength(2);
    expect(run.money).toBe(0);
    run.advance(cards.arte.afterMs);
    expect(run.money).toBe(2 * cards.arte.pay);
  });

  it('Para llevar: el primer fallo se lo come el más desesperado, que paga la mitad y se va', () => {
    const { run, plays } = open(['llevar']);
    queueOf(run, 3);
    const [attended, ...rest] = customers(run);
    const target = worst(rest);
    step(run, false);
    expect(plays).toEqual([{ card: 'llevar', customerId: attended!.id, targetId: target.id }]);
    expect(find(run, target.id)!.held).toBe(true);
    run.advance(cards.llevar.afterMs);
    expect(find(run, target.id)).toBeUndefined();
    expect(run.served).toBe(1);
    expect(run.money).toBeGreaterThan(0);
    // Con el segundo fallo del mismo pedido ya no sale volando nada.
    step(run, false);
    expect(plays).toHaveLength(1);
  });

  it('Para llevar: sin nadie a quien dárselo, no actúa', () => {
    const { run, plays } = open(['llevar']);
    queueOf(run, 1);
    step(run, false);
    expect(plays).toEqual([]);
  });

  it('Para llevar no gasta ni a los esbirros ni a los que piden bocata', () => {
    for (let i = 0; i < 25; i++) {
      const { run, plays } = open(['llevar'], {}, `llevar-${i}`);
      queueOf(run, 4);
      const before = customers(run);
      step(run, false);
      const target = before.find(({ id }) => id === plays[0]?.targetId);
      expect(target?.product).not.toBe('bocata');
      expect(target?.type).not.toBe('esbirro');
    }
  });
});

describe('las cartas entre sí', () => {
  it('quien se come el desastre se va servido: la Mano consuela a otro, y si estaba rojo estornuda', () => {
    const { run, plays } = open(['llevar', 'mano', 'estornudo']);
    queueOf(run, 4);
    waitFor(run, () =>
      customers(run)
        .slice(1)
        .some(({ mood, product }) => mood === 'angry' && product !== 'bocata'),
    );
    step(run, false);
    run.advance(cards.llevar.afterMs);
    expect(plays.map(({ card }) => card)).toEqual(['llevar', 'estornudo', 'mano']);
  });

  it('al cerrar la tienda no queda nada pendiente', () => {
    const { run } = open(['arte', 'llevar', 'buche'], { bocatas: INFINITE.bocatas });
    queueOf(run, 3);
    step(run, false);
    expect(run.fart()).toBe(true);
    run.skipCard();
    const { money } = run;
    run.advance(cards.llevar.afterMs + cards.arte.afterMs);
    expect(run.money).toBe(money);
  });

  it('da igual a cuántos fotogramas vaya: el resultado es el mismo', () => {
    const play = (stepMs: number) => {
      const { run, plays } = open(['buche', 'salpicadura', 'ojo', 'fontanero'], { money: 200 });
      for (let ms = 0; ms < 60_000; ms += stepMs) run.advance(stepMs);
      return { plays, money: run.money, clog: run.clog };
    };
    expect(play(20)).toEqual(play(100));
  });
});
