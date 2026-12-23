/**
 * La jornada (GDD §4 y §7): lleva la hora, cobra, mueve la reputación, cierra y puntúa. La tienda
 * sigue siendo el mostrador; el día la hace avanzar y escucha sus avisos por el bus.
 */
import { DAY, RUSH } from '../config';
import { CLIENT_TYPE_IDS, CLIENT_TYPES } from './clients';
import { sale, type Sale } from './economy';
import type { EventBus } from './events';
import { createReputation, type ReputationChange } from './reputation';
import type { Shop, ShopEvents } from './shop';
import { createStreak } from './streak';

/** `closing`: puertas cerradas, se termina la cola. `boss`: tienda vacía, a la espera del jefe. */
export type DayPhase = 'open' | 'closing' | 'boss' | 'ended';

/** Cómo ha ido con el jefe: lo que paga y cuánto quedó de su objeto. */
export interface BossPayment {
  readonly coins: number;
  readonly pieces: number;
  readonly total: number;
}

export interface DaySummary {
  readonly outcome: 'passed' | 'failed';
  readonly reason: 'goal' | 'goalMissed' | 'reputation';
  readonly stars: 1 | 2 | 3;
  readonly goal: number;
  /** Monedas del día, propinas incluidas. */
  readonly earned: number;
  readonly tips: number;
  readonly potStart: number;
  readonly potEnd: number;
  readonly reputationStart: number;
  /** Sin arrastre: el día siguiente abre con `nextDayReputation(reputationEnd)`. */
  readonly reputationEnd: number;
  readonly served: number;
  /** Servidos sin ningún fallo. */
  readonly perfect: number;
  readonly lostByPatience: number;
  readonly lostByRetries: number;
  readonly failedSteps: number;
  readonly bestStreak: number;
  /** La racha tras el objetivo: la más larga y las monedas que ha dado. */
  readonly streakBest: number;
  readonly streakEarned: number;
  /** `null` si no ha venido. */
  readonly boss: BossPayment | null;
  /** Sin contar al jefe. */
  readonly elapsedMs: number;
}

export interface DayEvents {
  /** `total` incluye lo de la racha. */
  moneyEarned: Sale & { customerId: number; streakBonus: number; pot: number };
  reputationChanged: ReputationChange;
  goalReached: { goal: number };
  /** Solo tras el objetivo. Si `to` es 0, se ha roto. */
  streakChanged: { from: number; to: number };
  /** Empieza la hora punta; dura hasta que acaba el día. */
  rushStarted: undefined;
  blackoutStarted: undefined;
  blackoutEnded: undefined;
  doorsClosed: undefined;
  /** La tienda se ha vaciado y el día espera a `finishBoss`. */
  bossArrived: undefined;
  /** Llega después de todos los avisos de la tienda de esa misma operación. */
  dayEnded: {
    summary: DaySummary;
    /** El paso que estaba en juego y ya no vale: hay que cerrar su microjuego. */
    cancelledAttemptId: number | null;
  };
}

export interface Day {
  /** Pasa tiempo simulado; se usa en lugar de `shop.advance`. */
  advance(dtMs: number): void;
  /** Se usa en lugar de `shop.resolveStep`; `false` si el tique ya no vale. */
  resolveStep(attemptId: number, success: boolean): boolean;
  /** Cobra al jefe y acaba el día. Solo vale en la fase `boss`. */
  finishBoss(payment: BossPayment): void;
  /** Pasa a `ended` en cuanto la reputación llega a 0, antes incluso de `dayEnded`. */
  readonly phase: DayPhase;
  /** Si ha empezado la hora punta. */
  readonly rush: boolean;
  /** Si se ha ido la luz: mientras tanto, los castigos son menores (GDD §7.3). */
  readonly dark: boolean;
  readonly elapsedMs: number;
  /** Hora de cierre. */
  readonly durationMs: number;
  readonly pot: number;
  readonly earned: number;
  readonly goal: number;
  readonly reputation: number;
  /** Pedidos perfectos seguidos desde el objetivo; `null` si aún no se ha cumplido. */
  readonly streak: number | null;
  /** `null` hasta que el día acaba. */
  readonly summary: DaySummary | null;
}

export interface DayOptions {
  bus: EventBus<ShopEvents & DayEvents>;
  /** La tienda de este día, creada con el mismo bus. */
  shop: Shop;
  /** Bote al abrir. */
  pot: number;
  /** Reputación al abrir, mayor que cero. */
  reputation: number;
  durationMs?: number;
  goal?: number;
  /** Si al vaciarse la tienda viene un jefe. */
  boss?: boolean;
  /** Cuándo empieza la hora punta; sin esto, no hay. */
  rushFromMs?: number;
  /** Cuándo se va la luz y cuándo vuelve, en orden y sin pisarse. */
  blackouts?: readonly { fromMs: number; toMs: number }[];
}

