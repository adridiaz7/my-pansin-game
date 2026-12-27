import { describe, expect, it } from 'vitest';
import { CLIENT_PATIENCE_MS, DAY, DWARFS, MONEY, PAPER, REPUTATION, RUSH, SHOP } from '../config';
import { CLIENT_TYPE_IDS, type ClientTypeId } from './clients';
import { createDay, type Day, type DayEvents } from './day';
import type { DayEvent } from './dayEvents';
import { sale } from './economy';
import { createEventBus } from './events';
import type { ProductId } from './recipes';
import { createRng } from './rng';
import { createShop, type Shop, type ShopEvents } from './shop';

type Events = ShopEvents & DayEvents;

interface SetupOptions {
  clientTypes?: readonly ClientTypeId[];
  products?: readonly ProductId[];
  pot?: number;
  reputation?: number;
  durationMs?: number;
  goal?: number;
  boss?: boolean;
  agenda?: readonly DayEvent[];
}

const EVENT_NAMES = [
  'customerArrived',
  'customerServed',
  'customerLost',
  'moneyEarned',
  'reputationChanged',
  'goalReached',
  'streakChanged',
  'eventStarted',
  'eventEnded',
  'paperEnded',
  'dwarfsLeft',
  'doorsClosed',
  'bossArrived',
  'dayEnded',
] as const;

/** Un día largo y con un objetivo lejano, salvo que el test diga otra cosa. */
function setup({
  clientTypes = ['abuela'],
  products = ['pan_rebanadas'],
  pot = 0,
  reputation = REPUTATION.start,
  durationMs = DAY.durationMs,
  goal = DAY.goal,
  boss = false,
  agenda = [],
}: SetupOptions = {}) {
  const bus = createEventBus<Events>();
  const shop = createShop({
    bus,
    rng: createRng('dia'),
    canChooseCustomer: true,
    clientTypes,
    products,
  });
  const day = createDay({
    bus,
    shop,
    pot,
    reputation,
    durationMs,
    goal,
    boss,
    events: agenda,
  });
  const log: { name: keyof Events; data: Events[keyof Events] }[] = [];
  for (const name of EVENT_NAMES) bus.on(name, (data) => log.push({ name, data }));
  const names = () => log.map((entry) => entry.name);
  const events = <K extends keyof Events>(name: K) =>
    log.filter((entry) => entry.name === name).map((entry) => entry.data as Events[K]);
  return { bus, shop, day, log, names, events };
}

const STEP_MS = 100;

function advanceUntil(day: Day, done: () => boolean): void {
  for (let i = 0; !done(); i++) {
    if (i > 100_000) throw new Error('La condición no se cumple nunca');
    day.advance(STEP_MS);
  }
}

const fill = (day: Day, shop: Shop, count: number) =>
  advanceUntil(day, () => shop.customers.length >= count);

function play(day: Day, shop: Shop, success: boolean): boolean {
  const attempt = shop.startStep();
  if (!attempt) throw new Error('No se puede empezar un paso');
  return day.resolveStep(attempt.id, success);
}

/** Sirve al que está en el mostrador, esperando a que llegue si hace falta. */
function serveOne(day: Day, shop: Shop): void {
  fill(day, shop, 1);
  const [first] = shop.customers;
  while (shop.customers[0]?.id === first!.id) play(day, shop, true);
}

const firstSale = sale({
  product: 'pan_rebanadas',
  reputation: REPUTATION.start,
  patienceRatio: 1,
  failures: 0,
  incidentsSolved: 0,
});
const warmupMs = DAY.durationMs * DAY.warmupFraction;

