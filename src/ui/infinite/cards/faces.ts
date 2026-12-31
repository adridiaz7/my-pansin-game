import type { ClientTypeId } from '../../../core/clients';

/**
 * Dónde tiene la cara cada cliente, medido en su archivo (264×216): centro, altura de los ojos y radio. Es lo único que
 * hay que añadir para que todas las cartas sirvan con un cliente nuevo.
 */
export interface Face {
  x: number;
  y: number;
  eyes: number;
  radius: number;
}

const face = (x: number, y: number, eyes: number, radius: number): Face => ({ x, y, eyes, radius });

export const FACES: Readonly<Record<ClientTypeId, Face>> = {
  abuela: face(118, 115, 107, 50),
  rana: face(140, 107, 88, 50),
  bailarina: face(132, 90, 75, 40),
  vater: face(140, 124, 128, 46),
  monja: face(135, 82, 73, 38),
  gallina: face(125, 93, 78, 42),
  luchador: face(130, 81, 75, 46),
  hamster: face(134, 110, 93, 56),
  enanos: face(130, 70, 65, 38),
  esbirro: face(132, 92, 88, 54),
  caballero: face(125, 89, 75, 38),
  funcionaria: face(130, 102, 96, 42),
  abueloRadio: face(130, 95, 85, 46),
  buzo: face(120, 82, 78, 46),
  mago: face(135, 122, 112, 46),
  alien: face(119, 99, 84, 45),
  centauro: face(105, 83, 72, 44),
  momia: face(130, 88, 79, 44),
  medioSenor: face(135, 91, 80, 40),
  opera: face(130, 100, 94, 42),
  dibujo: face(132, 114, 110, 60),
};
