import { INK, type C } from '../art';
import {
  blob,
  clamp,
  coin,
  CREAM,
  ease,
  GOLD,
  mix,
  POOP,
  POOP_LIGHT,
  scatter,
  SKIN,
  SKIN_LIGHT,
  SNOT,
  trace,
  tube,
  wart,
  within,
} from './brush';
import type { Face } from './faces';

/**
 * Los trozos del ente que hacen lo que dicen las cartas, y lo que dejan en los clientes. Provisionales, hasta que haya
 * dibujos. Van en píxeles del archivo del cliente: x=0 es su centro, y=0 el borde del mostrador y hacia arriba es
 * negativo. `t` son los segundos desde que empezó, y `now`, el reloj que mueve lo que nunca para.
 */

/** Cuánto dura cada una, y cuándo pasa lo importante, en segundos. */
export const SLAP = { end: 0.95, hit: 0.29 };
export const GULP = { gone: 0.62, spitS: 0.35 };
export const SNEEZE = { at: 0.4, end: 1.3 };
export const EYE = { pays: 0.55, end: 1.25 };
export const SOCK = { on: 0.38, end: 0.85 };
export const NOSE = { pays: 0.64, end: 1.05 };
export const BUTT = { starts: 0.3, hits: 0.42, end: 0.8 };
export const FISH = { grabs: 0.72, end: 1.7 };
/** Donde cae lo que se quema. */
export const DISASTER = { x: 62, y: -20 };

const path = (draw: (p: Path2D) => void) => {
  const made = new Path2D();
  draw(made);
  return made;
};

// --- Mano sin lavar ---

const FINGERS = [
  [-20, -10, -34, -44],
  [-7, -16, -13, -58],
  [8, -16, 9, -58],
  [21, -10, 29, -46],
  [-22, 8, -48, -6],
] as const;

function hand(c: C): void {
  for (const [width, color] of [
    [30, INK],
    [20, SKIN],
  ] as const) {
    for (const [ax, ay, bx, by] of FINGERS) {
      trace(
        c,
        path((p) => {
          p.moveTo(ax, ay);
          p.lineTo(bx, by);
        }),
        width,
        color,
      );
    }
    blob(c, 0, 4, width === 30 ? 34 : 29, width === 30 ? 33 : 28, color);
  }
  for (const [x, y] of [
    [-34, -44],
    [-13, -58],
    [9, -58],
    [29, -46],
  ] as const) {
    blob(c, x, y - 2, 8, 9, POOP);
  }
  blob(c, 3, 6, 15, 11, POOP, 0, 0.4);
  wart(c, -18, 14);
  wart(c, 18, -6);
}

export function slap(c: C, { x: fx, y: fy }: Face, t: number, now: number): void {
  const up = ease(t, 0, 0.2) * (1 - ease(t, 0.68, SLAP.end));
  const rub = ease(t, 0.38, 0.44) - ease(t, 0.48, 0.53);
  const hit = ease(t, 0.2, SLAP.hit) * (1 - 0.55 * rub) * (1 - ease(t, 0.66, 0.8));
  const x = mix(fx + 92, fx + 27, hit);
  const y = mix(60, mix(fy - 34, fy + 10, hit), up);
  tube(
    c,
    path((p) => {
      p.moveTo(112, 70);
      p.bezierCurveTo(146, -30, x + 66, y + 74, x + 6, y + 20);
    }),
    28,
  );
  within(c, () => {
    c.translate(x, y);
    c.rotate(mix(0.15, -0.95, hit));
    // Papel higiénico pegado a la muñeca.
    const wave = Math.sin(now * 13) * 8;
    const paper = path((p) => {
      p.moveTo(8, 30);
      p.bezierCurveTo(40, 34, 34 + wave, 62, 60 + wave, 72);
      p.lineTo(48 + wave, 90);
      p.bezierCurveTo(24 + wave, 80, 24, 56, -2, 50);
      p.closePath();
    });
    c.fillStyle = '#fffdf0';
    c.fill(paper);
    trace(c, paper, 5, INK);
    hand(c);
  });
}

