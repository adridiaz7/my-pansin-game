import { COLORS } from '../../config';
import { box, C, drawGlasses, drawGlassesTip, eye, oval, path, shape, tube, type G } from './items';
import type { LostKind, Sought } from './logic';

/**
 * Lo que se busca y sus imitaciones, dibujado por código en 84×40 y centrado en (0, 0). Solo se ve la
 * mitad que asoma: el detalle que distingue al bueno va siempre hacia `side`.
 */

const L = {
  gum: 0xe0627a,
  bead: 0x8a3b2a,
  pearl: 0xf3ece0,
  sausage: 0xc0503a,
  dough: 0xb9743a,
  steel: 0xa9b4bc,
  mask: 0x2f6fc0,
  sleep: 0xd98ab0,
};

type Draw = (g: G, kind: LostKind, side: number) => void;

function heart(g: G, x: number, y: number, size: number): void {
  g.fillStyle(C.red);
  g.fillCircle(x - size / 2, y, size * 0.6).fillCircle(x + size / 2, y, size * 0.6);
  g.fillTriangle(x - size, y + size * 0.25, x + size, y + size * 0.25, x, y + size * 1.4);
}

/** El diente de oro es la firma de la dentadura buena. */
const teeth: Draw = (g, kind, side) => {
  if (kind === 'decoyA') {
    shape(
      g,
      [
        [-42, 0],
        [-18, -19],
        [0, -11],
        [18, -19],
        [42, 0],
        [18, 19],
        [-18, 19],
      ],
      C.red,
    );
    path(
      g,
      [
        [-34, 0],
        [-12, 4],
        [12, 4],
        [34, 0],
      ],
      5,
      COLORS.ink,
    );
    return;
  }
  if (kind === 'decoyB') {
    box(g, -42, -19, 84, 38, 6, L.steel);
    for (let i = 0; i < 6; i++) g.fillStyle(COLORS.ink).fillRect(-35 + i * 12, -6, 9, 12);
    return;
  }
  box(g, -42, -20, 84, 18, 8, L.gum);
  box(g, -42, 2, 84, 18, 8, L.gum);
  if (kind === 'decoyC') {
    // Colmillos de vampiro.
    for (const x of [-30, 30]) {
      shape(
        g,
        [
          [x - 9, -9],
          [x + 9, -9],
          [x, 16],
        ],
        C.white,
      );
    }
    return;
  }
  for (let i = 0; i < 6; i++) {
    box(g, -39 + i * 13, -11, 13, 11, 2, C.white);
    box(g, -39 + i * 13, 0, 13, 11, 2, C.white);
  }
  // Ocupa las dos filas: de un solo diente no se vería en un móvil.
  if (kind === 'real') box(g, side * 19.5 - 8, -13, 16, 26, 3, C.gold);
};

function cross(g: G, x: number, y: number): void {
  const points = [
    [-4, -13],
    [4, -13],
    [4, -6],
    [10, -6],
    [10, 2],
    [4, 2],
    [4, 15],
    [-4, 15],
    [-4, 2],
    [-10, 2],
    [-10, -6],
    [-4, -6],
  ] as const;
  shape(
    g,
    points.map(([dx, dy]) => [x + dx, y + dy] as const),
    C.gold,
  );
}

function bead(g: G, x: number, y: number, radius: number, color: number): void {
  g.fillStyle(COLORS.ink).fillCircle(x, y, radius + 2);
  g.fillStyle(color).fillCircle(x, y, radius);
}

/** La cruz dorada es la firma del rosario bueno. */
const rosary: Draw = (g, kind, side) => {
  if (kind === 'decoyC') {
    // Un pretzel.
    tube(
      g,
      [
        [-14, 14],
        [16, -8],
        [32, -12],
        [36, 2],
        [22, 14],
        [-22, 14],
        [-36, 2],
        [-32, -12],
        [-16, -8],
        [14, 14],
      ],
      9,
      L.dough,
    );
    return;
  }
  const real = kind === 'real';
  const count = kind === 'decoyB' ? 6 : 14;
  // Con la cruz, el collar se encoge para dejarle sitio.
  const [cx, rx] = real ? [-side * 9, 27] : [0, 35];
  for (let i = 0; i < count; i++) {
    const angle = ((i + 0.5) / count) * Math.PI * 2;
    const x = cx + Math.cos(angle) * rx;
    const y = Math.sin(angle) * 14;
    if (kind === 'decoyB') oval(g, x, y, 27, 14, L.sausage);
    else bead(g, x, y, 5, kind === 'decoyA' ? L.pearl : L.bead);
  }
  if (real) cross(g, side * 31, 2);
};

