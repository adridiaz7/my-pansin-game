/**
 * Sobre qué se juega con cada jefe: una superficie de su mundo en vez de la madera del mostrador.
 * Se pintan por código, una sola vez, en una textura al doble de tamaño. Para añadir otra: una función
 * que la pinte y su línea en `SURFACES`.
 */
import type * as Phaser from 'phaser';
import { COLORS, RENDER_SCALE } from '../../config';
import type { BossId } from '../../core/bosses';
import { createRng } from '../../core/rng';

/** El pincel: el lienzo 2D del navegador, ya en píxeles de juego. */
type Brush = CanvasRenderingContext2D;
type Spot = readonly [x: number, y: number];

/**
 * Hasta dónde puede pintar una superficie: algo más que la zona de juego, sin llegar al jefe (x < 300).
 * Por la derecha asoma en las pantallas alargadas.
 */
const BOX = { x: 296, y: 80, width: 680, height: 460 };

const css = (color: number) => `#${color.toString(16).padStart(6, '0')}`;
const INK = css(COLORS.ink);
const CREAM = css(COLORS.flour);
const GOLD = css(COLORS.timer);
const BRASS = css(COLORS.counterEdge);
const shade = (alpha: number) => `rgba(30, 19, 15, ${alpha})`;
const light = (alpha: number) => `rgba(247, 220, 192, ${alpha})`;

function trace(g: Brush, points: readonly Spot[]): void {
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.closePath();
}

/** Una mancha de color plano; con `ink`, con su contorno de tinta. */
function shape(g: Brush, points: readonly Spot[], fill: string, ink = 0): void {
  trace(g, points);
  g.fillStyle = fill;
  g.fill();
  if (!ink) return;
  g.strokeStyle = INK;
  g.lineWidth = ink;
  g.stroke();
}

function oval(g: Brush, [x, y]: Spot, rx: number, ry: number, fill: string, ink = 0, turn = 0) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  g.fillStyle = fill;
  g.fill();
  if (!ink) return;
  g.strokeStyle = INK;
  g.lineWidth = ink;
  g.stroke();
}

function line(g: Brush, points: readonly Spot[], color: string, width: number): void {
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke();
}

/** Una línea con su contorno: primero la tinta, algo más ancha. */
function inked(g: Brush, points: readonly Spot[], color: string, width: number): void {
  line(g, points, INK, width + 5);
  line(g, points, color, width);
}

/** Lo que se pinte dentro no se sale de la forma. */
function within(g: Brush, points: readonly Spot[], paint: () => void): void {
  g.save();
  trace(g, points);
  g.clip();
  paint();
  g.restore();
}

/** El grano de papel de los fondos: motas claras y oscuras, siempre las mismas. */
function grain(g: Brush, seed: string, count: number): void {
  const rng = createRng(seed);
  for (let i = 0; i < count; i++) {
    const x = BOX.x + rng.next() * BOX.width;
    const y = BOX.y + rng.next() * BOX.height;
    g.fillStyle = i % 2 ? shade(0.13) : light(0.09);
    g.fillRect(x, y, 1 + rng.next() * 1.5, 1);
  }
}

/** La trama de puntos del cómic, para las sombras: se van haciendo pequeños. */
function halftone(g: Brush, x: number, width: number, top: number, bottom: number): void {
  const step = 9;
  for (let row = 0; top + row * step < bottom; row++) {
    for (let i = 0; i * step < Math.abs(width); i++) {
      const at = x + Math.sign(width) * (i * step + (row % 2) * (step / 2));
      const r = 2.4 * (1 - (i * step) / Math.abs(width));
      oval(g, [at, top + row * step], r, r, shade(0.22));
    }
  }
}

// ---------------------------------------------------------------- El alcalde

const CLOTH = { top: '#8a3a40', side: '#6e2a30', fold: '#551f26', lit: '#9a474a' };