export function handprint(c: C, face: Face): void {
  within(c, () => {
    c.translate(face.x + 20, face.y + 12);
    c.rotate(-0.9);
    for (const [grow, color] of [
      [4, INK],
      [0, POOP],
    ] as const) {
      blob(c, 0, 6, 15 + grow, 13 + grow, color);
      for (const [x, y] of [
        [-15, -18],
        [-5, -25],
        [6, -25],
        [16, -17],
      ] as const) {
        blob(c, x, y, 5.5 + grow, 9 + grow, color);
      }
    }
    blob(c, -4, 2, 4, 3, POOP_LIGHT);
  });
}

// --- Al buche ---

/** Cuánto se lo ha tragado ya, de 0 a 1. */
export const swallowed = (t: number) => ease(t, 0.26, GULP.gone);

export function tongue(c: C, { x: fx, y: fy }: Face, t: number, now: number, bodyY: number): void {
  const reach = ease(t, 0, 0.2);
  const s = Math.sin(now * 5) * 3;
  const licked = path((p) => {
    p.moveTo(-116, 34);
    p.bezierCurveTo(-168 + s, -40, -150, bodyY - 66, -84, bodyY - 70);
    p.bezierCurveTo(-24, bodyY - 34, 40, bodyY - 34, 84, bodyY - 70 + s);
    p.bezierCurveTo(130, bodyY - 108, 104, fy - 26, fx + 44, fy + 14 + s);
  });
  c.setLineDash([760 * reach, 2_000]);
  trace(c, licked, 42, INK);
  trace(c, licked, 31, '#e8506f');
  trace(c, licked, 17, '#f27a90');
  trace(c, licked, 4, '#b32f50');
  c.setLineDash([]);
}

/** Lo único que asoma mientras mastica. `out`, cuánto ha salido; `open`, cuánto abre al escupir. */
export function mouth(c: C, out: number, open: number, now: number): void {
  if (out <= 0) return;
  within(c, () => {
    c.translate(0, -52 + 150 * (1 - out));
    const chew = Math.sin(now * 9);
    const side = Math.sin(now * 4.5);
    c.scale(1 + 0.03 * chew, 1 - 0.03 * chew);
    blob(c, 0, 30, 98, 104, SKIN, 7);
    for (const k of [-1, 1]) {
      blob(c, k * 62, -14 + k * side * 5, 30 + k * side * 7, 26 + k * side * 7, SKIN, 6);
    }
    blob(c, 0, -6, 72, 44, SKIN);
    for (const [x, y] of [
      [-70, -34],
      [-22, -60],
      [34, -58],
      [78, -26],
    ] as const) {
      wart(c, x, y, 5);
    }
    if (open > 0) {
      blob(c, 0, -22, 44, 12 + 26 * open, '#d13c62', 7);
      blob(c, 0, -20, 28, 4 + 18 * open, '#2a0b2c', 4);
      return;
    }
    const lips = path((p) => {
      p.moveTo(-46, -20);
      p.bezierCurveTo(-30, -44 + chew * 3, -12, -40, 0, -32 + chew * 2);
      p.bezierCurveTo(12, -40, 30, -44 - chew * 3, 46, -20);
      p.bezierCurveTo(26, 6 + chew * 3, -26, 6 - chew * 3, -46, -20);
    });
    c.fillStyle = '#e8506f';
    c.fill(lips);
    trace(c, lips, 6, INK);
    trace(
      c,
      path((p) => {
        p.moveTo(-40, -20);
        p.quadraticCurveTo(-14, -25 + chew * 4, 0, -19);
        p.quadraticCurveTo(14, -25 - chew * 4, 40, -20);
      }),
      5,
      INK,
    );
    blob(c, -17, -31, 7, 3, '#ffb3c4', 0, -0.3);
  });
}

