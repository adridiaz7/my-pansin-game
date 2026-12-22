import { DAY_UI } from '../../config';
import type { DaySummary } from '../../core/day';
import { es } from '../../i18n/es';

const STEP_MINUTES = 10;

/** La hora de la panadería: el día entero repartido entre la apertura y el cierre. */
export function clockText(elapsedMs: number, durationMs: number): string {
  const { openHour, closeHour } = DAY_UI;
  const progress = Math.min(1, elapsedMs / durationMs);
  const minutes =
    Math.floor((progress * (closeHour - openHour) * 60) / STEP_MINUTES) * STEP_MINUTES;
  return `${openHour + Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
}

/** Lo que dice Pansín al evaluar. */
export function verdict({ reason, stars }: Pick<DaySummary, 'reason' | 'stars'>): string {
  const { verdicts } = es.day;
  if (reason === 'reputation') return verdicts.reputation;
  if (reason === 'goalMissed') return verdicts.missed;
  return stars === 3 ? verdicts.three : verdicts.two;
}