describe('día: cobros y reputación', () => {
  it('lo cobrado se suma al bote que venía de antes', () => {
    const { day, shop } = setup({ pot: 100 });
    serveOne(day, shop);
    expect(day.earned).toBe(firstSale.total);
    expect(day.pot).toBe(100 + firstSale.total);
  });

  it('cada cobro y cada cambio de reputación se avisa por el bus', () => {
    const { day, shop, events } = setup({ pot: 7 });
    fill(day, shop, 1);
    const [first] = shop.customers;
    play(day, shop, true);
    expect(events('moneyEarned')).toEqual([
      { customerId: first!.id, ...firstSale, streakBonus: 0, pot: 7 + firstSale.total },
    ]);
    expect(events('reputationChanged')).toEqual([
      { from: REPUTATION.start, to: day.reputation, reason: 'served' },
    ]);
    expect(day.reputation).toBeGreaterThan(REPUTATION.start);
  });

  it('perder un cliente baja la reputación lo mismo sea del tipo que sea', () => {
    const results = CLIENT_TYPE_IDS.map((type) => {
      const { day, shop, events } = setup({ clientTypes: [type] });
      day.advance(warmupMs);
      const before = day.reputation;
      const lost = events('customerLost').length;
      const changes = events('reputationChanged').length;
      fill(day, shop, 1);
      advanceUntil(day, () => events('customerLost').length > lost);
      const change = events('reputationChanged')[changes]!;
      expect(change.reason).toBe('lost');
      expect(change.from).toBeLessThanOrEqual(before);
      return change.from - change.to;
    });
    expect(new Set(results)).toEqual(new Set([REPUTATION.lost]));
  });

  it('al principio de la jornada se castiga menos', () => {
    const early = setup();
    fill(early.day, early.shop, 1);
    play(early.day, early.shop, false);

    const late = setup();
    late.day.advance(warmupMs);
    fill(late.day, late.shop, 1);
    const before = late.day.reputation;
    play(late.day, late.shop, false);

    expect(REPUTATION.start - early.day.reputation).toBeLessThan(before - late.day.reputation);
  });

  it('el objetivo se avisa una sola vez y el día sigue hasta el cierre', () => {
    const { day, shop, events } = setup({ goal: 1 });
    serveOne(day, shop);
    serveOne(day, shop);
    expect(events('goalReached')).toEqual([{ goal: 1 }]);
    expect(day.phase).toBe('open');
    expect(day.summary).toBeNull();
  });
});