export function drool(c: C, { x, y: fy, radius: r }: Face): void {
  const y = fy - r * 0.72;
  const drips = [
    [-0.7, 0.95],
    [-0.32, 0.5],
    [0.16, 0.7],
    [0.66, 1.25],
  ] as const;
  for (const [grow, color] of [
    [4, INK],
    [0, '#c9f2e2'],
  ] as const) {
    blob(c, x, y, r * 0.86 + grow, r * 0.42 + grow, color);
    for (const [at, length] of drips) {
      trace(
        c,
        path((p) => {
          p.moveTo(x + at * r, y);
          p.lineTo(x + at * r, y + r * length);
        }),
        13 + grow * 2,
        color,
      );
    }
  }
  blob(c, x - r * 0.35, y - r * 0.14, r * 0.2, r * 0.08, '#fff', 0, -0.25);
}

// --- Salpicadura ---

/** Bolas de distinto tamaño que juntas forman un pegote: x, y y radio, en radios de la cara. */
const SPLAT = [
  [0, 0, 0.8],
  [-0.72, -0.3, 0.36],
  [-0.55, 0.42, 0.42],
  [0.7, -0.38, 0.4],
  [0.74, 0.25, 0.32],
  [0.1, -0.74, 0.36],
  [-1.12, 0.12, 0.15],
  [1.12, -0.62, 0.14],
  [-0.5, -0.95, 0.13],
] as const;

/** `t`, desde que le da, y `total`, lo que se queda. */
export function splat(c: C, face: Face, t: number, total: number, now: number): void {
  if (t < 0 || t > total) return;
  const grown = 1 - Math.exp(-t * 16) * Math.cos(t * 22);
  const r = face.radius * 1.12;
  within(c, () => {
    c.globalAlpha = 1 - ease(t, total - 0.25, total);
    c.translate(face.x, face.y + ease(t, total - 0.45, total) * 150);
    c.scale(grown, grown);
    const runs = [
      [-0.5, 0.9],
      [0.08, 1.3],
      [0.55, 0.7],
    ] as const;
    const run = (x: number, length: number, width: number, color: string) =>
      trace(
        c,
        path((p) => {
          p.moveTo(x * r, r * 0.3);
          p.lineTo(x * r, r * (0.62 + length * 0.5 * clamp(t / 2.5)));
        }),
        width,
        color,
      );
    for (const [x, length] of runs) run(x, length, 25, INK);
    for (const [grow, color] of [
      [5.5, INK],
      [0, POOP],
    ] as const) {
      for (const [x, y, size] of SPLAT)
        blob(c, x * r, y * r, size * r + grow, size * r + grow, color);
    }
    for (const [x, length] of runs) run(x, length, 14, POOP);
    blob(c, -r * 0.42, -r * 0.42, r * 0.2, r * 0.1, POOP_LIGHT, 0, -0.6);
    // Los ojos como platos, iguales para todos.
    const lid = now % 1.7 > 1.58 ? 0.1 : 1;
    for (const side of [-1, 1]) {
      within(c, () => {
        c.translate(side * r * 0.33, face.eyes - face.y);
        c.scale(1, lid);
        blob(c, 0, 0, r * 0.27, r * 0.31, '#fffdf0', 5);
        blob(c, Math.sin(now * 3) * r * 0.07, 0, r * 0.07, r * 0.07, INK);
      });
    }
  });
}

// --- Estornudo de oro ---

export function tail(c: C, { x: fx, y: fy }: Face, t: number, now: number): void {
  const up = ease(t, 0, 0.16) * (1 - ease(t, SNEEZE.at, SNEEZE.at + 0.2));
  const x = mix(118, fx + 26 + Math.sin(now * 24) * 9, up);
  const y = mix(90, fy + 16 + Math.cos(now * 24) * 5, up);
  tube(
    c,
    path((p) => {
      p.moveTo(118, 80);
      p.bezierCurveTo(168, -50, fx + 120, y + 70, x + 12, y + 6);
    }),
    18,
  );
  for (const [width, color] of [
    [11, INK],
    [5.5, '#8a2f5c'],
  ] as const) {
    for (let i = 0; i < 9; i++) {
      const angle = -2.9 + i * 0.36;
      const length = 26 + scatter(i) * 13;
      trace(
        c,
        path((p) => {
          p.moveTo(x + 10, y + 4);
          p.lineTo(x + Math.cos(angle) * length - 4, y + Math.sin(angle) * length);
        }),
        width,
        color,
      );
    }
  }
}

