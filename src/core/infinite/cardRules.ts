/**
 * Qué hace cada carta y cuándo. Escucha lo que pasa en la tienda y reacciona; lo que tarda en verse (una palmada, un
 * bocado) tarda también aquí, para que el efecto llegue con el dibujo. Dura lo que la tienda abierta.
 */
import { INFINITE } from '../../config';
import type { EventBus } from '../events';
import type { Customer, Shop } from '../shop';
import type { CardId } from './cards';

/** Una carta que acaba de actuar, para que la pantalla lo enseñe. */
export interface CardPlay {
  readonly card: CardId;
  /** A quién le pasa. */
  readonly customerId?: number;
  /** Quien se come el desastre. */
  readonly targetId?: number;
}
export type CardEvents = { played: CardPlay };

export interface CardRulesOptions {
  shop: Shop;
  has(card: CardId): boolean;
  plays: EventBus<CardEvents>;
  /** Lo que se puede gastar, y lo que hay en el váter. */
  money(): number;
  clog(): number;
  earn(amount: number): void;
  /** Paga al fontanero y saca uno. */
  unclog(price: number): void;
}

export interface CardRules {
  /** Lo que queda de cola parada: ese tiempo no pasa para la tienda. */
  readonly frozenMs: number;
  /** Lo que falta para lo próximo que hay pendiente. */
  readonly nextMs: number;
  advance(dtMs: number): void;
  arrived(customer: Customer): void;
  /** Se ha ido servido; devuelve por cuánto se multiplica lo que paga. */
  served(customer: Customer): number;
  /** Un fallo del atendido. Se pregunta antes de contarlo: `true` si se le perdona. */
  forgives(customerId: number): boolean;
  failed(customerId: number): void;
  fellInToilet(): void;
}

const mostDesperate = (customers: readonly Customer[]) =>
  customers.reduce<Customer | undefined>(
    (worst, one) => (worst && worst.patienceRatio <= one.patienceRatio ? worst : one),
    undefined,
  );

export function createCardRules({
  shop,
  has,
  plays,
  money,
  clog,
  earn,
  unclog,
}: CardRulesOptions): CardRules {
  const rules = INFINITE.cards;
  let pending: { ms: number; run: () => void }[] = [];
  let frozenMs = 0;
  /** Lo que falta para que el fontanero pueda volver a meter la mano. */
  let plumberMs = 0;
  let mouthFull = false;
  /** A quién se le ha pasado ya cada cosa: solo una vez por cliente. */
  const swallowed = new Set<number>();
  const forgiven = new Set<number>();
  const botched = new Set<number>();

  const play = (event: CardPlay) => plays.emit('played', event);
  const after = (ms: number, run: () => void) => pending.push({ ms, run });

  const swallow = () => {
    if (!has('buche') || mouthFull) return;
    const target = shop.customers.find(
      ({ id, mood, held }, i) => i > 0 && mood === 'angry' && !held && !swallowed.has(id),
    );
    if (!target || !shop.hold(target.id, true)) return;
    mouthFull = true;
    swallowed.add(target.id);
    play({ card: 'buche', customerId: target.id });
    after(rules.buche.ms, () => {
      mouthFull = false;
      shop.hold(target.id, false);
    });
  };

  const callPlumber = () => {
    const { price, everyMs } = rules.fontanero;
    if (!has('fontanero') || plumberMs > 0 || clog() === 0 || money() < price) return;
    plumberMs = everyMs;
    unclog(price);
    play({ card: 'fontanero' });
  };

  return {
    get frozenMs() {
      return frozenMs;
    },
    get nextMs() {
      return Math.min(Infinity, ...pending.map(({ ms }) => ms));
    },
    advance(dtMs) {
      frozenMs = Math.max(0, frozenMs - dtMs);
      plumberMs = Math.max(0, plumberMs - dtMs);
      for (const one of pending) one.ms -= dtMs;
      const due = pending.filter(({ ms }) => ms <= 0);
      pending = pending.filter(({ ms }) => ms > 0);
      for (const { run } of due) run();
      swallow();
      callPlumber();
    },
    arrived({ id }) {
      if (!has('ojo')) return;
      play({ card: 'ojo', customerId: id });
      after(rules.ojo.afterMs, () => earn(rules.ojo.tip));
    },
    served({ id, mood }) {
      const golden = has('estornudo') && mood === 'angry';
      if (golden) play({ card: 'estornudo', customerId: id });
      const target = mostDesperate(shop.customers.filter(({ held }) => !held));
      if (has('mano') && target) {
        play({ card: 'mano', customerId: target.id });
        after(rules.mano.hitMs, () => shop.calm(target.id, rules.mano.calm));
      }
      return golden ? rules.estornudo.pay : 1;
    },
    forgives(customerId) {
      if (!has('calcetin') || forgiven.has(customerId)) return false;
      forgiven.add(customerId);
      play({ card: 'calcetin', customerId });
      return true;
    },
    failed(customerId) {
      if (has('arte')) {
        play({ card: 'arte', customerId });
        after(rules.arte.afterMs, () => earn(rules.arte.pay));
      }
      if (botched.has(customerId)) return;
      botched.add(customerId);
      if (!has('llevar')) return;
      // Ni los esbirros ni los bocatas: se perdería el fragmento o la carga del pedo.
      const target = mostDesperate(
        shop.customers.filter(
          ({ id, type, product, held }) =>
            id !== customerId && !held && type !== 'esbirro' && product !== 'bocata',
        ),
      );
      if (!target || !shop.hold(target.id, true)) return;
      play({ card: 'llevar', customerId, targetId: target.id });
      after(rules.llevar.afterMs, () => shop.feed(target.id));
    },
    fellInToilet() {
      // Antes de pescar hay que esperar a que caiga.
      plumberMs = Math.max(plumberMs, rules.fontanero.everyMs);
      if (!has('salpicadura')) return;
      frozenMs = rules.salpicadura.ms;
      play({ card: 'salpicadura' });
    },
  };
}
