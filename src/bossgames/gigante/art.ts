/** Los dibujos de «Partida de rol», todos por código: el dado, los cuadernillos, el bicho y la paloma. */
import * as Phaser from 'phaser';
import { COLORS } from '../../config';

const INK = 4;
type G = Phaser.GameObjects.Graphics;

const vector = (x: number, y: number) => new Phaser.Math.Vector2(x, y);
const polygon = (sides: number, radius: number, turn = 0) =>
  Array.from({ length: sides }, (_, i) => {
    const angle = turn + (i / sides) * Math.PI * 2 - Math.PI / 2;
    return vector(Math.cos(angle) * radius, Math.sin(angle) * radius);
  });

export const BONE = { fill: 0xe8d8b0, light: 0xfbf0d2, dark: 0xb89c70, darker: 0x8f764f };

/** Un dado de veinte visto de frente: seis lados y la cara del número en el centro. */
export function drawDie(g: G, radius: number, fill = BONE.fill, tones = BONE): void {
  g.clear();
  const rim = polygon(6, radius);
  const face = polygon(3, radius * 0.64);
  g.fillStyle(fill).fillPoints(rim, true);
  const shade = (color: number, ...points: Phaser.Math.Vector2[]) =>
    g.fillStyle(color).fillPoints(points, true);
  shade(tones.light, rim[0]!, rim[5]!, face[0]!);
  shade(tones.light, rim[5]!, face[2]!, face[0]!);
  shade(tones.dark, rim[1]!, rim[2]!, face[1]!);
  shade(tones.dark, rim[2]!, rim[3]!, face[1]!);
  shade(tones.darker, rim[3]!, rim[4]!, face[2]!);
  shade(tones.darker, rim[3]!, face[2]!, face[1]!);
  g.lineStyle(radius > 40 ? 3 : 1.5, COLORS.ink, 0.8).strokePoints(face, true, true);
  // De cada punta de la cara salen las aristas hacia el borde.
  const edges: [number, number[]][] = [
    [0, [5, 0, 1]],
    [1, [1, 2, 3]],
    [2, [3, 4, 5]],
  ];
  for (const [corner, ends] of edges)
    for (const end of ends)
      g.lineBetween(face[corner]!.x, face[corner]!.y, rim[end]!.x, rim[end]!.y);
  g.lineStyle(radius > 40 ? INK + 2 : 3, COLORS.ink).strokePoints(rim, true, true);
}

/** Los dados de la lluvia: el 20, de oro; los demás, de piedra apagada. */
export const GOLD = { fill: 0xffd75a, light: 0xfff0b0, dark: 0xe09a30, darker: 0xa86a18 };
export const STONE = { fill: 0x6e747c, light: 0x8a9098, dark: 0x565b63, darker: 0x43474e };

export const BOOKLET_COLORS = [0xb04a34, 0x8fae5a, 0x7c9cb0, 0xe09a30, 0x8a5a8a, 0x4f8a80];

/** Un cuadernillo del manual, centrado; sin color, el hueco que lo espera. */
export function drawBooklet(g: G, index: number, ghost = false): void {
  g.clear();
  const [w, h] = [40, 58];
  if (ghost) {
    g.fillStyle(COLORS.ink, 0.35).fillRect(-w / 2, -h / 2, w, h);
    g.lineStyle(2, COLORS.flour, 0.55).strokeRect(-w / 2, -h / 2, w, h);
    return;
  }
  g.fillStyle(COLORS.ink).fillRect(-w / 2 - 3, -h / 2 - 3, w + 6, h + 6);
  g.fillStyle(BOOKLET_COLORS[index]!).fillRect(-w / 2, -h / 2, w, h);
  g.fillStyle(COLORS.ink, 0.35).fillRect(-w / 2, -h / 2, 7, h);
  g.fillStyle(COLORS.flour).fillRect(-7, -20, 22, 15);
  g.lineStyle(2, COLORS.ink).strokeRect(-7, -20, 22, 15);
  // Cada uno con su emblema, para que se vean distintos.
  const emblem = polygon(3 + (index % 4), 9, index > 3 ? Math.PI : 0).map(({ x, y }) =>
    vector(x + 4, y + 12),
  );
  g.fillStyle(COLORS.flour, 0.9).fillPoints(emblem, true);
}

