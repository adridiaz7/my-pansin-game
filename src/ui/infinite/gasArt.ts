import { GAS_ART } from '../../microgames/estrujar/art';

/**
 * Ventosín antes de tener cara: las nubes de la intro. Todo se mide en un cuadrado de 300 con el centro en medio.
 */
export const GAS_BOX = 300;

export interface Puff {
  key: string;
  x: number;
  y: number;
  height: number;
}
export const PUFFS: readonly Puff[] = [
  { key: GAS_ART.brown, x: -58, y: 14, height: 165 },
  { key: GAS_ART.brown, x: 60, y: 24, height: 152 },
  { key: GAS_ART.green, x: 0, y: -14, height: 226 },
];
