import type { ClientArt } from '../clientArt';

/** Posiciones medidas sobre assets/sprites/abuela_cola.png (124×104). Vista de tres cuartos. */
export const abuela: ClientArt = {
  texture: 'abuela_cola',
  skin: [{ x: 33, y: 28, width: 54, height: 52 }],
  brows: {
    lines: [
      { outerX: 36, innerX: 47, y: 45 },
      { outerX: 68, innerX: 56, y: 45 },
    ],
    // Las cejas originales son del mismo gris que el pelo: solo se borra donde están.
    erase: [
      { area: { x: 37, y: 40, width: 8, height: 5 }, colors: ['a09a92'], fill: 'ecb891' },
      { area: { x: 55, y: 39, width: 11, height: 5 }, colors: ['a09a92'], fill: 'ecb891' },
    ],
  },
  mouth: {
    x: 51,
    y: 67,
    halfWidth: 7,
    erase: [
      {
        area: { x: 45, y: 66, width: 13, height: 5 },
        colors: ['d38f6a', 'b46a4c'],
        fill: 'ecb891',
      },
    ],
  },
  sweat: { x: 69, y: 29 },
  smoke: [
    { x: 33, y: 55, direction: -1 },
    { x: 84, y: 54, direction: 1 },
  ],
};