/** Azul con llamas doradas es la buena; la imitación lleva los colores al revés. */
const mask: Draw = (g, kind) => {
  if (kind === 'decoyA') {
    shape(
      g,
      [
        [-42, -19],
        [42, -19],
        [36, 6],
        [12, 19],
        [-12, 19],
        [-36, 6],
      ],
      C.white,
    );
    for (const x of [-26, 0, 26]) heart(g, x, -5, 7);
    return;
  }
  if (kind === 'decoyB') {
    box(g, -42, -18, 84, 36, 17, L.sleep);
    for (const d of [-1, 1]) {
      path(
        g,
        [
          [d * 10, 0],
          [d * 20, 7],
          [d * 31, 0],
        ],
        4,
        COLORS.ink,
      );
    }
    return;
  }
  const [base, trim] =
    kind === 'decoyC' ? [C.black, C.black] : kind === 'real' ? [L.mask, C.gold] : [C.gold, L.mask];
  shape(
    g,
    [
      [-42, -14],
      [-20, -20],
      [20, -20],
      [42, -14],
      [38, 12],
      [18, 20],
      [-18, 20],
      [-38, 12],
    ],
    base,
  );
  for (const d of [-1, 1]) {
    if (kind !== 'decoyC') {
      shape(
        g,
        [
          [d * 41, -14],
          [d * 20, -19],
          [d * 26, -11],
          [d * 6, -6],
          [d * 8, 8],
          [d * 24, 13],
          [d * 33, 14],
          [d * 38, 10],
        ],
        trim,
      );
    }
    oval(g, d * 20, 0, 20, 13, C.white);
    eye(g, d * 20, 0, 7);
  }
};

const DRAW: Record<Sought, Draw> = { glasses: drawGlasses, teeth, rosary, mask };

export function drawLost(g: G, sought: Sought, kind: LostKind, side: number): void {
  DRAW[sought](g, kind, side);
}

const TIP_COLORS: Record<Exclude<Sought, 'glasses'>, Record<LostKind, number>> = {
  teeth: { real: L.gum, twin: L.gum, decoyA: C.red, decoyB: L.steel, decoyC: L.gum },
  rosary: {
    real: L.bead,
    twin: L.bead,
    decoyA: L.pearl,
    decoyB: L.sausage,
    decoyC: L.dough,
  },
  mask: { real: L.mask, twin: C.gold, decoyA: C.white, decoyB: L.sleep, decoyC: C.black },
};

/** La punta que sobresale de un bulto, desde su centro hasta `end`, con la misma firma que el objeto. */
export function drawTip(g: G, sought: Sought, kind: LostKind, side: number, end: number): void {
  if (sought === 'glasses') {
    drawGlassesTip(g, kind, side, end);
    return;
  }
  const color = TIP_COLORS[sought][kind];
  const tip = side * end;
  if (sought === 'rosary' && kind !== 'decoyB' && kind !== 'decoyC') {
    for (let x = 30; x <= end - (kind === 'real' ? 12 : 0); x += 11) bead(g, side * x, 0, 5, color);
    if (kind === 'real') cross(g, tip - side * 2, 4);
    return;
  }
  tube(
    g,
    [
      [0, 0],
      [tip, 0],
    ],
    sought === 'teeth' ? 14 : 11,
    color,
  );
  if (sought === 'teeth') {
    if (kind === 'real' || kind === 'twin') {
      box(g, tip - 8, 2, 15, 18, 3, kind === 'real' ? C.gold : C.white);
    } else if (kind === 'decoyC') {
      shape(
        g,
        [
          [tip - 8, 4],
          [tip + 7, 4],
          [tip, 26],
        ],
        C.white,
      );
    }
  } else if (sought === 'mask') {
    if (kind === 'real' || kind === 'twin') {
      // Los cordones acaban en una borla del otro color.
      oval(g, tip, 4, 18, 22, kind === 'real' ? C.gold : L.mask);
    } else if (kind === 'decoyA') heart(g, tip - side * 6, -3, 5);
  }
}
