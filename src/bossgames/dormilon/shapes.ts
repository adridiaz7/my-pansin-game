/**
 * Las siluetas de los sueños, como datos: círculos, elipses, polígonos y trazos en una caja de unos
 * 100×100 centrada en (0, 0). Sin Phaser: así las mismas sirven para las cartas y para la nube borrosa, que
 * se pinta a bloques calculando aquí qué celdas tapa cada figura.
 */
import type { Point, Rect } from '../../ui/coords';
import { isPart, type Body, type Part, type Thing } from './logic';

export type Shape = (
  | { kind: 'circle'; x: number; y: number; r: number }
  | { kind: 'ellipse'; x: number; y: number; rx: number; ry: number }
  | { kind: 'poly'; points: readonly Point[] }
  | { kind: 'line'; points: readonly Point[]; width: number }
) & {
  /** Un agujero en lo pintado antes. */
  cut?: boolean;
};

const circle = (x: number, y: number, r: number): Shape => ({ kind: 'circle', x, y, r });
const ellipse = (x: number, y: number, rx: number, ry: number): Shape => ({
  kind: 'ellipse',
  x,
  y,
  rx,
  ry,
});
const path = (values: readonly number[]): Point[] =>
  Array.from({ length: values.length / 2 }, (_, i) => ({
    x: values[i * 2]!,
    y: values[i * 2 + 1]!,
  }));
const poly = (...values: number[]): Shape => ({ kind: 'poly', points: path(values) });
const line = (width: number, ...values: number[]): Shape => ({
  kind: 'line',
  width,
  points: path(values),
});
const cut = (shape: Shape): Shape => ({ ...shape, cut: true });

export interface Art {
  /** El color de la carta; en el sueño, todos salen del mismo. */
  color: number;
  shapes: readonly Shape[];
  /** Adornos que solo se ven en la carta: rayas de tinta y ojos. */
  detail?: readonly Shape[];
}

