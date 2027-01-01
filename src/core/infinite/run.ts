/**
 * Una partida del modo infinito, de dimensión en dimensión: carta gratis → servicio con tres esbirros → miniboss →
 * carta comprada → prórroga → pedo. Se pierde cuando el váter se llena de clientes hartos. No sabe de pantallas: se le dice qué ha pasado y cambia de fase.
 */
import { INFINITE, REPUTATION, TEMPO } from '../../config';
import type { ClientTypeId } from '../clients';
import { sale } from '../economy';
import { createEventBus, type EventBus } from '../events';
import type { ProductId } from '../recipes';
import { createRng, randomInt } from '../rng';
import { createShop, type Shop, type ShopEvents } from '../shop';
import { createDimensionArrivals } from './arrivals';
import { createCardRules, type CardEvents, type CardRules } from './cardRules';
import { CARDS, drawCards, type CardId, type CardKind } from './cards';

export type { CardPlay } from './cardRules';

export type RunPhase = 'entryCard' | 'service' | 'boss' | 'prizeCard' | 'over';
export type MinionLevel = 1 | 2 | 3;

/** Aquí no hay reputación: se cobra siempre el precio base, que es el de media barra. */
const PLAIN_PRICE = REPUTATION.max / 2;
/** El tiempo se recorre a pasos cortos: así las cartas actúan igual a cualquier velocidad de pantalla. */
const TICK_MS = 20;

export interface InfiniteRunOptions {
  seed: string;
  clientTypes: readonly ClientTypeId[];
  /** Lo que piden los clientes normales. */
  products: readonly ProductId[];
  /** Para probar: con qué se empieza ya hecho. */
  start?: {
    fragments?: number;
    /** Con los tres fragmentos, el jefe aún tarda; si no, entra ya. */
    stalked?: boolean;
    bocatas?: number;
    money?: number;
    clog?: number;
    hand?: readonly CardId[];
    lap?: number;
    /** Ya se tiene la Fuerza. */
    force?: boolean;
    /** Los pedidos que lleva ya para usarla. */
    forceCount?: number;
    /** La primera partida: se abre sin carta, y se da a media jornada con `dealCard`. */
    lateCard?: boolean;
  };
}

export interface InfiniteRun {
  readonly phase: RunPhase;
  /** Cuántas dimensiones van, contando esta. */
  readonly lap: number;
  /** Lo que se puede gastar. */
  readonly money: number;
  /** Todo lo ganado, aunque se haya gastado: es lo que cuenta para el récord. */
  readonly earned: number;
  readonly served: number;
  readonly bossesBeaten: number;
  /** Clientes hartos que hay en el váter; con `INFINITE.clog.max` se acaba. */
  readonly clog: number;
  readonly bocatas: number;
  readonly bocatasNeeded: number;
  /** El bocata que toca, del 1 al 3: cada uno es más difícil. Con el pedo ya cargado, sigue en el último. */
  readonly bocataLevel: MinionLevel;
  /** El pedo está listo. */
  readonly charged: boolean;
  readonly fragments: number;
  /** El nivel del próximo esbirro. */
  readonly minionLevel: MinionLevel;
  /** Ya están los tres fragmentos y se le ha acabado la paciencia: el miniboss puede entrar. */
  readonly bossReady: boolean;
  /** Ya están los tres fragmentos: el miniboss acecha. */
  readonly stalked: boolean;
  /** Lo cerca que está el miniboss, de 0 a 1: sube con cada cliente que se va, servido o no. */
  readonly dread: number;
  /** Tras vencer al miniboss. */
  readonly overtime: boolean;
  /** Cuánto aprieta la dimensión: sube con el tiempo que se pasa en ella. */
  readonly pressure: number;
  /** Velocidad de los microjuegos. */
  readonly speed: number;
  /** Parte de los microjuegos que sale en el nivel 2, de 0 a 1. */
  readonly hardShare: number;
  readonly hand: readonly CardId[];
  readonly offer: readonly CardId[];
  /** La tienda abierta y su bus, que es nuevo cada vez que abre; `null` si está cerrada. */
  readonly shop: Shop | null;
  readonly bus: EventBus<ShopEvents>;
  /** Las cartas que van actuando. Este bus dura toda la partida. */
  readonly plays: EventBus<CardEvents>;
  priceOf(card: CardId): number;
  /** Con los huecos llenos hay que decir cuál se deja. `false` si no se puede. */
  takeCard(card: CardId, discard?: CardId): boolean;
  skipCard(): void;
  /** Queda por dar la carta de la primera partida. */
  readonly cardPending: boolean;
  /** La da: la tienda sigue abierta, pero no corre el tiempo hasta que se elige. */
  dealCard(): void;
  advance(dtMs: number): void;
  resolveStep(attemptId: number, success: boolean): boolean;
  /** Se puede romper un fragmento: hay alguno, y el miniboss aún no ha llegado. */
  readonly canBreak: boolean;
  /** Lo gasta: tira de la cadena y calma a toda la cola, pero vuelve a faltar para el miniboss. */
  breakFragment(): boolean;
  /** La Fuerza, el sello del jefe espacial: los pedidos que lleva, y si ya toca. Una vez ganada, es para siempre. */
  readonly force: { readonly owned: boolean; readonly count: number; readonly ready: boolean };
  /** Ese pedido lo puede hacer la Fuerza: ya toca, y no es de los que hay que hacer a mano. */
  canForce(customerId: number): boolean;
  /** Se lo deja a ella. */
  useForce(customerId: number): boolean;
  /** De quién es el pedido que está haciendo, o `null`. */
  readonly forcedCustomer: number | null;
  /** Entra el miniboss: la tienda se vacía sin que nadie cuente como perdido. */
  startBoss(): void;
  resolveBoss(success: boolean): void;
  /** El pedo dimensional: a la siguiente, estés como estés. */
  fart(): boolean;
}