/** La mesa de plenos de la asociación: tapete granate con ribete dorado y los trastos del presidente. */
function plenaryTable(g: Brush): void {
  const top: Spot[] = [
    [316, 126],
    [940, 126],
    [956, 517],
    [303, 517],
  ];
  // La sombra que echa en la pared.
  shape(
    g,
    [
      [318, 136],
      [956, 136],
      [974, 540],
      [306, 540],
    ],
    shade(0.3),
  );

  // La caída del tapete: ondas, pliegues y flecos dorados.
  const hem: Spot[] = [];
  for (let x = 303; x <= 956; x += 4) {
    hem.push([x, 533 + Math.abs(Math.sin(((x - 303) / 93) * Math.PI)) * -5 + 3]);
  }
  const drop: Spot[] = [[303, 515], [956, 515], ...hem.reverse()];
  shape(g, drop, CLOTH.side, 3);
  within(g, drop, () => {
    for (let x = 303 + 93; x < 956; x += 93) {
      shape(
        g,
        [
          [x - 4, 517],
          [x + 4, 517],
          [x + 20, 540],
          [x - 20, 540],
        ],
        CLOTH.fold,
      );
      line(
        g,
        [
          [x - 5, 517],
          [x - 22, 540],
        ],
        light(0.16),
        3,
      );
    }
  });
  for (const [x, y] of hem) {
    if ((x - 303) % 8 !== 0) continue;
    inked(
      g,
      [
        [x, y - 1],
        [x, y + 5],
      ],
      GOLD,
      3,
    );
  }
  line(g, hem, INK, 7);
  line(g, hem, BRASS, 3);

  shape(g, top, CLOTH.top);
  within(g, top, () => {
    // La luz entra por arriba a la izquierda.
    shape(
      g,
      [
        [296, 120],
        [610, 120],
        [296, 420],
      ],
      light(0.05),
    );
    halftone(g, 954, -70, 132, 512);
    // Las marcas de haber estado doblado en un cajón.
    for (const x of [470, 790]) {
      line(
        g,
        [
          [x, 126],
          [x + (x - 628) * 0.03, 517],
        ],
        shade(0.16),
        3,
      );
      line(
        g,
        [
          [x + 3, 126],
          [x + 3 + (x - 628) * 0.03, 517],
        ],
        light(0.1),
        2,
      );
    }
    grain(g, 'tapete', 5200);
  });
  trace(g, top);
  g.strokeStyle = INK;
  g.lineWidth = 4;
  g.stroke();

  // El ribete dorado, con un pespunte y un rombo en cada esquina.
  const ribbon: Spot[] = [
    [329, 138],
    [928, 138],
    [942, 506],
    [316, 506],
  ];
  const loop = [...ribbon, ribbon[0]!];
  line(g, loop, INK, 9);
  line(g, loop, BRASS, 5);
  g.setLineDash([7, 6]);
  line(g, loop, GOLD, 2);
  g.setLineDash([]);
  for (const [x, y] of ribbon) {
    shape(
      g,
      [
        [x, y - 10],
        [x + 10, y],
        [x, y + 10],
        [x - 10, y],
      ],
      GOLD,
      3,
    );
    oval(g, [x, y], 2.5, 2.5, CLOTH.side);
  }

  microphone(g);
  g.save();
  // Dentro de la mesa: más arriba la taparía el bocadillo de sus órdenes.
  g.translate(2, 34);
  handBell(g);
  g.restore();
  paper(g, [352, 483], -0.22);
  paper(g, [364, 489], 0.08, true);
  paper(g, [899, 486], 0.2);
  paper(g, [889, 490], -0.1, true);
  rubberStamp(g, [920, 448]);
}

/** El micrófono de mesa, al fondo a la derecha, mirando al presidente. */
function microphone(g: Brush): void {
  oval(g, [908, 146], 30, 9, shade(0.35));
  oval(g, [902, 141], 25, 9, '#444046', 3);
  oval(g, [902, 138], 17, 5, '#7c7876', 2);
  inked(
    g,
    [
      [902, 137],
      [901, 112],
      [884, 101],
    ],
    '#a09a92',
    5,
  );
  oval(g, [874, 97], 19, 13, '#5e5a5e', 3, 0.35);
  for (const dx of [-8, -1, 6]) {
    line(
      g,
      [
        [874 + dx + 4, 87],
        [874 + dx - 4, 107],
      ],
      INK,
      1.5,
    );
  }
  oval(g, [868, 91], 5, 3, light(0.7), 0, 0.35);
}

