import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import type { LostKind, ItemKind } from './logic';

/**
 * Los trastos y las gafas, dibujados por código hasta que haya imágenes. Cada uno se pinta centrado en
 * (0, 0): un trasto cabe en 92×76 y unas gafas en 84×40.
 */

export type G = Phaser.GameObjects.Graphics;
export type Points = readonly (readonly [number, number])[];

const INK = 4;
export const C = {
  white: 0xfff6e6,
  grey: 0x9a949c,
  pink: 0xe58c8a,
  blue: 0x4f86c6,
  glass: 0xbfe0ea,
  red: 0xd0302a,
  gold: 0xf0c040,
  black: 0x2a2220,
};

/** Los trastos, en tonos apagados: el rojo y el dorado de las gafas buenas son lo único que destaca. */
const T = {
  white: 0xd9cdb8,
  yellow: 0xb8985a,
  orange: 0xa8714a,
  grey: 0x857f80,
  pink: 0xb58a80,
  blue: 0x66788a,
  green: 0x74805c,
  teal: 0x637f7a,
  terracotta: 0x8f6248,
  gold: 0xa88c52,
};

const ink = (g: G, width = INK) => g.lineStyle(width, COLORS.ink);

export function oval(g: G, x: number, y: number, w: number, h: number, color: number): void {
  g.fillStyle(color).fillEllipse(x, y, w, h);
  ink(g).strokeEllipse(x, y, w, h);
}

export function box(
  g: G,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  color: number,
): void {
  g.fillStyle(color).fillRoundedRect(x, y, w, h, r);
  ink(g).strokeRoundedRect(x, y, w, h, r);
}

export function shape(g: G, points: Points, color: number): void {
  const list = points.map(([x, y]) => new Phaser.Math.Vector2(x, y));
  g.fillStyle(color).fillPoints(list, true);
  ink(g).strokePoints(list, true, true);
}

export function eye(g: G, x: number, y: number, size = 7): void {
  g.fillStyle(COLORS.ink).fillCircle(x, y, size / 2);
}

export function path(g: G, points: Points, width: number, color: number): void {
  const list = points.map(([x, y]) => new Phaser.Math.Vector2(x, y));
  g.lineStyle(width, color).strokePoints(list, false, false);
}

/** Trazo grueso de color con borde de tinta. */
export function tube(g: G, points: Points, width: number, color: number): void {
  path(g, points, width + INK * 2, COLORS.ink);
  path(g, points, width, color);
}

