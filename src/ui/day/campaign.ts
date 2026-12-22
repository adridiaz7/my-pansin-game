import { DAY_UI, REPUTATION, STORY_DAYS } from '../../config';
import type { DaySummary } from '../../core/day';
import { nextDayReputation } from '../../core/reputation';

/**
 * La semana, de momento solo en memoria: con qué se abre cada día. No se guarda (todavía): al cerrar
 * la página se empieza de nuevo. Repetir un día es volver a usar el mismo estado.
 */
export interface Campaign {
  /** De 1 a `STORY_DAYS`; uno más cuando la semana ha terminado. */
  day: number;
  pot: number;
  /** Reputación con la que abre el día. */
  reputation: number;
  /** Semilla de la semana. */
  seed: string;
}

export const startCampaign = (seed: string, day = 1): Campaign => ({
  day,
  pot: 0,
  reputation: REPUTATION.start,
  seed,
});

export const nextDay = (
  campaign: Campaign,
  { potEnd, reputationEnd }: Pick<DaySummary, 'potEnd' | 'reputationEnd'>,
): Campaign => ({
  day: campaign.day + 1,
  pot: potEnd,
  reputation: nextDayReputation(reputationEnd),
  seed: campaign.seed,
});

export const isWeekOver = ({ day }: Campaign): boolean => day > STORY_DAYS;

/** Cada día tiene sus clientes; repetirlo trae los mismos. */
export const daySeed = ({ seed, day }: Campaign): string => `${seed}/dia-${day}`;

/** La cola elegible se desbloquea durante la semana (GDD §8.3). */
export const canChooseCustomer = (day: number): boolean => day >= DAY_UI.chooseFromDay;