/** Monedas y mocos que salen de la nariz. `t`, desde el estornudo. */
export function sneeze(c: C, { x: fx, y: fy }: Face, t: number, now: number): void {
  if (t < 0 || t > 0.9) return;
  for (let i = 0; i < 15; i++) {
    const vx = -(120 + scatter(i) * 330);
    const vy = -(210 + scatter(i + 20) * 190) * (i % 3 ? 1 : 0.5);
    const x = fx - 10 + vx * t;
    const y = fy + 14 + vy * t + 620 * t * t;
    within(c, () => {
      c.globalAlpha = clamp((0.9 - t) * 6);
      if (i % 3 === 0) blob(c, x, y, 11 + scatter(i) * 8, 9 + scatter(i) * 7, SNOT, 4, 0.5);
      else coin(c, x, y, 13, now * 9 + i);
    });
  }
  const drip = path((p) => {
    p.moveTo(fx - 4, fy + 14);
    p.quadraticCurveTo(fx - 10, fy + 34, fx - 6, fy + 40 + 30 * clamp(t * 3));
  });
  trace(c, drip, 14, INK);
  trace(c, drip, 7, SNOT);
}

// --- Ojo al platillo ---

export function stare(c: C, { x: fx, y: fy }: Face, t: number, now: number): void {
  if (t < 0 || t > EYE.end) return;
  const up = ease(t, 0, 0.2) * (1 - ease(t, 1, EYE.end));
  const waiting = t < EYE.pays + 0.12;
  const x = 118 + Math.sin(now * 3) * 2;
  const y = mix(80, Math.min(fy - 6, -92), up);
  const near = waiting ? 1 + 0.1 * ease(t, 0.2, EYE.pays) : 1;
  tube(
    c,
    path((p) => {
      p.moveTo(122, 90);
      p.bezierCurveTo(168, -10, 150, y + 80, x + 6, y + 38);
    }),
    22,
  );
  within(c, () => {
    c.translate(34, -9 + 60 * (1 - up));
    blob(c, 0, 4, 46, 13, '#c9d3ea', 5);
    blob(c, 0, 0, 46, 13, '#fffdf0', 5);
    blob(c, 0, 1, 27, 7, null, 2.5);
    if (t <= EYE.pays + 0.2) return;
    for (const [dx, dy] of [
      [-13, -5],
      [9, -4],
      [-1, -11],
    ] as const) {
      blob(c, dx, dy, 12, 7, GOLD, 3.5);
    }
  });
  if (t > EYE.pays - 0.02 && t < EYE.pays + 0.24) {
    for (let i = 0; i < 3; i++) {
      const share = clamp((t - EYE.pays - i * 0.03) / 0.18);
      const arc = Math.sin(share * Math.PI) * 26;
      coin(c, mix(fx + 6, 24 + i * 10, share), mix(fy + 44, -14, share) - arc, 12, now * 9 + i);
    }
  }
  within(c, () => {
    c.translate(x, y);
    c.scale(near, near);
    blob(c, 0, 0, 43, 43, '#fffbe8', 6);
    for (const angle of [0.5, 1.25, 2.1, 2.8, 3.7, 5.6]) {
      const vein = path((p) => {
        p.moveTo(Math.cos(angle) * 39, Math.sin(angle) * 39);
        p.quadraticCurveTo(
          Math.cos(angle + 0.3) * 30,
          Math.sin(angle + 0.3) * 30,
          Math.cos(angle) * 23,
          Math.sin(angle) * 23,
        );
      });
      trace(c, vein, 2.6, '#d8433f');
    }
    const lookX = waiting ? -13 : -9;
    const lookY = waiting ? 3 : 15;
    blob(c, lookX, lookY, 20, 20, '#b8c92e', 4.5);
    blob(c, lookX - 2, lookY, waiting ? 6 : 11, waiting ? 15 : 12, INK);
    blob(c, lookX + 5, lookY - 7, 4, 4, '#fff');
    // El párpado cae cuando ya ha cobrado.
    const lid = path((p) => {
      p.arc(0, 0, 44, Math.PI - (waiting ? -0.35 : 0.1), waiting ? -0.35 : 0.1);
      p.quadraticCurveTo(
        0,
        waiting ? -30 : 12,
        -44 * Math.cos(waiting ? 0.35 : 0.1),
        waiting ? -15 : 4,
      );
      p.closePath();
    });
    c.fillStyle = SKIN;
    c.fill(lid);
    trace(c, lid, 5, INK);
    for (const [angle, length] of [
      [-2.35, 15],
      [-1.9, 18],
      [-1.45, 18],
      [-1, 15],
    ] as const) {
      const lash = path((p) => {
        p.moveTo(Math.cos(angle) * 45, Math.sin(angle) * 45);
        p.lineTo(Math.cos(angle + 0.12) * (45 + length), Math.sin(angle + 0.12) * (45 + length));
      });
      trace(c, lash, 5, INK);
    }
    for (const [dx, dy, size] of [
      [34, 24, 8],
      [24, 34, 6],
      [-37, 19, 6],
    ] as const) {
      blob(c, dx, dy, size, size * 0.8, '#e6cf5a', 3.5);
    }
  });
}