/** La campanilla para pedir silencio. */
function handBell(g: Brush): void {
  oval(g, [352, 146], 25, 7, shade(0.35));
  inked(
    g,
    [
      [346, 118],
      [346, 101],
    ],
    '#6e4528',
    8,
  );
  oval(g, [346, 100], 6, 6, '#8c5a32', 2.5);
  g.beginPath();
  g.moveTo(326, 141);
  g.quadraticCurveTo(334, 136, 334, 128);
  g.quadraticCurveTo(336, 115, 346, 115);
  g.quadraticCurveTo(356, 115, 358, 128);
  g.quadraticCurveTo(358, 136, 366, 141);
  g.closePath();
  g.fillStyle = BRASS;
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 3;
  g.stroke();
  line(
    g,
    [
      [338, 134],
      [339, 122],
      [344, 119],
    ],
    light(0.85),
    3,
  );
  line(
    g,
    [
      [327, 140],
      [365, 140],
    ],
    INK,
    4,
  );
}

/** Un folio del acta; con `sealed`, sellado y lacrado. */
function paper(g: Brush, [x, y]: Spot, turn: number, sealed = false): void {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  const sheet: Spot[] = [
    [-27, -19],
    [27, -19],
    [27, 19],
    [-27, 19],
  ];
  shape(
    g,
    sheet.map(([px, py]): Spot => [px + 3, py + 4]),
    shade(0.3),
  );
  shape(g, sheet, '#e8d0ae', 2.5);
  if (sealed) {
    for (const [i, width] of [34, 40, 28, 18].entries()) {
      line(
        g,
        [
          [-21, -11 + i * 7],
          [-21 + width, -11 + i * 7],
        ],
        '#7c7876',
        2,
      );
    }
    g.beginPath();
    g.arc(13, 8, 10, 0, Math.PI * 2);
    g.strokeStyle = '#34485a';
    g.lineWidth = 2.5;
    g.stroke();
    oval(g, [13, 8], 4, 4, '#34485a');
  }
  g.restore();
}

/** El tampón, que sin sello no hay acta que valga. */
function rubberStamp(g: Brush, [x, y]: Spot): void {
  oval(g, [x + 4, y + 15], 19, 6, shade(0.35));
  shape(
    g,
    [
      [x - 15, y + 3],
      [x + 15, y + 3],
      [x + 17, y + 14],
      [x - 17, y + 14],
    ],
    '#8c5a32',
    3,
  );
  shape(
    g,
    [
      [x - 5, y - 10],
      [x + 5, y - 10],
      [x + 4, y + 3],
      [x - 4, y + 3],
    ],
    '#6e4528',
    3,
  );
  oval(g, [x, y - 14], 10, 8, '#a8743e', 3);
  oval(g, [x - 3, y - 17], 3, 2, light(0.7));
}

// ---------------------------------------------------------------- El bohemio

const PRINT = {
  // Azul verdoso, como las puertas de la aldea: su bata es fucsia y los muslos, naranjas.
  field: '#3d6f6b',
  deep: '#1d3a40',
  marigold: '#c4813a',
  pink: '#b25a6c',
};

/** Las esquinas de la tela, extendida en el suelo: la de atrás, algo más estrecha. */
const CORNERS: readonly Spot[] = [
  [326, 128],
  [932, 128],
  [948, 529],
  [310, 529],
];

/** El mismo cuadrilátero, metido hacia dentro por cada lado. */
const inset = (side: number, back: number, front: number): Spot[] => {
  const [a, b, c, d] = CORNERS as [Spot, Spot, Spot, Spot];
  return [
    [a[0] + side, a[1] + back],
    [b[0] - side, b[1] + back],
    [c[0] - side, c[1] - front],
    [d[0] + side, d[1] - front],
  ];
};

/** Los puntos de un lado, cada `step` más o menos, con la ondulación de una tela puesta en tierra. */
function along(from: Spot, to: Spot, step: number, wave = 0): Spot[] {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const length = Math.hypot(dx, dy);
  const count = Math.max(1, Math.round(length / step));
  return Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count;
    const off = Math.sin(t * length * 0.045) * wave * Math.sin(t * Math.PI);
    return [from[0] + dx * t - (dy / length) * off, from[1] + dy * t + (dx / length) * off];
  });
}

const sides = (points: readonly Spot[]) =>
  points.map((from, i) => [from, points[(i + 1) % points.length]!] as const);

