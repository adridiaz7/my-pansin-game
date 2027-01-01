import type { ClientTypeId } from '../../core/clients';

/**
 * La pecera de astronauta: lo que llevan todos los clientes en la dimensión espacial. Solo números: dónde tiene la
 * cabeza cada uno. El cristal es transparente porque la paciencia se ve en el color de la cara.
 */

export interface Bowl {
  /** El centro de la bola y su radio, en píxeles del dibujo del cliente (264×216). */
  x: number;
  y: number;
  radius: number;
}
/** En el dibujo de la pecera: el centro de la bola y su radio. */
export const BOWL_ART = { x: 145, y: 168, radius: 125 };

/** `null`: no la necesita. El buzo ya trae la suya, y el esbirro lleva su casco. */
export const BOWLS: Readonly<Record<ClientTypeId, Bowl | null>> = {
  abuela: { x: 132, y: 88, radius: 86 },
  monja: { x: 147, y: 80, radius: 68 },
  luchador: { x: 133, y: 78, radius: 74 },
  bailarina: { x: 132, y: 74, radius: 72 },
  gallina: { x: 137, y: 74, radius: 74 },
  hamster: { x: 135, y: 88, radius: 86 },
  rana: { x: 142, y: 80, radius: 80 },
  vater: { x: 136, y: 90, radius: 88 },
  funcionaria: { x: 140, y: 82, radius: 80 },
  abueloRadio: { x: 138, y: 88, radius: 66 },
  opera: { x: 136, y: 82, radius: 80 },
  caballero: { x: 134, y: 74, radius: 74 },
  momia: { x: 137, y: 78, radius: 76 },
  mago: { x: 134, y: 88, radius: 86 },
  buzo: null,
  medioSenor: { x: 134, y: 76, radius: 76 },
  alien: { x: 128, y: 82, radius: 84 },
  dibujo: { x: 132, y: 106, radius: 88 },
  centauro: { x: 130, y: 76, radius: 76 },
  enanos: { x: 131, y: 58, radius: 58 },
  esbirro: null,
};