describe('día: la racha', () => {
  const { perOrder } = MONEY.streak;

  it('no empieza hasta cumplir el objetivo: el pedido que lo cumple aún no cuenta', () => {
    const { day, shop, events } = setup({ goal: firstSale.total });
    expect(day.streak).toBeNull();
    serveOne(day, shop);
    expect(day.streak).toBe(0);
    expect(events('streakChanged')).toEqual([]);
    expect(events('moneyEarned').at(-1)!.streakBonus).toBe(0);
  });

  it('después, cada pedido perfecto seguido suma más, dentro de lo ganado y del bote', () => {
    const { day, shop, events } = setup({ goal: 1, pot: 50 });
    serveOne(day, shop);
    const before = day.earned;
    serveOne(day, shop);
    serveOne(day, shop);
    const sales = events('moneyEarned').slice(1);
    expect(sales.map(({ streakBonus }) => streakBonus)).toEqual([perOrder, perOrder * 2]);
    for (const { price, speedTip, perfectTip, incidentTip, streakBonus, total } of sales) {
      expect(total).toBe(price + speedTip + perfectTip + incidentTip + streakBonus);
    }
    expect(day.earned).toBe(before + sales[0]!.total + sales[1]!.total);
    expect(day.pot).toBe(50 + day.earned);
    expect(day.streak).toBe(2);
    expect(events('streakChanged')).toEqual([
      { from: 0, to: 1 },
      { from: 1, to: 2 },
    ]);
  });

  it('un paso fallado la rompe en el acto, y ese pedido ya no paga racha', () => {
    const { day, shop, events } = setup({ goal: 1 });
    serveOne(day, shop);
    serveOne(day, shop);
    const before = day.earned;
    fill(day, shop, 1);
    play(day, shop, false);
    expect(day.streak).toBe(0);
    expect(day.earned).toBe(before);
    expect(events('streakChanged').at(-1)).toEqual({ from: 1, to: 0 });
    play(day, shop, true);
    expect(events('moneyEarned').at(-1)!.streakBonus).toBe(0);
    expect(day.streak).toBe(0);
  });

  it('perder al que se está atendiendo la rompe', () => {
    const { day, shop, events } = setup({ goal: 1 });
    serveOne(day, shop);
    serveOne(day, shop);
    advanceUntil(day, () => events('customerLost').length > 0);
    expect(events('customerLost')[0]!.attended).toBe(true);
    expect(day.streak).toBe(0);
  });

  it('si se va uno que aún esperaba en la cola, baja la reputación pero la racha sigue', () => {
    const { day, shop, events } = setup({ goal: 1, clientTypes: ['abuela', 'luchador'] });
    // Se sirve hasta tener racha y a alguien detrás que aguante menos que el del mostrador.
    advanceUntil(day, () => {
      const [first, ...waiting] = shop.customers;
      const left = (customer: typeof first) =>
        customer!.patienceRatio * CLIENT_PATIENCE_MS[customer!.type];
      if (!first) return false;
      if (day.streak && waiting.some((other) => left(other) + 1000 < left(first))) return true;
      // A la abuela se la deja en el mostrador, para que tape al luchador que venga detrás.
      if (!day.streak || first.type === 'luchador' || left(first) < 32_000) play(day, shop, true);
      return false;
    });
    const { streak, reputation } = day;
    advanceUntil(day, () => events('customerLost').length > 0);
    expect(events('customerLost')[0]!.attended).toBe(false);
    expect(day.streak).toBe(streak);
    expect(day.reputation).toBeLessThan(reputation);
  });

  it('el resumen dice la mejor racha y lo que ha dado; sin objetivo, nada', () => {
    const { day, shop } = setup({ goal: 1, durationMs: 40_000 });
    for (let i = 0; i < 3; i++) serveOne(day, shop);
    day.advance(10 * CLIENT_PATIENCE_MS.abuela);
    expect(day.summary).toMatchObject({ streakBest: 2, streakEarned: perOrder * 3 });

    const missed = setup({ durationMs: 5_000 });
    missed.day.advance(10 * CLIENT_PATIENCE_MS.abuela);
    expect(missed.day.summary).toMatchObject({ streakBest: 0, streakEarned: 0 });
  });
});

describe('día: cierre', () => {
  const durationMs = 40_000;

  it('a la hora de cierre no entra nadie más', () => {
    const { day, events } = setup({ durationMs });
    day.advance(durationMs);
    expect(day.phase).toBe('closing');
    expect(events('doorsClosed')).toHaveLength(1);
    const arrived = events('customerArrived').length;
    day.advance(SHOP.arrivalIntervalMs.max);
    expect(events('customerArrived')).toHaveLength(arrived);
  });

  it('el día termina cuando se va el último de la cola, y lo cobrado cuenta', () => {
    const { day, shop, events } = setup({ durationMs, goal: 1 });
    fill(day, shop, 2);
    day.advance(durationMs - day.elapsedMs);
    while (shop.customers.length > 0) {
      expect(day.phase).toBe('closing');
      play(day, shop, true);
    }
    expect(day.phase).toBe('ended');
    expect(day.summary).toMatchObject({ outcome: 'passed', reason: 'goal' });
    expect(events('dayEnded')).toEqual([{ summary: day.summary, cancelledAttemptId: null }]);
  });

  it('si la cola está vacía al cierre, el día termina en el acto', () => {
    const { day, shop } = setup({ durationMs: 5_000 });
    serveOne(day, shop);
    day.advance(5_000);
    expect(day.phase).toBe('ended');
    expect(day.elapsedMs).toBe(5_000);
  });

  it('el cierre con un microjuego en marcha no lo cancela y se cobra', () => {
    const { day, shop } = setup({ durationMs: 5_000 });
    fill(day, shop, 1);
    const attempt = shop.startStep()!;
    day.advance(5_000);
    expect(shop.attempt).toEqual(attempt);
    expect(day.resolveStep(attempt.id, true)).toBe(true);
    expect(day.earned).toBeGreaterThan(0);
    expect(day.phase).toBe('ended');
  });

  it('un salto grande con el cierre en medio equivale a muchos fotogramas', () => {
    const big = setup({ durationMs });
    const small = setup({ durationMs });
    big.day.advance(10 * durationMs);
    for (let ms = 0; ms < 10 * durationMs; ms += STEP_MS) small.day.advance(STEP_MS);
    expect(big.day.phase).toBe('ended');
    expect(big.day.summary).toEqual(small.day.summary);
    expect(big.names()).toEqual(small.names());
  });

  it('el día falla si al acabar no se ha llegado al objetivo y tiene una estrella', () => {
    const { day } = setup({ durationMs: 5_000 });
    day.advance(10 * CLIENT_PATIENCE_MS.abuela);
    expect(day.summary).toMatchObject({ outcome: 'failed', reason: 'goalMissed', stars: 1 });
  });

  it('las estrellas suben con lo ganado', () => {
    const starsWith = (goal: number) => {
      const { day, shop } = setup({ durationMs: 5_000, goal });
      serveOne(day, shop);
      day.advance(5_000);
      return day.summary!.stars;
    };
    const earned = firstSale.total;
    expect(starsWith(earned + 1)).toBe(1);
    expect(starsWith(earned)).toBe(2);
    expect(starsWith(Math.floor(earned / DAY.threeStarFactor.noBoss))).toBe(3);
  });

  it('con jefe, las tres estrellas piden más: él también paga', () => {
    const { day, shop } = setup({
      durationMs: 5_000,
      goal: Math.floor(firstSale.total / DAY.threeStarFactor.noBoss),
      boss: true,
    });
    serveOne(day, shop);
    advanceUntil(day, () => day.phase === 'boss');
    day.finishBoss({ coins: 0, pieces: 0, total: 7 });
    expect(day.summary!.stars).toBe(2);
  });
});