/** Un fleco: hilos anudados que salen de un borde hacia `dx, dy`. */
function fringe(g: Brush, edge: readonly Spot[], dx: number, dy: number): void {
  const rng = createRng(`flecos/${dx}/${dy}`);
  for (const [x, y] of edge) {
    const sway = (rng.next() - 0.5) * 5;
    inked(
      g,
      [
        [x, y],
        [x + dx + (dy ? sway : 0), y + dy + (dx ? sway : 0)],
      ],
      CREAM,
      2,
    );
    oval(g, [x + dx * 0.3, y + dy * 0.3], 2.6, 2.6, PRINT.marigold);
  }
}

/** La lágrima de los estampados indios, con la punta doblada. */
function paisley(g: Brush, [x, y]: Spot, size: number, turn: number): void {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.scale(size, size);
  g.beginPath();
  g.moveTo(2, -9);
  g.bezierCurveTo(-3, -6, -8, -1, -6, 4);
  g.bezierCurveTo(-4, 10, 6, 9, 7, 2);
  g.bezierCurveTo(8, -4, 4, -6, 2, -9);
  g.closePath();
  g.fillStyle = PRINT.marigold;
  g.fill();
  oval(g, [0, 2], 3, 3, CREAM);
  oval(g, [0, 2], 1.3, 1.3, PRINT.deep);
  g.restore();
}

/** Una flor de cuatro pétalos, como estampada con taco de madera. */
function flower(g: Brush, [x, y]: Spot, size: number, color: string): void {
  for (const [dx, dy] of [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ] as const) {
    oval(g, [x + dx * size, y + dy * size], size * 0.7, size * 0.7, color);
  }
  oval(g, [x, y], size * 0.55, size * 0.55, PRINT.field);
}

