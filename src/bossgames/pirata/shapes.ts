/**
 * Las siluetas del humo: cada una es un solo trazo, en píxeles de juego alrededor de su centro. Aquí se
 * colocan en la mesa y se reparten en puntos. Sin Phaser.
 */
import { pick, type Rng } from '../../core/rng';
import type { Point, Rect } from '../../ui/coords';

/** Donde se dibuja: deja libres el jefe, el pedido y el barco, y la franja de arriba para los avisos. */
export const AREA: Rect = { x: 330, y: 154, width: 456, height: 330 };
/** Distancia entre punto y punto. */
export const SPACING = 16;

export type ShapeName =
  | 'tableta'
  | 'taza'
  | 'pan'
  | 'pez'
  | 'barco'
  | 'botella'
  | 'estrella'
  | 'sombrero'
  | 'calavera'
  | 'peineta';

export const LEARN_SHAPES: readonly ShapeName[] = ['tableta', 'taza', 'pan'];
export const TWIST_SHAPES: readonly ShapeName[] = [
  'pez',
  'barco',
  'botella',
  'estrella',
  'sombrero',
  'calavera',
];
export const FINALE_SHAPE: ShapeName = 'peineta';

type Path = [number, number][];

/** Un arco de elipse, en radianes: 0 a la derecha y π/2 abajo. */
const arc = (cx: number, cy: number, rx: number, ry: number, from: number, to: number): Path =>
  Array.from({ length: 13 }, (_, i) => {
    const angle = from + ((to - from) * i) / 12;
    return [cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry];
  });

const PI = Math.PI;

const PATHS: Record<ShapeName, Path> = {
  tableta: [
    [-95, -60],
    [95, -60],
    [95, 60],
    [-95, 60],
    [-95, -60],
  ],
  // El asa, la boca, el culo y la pared de la izquierda, entera: sin ella parecería una flecha.
  taza: [
    ...arc(-62, -2, 56, 36, PI / 2, (PI * 3) / 2),
    [-62, -65],
    [86, -65],
    [86, 45],
    [60, 68],
    [-36, 68],
    [-62, 45],
    [-62, -38],
  ],
  pan: [...arc(0, 45, 115, 108, PI, 2 * PI), [-115, 45]],
  pez: [
    [-135, 0],
    ...arc(-10, 0, 100, 74, PI * 1.2, PI * 1.82),
    [135, -65],
    [135, 65],
    ...arc(-10, 0, 100, 74, PI * 0.18, PI * 0.8),
    [-135, 0],
  ],
  barco: [
    [-135, 45],
    [-4, 45],
    [-4, -105],
    [100, 15],
    [-4, 15],
    [-4, 45],
    [135, 45],
    [88, 100],
    [-90, 100],
    [-135, 45],
  ],
  botella: [
    [-22, -115],
    [22, -115],
    [22, -62],
    [58, -20],
    [58, 115],
    [-58, 115],
    [-58, -20],
    [-22, -62],
    [-22, -115],
  ],
  estrella: Array.from({ length: 11 }, (_, i): [number, number] => {
    const radius = i % 2 ? 58 : 132;
    const angle = -PI / 2 + (i * PI) / 5;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius + 12];
  }),
  // El sombrero de tres picos.
  sombrero: [
    [-155, 15],
    [-95, -5],
    ...arc(0, -5, 82, 92, PI, 2 * PI),
    [95, -5],
    [155, 15],
    [70, 68],
    [0, 45],
    [-70, 68],
    [-155, 15],
  ],
  calavera: [
    [-58, 58],
    ...arc(0, -20, 100, 92, PI * 0.78, PI * 2.22),
    [58, 58],
    [58, 112],
    [20, 112],
    [20, 80],
    [-20, 80],
    [-20, 112],
    [-58, 112],
    [-58, 58],
  ],
  // Una mano con el dedo de en medio bien tieso: se entiende de lejos.
  peineta: [
    [-78, 170],
    [-84, 100],
    [-150, 36],
    [-138, 6],
    [-98, 22],
    [-100, -42],
    [-72, -64],
    [-38, -42],
    [-38, -142],
    ...arc(0, -142, 38, 32, PI, 2 * PI),
    [38, -42],
    [68, -60],
    [96, -40],
    [122, -44],
    [138, -18],
    [132, 76],
    [92, 120],
    [86, 170],
  ],
};

/** Adornos que no se repasan, para que se entienda qué es: centro y radio. */
const DETAILS: Partial<Record<ShapeName, [number, number, number][]>> = {
  pez: [[-62, -18, 11]],
  calavera: [
    [-40, -18, 24],
    [40, -18, 24],
    [0, 30, 10],
  ],
};

export interface Detail extends Point {
  readonly r: number;
}

export interface Shape {
  readonly details: readonly Detail[];
  readonly name: ShapeName;
  /** Seguidos, a `SPACING` como mucho. */
  readonly dots: readonly Point[];
  readonly closed: boolean;
}

/** Puntos repartidos por el trazo, con el primero y el último en su sitio. */
function resample(path: readonly Point[]): Point[] {
  const lengths = path.slice(1).map((p, i) => Math.hypot(p.x - path[i]!.x, p.y - path[i]!.y));
  const total = lengths.reduce((a, b) => a + b, 0);
  const count = Math.ceil(total / SPACING);
  let segment = 0;
  let before = 0;
  return Array.from({ length: count + 1 }, (_, i) => {
    const along = (total * i) / count;
    while (segment < lengths.length - 1 && before + lengths[segment]! < along)
      before += lengths[segment++]!;
    const t = lengths[segment] ? (along - before) / lengths[segment]! : 0;
    const [a, b] = [path[segment]!, path[segment + 1]!];
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  });
}

/** Dónde se planta, al azar: para que no sea siempre el mismo gesto. */
const COLUMNS = [470, 556, 640];
const ROWS = [300, 334, 366];
const SCALES = [1.05, 1.13, 1.21];

/**
 * La silueta ya colocada. Menos la mano y la taza, cambian de tamaño, de sitio, de lado y de sentido.
 */
export function placeShape(name: ShapeName, rng: Rng, size = 1): Shape {
  const finale = name === FINALE_SHAPE;
  const mirror = !finale && name !== 'taza' && rng.next() < 0.5 ? -1 : 1;
  // La mano, algo encogida para que quede sitio a la ayuda de debajo.
  const scale = finale ? 0.94 : pick(rng, SCALES) * size;
  const path = PATHS[name].map(([x, y]) => ({ x: x * mirror * scale, y: y * scale }));
  const xs = path.map(({ x }) => x);
  const ys = path.map(({ y }) => y);
  /** El centro pedido, metido lo justo para que quepa entera. */
  const fit = (want: number, values: number[], start: number, size: number) =>
    Math.min(start + size - Math.max(...values), Math.max(start - Math.min(...values), want));
  const cx = fit(finale ? 556 : pick(rng, COLUMNS), xs, AREA.x, AREA.width);
  const cy = fit(finale ? 318 : pick(rng, ROWS), ys, AREA.y, AREA.height);
  const dots = resample(path.map(({ x, y }) => ({ x: x + cx, y: y + cy })));
  const [first, last] = [dots[0]!, dots.at(-1)!];
  const details = (DETAILS[name] ?? []).map(([x, y, r]) => ({
    x: x * mirror * scale + cx,
    y: y * scale + cy,
    r: r * scale,
  }));
  return { name, dots, details, closed: Math.hypot(last.x - first.x, last.y - first.y) < 1 };
}