const rushFrom = (fromMs: number): DayEvent[] => [{ kind: 'rush', fromMs, toMs: Infinity }];

describe('día: la hora punta', () => {
  it('sin hora fijada no la hay', () => {
    const { day, names } = setup();
    day.advance(DAY.durationMs);
    expect(day.isActive('rush')).toBe(false);
    expect(names()).not.toContain('eventStarted');
  });

  it('empieza a su hora, una vez, y trae a alguien en el acto', () => {
    const { day, shop, events } = setup({ agenda: rushFrom(1_500) });
    day.advance(1_500);
    const before = shop.customers.length;
    day.advance(100);
    expect(day.isActive('rush')).toBe(true);
    expect(shop.customers.length).toBe(before + 1);
    day.advance(3 * RUSH.arrivalIntervalMs.max);
    expect(shop.customers).toHaveLength(SHOP.queueSize);
    expect(events('eventStarted')).toHaveLength(1);
  });

  it('dobla las propinas y no toca el precio', () => {
    const { day, shop, events } = setup({ agenda: rushFrom(0) });
    serveOne(day, shop);
    const [paid] = events('moneyEarned');
    expect(paid).toMatchObject({
      price: firstSale.price,
      speedTip: firstSale.speedTip * RUSH.tipFactor,
      perfectTip: firstSale.perfectTip * RUSH.tipFactor,
    });
  });
});

describe('día: el apagón', () => {
  const agenda: DayEvent[] = [
    { kind: 'blackout', fromMs: 60_000, toMs: 62_000 },
    { kind: 'blackout', fromMs: 65_000, toMs: 66_000 },
  ];

  it('se va y vuelve a su hora, tantas veces como toque', () => {
    const { day, names } = setup({ agenda, reputation: REPUTATION.max });
    const darkAt = [59_900, 60_100, 61_900, 62_100, 65_100, 66_100].map((ms) => {
      day.advance(ms - day.elapsedMs);
      return day.isActive('blackout');
    });
    expect(darkAt).toEqual([false, true, true, false, true, false]);
    expect(names().filter((name) => name.startsWith('event'))).toEqual([
      'eventStarted',
      'eventEnded',
      'eventStarted',
      'eventEnded',
    ]);
  });

  it.each(['blackout', 'quake'] as const)(
    'en un %s, fallar cuesta la mitad de reputación',
    (kind) => {
      const lossAt = (sabotage: boolean) => {
        const { day, shop, events } = setup({
          durationMs: 20_000,
          agenda: sabotage ? [{ kind, fromMs: 5_000, toMs: 15_000 }] : [],
        });
        day.advance(6_000);
        play(day, shop, false);
        const change = events('reputationChanged').at(-1)!;
        return change.from - change.to;
      };
      expect(lossAt(true)).toBe(lossAt(false) * REPUTATION.lenientFactor);
    },
  );
});