/** La tela estampada que el bohemio ha tirado en mitad de la aldea. */
function printedCloth(g: Brush): void {
  const outline = sides(CORNERS).flatMap(([from, to]) => along(from, to, 8, 3));
  shape(
    g,
    outline.map(([x, y]): Spot => [x + 8, y + 7]),
    shade(0.3),
  );
  const [a, b, c, d] = CORNERS as [Spot, Spot, Spot, Spot];
  fringe(g, along(d, c, 9, 3).slice(1, -1), 0, 10);
  fringe(g, along(a, d, 10, 3).slice(1, -1), -10, 0);
  fringe(g, along(b, c, 10, -3).slice(1, -1), 11, 0);
  shape(g, outline, PRINT.marigold, 4);

  within(g, outline, () => {
    // Sierra de la orilla.
    for (const [from, to] of sides(inset(2, 2, 2))) {
      const points = along(from, to, 12);
      const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
      const length = Math.hypot(dx, dy);
      const [nx, ny] = [-dy / length, dx / length];
      points.slice(1).forEach((end, i) => {
        const start = points[i]!;
        const tip: Spot = [(start[0] + end[0]) / 2 + nx * 6, (start[1] + end[1]) / 2 + ny * 6];
        shape(g, [start, end, tip], PRINT.deep);
      });
    }

    // La cenefa oscura, con sus lágrimas y flores.
    const band = inset(8, 8, 7);
    shape(g, band, PRINT.deep, 2);
    const middle = inset(14, 14, 13);
    for (const [index, [from, to]] of sides(middle).entries()) {
      const points = along(from, to, 34);
      const flat = index % 2 === 0;
      const size = flat ? (index === 0 ? 0.58 : 0.55) : 0.66;
      points.slice(0, -1).forEach((at, i) => {
        if (i === 0) flower(g, at, 4, CREAM);
        else if (i % 2) paisley(g, at, size, (index * Math.PI) / 2 + (i % 4 === 1 ? 1.2 : -1.2));
        else flower(g, at, 2.5, PRINT.pink);
      });
    }

    const rim = inset(20, 20, 19);
    const field = inset(24, 24, 23);
    shape(g, rim, PRINT.pink, 2);
    g.setLineDash([2, 7]);
    line(g, [...inset(22, 22, 21), inset(22, 22, 21)[0]!], CREAM, 2);
    g.setLineDash([]);
    shape(g, field, PRINT.field, 2);

    within(g, field, () => {
      // El centro, tranquilo: el estampado apenas se nota.
      g.globalAlpha = 0.17;
      for (let row = 0; row < 9; row++) {
        for (let i = 0; i < 12; i++) {
          const at: Spot = [366 + i * 52 + (row % 2) * 26, 170 + row * 42];
          if ((row + i) % 2) flower(g, at, 3.4, CREAM);
          else oval(g, at, 3, 3, PRINT.marigold);
        }
      }
      g.globalAlpha = 0.09;
      for (const [radius, petals] of [
        [44, 8],
        [88, 16],
        [132, 24],
      ] as const) {
        for (let i = 0; i < petals; i++) {
          const angle = (i / petals) * Math.PI * 2;
          const at: Spot = [629 + Math.cos(angle) * radius * 1.3, 330 + Math.sin(angle) * radius];
          oval(g, at, 13, 6, CREAM, 0, angle);
        }
      }
      // Los hilos que separan las vueltas, para que sea un estampado y no un destello.
      for (const radius of [66, 110, 156]) {
        g.beginPath();
        g.ellipse(629, 330, radius * 1.3, radius, 0, 0, Math.PI * 2);
        g.strokeStyle = CREAM;
        g.lineWidth = 2;
        g.stroke();
      }
      g.globalAlpha = 1;
    });

    // Las arrugas de la tela y el lado que queda a la sombra.
    for (const [from, to] of [
      [
        [320, 205],
        [392, 130],
      ],
      [
        [948, 420],
        [846, 529],
      ],
      [
        [313, 452],
        [368, 529],
      ],
    ] as const) {
      line(g, [from, to], shade(0.2), 7);
      line(
        g,
        [
          [from[0] + 6, from[1] + 3],
          [to[0] + 6, to[1] + 3],
        ],
        light(0.13),
        3,
      );
    }
    halftone(g, 950, -56, 136, 524);
    grain(g, 'tela', 6000);
  });
  trace(g, outline);
  g.strokeStyle = INK;
  g.lineWidth = 4;
  g.stroke();

  // Piedras para que no se la lleve el aire y flores caídas de las guirnaldas: está en el suelo.
  stone(g, [334, 133], 17, -0.2);
  stone(g, [922, 132], 15, 0.3);
  for (const [at, size] of [
    [[905, 148], 4],
    [[936, 236], 3.5],
    [[322, 300], 3.5],
    [[862, 523], 4],
    [[884, 531], 3],
  ] as const) {
    oval(g, at, size * 2, size * 2, INK);
    flower(g, at, size, GOLD);
    oval(g, at, size * 0.6, size * 0.6, PRINT.marigold);
  }
}

/** Un canto del camino. */
function stone(g: Brush, [x, y]: Spot, size: number, turn: number): void {
  oval(g, [x + 5, y + 7], size, size * 0.55, shade(0.4), 0, turn);
  oval(g, [x, y], size, size * 0.68, '#7c7876', 3, turn);
  oval(g, [x - size * 0.25, y - size * 0.22], size * 0.45, size * 0.2, light(0.45), 0, turn);
}

// ---------------------------------------------------------------- La tabla

/** Los jefes que no salen aquí juegan sobre la madera del mostrador. */
const SURFACES: Partial<Record<BossId, (g: Brush) => void>> = {
  alcalde: plenaryTable,
  bohemio: printedCloth,
};

/** La superficie de ese jefe, ya puesta en su sitio; `undefined` si no tiene. */
export function bossSurface(scene: Phaser.Scene, id: BossId): Phaser.GameObjects.Image | undefined {
  const paint = SURFACES[id];
  if (!paint) return undefined;
  const key = `jefe_superficie_${id}`;
  if (!scene.textures.exists(key)) {
    const texture = scene.textures.createCanvas(
      key,
      BOX.width * RENDER_SCALE,
      BOX.height * RENDER_SCALE,
    )!;
    const g = texture.getContext();
    g.scale(RENDER_SCALE, RENDER_SCALE);
    g.translate(-BOX.x, -BOX.y);
    g.lineJoin = 'round';
    paint(g);
    texture.refresh();
  }
  return scene.add
    .image(BOX.x, BOX.y, key)
    .setOrigin(0)
    .setScale(1 / RENDER_SCALE);
}
