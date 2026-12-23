import type { DaySummary } from '../../core/day';
import { es } from '../../i18n/es';

/** Lo que falta para cerrar, "2:05". Redondea hacia arriba: el 0:00 es ya el cierre. */
export function remainingText(elapsedMs: number, durationMs: number): string {
  const seconds = Math.ceil(Math.max(0, durationMs - elapsedMs) / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** Lo que dice Pansín al evaluar. */
export function verdict({ reason, stars }: Pick<DaySummary, 'reason' | 'stars'>): string {
  const { verdicts } = es.day;
  if (reason === 'reputation') return verdicts.reputation;
  if (reason === 'goalMissed') return verdicts.missed;
  return stars === 3 ? verdicts.three : verdicts.two;
}