describe('día: el jefe', () => {
  const durationMs = 5_000;
  const untilBoss = (goal?: number) => {
    const t = setup({ durationMs, boss: true, ...(goal !== undefined && { goal }) });
    serveOne(t.day, t.shop);
    t.day.advance(durationMs);
    return t;
  };

  it('llega a la hora de cierre y el día le espera', () => {
    const { day, names } = untilBoss();
    expect(day.phase).toBe('boss');
    expect(names().filter((name) => name === 'bossArrived')).toHaveLength(1);
    const { elapsedMs } = day;
    day.advance(60_000);
    expect(day.elapsedMs).toBe(elapsedMs);
    expect(day.summary).toBeNull();
  });

  it('lo que paga cuenta para el objetivo, las estrellas y el bote, y acaba el día', () => {
    const { day, events } = untilBoss(firstSale.total + 50);
    day.finishBoss({ coins: 57, pieces: 5, total: 7 });
    expect(events('goalReached')).toHaveLength(1);
    expect(day.summary).toMatchObject({
      outcome: 'passed',
      earned: firstSale.total + 57,
      potEnd: firstSale.total + 57,
      boss: { coins: 57, pieces: 5, total: 7 },
    });
    expect(events('dayEnded')).toEqual([{ summary: day.summary, cancelledAttemptId: null }]);
  });

  it('solo se le puede cobrar una vez, y no antes de que llegue', () => {
    const early = setup({ boss: true });
    early.day.finishBoss({ coins: 80, pieces: 7, total: 7 });
    expect(early.day.earned).toBe(0);
    const { day } = untilBoss();
    day.finishBoss({ coins: 10, pieces: 1, total: 7 });
    day.finishBoss({ coins: 10, pieces: 1, total: 7 });
    expect(day.earned).toBe(firstSale.total + 10);
  });

  it('con la reputación a cero no viene nadie: Pansín ya ha cerrado', () => {
    const { day, names } = setup({ boss: true, reputation: 1 });
    advanceUntil(day, () => day.phase === 'ended');
    expect(names()).not.toContain('bossArrived');
    expect(day.summary).toMatchObject({ reason: 'reputation', boss: null });
  });
});