export function createInfiniteRun({
  seed,
  clientTypes,
  products,
  start = {},
}: InfiniteRunOptions): InfiniteRun {
  let phase: RunPhase = 'entryCard';
  let earned = 0;
  let served = 0;
  let bossesBeaten = 0;
  let { bocatas = 0, fragments = 0, money = 0, clog = 0, lap = 1 } = start;
  let overtime = false;
  let elapsedMs = 0;
  let hand: CardId[] = [...(start.hand ?? [])];
  let offer = drawCards(createRng(`${seed}/cartas-${lap}`), 'simple', hand);
  let shop: Shop | null = null;
  let forceOwned = start.force ?? false;
  let forceCount = start.forceCount ?? 0;
  let forced: number | null = null;
  const forceReady = () => forceOwned && forceCount >= INFINITE.force.every;
  let cardPending = start.lateCard ?? false;
  let bus = createEventBus<ShopEvents>();
  const plays = createEventBus<CardEvents>();
  let rules: CardRules | null = null;
  let openings = 0;
  /** Clientes normales servidos desde el último esbirro. */
  let sinceMinion = 0;
  /** Hay uno en la cola, o ya se ha ido pero la tienda aún no lo ha contado. */
  let minionOut = false;
  /** Los clientes que tarda en venir el jefe con los tres fragmentos, y los que quedan. */
  let stalk = { total: 0, left: 0 };
  let stalks = 0;

  const pressure = () => Math.floor(elapsedMs / INFINITE.pressure.everyMs);
  /** Lo que queda de algo que baja un poco con cada nivel de presión y con cada dimensión. */
  const shrink = ({ perLevel, perLap, min }: { perLevel: number; perLap: number; min: number }) =>
    Math.max(min, perLevel ** pressure() * perLap ** (lap - 1));

  const startStalk = () => {
    const { min, max } = INFINITE.bossWait;
    const total = randomInt(createRng(`${seed}/acecho-${++stalks}`), min, max);
    stalk = { total, left: total };
  };
  if (start.stalked) startStalk();
  /** Se ha ido un cliente normal, contento o no. */
  const closer = () => {
    if (fragments >= INFINITE.fragments) stalk.left = Math.max(0, stalk.left - 1);
  };

  const earn = (amount: number) => {
    const total = Math.round(amount * (overtime ? INFINITE.overtimePay : 1));
    money += total;
    earned += total;
  };

  const closeShop = () => {
    shop?.stop();
    shop = null;
    rules = null;
  };

  const fillToilet = (count: number) => {
    clog = Math.min(INFINITE.clog.max, clog + count);
    if (clog < INFINITE.clog.max) return;
    closeShop();
    phase = 'over';
  };

  const openShop = () => {
    phase = 'service';
    minionOut = false;
    forced = null;
    bus = createEventBus<ShopEvents>();
    const id = `${seed}/tienda-${++openings}`;
    const opened = createShop({
      bus,
      rng: createRng(id),
      canChooseCustomer: true,
      patienceFactor: () => shrink(INFINITE.patience),
      forgives: (customerId) => rules?.forgives(customerId) ?? false,
      arrivals: createDimensionArrivals({
        rng: createRng(`${id}/llegadas`),
        clientTypes,
        products,
        wantsMinion: () =>
          !overtime &&
          !minionOut &&
          fragments < INFINITE.fragments &&
          sinceMinion >= INFINITE.customersPerMinion,
        first: start.lateCard && openings === 1 ? 'hamster' : undefined,
        minionSent: () => void (minionOut = true),
        pace: () => shrink(INFINITE.arrivals),
      }),
    });
    shop = opened;
    const played = createCardRules({
      shop: opened,
      has: (card) => hand.includes(card),
      plays,
      money: () => money,
      clog: () => clog,
      earn,
      unclog(price) {
        money -= price;
        clog--;
      },
    });
    rules = played;
    // Al cambiar de dimensión, lo que aún diga la tienda anterior ya no cuenta.
    const whileOpen =
      <T>(react: (data: T) => void) =>
      (data: T) => {
        if (shop === opened) react(data);
      };

    bus.on(
      'customerServed',
      whileOpen(({ customer, failures }) => {
        const { total } = sale({
          product: customer.product,
          reputation: PLAIN_PRICE,
          patienceRatio: Math.min(1, customer.patienceRatio),
          failures,
          incidentsSolved: 0,
        });
        served++;
        // El que hace ella no cuenta para el siguiente.
        if (customer.id === forced) forced = null;
        else if (forceOwned) forceCount = Math.min(INFINITE.force.every, forceCount + 1);
        earn(total * played.served(customer));
        if (customer.product === 'bocata') bocatas = Math.min(INFINITE.bocatas, bocatas + 1);
        if (customer.type === 'esbirro') {
          fragments++;
          sinceMinion = 0;
          minionOut = false;
          if (fragments === INFINITE.fragments) startStalk();
        } else {
          sinceMinion++;
          closer();
        }
      }),
    );
    bus.on(
      'customerFed',
      whileOpen(({ customer }) => {
        // Come lo que le echen: ni propinas ni pedido, solo parte del precio.
        const { price } = sale({
          product: customer.product,
          reputation: PLAIN_PRICE,
          patienceRatio: 0,
          failures: 1,
          incidentsSolved: 0,
        });
        served++;
        sinceMinion++;
        closer();
        earn(price * INFINITE.cards.llevar.pay * played.served(customer));
      }),
    );
    bus.on(
      'customerArrived',
      whileOpen(({ customer }) => played.arrived(customer)),
    );
    bus.on(
      'stepFailed',
      whileOpen(({ customer }) => played.failed(customer.id)),
    );
    bus.on(
      'customerLost',
      whileOpen(({ customer }) => {
        if (customer.id === forced) forced = null;
        // El fragmento no se pierde: ese esbirro vuelve un cliente más tarde.
        if (customer.type === 'esbirro') {
          sinceMinion = INFINITE.customersPerMinion - 1;
          minionOut = false;
        } else closer();
        fillToilet(1);
        // Con el quinto ya se ha cerrado: no salpica a nadie.
        if (shop === opened) played.fellInToilet();
      }),
    );
  };

  /** Si no quedan cartas que ofrecer, se sigue sin parar. */
  const offerCards = (kind: CardKind) => {
    offer = drawCards(createRng(`${seed}/cartas-${lap}-${kind}`), kind, hand);
    phase = kind === 'simple' ? 'entryCard' : 'prizeCard';
    if (offer.length === 0) openShop();
  };

  /** Ya se ha elegido: si la tienda estaba abierta, se sigue donde se dejó. */
  const serve = () => {
    if (shop) phase = 'service';
    else openShop();
  };
  if (cardPending) openShop();

  const priceOf = (card: CardId) => (CARDS[card].kind === 'strong' ? INFINITE.cardPrice : 0);
  const choosing = () => phase === 'entryCard' || phase === 'prizeCard';
  const canBreak = () => phase === 'service' && !overtime && fragments > 0;
  const isStalked = () => phase === 'service' && !overtime && fragments >= INFINITE.fragments;
  const canForce = (customerId: number): boolean => {
    const customer = shop?.customers.find(({ id }) => id === customerId);
    if (!customer || phase !== 'service' || !forceReady()) return false;
    // Ni los soldados, que son una pelea, ni los bocatas, que se los come Pansin.
    return customer.type !== 'esbirro' && customer.product !== 'bocata';
  };
  const isBossReady = () => isStalked() && stalk.left === 0;

  return {
    get phase() {
      return phase;
    },
    get lap() {
      return lap;
    },
    get money() {
      return money;
    },
    get earned() {
      return earned;
    },
    get served() {
      return served;
    },
    get bossesBeaten() {
      return bossesBeaten;
    },
    get clog() {
      return clog;
    },
    get bocatas() {
      return bocatas;
    },
    get bocataLevel() {
      return Math.min(3, bocatas + 1) as MinionLevel;
    },
    get bocatasNeeded() {
      return INFINITE.bocatas;
    },
    get charged() {
      return bocatas >= INFINITE.bocatas;
    },
    get fragments() {
      return fragments;
    },
    get minionLevel() {
      return Math.min(3, fragments + 1) as MinionLevel;
    },
    get bossReady() {
      return isBossReady();
    },
    get stalked() {
      return isStalked();
    },
    get dread() {
      if (!isStalked()) return 0;
      return stalk.total === 0 ? 1 : 1 - stalk.left / stalk.total;
    },
    get overtime() {
      return overtime;
    },
    get pressure() {
      return pressure();
    },
    get speed() {
      const { perLevel, perLap } = INFINITE.speed;
      const raw = 1 + perLevel * pressure() + perLap * (lap - 1);
      return Math.min(TEMPO.maxSpeed, raw);
    },
    get hardShare() {
      return Math.min(1, INFINITE.hardShare.perLap * (lap - 1) + INFINITE.hardShare.start);
    },
    get hand() {
      return hand;
    },
    get offer() {
      return offer;
    },
    get shop() {
      return shop;
    },
    get bus() {
      return bus;
    },
    plays,
    priceOf,
    takeCard(card, discard) {
      if (!choosing() || !offer.includes(card) || priceOf(card) > money) return false;
      if (hand.length >= INFINITE.slots) {
        if (discard === undefined || !hand.includes(discard)) return false;
        hand = hand.filter((id) => id !== discard);
      }
      money -= priceOf(card);
      hand = [...hand, card];
      serve();
      return true;
    },
    skipCard() {
      if (choosing()) serve();
    },
    get cardPending() {
      return cardPending;
    },
    dealCard() {
      if (!cardPending || phase !== 'service') return;
      cardPending = false;
      phase = 'entryCard';
    },
    advance(dtMs) {
      if (!shop || choosing() || !Number.isFinite(dtMs) || dtMs <= 0) return;
      const opened = shop;
      for (let left = dtMs; left > 0 && shop === opened && rules;) {
        const frozen = rules.frozenMs;
        const ms = Math.min(left, TICK_MS, rules.nextMs, frozen || Infinity);
        elapsedMs += ms;
        if (!frozen) opened.advance(ms);
        // Al avanzar puede haberse cerrado.
        if (shop === opened) rules.advance(ms);
        left -= ms;
      }
    },
    resolveStep: (attemptId, success) => shop?.resolveStep(attemptId, success) ?? false,
    get canBreak() {
      return canBreak();
    },
    breakFragment() {
      if (!shop || !canBreak()) return false;
      fragments--;
      sinceMinion = 0;
      clog = Math.max(0, clog - INFINITE.clog.flush);
      for (const { id } of shop.customers) shop.calm(id, 1);
      return true;
    },
    get force() {
      return { owned: forceOwned, count: forceCount, ready: forceReady() };
    },
    get forcedCustomer() {
      return forced;
    },
    canForce,
    useForce(customerId) {
      if (!canForce(customerId)) return false;
      forced = customerId;
      forceCount = 0;
      return true;
    },
    startBoss() {
      if (!isBossReady()) return;
      closeShop();
      phase = 'boss';
    },
    resolveBoss(success) {
      if (phase !== 'boss') return;
      if (!success) {
        fillToilet(INFINITE.clog.boss);
        return;
      }
      bossesBeaten++;
      forceOwned = true;
      earn(INFINITE.bossReward);
      overtime = true;
      offerCards('strong');
    },
    fart() {
      if (bocatas < INFINITE.bocatas || (phase !== 'service' && phase !== 'boss')) return false;
      closeShop();
      cardPending = false;
      lap++;
      bocatas = 0;
      fragments = 0;
      overtime = false;
      elapsedMs = 0;
      sinceMinion = 0;
      clog = INFINITE.clog.afterFart;
      offerCards('simple');
      return true;
    },
  };
}