// --- Fontanero en negro ---

function turd(c: C, x: number, y: number, scale: number, rotation: number): void {
  within(c, () => {
    c.translate(x, y);
    c.rotate(rotation);
    c.scale(scale, scale);
    for (const [grow, color] of [
      [5, INK],
      [0, POOP],
    ] as const) {
      blob(c, 0, 20, 34 + grow, 14 + grow, color);
      blob(c, 0, 2, 24 + grow, 13 + grow, color);
      blob(c, 2, -14, 13 + grow, 12 + grow, color);
    }
    for (const side of [-1, 1]) {
      blob(c, side * 9, 2, 6, 7, '#fff', 3);
      blob(c, side * 9, 3, 2.4, 2.4, INK);
    }
  });
}

function banknote(c: C, x: number, y: number, rotation: number): void {
  within(c, () => {
    c.translate(x, y);
    c.rotate(rotation);
    c.beginPath();
    c.rect(-26, -14, 52, 28);
    c.fillStyle = '#8fbf6a';
    c.fill();
    c.lineWidth = 4;
    c.strokeStyle = INK;
    c.stroke();
    blob(c, 0, 0, 8, 8, '#d9efb8', 3);
  });
}

/** Por dónde va la punta de las pinzas: segundo, x e y, con la taza en el (0, 0). */
const TONGS = [
  [0, -70, 130],
  [0.4, -6, -96],
  [0.65, 0, -22],
  [0.8, 0, -24],
  [1.1, -10, -104],
  [1.6, -72, 120],
] as const;

export function fish(c: C, t: number, now: number): void {
  if (t < 0 || t > FISH.end) return;
  let [x, y]: [number, number] = [TONGS[0][1], TONGS[0][2]];
  for (let i = 1; i < TONGS.length; i++) {
    const [from, to] = [TONGS[i - 1]!, TONGS[i]!];
    if (t < from[0]) break;
    const share = ease(t, from[0], to[0]);
    x = mix(from[1], to[1], share);
    y = mix(from[2], to[2], share);
  }
  const [gx, gy] = [x - 6, y - 52];
  crack(c, -76, 112, 0.9 * ease(t, 0, 0.1) * (1 - ease(t, FISH.end - 0.12, FISH.end)), 0.6);
  within(c, () => {
    c.beginPath();
    c.rect(-400, -500, 800, 612);
    c.clip();
    tube(
      c,
      path((p) => {
        p.moveTo(-76, 130);
        p.bezierCurveTo(-112, 20, -104, gy - 40, gx - 4, gy);
      }),
      23,
    );
    if (t > FISH.grabs)
      turd(c, x, y + 20 + Math.sin(now * 30) * 2, 0.62, Math.sin(now * 18) * 0.14);
    const gap = t < 0.66 ? 12 : 7;
    for (const side of [-1, 1]) {
      const prong = path((p) => {
        p.moveTo(gx + side * 3, gy + 4);
        p.quadraticCurveTo(gx + side * (gap + 14), gy + 26, x + side * gap, y + 16);
      });
      trace(c, prong, 11, INK);
      trace(c, prong, 5, '#cfd6e6');
    }
    // El guante de fregar.
    blob(c, gx, gy, 19, 17, '#ffd23f', 5);
    for (const [dx, dy] of [
      [-15, 9],
      [-5, 14],
      [6, 14],
      [15, 8],
    ] as const) {
      blob(c, gx + dx, gy + dy, 6.5, 8, '#ffd23f', 4);
    }
    // Y se guarda los billetes.
    for (let i = 0; i < 3; i++) {
      const share = clamp((t - 0.85 - i * 0.12) / 0.55);
      if (share > 0 && share < 1) {
        banknote(c, mix(40, -76, share), mix(-190, 112, share), share * 5 + i);
      }
    }
  });
}