const ITEMS: Record<ItemKind, (g: G) => void> = {
  duck(g) {
    oval(g, -6, 12, 76, 48, T.yellow);
    oval(g, 16, -14, 44, 42, T.yellow);
    shape(
      g,
      [
        [32, -18],
        [46, -10],
        [32, -2],
      ],
      T.orange,
    );
    eye(g, 22, -20, 9);
    path(
      g,
      [
        [-26, 8],
        [-10, 20],
        [10, 14],
      ],
      INK,
      COLORS.ink,
    );
  },
  cat(g) {
    shape(
      g,
      [
        [-38, -4],
        [-34, -37],
        [-10, -22],
      ],
      T.grey,
    );
    shape(
      g,
      [
        [38, -4],
        [34, -37],
        [10, -22],
      ],
      T.grey,
    );
    oval(g, 0, 6, 84, 62, T.grey);
    oval(g, -17, -2, 20, 22, T.yellow);
    oval(g, 17, -2, 20, 22, T.yellow);
    g.fillStyle(COLORS.ink).fillEllipse(-17, -2, 6, 17).fillEllipse(17, -2, 6, 17);
    shape(
      g,
      [
        [-6, 13],
        [6, 13],
        [0, 20],
      ],
      T.pink,
    );
    for (const side of [-1, 1]) {
      path(
        g,
        [
          [side * 14, 20],
          [side * 44, 15],
        ],
        2,
        COLORS.ink,
      );
      path(
        g,
        [
          [side * 14, 24],
          [side * 42, 28],
        ],
        2,
        COLORS.ink,
      );
    }
  },
  teeth(g) {
    box(g, -42, -34, 84, 30, 14, T.pink);
    box(g, -42, 6, 84, 30, 14, T.pink);
    for (let i = 0; i < 5; i++) {
      box(g, -35 + i * 14, -14, 14, 15, 3, T.white);
      box(g, -35 + i * 14, 2, 14, 14, 3, T.white);
    }
  },
  pants(g) {
    shape(
      g,
      [
        [-38, -32],
        [38, -32],
        [45, 32],
        [10, 36],
        [0, 6],
        [-10, 36],
        [-45, 32],
      ],
      T.white,
    );
    box(g, -39, -36, 78, 13, 4, T.blue);
    for (const [x, y] of [
      [-22, -6],
      [20, -8],
      [-26, 20],
      [27, 19],
    ] as const) {
      g.fillStyle(T.pink);
      g.fillCircle(x - 4, y, 5).fillCircle(x + 4, y, 5);
      g.fillTriangle(x - 9, y + 2, x + 9, y + 2, x, y + 12);
    }
  },
  fish(g) {
    shape(
      g,
      [
        [18, 0],
        [46, -30],
        [40, 0],
        [46, 30],
      ],
      T.orange,
    );
    oval(g, -8, 0, 74, 56, T.orange);
    oval(g, -26, -8, 22, 22, T.white);
    eye(g, -28, -8, 9);
    path(
      g,
      [
        [-44, 8],
        [-34, 12],
        [-28, 8],
      ],
      INK,
      COLORS.ink,
    );
    path(
      g,
      [
        [2, -16],
        [10, 0],
        [2, 16],
      ],
      INK,
      COLORS.ink,
    );
  },
  potty(g) {
    tube(
      g,
      [
        [24, -10],
        [43, -8],
        [43, 12],
        [22, 18],
      ],
      8,
      T.white,
    );
    shape(
      g,
      [
        [-40, -12],
        [28, -12],
        [30, 8],
        [20, 28],
        [4, 35],
        [-18, 35],
        [-34, 26],
        [-42, 8],
      ],
      T.white,
    );
    oval(g, -6, -14, 84, 32, T.blue);
    g.fillStyle(T.yellow).fillEllipse(-6, -13, 62, 17);
    ink(g, 2).strokeEllipse(-6, -13, 62, 17);
    g.fillStyle(T.white).fillCircle(-16, -15, 3).fillCircle(8, -12, 4);
  },
  sock(g) {
    shape(
      g,
      [
        [0, -37],
        [40, -37],
        [40, 8],
        [18, 36],
        [-28, 36],
        [-44, 22],
        [-32, 6],
        [0, 2],
      ],
      T.green,
    );
    for (const y of [-24, -8])
      path(
        g,
        [
          [2, y],
          [38, y],
        ],
        8,
        T.white,
      );
    path(
      g,
      [
        [-30, 10],
        [-20, 34],
      ],
      8,
      T.white,
    );
    box(g, -3, -39, 46, 10, 4, T.white);
  },
  clock(g) {
    oval(g, -27, -25, 28, 22, T.gold);
    oval(g, 27, -25, 28, 22, T.gold);
    path(
      g,
      [
        [-24, 28],
        [-32, 37],
      ],
      8,
      COLORS.ink,
    );
    path(
      g,
      [
        [24, 28],
        [32, 37],
      ],
      8,
      COLORS.ink,
    );
    oval(g, 0, 3, 70, 68, T.teal);
    oval(g, 0, 3, 50, 48, T.white);
    path(
      g,
      [
        [0, -14],
        [0, 3],
        [13, 10],
      ],
      5,
      COLORS.ink,
    );
  },
  cheese(g) {
    shape(
      g,
      [
        [-44, 2],
        [40, -34],
        [44, 2],
      ],
      T.gold,
    );
    box(g, -44, 2, 88, 32, 4, T.yellow);
    for (const [x, y, size] of [
      [-24, 18, 15],
      [6, 14, 11],
      [28, 23, 13],
      [18, -10, 10],
    ] as const) {
      oval(g, x, y, size, size, T.orange);
    }
  },
  cactus(g) {
    tube(
      g,
      [
        [-10, 4],
        [-32, 2],
        [-32, -18],
      ],
      14,
      T.green,
    );
    tube(
      g,
      [
        [10, -4],
        [32, -6],
        [32, -24],
      ],
      14,
      T.green,
    );
    box(g, -15, -37, 30, 56, 15, T.green);
    for (const [x, y] of [
      [-5, -22],
      [6, -10],
      [-4, 2],
    ] as const) {
      path(
        g,
        [
          [x - 4, y - 3],
          [x, y],
          [x + 4, y - 3],
        ],
        2,
        COLORS.ink,
      );
    }
    box(g, -34, 12, 68, 24, 5, T.terracotta);
  },
};

