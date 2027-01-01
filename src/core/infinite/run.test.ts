import { describe, expect, it } from 'vitest';
import { INFINITE, SHOP } from '../../config';
import { createInfiniteRun, type InfiniteRun, type InfiniteRunOptions } from './run';

const make = (seed = 'prueba', start: InfiniteRunOptions['start'] = {}) =>
  createInfiniteRun({
    seed,
    start,
    clientTypes: ['abuela', 'rana', 'monja', 'vater'],
    products: ['cafe'],
  });

/** Coge la primera carta y empieza a servir. */
const started = (seed?: string, start?: InfiniteRunOptions['start']) => {
  const run = make(seed, start);
  run.takeCard(run.offer[0]!);
  return run;
};

/** Sirve al siguiente, acertando siempre. */
function serveOne(run: InfiniteRun): void {
  const { shop } = run;
  for (let i = 0; !shop!.customers[0]; i++) {
    if (i > 2_000) throw new Error('No viene nadie');
    run.advance(50);
  }
  const { id } = shop!.customers[0]!;
  while (run.shop === shop && shop!.customers[0]?.id === id) {
    run.resolveStep(shop!.startStep()!.id, true);
  }
}

function serveUntil(run: InfiniteRun, done: () => boolean): void {
  for (let i = 0; !done(); i++) {
    if (i > 100) throw new Error('No llega nunca');
    serveOne(run);
  }
}

const toBoss = (run: InfiniteRun) => {
  serveUntil(run, () => run.bossReady);
  run.startBoss();
};