/** El bicho de «¡ATACA!»: una bola morada con cuernos, un ojo y patas. */
export function drawBug(g: G, step: number): void {
  g.clear();
  const ball = (x: number, y: number, w: number, h: number, color: number) => {
    g.fillStyle(COLORS.ink).fillEllipse(x, y, w + INK * 2, h + INK * 2);
    g.fillStyle(color).fillEllipse(x, y, w, h);
  };
  for (const side of [-1, 1]) {
    ball(side * 24, 32 + Math.sin(step + side) * 4, 20, 16, 0x5a3a6a);
    const horn = [vector(side * 14, -30), vector(side * 36, -52), vector(side * 34, -20)];
    g.fillStyle(BONE.fill).fillPoints(horn, true);
    g.lineStyle(3, COLORS.ink).strokePoints(horn, true, true);
  }
  ball(0, 0, 74, 68, 0x8a5a9a);
  ball(0, -8, 34, 34, COLORS.flour);
  g.fillStyle(COLORS.ink).fillCircle(Math.sin(step / 2) * 5, -7, 8);
  g.lineStyle(4, COLORS.ink).lineBetween(-20, -30, 20, -24);
  g.fillStyle(COLORS.ink).fillRoundedRect(-22, 14, 44, 14, 6);
  g.fillStyle(COLORS.flour).fillTriangle(-16, 14, -8, 14, -12, 23);
  g.fillTriangle(8, 14, 16, 14, 12, 23);
}

/** La paloma sin cabeza, de cómic: el cuello acaba en un redondel limpio. `flap`: de -1 a 1. */
export function drawPigeon(g: G, flap: number): void {
  g.clear();
  const ball = (x: number, y: number, w: number, h: number, color: number) => {
    g.fillStyle(COLORS.ink).fillEllipse(x, y, w + INK * 2, h + INK * 2);
    g.fillStyle(color).fillEllipse(x, y, w, h);
  };
  const tail = [vector(-22, 2), vector(-52, -8), vector(-50, 18), vector(-22, 16)];
  g.fillStyle(0x5b6470).fillPoints(tail, true);
  g.lineStyle(3, COLORS.ink).strokePoints(tail, true, true);
  g.lineStyle(4, 0xb04a34).lineBetween(-4, 22, -8, 36).lineBetween(10, 22, 12, 36);
  ball(0, 6, 62, 40, 0x9aa2ad);
  ball(24, -8, 24, 30, 0x8a939e);
  // Donde iba la cabeza.
  ball(28, -22, 20, 12, 0xd8c8c0);
  g.lineStyle(2, COLORS.ink, 0.6).strokeEllipse(28, -22, 8, 5);
  const wing = [
    vector(-18, 0),
    vector(14, -2),
    vector(-14, -4 - flap * 34),
    vector(-30, -flap * 20),
  ];
  g.fillStyle(0x7d8590).fillPoints(wing, true);
  g.lineStyle(3, COLORS.ink).strokePoints(wing, true, true);
}

/** La manita de la compañera, con la muñeca a la izquierda y la punta del dedo en el origen. */
export function drawHand(g: G): void {
  g.clear();
  const skin = 0xe8b48c;
  const round = (x: number, y: number, w: number, h: number, color: number, r: number) => {
    g.fillStyle(COLORS.ink).fillRoundedRect(x - 3, y - 3, w + 6, h + 6, r + 3);
    g.fillStyle(color).fillRoundedRect(x, y, w, h, r);
  };
  round(-150, -6, 74, 34, 0x2c211d, 10);
  round(-86, -14, 52, 46, skin, 18);
  round(-52, -9, 52, 17, skin, 8);
  for (const y of [9, 22]) round(-52, y, 24, 12, skin, 6);
  round(-70, -26, 16, 24, skin, 8);
}