describe('día: el jefe corta el servicio', () => {
  const durationMs = 40_000;
  /** Dos o más en la tienda y el atendido con un paso en juego, a punto de cerrar. */
  const busy = (options: SetupOptions = {}) => {
    const t = setup({ durationMs, boss: true, ...options });
    fill(t.day, t.shop, 2);
    const attempt = t.shop.startStep()!;
    return { ...t, attempt };
  };
  const close = (day: Day) => day.advance(durationMs - day.elapsedMs);

  it('en el acto: la cola se va y el paso en juego se cancela', () => {
    const { day, shop, attempt, events } = busy();
    day.advance(durationMs - day.elapsedMs - 1);
    const waiting = shop.customers.map(({ id }) => id);
    close(day);
    expect(day.phase).toBe('boss');
    expect(shop.customers).toEqual([]);
    expect(shop.attempt).toBeNull();
    const [arrival] = events('bossArrived');
    expect(arrival!.fled.map(({ id }) => id)).toEqual(waiting);
    expect(arrival!.cancelledAttemptId).toBe(attempt.id);
  });

  it('los que huyen no cuentan como perdidos ni quitan reputación ni rompen la racha', () => {
    const { day, shop, events } = setup({ durationMs, boss: true, goal: 1 });
    serveOne(day, shop);
    serveOne(day, shop);
    fill(day, shop, 1);
    const { reputation, streak } = day;
    close(day);
    day.finishBoss({ coins: 0, pieces: 0, total: 7 });
    expect(day.summary).toMatchObject({ lostByPatience: 0, lostByRetries: 0 });
    expect(day.reputation).toBe(reputation);
    expect(events('customerLost')).toEqual([]);
    expect(events('streakChanged').at(-1)!.to).toBe(streak);
  });

  it('lo que está a medias no se cobra, aunque el resultado llegue después', () => {
    const { day, attempt } = busy();
    close(day);
    expect(day.resolveStep(attempt.id, true)).toBe(false);
    expect(day.earned).toBe(0);
    day.finishBoss({ coins: 10, pieces: 1, total: 7 });
    expect(day.summary).toMatchObject({ earned: 10, served: 0 });
  });

  it('con la tienda vacía no huye nadie ni hay nada que cancelar', () => {
    const { day, events } = setup({ durationMs: 1, boss: true });
    day.advance(16);
    expect(events('bossArrived')).toEqual([{ fled: [], cancelledAttemptId: null }]);
  });

  it.each(['blackout', 'quake', 'rush'] as const)('el suceso %s termina y lo avisa', (kind) => {
    const { day, events } = busy({ agenda: [{ kind, fromMs: 1_000, toMs: Infinity }] });
    close(day);
    expect(events('eventEnded')).toEqual([{ kind }]);
    expect(day.isActive(kind)).toBe(false);
  });

  it('si Pansín esperaba sus rollos, se queda sin castigo', () => {
    const { day, events } = busy({ agenda: [{ kind: 'paper', fromMs: 30_000, toMs: 50_000 }] });
    close(day);
    expect(events('eventEnded')).toEqual([{ kind: 'paper' }]);
    expect(events('paperEnded')).toEqual([]);
    expect(day.paperLeft).toBe(0);
    expect(day.reputation).toBe(REPUTATION.start);
  });

  it('si los enanos estaban dentro, se van sin pista y sin robar', () => {
    const { day, shop, events } = setup({
      durationMs,
      boss: true,
      pot: 500,
      agenda: [{ kind: 'dwarfs', fromMs: 2_000, toMs: 2_001 }],
    });
    fill(day, shop, 2);
    expect(shop.customers.map(({ type }) => type)).toContain('enanos');
    day.advance(durationMs - day.elapsedMs);
    day.finishBoss({ coins: 0, pieces: 0, total: 7 });
    expect(events('dwarfsLeft')).toEqual([]);
    expect(day.summary).toMatchObject({ stolen: 0, clue: false, potEnd: 500 });
  });

  it('un salto grande equivale a muchos fotogramas', () => {
    const big = setup({ durationMs, boss: true });
    const small = setup({ durationMs, boss: true });
    big.day.advance(10 * durationMs);
    for (let ms = 0; ms < 10 * durationMs; ms += STEP_MS) small.day.advance(STEP_MS);
    expect(big.day.phase).toBe('boss');
    expect(big.day.elapsedMs).toBe(durationMs);
    expect(big.names()).toEqual(small.names());
  });
});

