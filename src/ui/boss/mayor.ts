import * as Phaser from 'phaser';
import { COLORS } from '../../config';

/**
 * El alcalde, provisional y dibujado por código: cara de chaval y ropa de señor mayor. (0, 0) es el centro
 * de su base, tapada por el mostrador, y mide unos 112 de alto.
 */

type G = Phaser.GameObjects.Graphics;
const C = {
  skin: 0xf0c09a,
  hair: 0x5a3320,
  cap: 0x6f6a5c,
  cardigan: 0x8c7a4e,
  cardiganDark: 0x74643e,
  shirt: 0xf3ead8,
  sash: 0xb8332c,
  sashEdge: 0xe8c04a,
  chocolate: 0x6b3a22,
  white: 0xfff6e6,
  blush: 0xe08c74,
};

const INK = 3;
const vectors = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => new Phaser.Math.Vector2(x, y));

/** `eating`: con la boca llena de chocolate. */
export function drawMayor(g: G, eating: boolean): void {
  g.clear().lineStyle(INK, COLORS.ink);
  const shape = (points: readonly (readonly [number, number])[], color: number) => {
    g.fillStyle(color).fillPoints(vectors(points), true);
    g.strokePoints(vectors(points), true, true);
  };
  const oval = (x: number, y: number, w: number, h: number, color: number) => {
    g.fillStyle(color).fillEllipse(x, y, w, h);
    g.strokeEllipse(x, y, w, h);
  };

  // Chaqueta de punto con camisa abotonada hasta arriba y banda de alcalde.
  shape(
    [
      [-48, 10],
      [-44, -28],
      [-24, -42],
      [24, -42],
      [44, -28],
      [48, 10],
    ],
    C.cardigan,
  );
  shape(
    [
      [-12, -42],
      [12, -42],
      [0, -8],
    ],
    C.shirt,
  );
  shape(
    [
      [-34, -38],
      [-20, -42],
      [40, 4],
      [26, 10],
    ],
    C.sash,
  );
  g.lineStyle(2, C.sashEdge).lineBetween(-25, -38, 34, 6).lineStyle(INK, COLORS.ink);
  g.fillStyle(C.cardiganDark);
  for (const y of [-20, -8]) g.fillCircle(-14, y, 3);

  // Cara de crío.
  oval(-25, -64, 11, 14, C.skin);
  oval(25, -64, 11, 14, C.skin);
  oval(0, -66, 50, 50, C.skin);
  g.fillStyle(C.hair).fillEllipse(-19, -80, 14, 16).fillEllipse(19, -80, 14, 16);
  g.fillStyle(C.blush, 0.7).fillEllipse(-16, -57, 10, 6).fillEllipse(16, -57, 10, 6);
  if (eating) {
    // Ojos cerrados de gusto y la boca llena.
    g.lineStyle(INK, COLORS.ink);
    for (const x of [-10, 10]) {
      g.beginPath().arc(x, -66, 5, Math.PI, 0).strokePath();
    }
    oval(0, -52, 24, 15, COLORS.ink);
    g.fillStyle(C.chocolate).fillEllipse(1, -50, 17, 9);
    for (const [x, y] of [
      [-16, -47],
      [15, -45],
      [4, -42],
    ] as const) {
      g.fillStyle(C.chocolate).fillCircle(x, y, 3);
    }
  } else {
    for (const x of [-10, 10]) {
      oval(x, -66, 11, 12, C.white);
      g.fillStyle(COLORS.ink).fillCircle(x + 2, -65, 3);
    }
    g.lineBetween(-16, -76, -5, -74).lineBetween(16, -77, 5, -75);
    g.beginPath()
      .arc(2, -56, 8, 0.2, Math.PI - 0.5)
      .strokePath();
  }
  oval(0, -60, 8, 7, C.skin);

  // Boina.
  oval(2, -90, 60, 20, C.cap);
  oval(2, -100, 6, 6, C.cap);
}