export const BODY_ART: Readonly<Record<Body, Art>> = {
  cruasan: {
    color: 0xe0a040,
    // Una media luna de cinco bollos, cada vez más pequeños, con las puntas hacia abajo.
    shapes: [
      ellipse(0, -6, 19, 27),
      ellipse(-23, -1, 15, 23),
      ellipse(23, -1, 15, 23),
      ellipse(-38, 11, 12, 17),
      ellipse(38, 11, 12, 17),
      poly(-49, 10, -50, 36, -36, 26, -30, 18),
      poly(49, 10, 50, 36, 36, 26, 30, 18),
      cut(ellipse(0, 36, 25, 20)),
    ],
    detail: [
      line(3, -13, -27, -18, -8, -14, 13),
      line(3, 13, -27, 18, -8, 14, 13),
      line(3, -31, -15, -34, 2, -29, 18),
      line(3, 31, -15, 34, 2, 29, 18),
    ],
  },
  tetera: {
    color: 0x6f9fb0,
    shapes: [
      ellipse(0, 10, 32, 30),
      poly(20, 4, 52, -26, 55, -18, 30, 24),
      line(10, -28, -6, -48, -4, -46, 22, -26, 28),
      ellipse(0, -20, 18, 7),
      circle(0, -32, 8),
      poly(-20, 34, 20, 34, 24, 44, -24, 44),
    ],
    detail: [line(3, -20, -13, 20, -13)],
  },
  pez: {
    color: 0xd97a5a,
    shapes: [
      ellipse(-10, 0, 36, 26),
      poly(18, 0, 50, -30, 42, 0, 50, 30),
      poly(-20, -22, 4, -40, 8, -20),
    ],
    detail: [circle(-30, -6, 4), line(3, -16, -18, -10, 0, -16, 18)],
  },
  calcetin: {
    color: 0xc95c8a,
    shapes: [
      poly(-20, -46, 14, -46, 14, 6, -20, 12),
      line(32, -3, 4, -6, 24, 30, 32),
      circle(31, 31, 16),
    ],
    detail: [line(4, -20, -32, 14, -32), line(4, -20, -22, 14, -22)],
  },
  paraguas: {
    color: 0x8a6fb0,
    shapes: [
      poly(-52, 0, -46, -22, -30, -38, 0, -46, 30, -38, 46, -22, 52, 0),
      cut(circle(-35, 8, 14)),
      cut(circle(0, 8, 14)),
      cut(circle(35, 8, 14)),
      line(7, 0, -52, 0, 36, -6, 46, -18, 44, -20, 34),
    ],
    detail: [line(3, -17, -5, 0, -44), line(3, 17, -5, 0, -44)],
  },
  cactus: {
    color: 0x6f9a4a,
    shapes: [
      line(24, 0, 38, 0, -36),
      circle(0, -36, 12),
      line(14, -4, 8, -30, 8, -30, -16),
      line(14, 4, -6, 30, -6, 30, -30),
      circle(-30, -16, 7),
      circle(30, -30, 7),
      poly(-24, 32, 24, 32, 17, 50, -17, 50),
    ],
    detail: [line(3, 0, -34, 0, 30), line(3, -22, 32, 22, 32)],
  },
  pato: {
    color: 0xe8c840,
    shapes: [
      ellipse(6, 20, 40, 26),
      circle(-18, -18, 22),
      poly(-34, -24, -55, -14, -34, -8),
      poly(30, 4, 52, -8, 44, 24),
      poly(-30, -4, -6, -4, 4, 14, -26, 14),
    ],
    detail: [circle(-22, -24, 4), line(3, 2, 14, 16, 30, 34, 16)],
  },
  zapato: {
    color: 0xa0603a,
    shapes: [
      poly(-46, -30, -16, -30, -8, -6, 20, 2, 46, 8, 52, 22, 52, 30, -46, 30),
      circle(40, 20, 12),
      poly(-46, 28, -22, 28, -22, 42, -46, 42),
      poly(-22, 28, 52, 28, 50, 36, -22, 36),
    ],
    detail: [line(3, -20, -14, -4, -20), line(3, -14, -4, 2, -10), line(3, -46, 28, 52, 28)],
  },
  llave: {
    color: 0xd8b040,
    shapes: [
      circle(-28, 0, 24),
      cut(circle(-28, 0, 11)),
      line(12, -8, 0, 50, 0),
      poly(24, 0, 34, 0, 34, 22, 24, 22),
      poly(40, 0, 52, 0, 52, 28, 40, 28),
    ],
  },
  seta: {
    color: 0xc0503a,
    shapes: [
      ellipse(0, -10, 48, 34),
      cut(poly(-56, 0, 56, 0, 56, 30, -56, 30)),
      poly(-15, -2, 15, -2, 21, 44, -21, 44),
    ],
    detail: [circle(-22, -22, 7), circle(8, -32, 6), circle(26, -14, 5)],
  },
  sombrero: {
    color: 0x5a5a6a,
    shapes: [
      poly(-28, -40, 28, -40, 24, 22, -24, 22),
      ellipse(0, -40, 28, 7),
      ellipse(0, 25, 52, 10),
    ],
    detail: [line(8, -23, 10, 23, 10)],
  },
  gafas: {
    color: 0x4a8a8a,
    shapes: [
      circle(-27, 6, 23),
      circle(27, 6, 23),
      cut(circle(-27, 6, 13)),
      cut(circle(27, 6, 13)),
      line(8, -8, -2, 0, -7, 8, -2),
      line(7, -46, -2, -52, -26, -36, -34),
      line(7, 46, -2, 52, -26, 36, -34),
    ],
  },
};

export const PART_COLOR: Readonly<Record<Part, number>> = {
  patas: 0xd98a30,
  alas: 0x9cc0d0,
  ruedas: 0x7a6a6a,
  cuernos: 0xc8b48a,
};