export function drawItem(g: G, kind: ItemKind): void {
  ITEMS[kind](g);
}

/** La cadenita de cuentas doradas: la firma de las gafas buenas. */
export function chain(g: G, points: Points): void {
  for (const [x, y] of points) {
    g.fillStyle(COLORS.ink).fillCircle(x, y, 5);
    g.fillStyle(C.gold).fillCircle(x, y, 3);
  }
}

/** `side` es el lado por el que asoman: hacia ahí cae la cadena. */
export function drawGlasses(g: G, kind: LostKind, side: number): void {
  const s = side;
  if (kind === 'real' || kind === 'twin') {
    for (const d of [-1, 1]) {
      shape(
        g,
        [
          [d * 4, -10],
          [d * 45, -23],
          [d * 39, 9],
          [d * 25, 18],
          [d * 8, 11],
        ],
        C.red,
      );
      shape(
        g,
        [
          [d * 10, -6],
          [d * 34, -12],
          [d * 31, 6],
          [d * 22, 11],
          [d * 12, 6],
        ],
        C.glass,
      );
      path(
        g,
        [
          [d * 16, -3],
          [d * 24, -7],
        ],
        3,
        C.white,
      );
    }
    tube(
      g,
      [
        [-7, -6],
        [7, -6],
      ],
      4,
      C.red,
    );
    if (kind === 'real') {
      chain(g, [
        [s * 45, -15],
        [s * 48, -5],
        [s * 47, 5],
        [s * 43, 14],
        [s * 36, 21],
        [s * 27, 25],
      ]);
    }
  } else if (kind === 'decoyA') {
    tube(
      g,
      [
        [-48, -2],
        [48, -2],
      ],
      9,
      C.black,
    );
    box(g, -38, -19, 76, 38, 14, C.blue);
    box(g, -30, -12, 26, 23, 9, C.glass);
    box(g, 4, -12, 26, 23, 9, C.glass);
  } else if (kind === 'decoyB') {
    for (const d of [-1, 1]) {
      g.fillStyle(C.glass).fillCircle(d * 23, -5, 16);
      g.lineStyle(7, C.black).strokeCircle(d * 23, -5, 17);
      shape(
        g,
        [
          [0, 14],
          [d * 20, 10],
          [d * 38, 20],
          [d * 18, 25],
        ],
        C.black,
      );
      tube(
        g,
        [
          [d * 8, -18],
          [d * 34, -24],
        ],
        5,
        C.black,
      );
    }
    oval(g, 0, 4, 22, 28, C.pink);
  } else {
    oval(g, s * 14, -2, 46, 46, C.gold);
    oval(g, s * 14, -2, 30, 30, C.glass);
    path(
      g,
      [
        [s * 6, -6],
        [s * 14, -12],
      ],
      3,
      C.white,
    );
    path(
      g,
      [
        [s * -8, 4],
        [s * -26, 18],
        [s * -42, 10],
      ],
      3,
      COLORS.ink,
    );
  }
}

/** La patilla que asoma de un bulto, desde su centro hasta `end`, hacia `side`. */
export function drawGlassesTip(g: G, kind: LostKind, side: number, end: number): void {
  const colors: Record<LostKind, number> = {
    real: C.red,
    twin: C.red,
    decoyA: C.blue,
    decoyB: C.black,
    decoyC: C.grey,
  };
  const tip = side * end;
  tube(
    g,
    [
      [0, 0],
      [tip - side * 10, 0],
      [tip, 12],
    ],
    8,
    colors[kind],
  );
  if (kind === 'real') {
    chain(g, [
      [tip, 15],
      [tip - side * 5, 22],
      [tip - side * 14, 26],
      [tip - side * 23, 27],
    ]);
  }
}
