import type { Point, Rect } from './coords';

/**
 * La forma del bocadillo entintado a mano, sin Phaser: puntos que luego se rellenan. Se calcula en vez
 * de usar una imagen para que valga con cualquier tamaño sin deformarse.
 */

/** Un «azar» fijo por número: el pulso del dibujante, igual en cada fotograma. De -1 a 1. */
const pulse = (n: number) => {
  const value = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return (value - Math.floor(value)) * 2 - 1;
};

const CORNER = 22;
const WOBBLE = 2.6;

/** Suaviza un polígono: por cada esquina, una curva entre los puntos medios de sus lados. */
function smooth(points: Point[], cuts = 4): Point[] {
  return points.flatMap((corner, i) => {
    const before = points[(i + points.length - 1) % points.length]!;
    const after = points[(i + 1) % points.length]!;
    const from = { x: (before.x + corner.x) / 2, y: (before.y + corner.y) / 2 };
    const to = { x: (corner.x + after.x) / 2, y: (corner.y + after.y) / 2 };
    return Array.from({ length: cuts }, (_, cut) => {
      const t = cut / cuts;
      const u = 1 - t;
      return {
        x: u * u * from.x + 2 * u * t * corner.x + t * t * to.x,
        y: u * u * from.y + 2 * u * t * corner.y + t * t * to.y,
      };
    });
  });
}

/** Puntos por un borde recto, separados más o menos `gap`, sin contar las esquinas. */
function along(from: Point, to: Point, gap: number): Point[] {
  const count = Math.max(1, Math.round(Math.hypot(to.x - from.x, to.y - from.y) / gap));
  return Array.from({ length: count + 1 }, (_, i) => ({
    x: from.x + ((to.x - from.x) * i) / count,
    y: from.y + ((to.y - from.y) * i) / count,
  }));
}

/** El contorno; `grow` lo agranda por igual, que es como se saca la línea de tinta. */
export function bubbleOutline(rect: Rect, grow = 0): Point[] {
  const { x, y, width, height } = rect;
  const corner = Math.min(CORNER, height / 3, width / 3);
  const [right, bottom] = [x + width, y + height];
  const sides: [Point, Point, Point][] = [
    [
      { x: x + corner, y },
      { x: right - corner, y },
      { x: 0, y: -1 },
    ],
    [
      { x: right, y: y + corner },
      { x: right, y: bottom - corner },
      { x: 1, y: 0 },
    ],
    [
      { x: right - corner, y: bottom },
      { x: x + corner, y: bottom },
      { x: 0, y: 1 },
    ],
    [
      { x, y: bottom - corner },
      { x, y: y + corner },
      { x: -1, y: 0 },
    ],
  ];
  const wobble = Math.min(WOBBLE, height / 24);
  const points = sides.flatMap(([from, to, out], side) =>
    along(from, to, 46).map((point, i) => {
      const push = grow + pulse(side * 31 + i) * wobble;
      return { x: point.x + out.x * push, y: point.y + out.y * push };
    }),
  );
  return smooth(points);
}