export function boundsOf(shapes: readonly Shape[]) {
  const box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
  const add = (x: number, y: number, rx: number, ry = rx) => {
    box.left = Math.min(box.left, x - rx);
    box.right = Math.max(box.right, x + rx);
    box.top = Math.min(box.top, y - ry);
    box.bottom = Math.max(box.bottom, y + ry);
  };
  for (const shape of shapes) {
    if (shape.cut) continue;
    if (shape.kind === 'circle') add(shape.x, shape.y, shape.r);
    else if (shape.kind === 'ellipse') add(shape.x, shape.y, shape.rx, shape.ry);
    else
      for (const { x, y } of shape.points) add(x, y, shape.kind === 'line' ? shape.width / 2 : 0);
  }
  return box;
}

/** Lo que se le pega a un objeto, colocado según lo que ocupa: patas y ruedas debajo, alas a los lados. */
export function partShapes(
  part: Part,
  body: ReturnType<typeof boundsOf>,
  crown: Crown = { x: (body.left + body.right) / 2, spread: 1 },
): Shape[] {
  const { left, right, top, bottom } = body;
  const middle = (top + bottom) / 2;
  if (part === 'patas') {
    return [-16, 16].flatMap((x) => [
      line(8, x, bottom - 14, x, bottom + 26),
      poly(x - 4, bottom + 22, x - 18, bottom + 34, x + 14, bottom + 34, x + 4, bottom + 22),
    ]);
  }
  if (part === 'ruedas') {
    return [-24, 24].flatMap((x) => [circle(x, bottom + 9, 17), cut(circle(x, bottom + 9, 5))]);
  }
  if (part === 'alas') {
    return [
      [left + 10, -1],
      [right - 10, 1],
    ].map(([x, side]) => {
      const at = (dx: number, dy: number) => [x! + side! * dx, middle + dy];
      return poly(
        ...[at(0, -8), at(18, -34), at(42, -40), at(36, -24), at(40, -12), at(28, -6)].flat(),
        ...[at(30, 6), at(0, 10)].flat(),
      );
    });
  }
  return [-1, 1].map((side) => {
    const x = (dx: number) => crown.x + side * dx * crown.spread;
    return poly(x(8), top + 14, x(16), top - 12, x(36), top - 30, x(30), top - 6, x(28), top + 14);
  });
}

/** Dónde tiene la cabeza un objeto: ahí van los cuernos. `spread` los junta si es estrecha. */
interface Crown {
  x: number;
  spread: number;
}

function crownOf(body: readonly Shape[]): Crown {
  const { left, right, top } = boundsOf(body);
  let [from, to] = [Infinity, -Infinity];
  for (let x = left; x <= right; x++)
    for (let y = top; y <= top + 14; y += 2)
      if (covers(body, x, y)) [from, to] = [Math.min(from, x), Math.max(to, x)];
  return { x: (from + to) / 2, spread: Math.min(1, Math.max(0.6, (to - from) / 48)) };
}

/** El añadido solo, para su carta: con el hueco de un cuerpo imaginario en medio. */
export const PART_ALONE: Readonly<Record<Part, readonly Shape[]>> = {
  patas: partShapes('patas', { left: -30, right: 30, top: -50, bottom: -10 }),
  ruedas: partShapes('ruedas', { left: -30, right: 30, top: -40, bottom: -9 }),
  alas: partShapes('alas', { left: -14, right: 14, top: -5, bottom: 35 }),
  cuernos: partShapes('cuernos', { left: -30, right: 30, top: 14, bottom: 40 }),
};

/**
 * Dónde empieza el cuerpo entrando desde fuera, en vertical (`down`: desde arriba) o en horizontal. Si por
 * ahí no pasa (la llave es muy estrecha), se va acercando al centro.
 */
function surface(
  shapes: readonly Shape[],
  axis: 'x' | 'y',
  at: number,
  from: number,
  center = 0,
): Point {
  for (
    let across = at;
    ;
    across -= Math.sign(across - center) * Math.min(4, Math.abs(across - center))
  ) {
    for (let along = from; Math.abs(along) <= Math.abs(from); along -= Math.sign(from)) {
      const point = axis === 'y' ? { x: across, y: along } : { x: along, y: across };
      if (covers(shapes, point.x, point.y)) return point;
    }
    if (across === center) return { x: center, y: 0 };
  }
}