// --- Chapuza ---

/** El bollo quemado que queda de cada fallo. */
export function burnt(c: C, x: number, y: number, scale = 1, rotation = 0): void {
  within(c, () => {
    c.translate(x, y);
    c.rotate(rotation);
    c.scale(scale, scale);
    for (const [grow, color] of [
      [5, INK],
      [0, '#4a2c1c'],
    ] as const) {
      blob(c, 0, 8, 24 + grow, 17 + grow, color);
      blob(c, -13, -7, 14 + grow, 13 + grow, color);
      blob(c, 12, -9, 15 + grow, 14 + grow, color);
      blob(c, 0, -16, 13 + grow, 12 + grow, color);
    }
    for (const ember of ['M-20 4 L-8 -2 L-2 8 L10 2', 'M6 -18 L12 -8 L22 -6']) {
      trace(c, new Path2D(ember), 4, '#ff8a2b');
    }
  });
}

/** Encasquetado hasta la barbilla; `y` es la altura de la boca. */
export function sock(c: C, x: number, y: number, r: number): void {
  const w = r * 1.06;
  const h = r * 1.95;
  const shape = path((p) => {
    p.moveTo(-w, 0);
    p.bezierCurveTo(-w * 1.12, -h * 0.5, -w * 0.9, -h * 0.9, -w * 0.35, -h * 1.04);
    p.bezierCurveTo(w * 0.1, -h * 1.3, w * 1.1, -h * 1.32, w * 1.62, -h * 1.02);
    p.bezierCurveTo(w * 2.05, -h * 0.8, w * 1.75, -h * 0.58, w * 1.35, -h * 0.66);
    p.bezierCurveTo(w * 1.05, -h * 0.7, w * 1.06, -h * 0.5, w, 0);
    p.quadraticCurveTo(0, r * 0.3, -w, 0);
    p.closePath();
  });
  within(c, () => {
    c.translate(x, y);
    trace(c, shape, 11, INK);
    c.fillStyle = '#efe6cf';
    c.fill(shape);
    within(c, () => {
      c.clip(shape);
      for (const [at, color] of [
        [0.42, '#c8473a'],
        [0.58, '#3f7f86'],
        [0.74, '#c8473a'],
      ] as const) {
        c.fillStyle = color;
        c.fillRect(-w * 1.4, -h * at, w * 2.5, h * 0.085);
      }
      blob(c, w * 1.72, -h * 0.84, r * 0.62, r * 0.62, '#c8473a', 5);
      blob(c, -w * 0.5, -h * 1.02, r * 0.5, r * 0.4, '#c8473a', 5, -0.5);
      c.fillStyle = '#e0d4b4';
      c.fillRect(-w * 1.4, -h * 0.2, w * 2.8, h * 0.4);
      for (let i = -4; i < 5; i++) {
        trace(c, new Path2D(`M${i * w * 0.24} ${-h * 0.18}V${h * 0.2}`), 3.5, '#b9a980');
      }
      trace(c, shape, 5.5, INK);
    });
    // La nariz, que se marca por dentro, y un tomate.
    blob(c, -r * 0.08, -r * 0.95, r * 0.17, r * 0.21, '#efe6cf', 3.5);
    blob(c, w * 1.62, -h * 0.95, r * 0.14, r * 0.11, '#4a1c22', 3.5);
  });
  for (const [dx, dy] of [
    [-1.25, -2.55],
    [0.1, -2.85],
    [2.35, -2.2],
  ] as const) {
    const stink = path((p) => {
      const [a, b] = [x + r * dx, y + r * dy + 14];
      p.moveTo(a, b);
      p.quadraticCurveTo(a + 9, b - 7, a, b - 14);
      p.quadraticCurveTo(a - 9, b - 21, a, b - 28);
    });
    trace(c, stink, 8, INK);
    trace(c, stink, 4, '#a9d84f');
  }
}