describe('día: reputación a cero', () => {
  it('el día acaba fallido en el acto y cancela el paso en juego', () => {
    // El luchador de la cola se va mientras se juega el pedido de la abuela del mostrador.
    const { day, shop, events } = setup({
      clientTypes: ['abuela', 'luchador'],
      reputation: 1,
      goal: 1,
    });
    fill(day, shop, 2);
    const waiting = shop.customers.find((customer) => customer.type === 'abuela')!;
    shop.choose(waiting.id);
    const attempt = shop.startStep()!;
    advanceUntil(day, () => day.phase === 'ended');
    expect(events('dayEnded')).toEqual([{ summary: day.summary, cancelledAttemptId: attempt.id }]);
    expect(day.summary).toMatchObject({
      outcome: 'failed',
      reason: 'reputation',
      stars: 1,
      reputationEnd: 0,
    });
    expect(shop.attempt).toBeNull();
  });

  it('si el que se va es el del mostrador, también se avisa del paso cancelado', () => {
    const { day, shop, events } = setup({ reputation: 1 });
    fill(day, shop, 1);
    const attempt = shop.startStep()!;
    day.advance(2 * CLIENT_PATIENCE_MS.abuela);
    expect(events('dayEnded')).toMatchObject([{ cancelledAttemptId: attempt.id }]);
  });

  it('un paso fallado puede acabar el día y llega después de los avisos de la tienda', () => {
    const { day, shop, names, events } = setup({ reputation: 1, pot: 50 });
    fill(day, shop, 1);
    for (let i = 0; i <= SHOP.retriesPerOrder && day.phase !== 'ended'; i++) play(day, shop, false);
    expect(day.phase).toBe('ended');
    expect(day.pot).toBe(50);
    expect(names().at(-1)).toBe('dayEnded');
    expect(events('dayEnded')).toMatchObject([{ cancelledAttemptId: null }]);
  });

  it('dos pérdidas en el mismo instante: la que deja la reputación a cero cierra el día', () => {
    const { day, shop, events } = setup({ reputation: 1 });
    fill(day, shop, 2);
    day.advance(10 * CLIENT_PATIENCE_MS.abuela);
    expect(day.summary!.lostByPatience).toBe(1);
    expect(events('reputationChanged')).toHaveLength(1);
    expect(events('dayEnded')).toHaveLength(1);
  });

  it('tras acabar el día nada cambia y el final se avisa una sola vez', () => {
    const { day, shop, bus, events } = setup({ reputation: 1, pot: 50 });
    fill(day, shop, 1);
    advanceUntil(day, () => day.phase === 'ended');
    const summary = { ...day.summary! };
    const elapsed = day.elapsedMs;
    day.advance(DAY.durationMs);
    expect(day.resolveStep(1, true)).toBe(false);
    expect(shop.startStep()).toBeNull();
    bus.emit('customerServed', {
      customer: {
        id: 99,
        type: 'abuela',
        product: 'tarta',
        stepIndex: 0,
        retriesLeft: 0,
        patienceRatio: 1,
        mood: 'calm',
      },
      failures: 0,
      incidentsSolved: 0,
    });
    expect(day.summary).toEqual(summary);
    expect(day.elapsedMs).toBe(elapsed);
    expect(day.pot).toBe(50);
    expect(day.reputation).toBe(0);
    expect(events('dayEnded')).toHaveLength(1);
  });
});

describe('día: resumen', () => {
  it('cuadra con lo ocurrido', () => {
    const { day, shop } = setup({ pot: 20, durationMs: 40_000, products: ['barra'] });
    serveOne(day, shop);
    fill(day, shop, 1);
    play(day, shop, false);
    play(day, shop, true);
    play(day, shop, true);
    fill(day, shop, 1);
    for (let i = 0; i <= SHOP.retriesPerOrder; i++) play(day, shop, false);
    day.advance(10 * CLIENT_PATIENCE_MS.abuela);
    const summary = day.summary!;
    expect(summary).toMatchObject({
      potStart: 20,
      potEnd: 20 + summary.earned,
      goal: DAY.goal,
      reputationStart: REPUTATION.start,
      reputationEnd: day.reputation,
      served: 2,
      perfect: 1,
      lostByRetries: 1,
      failedSteps: 1 + SHOP.retriesPerOrder + 1,
      bestStreak: 1,
      elapsedMs: day.elapsedMs,
    });
    expect(summary.earned).toBeGreaterThanOrEqual(2 * Math.floor(MONEY.prices.barra / 2));
    expect(summary.tips).toBeGreaterThan(0);
    expect(summary.tips).toBeLessThan(summary.earned);
    expect(summary.lostByPatience).toBeGreaterThan(0);
  });

  it('no admite un bote o una reputación imposibles', () => {
    expect(() => setup({ pot: -1 })).toThrow(RangeError);
    expect(() => setup({ reputation: 0 })).toThrow(RangeError);
    expect(() => setup({ durationMs: 0 })).toThrow(RangeError);
  });
});