/** Lo que une cada añadido con el objeto, para que ninguno flote aunque la forma no llegue hasta él. */
function joints(part: Part, body: readonly Shape[]): Shape[] {
  const { left, right, top, bottom } = boundsOf(body);
  const middle = (top + bottom) / 2;
  const join = (width: number, x: number, y: number, to: Point) =>
    // Se mete un poco en el cuerpo: de x a `to`, y 4 más allá.
    line(width, x, y, to.x, to.y, to.x + Math.sign(to.x - x) * 2, to.y + Math.sign(to.y - y) * 4);
  return [-1, 1].map((side) => {
    if (part === 'cuernos') {
      const crown = crownOf(body);
      const x = crown.x + side * 20 * crown.spread;
      return join(11, x, top + 8, surface(body, 'y', x, -100, crown.x));
    }
    if (part === 'alas') {
      const root = side < 0 ? left + 8 : right - 8;
      const to = surface(body, 'x', middle, side * 100);
      return line(11, root, middle, to.x - side * 4, to.y);
    }
    const x = side * (part === 'patas' ? 16 : 24);
    const end = part === 'patas' ? bottom + 24 : bottom + 2;
    return join(8, x, end, surface(body, 'y', x, 100));
  });
}

/** La silueta del sueño: el objeto y, si es una mezcla, lo que lleva pegado. */
export function dreamShapes(things: readonly Thing[]): Shape[] {
  const body = things.find((thing): thing is Body => !isPart(thing))!;
  const base = BODY_ART[body].shapes;
  const part = things.find(isPart);
  if (!part) return [...base];
  return [...base, ...joints(part, base), ...partShapes(part, boundsOf(base), crownOf(base))];
}

function inPolygon(points: readonly Point[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [a, b] = [points[i]!, points[j]!];
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

const toSegment = (x: number, y: number, a: Point, b: Point) => {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - a.x - dx * t, y - a.y - dy * t);
};

function hits(shape: Shape, x: number, y: number): boolean {
  if (shape.kind === 'circle') return Math.hypot(x - shape.x, y - shape.y) <= shape.r;
  if (shape.kind === 'ellipse')
    return ((x - shape.x) / shape.rx) ** 2 + ((y - shape.y) / shape.ry) ** 2 <= 1;
  if (shape.kind === 'poly') return inPolygon(shape.points, x, y);
  return shape.points
    .slice(1)
    .some((to, i) => toSegment(x, y, shape.points[i]!, to) <= shape.width / 2);
}

/** Si el punto queda pintado: manda la última figura que pasa por él. */
export function covers(shapes: readonly Shape[], x: number, y: number): boolean {
  for (let i = shapes.length - 1; i >= 0; i--) if (hits(shapes[i]!, x, y)) return !shapes[i]!.cut;
  return false;
}

/** Cuántos puntos se miran por lado en cada celda. */
const SAMPLES = 4;

/** La silueta a bloques de `cell`: las celdas tocadas y qué parte de cada una está pintada. */
export function raster(shapes: readonly Shape[], cell: number): (Rect & { fill: number })[] {
  const { left, right, top, bottom } = boundsOf(shapes);
  const cells: (Rect & { fill: number })[] = [];
  for (let y = Math.floor(top / cell) * cell; y < bottom; y += cell)
    for (let x = Math.floor(left / cell) * cell; x < right; x += cell) {
      let count = 0;
      for (let i = 0; i < SAMPLES; i++)
        for (let j = 0; j < SAMPLES; j++)
          if (covers(shapes, x + ((i + 0.5) * cell) / SAMPLES, y + ((j + 0.5) * cell) / SAMPLES))
            count++;
      if (count > 0) cells.push({ x, y, width: cell, height: cell, fill: count / SAMPLES ** 2 });
    }
  return cells;
}
