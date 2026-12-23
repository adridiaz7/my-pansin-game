/**
 * La barra de reputación (GDD §7.1 y §7.3): cuánto sube, cuánto baja y las rachas. No sabe de
 * clientes ni de relojes; quien la llama le dice si toca castigar menos (calentamiento o apagón).
 */
import { PAPER, REPUTATION } from '../config';

export type ReputationReason = 'served' | 'streak' | 'stepFailed' | 'lost' | 'paper';

export interface ReputationChange {
  readonly from: number;
  readonly to: number;
  readonly reason: ReputationReason;
}

/** Cada operación devuelve los cambios que ha producido; si la barra no se mueve, ninguno. */
export interface Reputation {
  /** De 0 a `REPUTATION.max`. */
  readonly value: number;
  /** Pedidos perfectos seguidos. */
  readonly perfectStreak: number;
  readonly bestStreak: number;
  serve(perfect: boolean): ReputationChange[];
  stepFailed(lenient: boolean): ReputationChange[];
  lose(lenient: boolean): ReputationChange[];
  /** Pansín ha gastado parte del rollo. No es un fallo sirviendo: los perfectos seguidos se conservan. */
  spendPaper(): ReputationChange[];
}

const clamp = (value: number) => Math.min(REPUTATION.max, Math.max(0, Math.round(value)));

export function createReputation(initial: number): Reputation {
  let value = clamp(initial);
  let perfectStreak = 0;
  let bestStreak = 0;

  const move = (delta: number, reason: ReputationReason): ReputationChange[] => {
    const from = value;
    value = clamp(from + delta);
    return value === from ? [] : [{ from, to: value, reason }];
  };

  const punish = (points: number, lenient: boolean, reason: ReputationReason) => {
    perfectStreak = 0;
    const factor = lenient ? REPUTATION.lenientFactor : 1;
    return move(-Math.round(points * factor), reason);
  };

  return {
    get value() {
      return value;
    },
    get perfectStreak() {
      return perfectStreak;
    },
    get bestStreak() {
      return bestStreak;
    },
    serve(perfect) {
      perfectStreak = perfect ? perfectStreak + 1 : 0;
      bestStreak = Math.max(bestStreak, perfectStreak);
      const changes = move(REPUTATION.served, 'served');
      if (perfectStreak > 0 && perfectStreak % REPUTATION.streakLength === 0) {
        changes.push(...move(REPUTATION.streakBonus, 'streak'));
      }
      return changes;
    },
    stepFailed: (lenient) => punish(REPUTATION.stepFailed, lenient, 'stepFailed'),
    lose: (lenient) => punish(REPUTATION.lost, lenient, 'lost'),
    spendPaper: () => move(-PAPER.penalty, 'paper'),
  };
}

/** Con cuánta reputación se abre el día siguiente: solo se arrastra una parte (GDD §7.1). */
export function nextDayReputation(end: number): number {
  return clamp(REPUTATION.start + (end - REPUTATION.start) * REPUTATION.carryOver);
}