describe('día: Pansín se queda sin papel', () => {
  const agenda: DayEvent[] = [{ kind: 'paper', fromMs: 5_000, toMs: 15_000 }];

  it('con todos los rollos a tiempo no pasa nada, y no admite más', () => {
    const { day, events } = setup({ agenda });
    expect(day.throwPaper()).toBe(false);
    day.advance(6_000);
    expect(day.paperLeft).toBe(PAPER.rolls);
    expect(day.paperMs).toBe(9_000);
    for (let i = 0; i < PAPER.rolls; i++) expect(day.throwPaper()).toBe(true);
    expect(day.throwPaper()).toBe(false);
    day.advance(20_000);
    expect(events('paperEnded')).toEqual([{ delivered: true }]);
    expect(day.reputation).toBe(REPUTATION.start);
  });

  it('si no llegan, gasta el rollo de la reputación', () => {
    const { day, events } = setup({ agenda });
    day.advance(6_000);
    day.throwPaper();
    day.advance(10_000);
    expect(events('paperEnded')).toEqual([{ delivered: false }]);
    expect(day.paperLeft).toBe(0);
    expect(day.reputation).toBe(REPUTATION.start - PAPER.penalty);
  });

  it('si con eso se acaba, se cierra el día', () => {
    const { day, events } = setup({ agenda, reputation: PAPER.penalty });
    day.advance(20_000);
    expect(day.summary).toMatchObject({ reason: 'reputation', reputationEnd: 0 });
    expect(events('dayEnded')).toHaveLength(1);
  });
});

describe('día: los tres enanos cabezones', () => {
  const agenda: DayEvent[] = [{ kind: 'dwarfs', fromMs: 2_000, toMs: 2_001 }];
  const POT = 500;
  /** Avanza hasta que los enanos están en el mostrador. */
  const dwarfsAttended = (pot = POT) => {
    const t = setup({ agenda, pot });
    fill(t.day, t.shop, 2);
    expect(t.shop.customers.map(({ type }) => type)).toEqual(['abuela', 'enanos']);
    serveOne(t.day, t.shop);
    return t;
  };

  it('servidos sin un fallo, sueltan la pista', () => {
    const { day, shop, events } = dwarfsAttended();
    serveOne(day, shop);
    expect(events('dwarfsLeft')).toEqual([{ clue: true, stolen: 0 }]);
    expect(day.pot).toBe(POT + day.earned);
  });

  it('con un fallo, se llevan monedas del bote, pero no de lo ganado', () => {
    const { day, shop, events } = dwarfsAttended();
    const before = day.earned;
    play(day, shop, false);
    serveOne(day, shop);
    expect(events('dwarfsLeft')).toEqual([{ clue: false, stolen: DWARFS.steals }]);
    expect(day.earned).toBeGreaterThan(before);
    expect(day.pot).toBe(POT + day.earned - DWARFS.steals);
    advanceUntil(day, () => day.summary !== null);
    expect(day.summary).toMatchObject({
      stolen: DWARFS.steals,
      clue: false,
      potEnd: POT + day.earned - DWARFS.steals,
    });
  });

  it('pueden volver: la pista de una visita no la borra la otra, y lo robado se suma', () => {
    const twice = [2_000, 40_000].map((fromMs): DayEvent => ({
      kind: 'dwarfs',
      fromMs,
      toMs: fromMs + 1,
    }));
    const { day, events } = setup({ agenda: twice, pot: POT, durationMs: 90_000 });
    advanceUntil(day, () => events('dwarfsLeft').length === 2 || day.summary !== null);
    expect(events('dwarfsLeft')).toEqual([
      { clue: false, stolen: DWARFS.steals },
      { clue: false, stolen: DWARFS.steals },
    ]);
    expect(day.pot).toBe(POT + day.earned - 2 * DWARFS.steals);
  });

  it('si se hartan de esperar, también; y el bote nunca queda en negativo', () => {
    const { day, events } = setup({ agenda });
    advanceUntil(day, () => events('dwarfsLeft').length > 0);
    expect(events('dwarfsLeft')).toEqual([{ clue: false, stolen: 0 }]);
    expect(day.pot).toBe(0);
  });
});