/**
 * Crea la jornada. Conviene crearla antes de que la presentación se suscriba al bus: así, cuando
 * esta reciba un aviso de la tienda, el bote y la reputación ya estarán al día.
 */
export function createDay({
  bus,
  shop,
  pot: potStart,
  reputation: reputationStart,
  durationMs = DAY.durationMs,
  goal = DAY.goal,
  boss = false,
  rushFromMs = Infinity,
  blackouts = [],
}: DayOptions): Day {
  if (!Number.isSafeInteger(potStart) || potStart < 0) {
    throw new RangeError(`Bote no válido: ${potStart}`);
  }
  if (!Number.isFinite(reputationStart) || reputationStart <= 0) {
    throw new RangeError(`Reputación no válida: ${reputationStart}`);
  }
  if (!Number.isFinite(durationMs) || durationMs <= 0) {
    throw new RangeError(`Duración del día no válida: ${durationMs}`);
  }

  const reputation = createReputation(reputationStart);
  const streak = createStreak();
  const initialReputation = reputation.value;
  const warmupMs = durationMs * DAY.warmupFraction;
  /** Ningún cliente que aún no haya llegado puede irse antes de esto. */
  const shortestPatienceMs = Math.min(...CLIENT_TYPE_IDS.map((id) => CLIENT_TYPES[id].patienceMs));

  let phase: DayPhase = 'open';
  let rush = false;
  let dark = false;
  let elapsedMs = 0;
  /** Si lo que está pasando ahora cae en el calentamiento. */
  let warmup = true;
  let summary: DaySummary | null = null;
  let announced = false;
  let bossPayment: BossPayment | null = null;
  /** Operaciones sobre la tienda en curso: un suscriptor puede anidar una dentro de otra. */
  let depth = 0;
  const totals = {
    earned: 0,
    tips: 0,
    served: 0,
    perfect: 0,
    lostByPatience: 0,
    lostByRetries: 0,
    failedSteps: 0,
  };

  const end = () => {
    phase = 'ended';
    const passed = reputation.value > 0 && totals.earned >= goal;
    const threeStars = goal * DAY.threeStarFactor[boss ? 'boss' : 'noBoss'];
    const stars = !passed ? 1 : totals.earned >= threeStars ? 3 : 2;
    summary = {
      outcome: passed ? 'passed' : 'failed',
      reason: reputation.value === 0 ? 'reputation' : passed ? 'goal' : 'goalMissed',
      stars,
      goal,
      ...totals,
      potStart,
      potEnd: potStart + totals.earned,
      reputationStart: initialReputation,
      reputationEnd: reputation.value,
      bestStreak: reputation.bestStreak,
      streakBest: streak.best,
      streakEarned: streak.earned,
      boss: bossPayment,
      elapsedMs,
    };
  };

  /** Se ha ido el último: o viene el jefe, o se acaba el día. */
  const shopEmptied = () => {
    if (!boss) {
      end();
      return;
    }
    phase = 'boss';
    bus.emit('bossArrived', undefined);
  };

  const announceReputation = (changes: readonly ReputationChange[]) => {
    // El estado final se fija antes de avisar: quien escuche ya ve el día acabado.
    if (reputation.value === 0) end();
    for (const change of changes) bus.emit('reputationChanged', change);
  };

  const announceStreak = (from: number) => {
    if (streak.count !== from) bus.emit('streakChanged', { from, to: streak.count });
  };
  const breakStreak = () => {
    const from = streak.count;
    streak.break();
    announceStreak(from);
  };

  bus.on('customerServed', ({ customer, failures, incidentsSolved }) => {
    if (phase === 'ended') return;
    const result = sale({
      product: customer.product,
      reputation: reputation.value,
      patienceRatio: customer.patienceRatio,
      failures,
      incidentsSolved,
      tipFactor: rush ? RUSH.tipFactor : 1,
    });
    const before = totals.earned;
    const streakBefore = streak.count;
    // El pedido que cumple el objetivo aún no cuenta: la racha empieza con el siguiente.
    const streakBonus = before >= goal ? streak.serve(failures === 0) : 0;
    const total = result.total + streakBonus;
    totals.earned += total;
    totals.tips += result.speedTip + result.perfectTip + result.incidentTip;
    totals.served++;
    if (failures === 0) totals.perfect++;
    const changes = reputation.serve(failures === 0);
    bus.emit('moneyEarned', {
      ...result,
      total,
      streakBonus,
      customerId: customer.id,
      pot: potStart + totals.earned,
    });
    if (before < goal && totals.earned >= goal) bus.emit('goalReached', { goal });
    announceStreak(streakBefore);
    announceReputation(changes);
  });

  bus.on('stepFailed', () => {
    if (phase === 'ended') return;
    totals.failedSteps++;
    breakStreak();
    announceReputation(reputation.stepFailed(warmup || dark));
  });

  bus.on('customerLost', ({ reason, attended }) => {
    if (phase === 'ended') return;
    if (reason === 'patience') totals.lostByPatience++;
    else totals.lostByRetries++;
    // Al que aún esperaba en la cola no se le podía salvar: cuesta reputación, pero no la racha.
    if (attended) breakStreak();
    announceReputation(reputation.lose(warmup || dark));
  });

  /** Tras cada operación: comprueba si el día ha acabado y, si es así, para la tienda y avisa. */
  const settle = (attemptBefore: number | null) => {
    if (depth > 0 || announced) return;
    if (phase === 'closing' && shop.customers.length === 0) shopEmptied();
    if (!summary) return;
    announced = true;
    // Si la tienda ya canceló por su cuenta el paso que había, también hay que avisarlo.
    const cancelledAttemptId = shop.stop() ?? attemptBefore;
    bus.emit('dayEnded', { summary, cancelledAttemptId });
  };

  const onShop = <T>(operation: () => T): T => {
    depth++;
    try {
      return operation();
    } finally {
      depth--;
    }
  };

  /** Hasta dónde se puede avanzar de golpe sin pasarse de ningún suceso del día. */
  const untilNextCut = () => {
    const boundary = Math.min(
      ...[
        warmupMs,
        rushFromMs,
        durationMs,
        ...blackouts.flatMap(({ fromMs, toMs }) => [fromMs, toMs]),
        Infinity,
      ].filter((ms) => ms > elapsedMs),
    );
    // Así, si alguien se va y con ello acaba el día, la hora del resumen es exacta.
    const patience = shop.customers.map(
      (customer) => customer.patienceRatio * CLIENT_TYPES[customer.type].patienceMs,
    );
    return Math.min(boundary - elapsedMs, shortestPatienceMs, ...patience);
  };

  return {
    advance(dtMs) {
      if (announced || !Number.isFinite(dtMs) || dtMs <= 0) return;
      const attemptBefore = shop.attempt?.id ?? null;
      onShop(() => {
        let leftMs = dtMs;
        while (leftMs > 0 && (phase === 'open' || phase === 'closing')) {
          if (phase === 'open' && !rush && elapsedMs >= rushFromMs) {
            rush = true;
            shop.startRush();
            bus.emit('rushStarted', undefined);
          }
          const lightsOut = blackouts.some((b) => elapsedMs >= b.fromMs && elapsedMs < b.toMs);
          if (lightsOut !== dark) {
            dark = lightsOut;
            bus.emit(dark ? 'blackoutStarted' : 'blackoutEnded', undefined);
          }
          const stepMs = Math.min(leftMs, untilNextCut());
          warmup = elapsedMs < warmupMs;
          elapsedMs += stepMs;
          leftMs -= stepMs;
          shop.advance(stepMs);
          if (phase === 'open' && elapsedMs >= durationMs) {
            phase = 'closing';
            shop.closeDoors();
            bus.emit('doorsClosed', undefined);
          }
          if (phase === 'closing' && shop.customers.length === 0) shopEmptied();
        }
      });
      settle(attemptBefore);
    },
    resolveStep(attemptId, success) {
      if (phase === 'ended') return false;
      warmup = elapsedMs < warmupMs;
      const accepted = onShop(() => shop.resolveStep(attemptId, success));
      // El paso recién resuelto ya no está en juego: no hay ninguno que cancelar.
      settle(null);
      return accepted;
    },
    finishBoss(payment) {
      if (phase !== 'boss') return;
      bossPayment = payment;
      const before = totals.earned;
      totals.earned += payment.coins;
      if (before < goal && totals.earned >= goal) bus.emit('goalReached', { goal });
      end();
      settle(null);
    },
    get phase() {
      return phase;
    },
    get dark() {
      return dark && (phase === 'open' || phase === 'closing');
    },
    get rush() {
      return rush;
    },
    get elapsedMs() {
      return elapsedMs;
    },
    durationMs,
    get pot() {
      return potStart + totals.earned;
    },
    get streak() {
      return totals.earned >= goal ? streak.count : null;
    },
    get earned() {
      return totals.earned;
    },
    goal,
    get reputation() {
      return reputation.value;
    },
    get summary() {
      return summary;
    },
  };
}
