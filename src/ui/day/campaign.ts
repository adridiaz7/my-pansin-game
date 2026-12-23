import { DAY_UI, REPUTATION, STORY_DAYS, WEEK, type DayPlan } from '../../config';
import type { DaySummary } from '../../core/day';
import { nextDayReputation } from '../../core/reputation';

/**
 * La semana, de momento solo en memoria: con qué se abre cada día. No se guarda (todavía): al cerrar
 * la página se empieza de nuevo.
 */
export interface Campaign {
  /** De 1 a `STORY_DAYS`; uno más cuando la semana ha terminado. */
  day: number;
  pot: number;
  /** Si los enanos soltaron la pista. */
  clue: boolean;
  /** Reputación con la que abre el día. */
  reputation: number;
  /** Semilla de la semana. */
  seed: string;
  /** Las veces que se ha jugado este día, contando la actual. */
  attempt: number;
}

export const startCampaign = (seed: string, day = 1): Campaign => ({
  day,
  pot: 0,
  clue: false,
  reputation: REPUTATION.start,
  seed,
  attempt: 1,
});

/** El mismo día con el mismo bote y la misma reputación, pero con otros clientes. */
export const repeatDay = (campaign: Campaign): Campaign => ({
  ...campaign,
  attempt: campaign.attempt + 1,
});

/** Otra semana desde el principio. La semilla sale de la anterior, para que siga siendo reproducible. */
export const restartCampaign = ({ seed }: Campaign): Campaign => startCampaign(`${seed}+`);

export const nextDay = (
  campaign: Campaign,
  { potEnd, reputationEnd, clue }: Pick<DaySummary, 'potEnd' | 'reputationEnd' | 'clue'>,
): Campaign => ({
  day: campaign.day + 1,
  pot: potEnd,
  clue: campaign.clue || clue,
  reputation: nextDayReputation(reputationEnd),
  seed: campaign.seed,
  attempt: 1,
});

export const isWeekOver = ({ day }: Campaign): boolean => day > STORY_DAYS;

/** Cada día y cada intento tienen sus clientes. */
export const daySeed = ({ seed, day, attempt }: Campaign): string =>
  `${seed}/dia-${day}${attempt > 1 ? `/intento-${attempt}` : ''}`;

/** Con qué se juega ese día. Pasada la semana, vale el último. */
export const dayPlan = (day: number): DayPlan => WEEK[Math.min(day, WEEK.length) - 1]!;

/** De momento solo tiene jefe el primer día; si funciona, lo tendrán los siete (PLAN, T1B.10). */
export const hasBoss = (day: number): boolean => day === 1;

/** La cola elegible se desbloquea durante la semana (GDD §8.3). */
export const canChooseCustomer = (day: number): boolean => day >= DAY_UI.chooseFromDay;
