import type * as Phaser from 'phaser';
import { COLORS } from '../../config';

/**
 * La reputación es un rollo de papel higiénico que se va gastando: gordo, todo va bien; en el cartón,
 * se cierra. Lo dibujan la tienda y la historia, y por eso el tamaño es un parámetro.
 */

/** Radios en píxeles de juego: el cartón y el rollo entero. */
export const ROLL = { core: 10, full: 34 };
/** Centro del rollo y altura de su rótulo: en la pared, a la izquierda del cliente atendido. */
export const REPUTATION_ROLL = { x: 47, y: 68, labelY: 21 };

/** Con cualquier resto de reputación se ve al menos este papel. */
const MIN_PAPER = 2;
const LOW_BELOW = 0.3;
const CARDBOARD = 0xa8794a;
const SHEET_LINE = 0xc9a989;
const INK_WIDTH = 2.5;

export function paperRadius(ratio: number): number {
  if (ratio <= 0) return ROLL.core;
  const least = ROLL.core + MIN_PAPER;
  return least + (ROLL.full - least) * Math.min(1, ratio);
}

export function rollLevel(ratio: number): 'fine' | 'low' {
  return ratio < LOW_BELOW ? 'low' : 'fine';
}

/** Lo pinta centrado en (0, 0); `paper` es el color del papel, para que destelle al cambiar. */
export function drawRoll(
  g: Phaser.GameObjects.Graphics,
  ratio: number,
  scale = 1,
  paper: number = COLORS.bubble,
): void {
  const radius = paperRadius(ratio) * scale;
  const core = ROLL.core * scale;
  const ink = INK_WIDTH * scale;
  const border = rollLevel(ratio) === 'low' ? COLORS.timerLow : COLORS.ink;

  if (ratio > 0) {
    // La tira que cuelga, por detrás.
    const width = 15 * scale;
    const left = radius - width;
    const bottom = (ROLL.full + 10) * scale;
    g.fillStyle(border).fillRect(left - ink, 0, width + ink * 2, bottom + ink);
    g.fillStyle(paper).fillRect(left, 0, width, bottom);
    g.fillStyle(SHEET_LINE).fillRect(left, bottom - 11 * scale, width, 1.5 * scale);
    g.fillStyle(border).fillCircle(0, 0, radius + ink);
    g.fillStyle(paper).fillCircle(0, 0, radius);
    // Las vueltas de papel: cuantas más quedan, más se ven.
    g.lineStyle(1.2 * scale, SHEET_LINE);
    for (let ring = core + 6 * scale; ring < radius - 2 * scale; ring += 6 * scale) {
      g.strokeCircle(0, 0, ring);
    }
  }
  g.fillStyle(border).fillCircle(0, 0, core);
  g.fillStyle(CARDBOARD).fillCircle(0, 0, core - ink * 0.7);
  g.fillStyle(COLORS.ink).fillCircle(0, 0, core * 0.45);
}
