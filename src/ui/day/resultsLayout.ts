/** El resumen del día, escrito en papel higiénico: qué se cuenta y dónde. Sin Phaser. */
import type { DaySummary } from '../../core/day';
import { es } from '../../i18n/es';
import { money } from '../../i18n/money';
import type { Point, Rect } from '../coords';

export const SHEET: Rect = { x: 172, y: 62, width: 420, height: 356 };
export const PANSIN_AT: Point = { x: 806, y: 600 };
export const VERDICT: { rect: Rect; tail: Point } = {
  rect: { x: 640, y: 130, width: 300, height: 122 },
  tail: { x: 800, y: 300 },
};

export interface Row {
  label: string;
  value: string;
  /** Dinero: la cifra es larga y ocupa la fila entera. */
  money?: boolean;
}

/** Los detalles: primero la clientela y luego el dinero. Lo que hoy no ha pasado no sale. */
export function resultRows(summary: DaySummary, bossName: string): Row[] {
  const { rows } = es.day;
  const { served, perfect, lostByPatience, lostByRetries, boss, stolen, clue } = summary;
  const list: Row[] = [
    { label: rows.served, value: `${served}` },
    { label: rows.perfect, value: `${perfect}` },
    { label: rows.lost, value: `${lostByPatience + lostByRetries}` },
  ];
  // Sin objetivo cumplido no hay racha que contar.
  if (summary.outcome === 'passed') {
    list.push({
      label: rows.streak(summary.streakBest),
      value: `+${money(summary.streakEarned)}`,
      money: true,
    });
  }
  if (boss) {
    list.push({
      label: `${bossName} ${boss.pieces}/${boss.total}`,
      value: `+${money(boss.coins)}`,
      money: true,
    });
  }
  if (stolen > 0) list.push({ label: rows.stolen, value: `−${money(stolen)}`, money: true });
  if (clue) list.push({ label: rows.clue, value: '✓', money: true });
  return list;
}
