import * as Phaser from 'phaser';
import { COLORS } from '../../config';

/**
 * La estatua de chocolate del alcalde, provisional y dibujada por código. (0, 0) es el centro de su base y
 * mide unos 112 de alto. Los trozos van de abajo arriba, en el orden en que se ponen.
 */

type G = Phaser.GameObjects.Graphics;
type Shape =
  | { kind: 'ellipse'; x: number; y: number; w: number; h: number }
  | { kind: 'points'; points: readonly (readonly [number, number])[] };

const CHOCOLATE = 0x6b3a22;
const SHINE = 0xa9683f;
const GHOST = 0xf7dcc0;

const box = (x: number, y: number, w: number, h: number): Shape => ({
  kind: 'points',
  points: [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ],
});

/** Pedestal, piernas, barriga, brazo en la cadera, brazo que saluda, cabeza y tupé. */
export const STATUE_PIECES: readonly (readonly Shape[])[] = [
  [box(-50, -14, 100, 14), box(-42, -22, 84, 9)],
  [box(-18, -42, 15, 21), box(3, -42, 15, 21)],
  [{ kind: 'ellipse', x: 0, y: -54, w: 50, h: 34 }],
  [
    {
      kind: 'points',
      points: [
        [-20, -66],
        [-44, -54],
        [-24, -42],
        [-21, -49],
        [-32, -54],
        [-19, -58],
      ],
    },
  ],
  [
    {
      kind: 'points',
      points: [
        [19, -66],
        [38, -88],
        [46, -83],
        [26, -54],
      ],
    },
  ],
  [{ kind: 'ellipse', x: 0, y: -81, w: 32, h: 30 }],
  [
    {
      kind: 'points',
      points: [
        [-15, -89],
        [-17, -99],
        [-10, -108],
        [2, -112],
        [13, -107],
        [18, -97],
        [16, -87],
        [11, -95],
        [2, -98],
        [-8, -96],
      ],
    },
  ],
];

function trace(g: G, shape: Shape, fill: boolean): void {
  if (shape.kind === 'ellipse') {
    const { x, y, w, h } = shape;
    if (fill) g.fillEllipse(x, y, w, h);
    g.strokeEllipse(x, y, w, h);
    return;
  }
  const points = shape.points.map(([x, y]) => new Phaser.Math.Vector2(x, y));
  if (fill) g.fillPoints(points, true);
  g.strokePoints(points, true, true);
}

/** Los trozos puestos, en chocolate; los que faltan, en silueta, para que se vea cuánto queda. */
export function drawStatue(g: G, pieces: number): void {
  g.clear();
  STATUE_PIECES.forEach((shapes, i) => {
    if (i < pieces) return;
    g.fillStyle(COLORS.ink, 0.45).lineStyle(2, GHOST, 0.75);
    for (const shape of shapes) trace(g, shape, true);
  });
  STATUE_PIECES.slice(0, pieces).forEach((shapes) => {
    g.fillStyle(CHOCOLATE).lineStyle(3, COLORS.ink);
    for (const shape of shapes) trace(g, shape, true);
  });
  g.fillStyle(SHINE);
  if (pieces > 0) g.fillRect(-36, -19, 50, 3);
  if (pieces > 2) g.fillEllipse(-9, -61, 14, 6);
  if (pieces > 5) {
    // La misma cara que el modelo, muy pagada de sí misma.
    g.fillEllipse(-7, -89, 8, 4);
    g.lineStyle(2, COLORS.ink).lineBetween(-9, -82, -4, -82).lineBetween(4, -82, 9, -82);
    g.lineBetween(-5, -74, 6, -75);
  }
  if (pieces > 6) g.fillEllipse(-2, -105, 13, 4);
}