/** El grito: pinchos hacia fuera, desiguales, alrededor de la misma caja. */
export function burstOutline(rect: Rect, grow = 0): Point[] {
  const { x, y, width, height } = rect;
  const [right, bottom] = [x + width, y + height];
  const corners = [
    { x, y },
    { x: right, y },
    { x: right, y: bottom },
    { x, y: bottom },
  ];
  const outs = [
    { x: 0, y: -1 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
  ];
  const long = Math.min(16, height * 0.2);
  return corners.flatMap((from, side) => {
    const out = outs[side]!;
    const edge = along(from, corners[(side + 1) % 4]!, 34);
    return edge.slice(0, -1).flatMap((point, i) => {
      const next = edge[i + 1]!;
      const spike = long * (0.75 + 0.35 * pulse(side * 17 + i + 3)) + grow * 1.6;
      const middle = { x: (point.x + next.x) / 2, y: (point.y + next.y) / 2 };
      // En la esquina, el valle también crece hacia fuera por los dos lados.
      const before = outs[(side + 3) % 4]!;
      const corner = i === 0 ? before : { x: 0, y: 0 };
      return [
        { x: point.x + (out.x + corner.x) * grow, y: point.y + (out.y + corner.y) * grow },
        { x: middle.x + out.x * spike, y: middle.y + out.y * spike },
      ];
    });
  });
}

/** El rabito, curvo, desde el lado que mira a la boca. */
export function tailOutline(rect: Rect, tip: Point, grow = 0): Point[] {
  const { x, y, width, height } = rect;
  const clamp = (value: number, from: number, to: number) => Math.min(to, Math.max(from, value));
  const beyondX = Math.max(x - tip.x, tip.x - x - width);
  const beyondY = Math.max(y - tip.y, tip.y - y - height);
  const sideways = beyondX >= beyondY;
  const half = Math.min(13, (sideways ? height : width) / 5) + grow;
  const inset = 8;
  // La raíz, un poco hacia el centro: así el rabito sale en diagonal, como a mano.
  const root = sideways
    ? {
        x: tip.x > x ? x + width - inset : x + inset,
        y: clamp(tip.y - (tip.y - y - height / 2) * 0.5, y + half + 10, y + height - half - 10),
      }
    : {
        x: clamp(tip.x + (x + width / 2 - tip.x) * 0.3, x + half + 24, x + width - half - 24),
        y: tip.y > y ? y + height - inset : y + inset,
      };
  const across = sideways ? { x: 0, y: 1 } : { x: 1, y: 0 };
  const length = Math.hypot(tip.x - root.x, tip.y - root.y) || 1;
  const reach = 1 + grow / length;
  const end = { x: root.x + (tip.x - root.x) * reach, y: root.y + (tip.y - root.y) * reach };
  const bend = {
    x: (root.x + end.x) / 2 + (sideways ? 0 : (root.x - end.x) * 0.25),
    y: (root.y + end.y) / 2 + (sideways ? (root.y - end.y) * 0.25 : 0),
  };
  const curve = (side: number, t: number): Point => {
    const from = { x: root.x + across.x * half * side, y: root.y + across.y * half * side };
    const via = {
      x: bend.x + across.x * half * 0.6 * side,
      y: bend.y + across.y * half * 0.6 * side,
    };
    const u = 1 - t;
    return {
      x: u * u * from.x + 2 * u * t * via.x + t * t * end.x,
      y: u * u * from.y + 2 * u * t * via.y + t * t * end.y,
    };
  };
  const steps = [0, 0.2, 0.4, 0.6, 0.8, 1];
  return [
    ...steps.map((t) => curve(-1, t)),
    ...steps
      .slice(0, -1)
      .reverse()
      .map((t) => curve(1, t)),
  ];
}

/** La trama de imprenta en el borde de abajo: puntos más pequeños cuanto más arriba. */
export function bubbleDots({ x, y, width, height }: Rect): (Point & { radius: number })[] {
  const gap = 7;
  const rows = height < 90 ? 2 : 3;
  const dots: (Point & { radius: number })[] = [];
  for (let row = 0; row < rows; row++) {
    const margin = row === 0 ? 24 : 13;
    const offset = (row % 2) * (gap / 2);
    for (let at = x + margin + offset; at <= x + width - margin; at += gap) {
      dots.push({ x: at, y: y + height - 7 - row * 5.5, radius: 1.9 - row * 0.45 });
    }
  }
  return dots;
}

/** Se grita con pinchos: todo entre exclamaciones, sean una o varias, o que acaba en mayúsculas. */
export function isShout(text: string): boolean {
  return /^(¡[^!¡]+!\s*)+$/.test(text) || /¡[^a-záéíóúñ!¡]+!$/.test(text);
}
