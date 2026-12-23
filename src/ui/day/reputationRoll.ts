import type * as Phaser from 'phaser';
import { COLORS } from '../../config';

/**
 * La reputación es un rollo de papel higiénico que se va gastando: gordo, todo va bien; en el cartón,
 * se cierra. Lo enseñan la tienda y la historia, y por eso el tamaño es un parámetro.
 */

/** Radios en píxeles de juego: el cartón y el rollo entero, con su contorno. */
export const ROLL = { core: 11, full: 27 };
/** Centro del rollo y altura de su rótulo: en la pared, a la izquierda del cliente atendido. */
export const REPUTATION_ROLL = { x: 47, y: 64, labelY: 21 };
export const ROLL_TEXTURE = 'rollo';

/** Dónde está el rollo dentro de su imagen, en píxeles del archivo: la tira cuelga fuera del círculo. */
const IMAGE = { x: 153.5, y: 152, radius: 144 };
/** Con cualquier resto de reputación se ve al menos este papel. */
const MIN_PAPER = 2;
const LOW_BELOW = 0.3;
const CARDBOARD = { edge: 0xa8794a, inside: 0x5a3d24 };
const NO_TINT = 0xffffff;
/** Tinte del papel cuando queda poco. */
const LOW_TINT = 0xff9c86;

export function paperRadius(ratio: number): number {
  if (ratio <= 0) return ROLL.core;
  const least = ROLL.core + MIN_PAPER;
  return least + (ROLL.full - least) * Math.min(1, ratio);
}

export function rollLevel(ratio: number): 'fine' | 'low' {
  return ratio < LOW_BELOW ? 'low' : 'fine';
}

export interface RollView {
  readonly container: Phaser.GameObjects.Container;
  /** `flash` tiñe el papel, para que destelle al cambiar. */
  show(ratio: number, flash?: number): void;
}

/**
 * El papel es la imagen, que se encoge entera; el cartón se dibuja encima y nunca cambia de tamaño, así
 * que tapa el de la imagen, que sí encoge.
 */
export function createRollView(scene: Phaser.Scene, x: number, y: number, scale = 1): RollView {
  const paper = scene.add.image(0, 0, ROLL_TEXTURE);
  paper.setOrigin(IMAGE.x / paper.width, IMAGE.y / paper.height);
  const core = scene.add.graphics();
  core.fillStyle(COLORS.ink).fillCircle(0, 0, ROLL.core * scale);
  core.fillStyle(CARDBOARD.edge).fillCircle(0, 0, (ROLL.core - 1.5) * scale);
  core.fillStyle(COLORS.ink).fillCircle(0, 0, (ROLL.core - 4) * scale);
  core.fillStyle(CARDBOARD.inside).fillCircle(0, 0, (ROLL.core - 5) * scale);
  core.fillStyle(COLORS.ink).fillCircle(-0.8 * scale, -0.8 * scale, (ROLL.core - 7) * scale);

  return {
    container: scene.add.container(x, y, [paper, core]),
    show(ratio, flash) {
      const usual = rollLevel(ratio) === 'low' ? LOW_TINT : NO_TINT;
      paper
        .setVisible(ratio > 0)
        .setScale((paperRadius(ratio) * scale) / IMAGE.radius)
        .setTint(flash ?? usual);
    },
  };
}