/** El pie que trae el calcetín puesto y se va sin él. */
export function foot(c: C, { x: fx, y: fy, radius: r }: Face, t: number): void {
  if (t < 0 || t > SOCK.end) return;
  const up = ease(t, 0, 0.22) * (1 - ease(t, 0.52, SOCK.end));
  const down = ease(t, 0.24, SOCK.on);
  const x = mix(-112, fx - 6, up);
  const lift = t > 0.4 ? ease(t, 0.4, 0.52) * 40 : 0;
  const y = mix(110, fy - r * 1.4 - (1 - down) * 50, up) - lift;
  tube(
    c,
    path((p) => {
      p.moveTo(-122, 90);
      p.bezierCurveTo(-190, -90, x - 80, y - 74, x, y - 16);
    }),
    26,
  );
  if (t < SOCK.on) {
    sock(c, x, y + r * 1.5, r * 0.98);
    return;
  }
  for (const [grow, color] of [
    [5, INK],
    [0, SKIN],
  ] as const) {
    blob(c, x + 8, y + 4, 34 + grow, 20 + grow, color);
    for (let i = 0; i < 5; i++) {
      blob(c, x - 22 + i * 14, y + 22, (i === 0 ? 9 : 7) + grow, 9 + grow, color);
    }
  }
  for (let i = 0; i < 5; i++) blob(c, x - 22 + i * 14, y + 27, 4, 3, '#e9dca0');
}

const NOSE_SHAPE =
  'M-16 -66 C-24 -30 -36 -14 -46 6 C-62 34 -34 48 -18 36 C-8 48 12 48 22 36 C42 46 62 28 46 4 C32 -16 24 -34 18 -66 C10 -78 -8 -78 -16 -66 Z';

/** Una nariz con monóculo que entiende de arte. */
export function nose(c: C, t: number, now: number): void {
  if (t < 0 || t > NOSE.end) return;
  const up = ease(t, 0, 0.2) * (1 - ease(t, 0.86, NOSE.end));
  const sniff = t > 0.22 && t < 0.62 ? Math.sin((t - 0.22) * 48) * 0.5 + 0.5 : 0;
  const pay = ease(t, 0.62, 0.68) * (1 - ease(t, 0.74, 0.84));
  const x = 122 - pay * 6;
  const y = mix(110, -62, up);
  tube(
    c,
    path((p) => {
      p.moveTo(136, 90);
      p.bezierCurveTo(176, 0, 160, y - 10, x + 14, y - 34);
    }),
    28,
  );
  within(c, () => {
    c.translate(x, y);
    c.rotate(-0.24 - pay * 0.25);
    c.scale(1 + sniff * 0.07 + pay * 0.12, 1 - sniff * 0.05 + pay * 0.05);
    const shape = new Path2D(NOSE_SHAPE);
    trace(c, shape, 11, INK);
    c.fillStyle = SKIN;
    c.fill(shape);
    blob(c, -8, -16, 6, 16, SKIN_LIGHT, 0, 0.1);
    for (const side of [-1, 1]) {
      const flare = 1 + sniff * 0.35 + pay * 0.6;
      blob(c, side * 21, 24, 11 * flare, 8 * flare, '#5b1730', 4);
      for (let i = 0; i < 3; i++) {
        trace(c, new Path2D(`M${side * 21 - 6 + i * 6} 28L${side * 21 - 9 + i * 8} 42`), 3, INK);
      }
    }
    wart(c, 26, -8, 6);
    // El monóculo, con su cadenita.
    trace(c, new Path2D('M-32 -38Q-60 -8 -40 14'), 3.5, GOLD);
    blob(c, -15, -46, 19, 19, '#cfe9ffb0', 11);
    c.lineWidth = 5;
    c.strokeStyle = GOLD;
    c.stroke();
    trace(c, new Path2D('M-24 -50L-14 -58'), 4, '#fff');
  });
  for (let i = 0; i < 3; i++) {
    const share = (t - NOSE.pays - i * 0.03) / 0.34;
    if (share <= 0 || share >= 1) continue;
    const arc = Math.sin(share * Math.PI) * (48 + i * 12);
    coin(c, x - 30 - share * (50 + i * 34), y + 18 - arc + share * 34, 13, now * 9 + i);
  }
}