describe('una partida del infinito', () => {
  it('empieza con una carta gratis y después abre la tienda', () => {
    const run = make();
    expect(run.phase).toBe('entryCard');
    expect(run.shop).toBeNull();
    const [card] = run.offer;
    expect(run.priceOf(card!)).toBe(0);
    expect(run.takeCard(card!)).toBe(true);
    expect(run.hand).toEqual([card]);
    expect(run.phase).toBe('service');
    expect(run.shop).not.toBeNull();
  });

  it('en la primera partida se abre sin carta, y se elige a media jornada sin perder la cola', () => {
    const run = make('prueba', { lateCard: true });
    expect(run).toMatchObject({ phase: 'service', hand: [], cardPending: true });
    while (run.shop!.customers.length < 2) run.advance(50);
    // El que ya ha preguntado si está abierto.
    expect(run.shop!.customers[0]!.type).toBe('hamster');
    const { shop } = run;
    const before = shop!.customers.map(({ id, patienceRatio }) => [id, patienceRatio]);
    run.dealCard();
    expect(run.phase).toBe('entryCard');
    // Mientras se elige no corre la paciencia ni llega nadie.
    run.advance(20_000);
    expect(shop!.customers.map(({ id, patienceRatio }) => [id, patienceRatio])).toEqual(before);
    const [card] = run.offer;
    expect(run.takeCard(card!)).toBe(true);
    expect(run).toMatchObject({ phase: 'service', hand: [card], cardPending: false });
    expect(run.shop).toBe(shop);
    // Solo hay una de regalo.
    run.dealCard();
    expect(run.phase).toBe('service');
  });

  it('quien huye antes de recibirla elige en la otra dimensión, como siempre', () => {
    const run = make('prueba', { lateCard: true, bocatas: INFINITE.bocatas });
    expect(run.fart()).toBe(true);
    expect(run).toMatchObject({ phase: 'entryCard', lap: 2, cardPending: false });
  });

  it('vencer al jefe da la Fuerza, que dura toda la partida', () => {
    const run = started();
    toBoss(run);
    expect(run.force).toMatchObject({ owned: false, ready: false });
    run.resolveBoss(true);
    expect(run.force).toMatchObject({ owned: true, count: 0 });
    run.skipCard();
    serveUntil(run, () => run.charged);
    run.fart();
    expect(run.lap).toBe(2);
    expect(run.force.owned).toBe(true);
  });

  it('perder con el jefe no la da', () => {
    const run = started();
    toBoss(run);
    run.resolveBoss(false);
    expect(run.force.owned).toBe(false);
  });

  it('cada cinco pedidos servidos, la Fuerza hace el siguiente, y ese no cuenta', () => {
    const run = started('prueba', { force: true });
    for (let i = 1; i <= INFINITE.force.every; i++) {
      expect(run.force.ready).toBe(false);
      serveOne(run);
      expect(run.force.count).toBe(i);
    }
    expect(run.force.ready).toBe(true);
    /** El primero al que puede servir ella. */
    const plain = () => {
      while (!run.shop!.customers[0]) run.advance(50);
      return run.shop!.customers[0]!;
    };
    while (plain().product === 'bocata' || plain().type === 'esbirro') serveOne(run);
    const customer = plain();
    expect(run.useForce(customer.id)).toBe(true);
    expect(run.forcedCustomer).toBe(customer.id);
    expect(run.force).toMatchObject({ count: 0, ready: false });
    serveOne(run);
    expect(run.force.count).toBe(0);
    expect(run.forcedCustomer).toBeNull();
    serveOne(run);
    expect(run.force.count).toBe(1);
  });

  it('un cliente harto ni suma ni pone la cuenta a cero', () => {
    const run = started('prueba', { force: true });
    serveOne(run);
    serveOne(run);
    while (run.clog === 0) run.advance(500);
    expect(run.force.count).toBe(2);
  });

  it('no vale con los soldados ni con los bocatas: se guarda para el siguiente', () => {
    const run = started('prueba', { force: true });
    let refused = 0;
    for (let i = 0; i < 40; i++) {
      while (!run.shop!.customers[0]) run.advance(50);
      const { id, type, product } = run.shop!.customers[0]!;
      if (run.force.ready) {
        const special = type === 'esbirro' || product === 'bocata';
        expect(run.useForce(id)).toBe(!special);
        if (special) refused++;
        expect(run.force.ready).toBe(special);
      }
      serveOne(run);
    }
    expect(refused).toBeGreaterThan(0);
  });

  it('sin el sello no hace nada', () => {
    const run = started();
    for (let i = 0; i < INFINITE.force.every + 2; i++) serveOne(run);
    expect(run.force).toMatchObject({ owned: false, count: 0, ready: false });
    while (!run.shop!.customers[0]) run.advance(50);
    expect(run.useForce(run.shop!.customers[0]!.id)).toBe(false);
  });

  it('servir da dinero', () => {
    const run = started();
    serveOne(run);
    expect(run.money).toBeGreaterThan(0);
    expect(run.earned).toBe(run.money);
  });

  it('los bocatas cargan el pedo, que se guarda hasta usarlo', () => {
    const run = started();
    expect(run.charged).toBe(false);
    expect(run.fart()).toBe(false);
    serveUntil(run, () => run.charged);
    serveOne(run);
    expect(run.bocatas).toBe(run.bocatasNeeded);
    expect(run.fart()).toBe(true);
    expect(run.lap).toBe(2);
    expect(run.bocatas).toBe(0);
    expect(run.fragments).toBe(0);
    expect(run.phase).toBe('entryCard');
  });

  it('cada bocata es más difícil que el anterior, y con el pedo cargado no sube más', () => {
    const levels = [0, 1, 2, 3].map((bocatas) => started('prueba', { bocatas }).bocataLevel);
    expect(levels).toEqual([1, 2, 3, 3]);
  });

  it('tres esbirros dan tres fragmentos, cada uno más difícil, y traen al miniboss', () => {
    const run = started();
    const levels: number[] = [];
    run.bus.on('customerAttended', ({ customer }) => {
      if (customer.type === 'esbirro') levels.push(run.minionLevel);
    });
    serveUntil(run, () => run.bossReady);
    expect(run.fragments).toBe(INFINITE.fragments);
    expect(levels).toEqual([1, 2, 3]);
    expect(run.phase).toBe('service');
    run.startBoss();
    expect(run.phase).toBe('boss');
    expect(run.shop).toBeNull();
  });

  it('con los tres, el jefe aún tarda unos clientes, y cada uno que se va lo acerca', () => {
    const waits = new Set<number>();
    for (let i = 0; i < 20; i++) {
      const run = started(`acecho-${i}`, { fragments: INFINITE.fragments, stalked: true });
      expect(run.bossReady).toBe(false);
      expect(run.dread).toBe(0);
      let served = 0;
      while (!run.bossReady) {
        const before = run.dread;
        serveOne(run);
        served++;
        expect(run.dread).toBeGreaterThan(before);
      }
      expect(run.dread).toBe(1);
      waits.add(served);
    }
    const { min, max } = INFINITE.bossWait;
    expect(Math.min(...waits)).toBe(min);
    expect(Math.max(...waits)).toBe(max);
  });

  it('un cliente harto también lo acerca: no sirve de nada dejarlos pasar', () => {
    const run = started('prueba', { fragments: INFINITE.fragments, stalked: true });
    while (run.clog === 0) run.advance(500);
    expect(run.dread).toBeGreaterThan(0);
  });

  it('gastar un desatascador lo aleja, y al recuperarlo vuelve a tardar', () => {
    const run = started('prueba', { fragments: INFINITE.fragments, stalked: true });
    serveOne(run);
    expect(run.breakFragment()).toBe(true);
    expect(run.dread).toBe(0);
    serveUntil(run, () => run.fragments === INFINITE.fragments);
    expect(run.dread).toBe(0);
    expect(run.bossReady).toBe(false);
  });

  it('con la cola llena tampoco llega un cuarto esbirro', () => {
    const run = started();
    while (!run.bossReady) {
      const shop = run.shop!;
      for (let i = 0; i < 400 && shop.customers.length < SHOP.queueSize; i++) run.advance(50);
      // El siguiente ya espera fuera: entra en el mismo instante en que se sirve al esbirro.
      if (shop.customers[0]?.type === 'esbirro') run.advance(15_000);
      serveOne(run);
      const minions = run.shop!.customers.filter(({ type }) => type === 'esbirro').length;
      expect(run.fragments + minions).toBeLessThanOrEqual(INFINITE.fragments);
    }
  });

  it('perder contra el miniboss mete uno en el váter, pero se puede repetir', () => {
    const run = started();
    toBoss(run);
    const before = run.clog;
    run.resolveBoss(false);
    expect(run.clog).toBe(before + 1);
    expect(run.phase).toBe('boss');
  });

  it('vencerlo da dinero y abre la compra; después viene la prórroga, sin más esbirros', () => {
    const run = started();
    toBoss(run);
    const before = run.money;
    run.resolveBoss(true);
    expect(run.money).toBeGreaterThan(before);
    expect(run.phase).toBe('prizeCard');
    const [card] = run.offer;
    const { money, earned } = run;
    expect(run.priceOf(card!)).toBeGreaterThan(0);
    expect(run.takeCard(card!)).toBe(true);
    expect(run.money).toBe(money - INFINITE.cardPrice);
    expect(run.earned).toBe(earned);
    expect(run.phase).toBe('service');
    expect(run.overtime).toBe(true);
    for (let i = 0; i < 12; i++) {
      serveOne(run);
      expect(run.shop!.customers.some(({ type }) => type === 'esbirro')).toBe(false);
    }
    expect(run.bossReady).toBe(false);
  });

  it('la compra se puede rechazar', () => {
    const run = started();
    toBoss(run);
    run.resolveBoss(true);
    const { money } = run;
    run.skipCard();
    expect(run.money).toBe(money);
    expect(run.phase).toBe('service');
  });

  it('con los huecos llenos hay que decir cuál se deja', () => {
    const run = started();
    let guard = 0;
    while (run.hand.length < INFINITE.slots) {
      if (guard++ > 20) throw new Error('No se llena nunca');
      serveUntil(run, () => run.charged);
      run.fart();
      if (run.phase === 'entryCard') run.takeCard(run.offer[0]!);
      if (run.hand.length < INFINITE.slots) {
        toBoss(run);
        run.resolveBoss(true);
        if (!run.takeCard(run.offer[0]!)) run.skipCard();
      }
    }
    serveUntil(run, () => run.charged);
    run.fart();
    if (run.phase !== 'entryCard') return;
    const [card] = run.offer;
    const old = run.hand[0]!;
    expect(run.takeCard(card!)).toBe(false);
    expect(run.takeCard(card!, old)).toBe(true);
    expect(run.hand).toHaveLength(INFINITE.slots);
    expect(run.hand).not.toContain(old);
  });

  it('la dimensión aprieta con el tiempo y se relaja al saltar', () => {
    const run = started();
    serveUntil(run, () => run.charged);
    const speed = run.speed;
    run.advance(INFINITE.pressure.everyMs * 2);
    expect(run.pressure).toBeGreaterThanOrEqual(2);
    expect(run.speed).toBeGreaterThan(speed);
    if (run.phase === 'over') return;
    run.fart();
    expect(run.pressure).toBe(0);
  });

  it('colar a alguien no le devuelve la paciencia', () => {
    const run = started();
    for (let n = 0; run.shop!.customers.length < 2; n++) {
      if (n > 2_000) throw new Error('No vienen dos');
      run.advance(50);
    }
    run.advance(10_000);
    const { id, patienceRatio } = run.shop!.customers[1]!;
    expect(run.shop!.choose(id)).toBe(true);
    const after = run.shop!.customers.find((customer) => customer.id === id)!;
    expect(after.patienceRatio).toBe(patienceRatio);
  });

  it('cada cliente que se harta cae al váter; con el quinto se acaba, y ya no pasa nada más', () => {
    const run = make();
    // Sin cartas: con el buche, las cuentas serían otras.
    run.skipCard();
    let lost = 0;
    run.bus.on('customerLost', () => {
      lost++;
      expect(run.clog).toBe(lost);
    });
    for (let i = 0; run.phase !== 'over'; i++) {
      if (i > 10_000) throw new Error('No se acaba nunca');
      run.advance(500);
    }
    expect(run.clog).toBe(INFINITE.clog.max);
    expect(lost).toBe(INFINITE.clog.max);
    expect(run.shop).toBeNull();
    expect(run.fart()).toBe(false);
    expect(run.breakFragment()).toBe(false);
  });

  it('fallar un microjuego no llena el váter', () => {
    const run = started();
    while (!run.shop!.customers[0]) run.advance(50);
    run.resolveStep(run.shop!.startStep()!.id, false);
    expect(run.clog).toBe(0);
  });

  it('romper un fragmento tira de la cadena y calma a toda la cola, pero falta para el miniboss', () => {
    const run = started('prueba', { fragments: 2, clog: 3 });
    while (run.shop!.customers.length < 2) run.advance(50);
    run.advance(8_000);
    expect(run.breakFragment()).toBe(true);
    expect(run.clog).toBe(0);
    expect(run.fragments).toBe(1);
    for (const { patienceRatio } of run.shop!.customers) expect(patienceRatio).toBe(1);
  });

  it('no se puede romper sin ninguno, ni con el miniboss ya delante o vencido', () => {
    expect(started('prueba', { clog: 2 }).breakFragment()).toBe(false);
    const run = started('prueba', { fragments: INFINITE.fragments, clog: 2 });
    run.startBoss();
    expect(run.breakFragment()).toBe(false);
    run.resolveBoss(true);
    run.skipCard();
    expect(run.breakFragment()).toBe(false);
    expect(run.clog).toBe(2);
  });

  it('con los tres también se puede gastar uno si aún no ha llegado el miniboss, que espera a que se recupere', () => {
    const run = started('prueba', { fragments: INFINITE.fragments, clog: 3 });
    expect(run.bossReady).toBe(true);
    expect(run.breakFragment()).toBe(true);
    expect(run.clog).toBe(0);
    expect(run.bossReady).toBe(false);
    serveUntil(run, () => run.bossReady);
    expect(run.fragments).toBe(INFINITE.fragments);
  });

  it('huir con el pedo deja siempre uno dentro del váter', () => {
    for (const clog of [0, 4]) {
      const run = started('prueba', { bocatas: INFINITE.bocatas, clog });
      expect(run.fart()).toBe(true);
      expect(run.clog).toBe(INFINITE.clog.afterFart);
    }
  });

  it('para probar, se puede empezar con cartas y en una dimensión avanzada', () => {
    const run = make('prueba', { hand: ['mano', 'ojo'], lap: 4 });
    expect(run.hand).toEqual(['mano', 'ojo']);
    expect(run.lap).toBe(4);
    expect(run.speed).toBeGreaterThan(make().speed);
    expect(run.offer).not.toContain('mano');
  });
});