/** Un culazo de los que hacen historia. */
export function butt(c: C, t: number, now: number): void {
  if (t < 0 || t > BUTT.end) return;
  const up = ease(t, 0, 0.18) * (1 - ease(t, 0.6, BUTT.end));
  const back = ease(t, 0.18, 0.34) * (1 - ease(t, 0.36, BUTT.hits));
  const hit = ease(t, 0.36, BUTT.hits) * (1 - ease(t, 0.5, 0.62));
  within(c, () => {
    c.translate(-14 - back * 34 + hit * 44, mix(80, -40, up));
    c.rotate(-0.1 - back * 0.22 + hit * 0.3);
    c.scale(1 + hit * 0.12 - back * 0.06, 1 - hit * 0.08 + back * 0.06);
    for (const [grow, color] of [
      [5.5, INK],
      [0, SKIN],
    ] as const) {
      blob(c, -25, 0, 33 + grow, 36 + grow, color, 0, 0.12);
      blob(c, 25, 0, 33 + grow, 36 + grow, color, 0, -0.12);
      blob(c, 0, 24, 40 + grow, 24 + grow, color);
    }
    trace(c, new Path2D('M0 -30C-5 -10 5 8 0 30'), 6, INK);
    blob(c, -34, -14, 8, 5, SKIN_LIGHT, 0, -0.6);
    wart(c, -14, 14, 4.5);
    wart(c, 36, 8, 4.5);
    const wave = Math.sin(now * 15) * 6;
    const paper = path((p) => {
      p.moveTo(-3, 20);
      p.lineTo(9, 18);
      p.quadraticCurveTo(20 + wave, 38, 10 + wave, 58);
      p.lineTo(-4 + wave, 56);
      p.quadraticCurveTo(6 + wave, 38, -3, 20);
    });
    c.fillStyle = '#fffdf0';
    c.fill(paper);
    trace(c, paper, 4, INK);
  });
  if (t < 0.36 || t > 0.52) return;
  for (const angle of [-0.7, -0.2, 0.3]) {
    const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
    trace(
      c,
      path((p) => {
        p.moveTo(58 + dx * 22, -28 + dy * 22);
        p.lineTo(58 + dx * 52, -28 + dy * 52);
      }),
      8,
      CREAM,
    );
  }
}

/** La grieta por la que sale todo. `size`, de 0 (cerrada) a 1. */
export function crack(c: C, x: number, y: number, size: number, flat = 1): void {
  if (size <= 0) return;
  within(c, () => {
    c.translate(x, y);
    c.scale(size * 1.1, Math.min(1, size * 1.4) * flat * 1.35);
    const shape = new Path2D('M-58 0L-34 -9L-14 -4L6 -12L28 -5L60 1L34 10L10 6L-12 13L-36 6Z');
    trace(c, shape, 17, INK);
    trace(c, shape, 9, '#ff6fd0');
    c.fillStyle = '#2a0b2c';
    c.fill(shape);
  });
}
