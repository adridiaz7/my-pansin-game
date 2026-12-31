import type * as Phaser from 'phaser';
import { RENDER_SCALE } from '../../config';
import type { MoodState } from '../../core/patience';
import { CLIENT_SPRITE, type ClientArt } from '../client/clientArt';

/**
 * Monigotes del prototipo, dibujados por código una sola vez y guardados como texturas. Cuando haya dibujos de
 * verdad, basta con cargarlos con estas mismas claves y borrar este archivo.
 */

export type C = CanvasRenderingContext2D;

export const INK = '#1e130f';
const SUIT = { fill: '#8f6bb8', dark: '#6a4a92' };
const GLASS = '#bfe0e6';
const SKIN = '#9ec46a';
const BRASS = '#e0c060';
const CRUST = '#d8964c';

export const BADGE = 'infinito_pansin';
export const FIST = { key: 'infinito_puno', width: 92, height: 150 };
export type CommanderFace = 'calm' | 'angry' | 'beaten';
export const COMMANDER = { width: 380, height: 500, helmet: { x: 190, y: 112, radius: 98 } };
/** Las grietas de su casco, de menos a más: se ponen encima del cuerpo. */
export const CRACKS = ['infinito_grieta_1', 'infinito_grieta_2', 'infinito_grieta_3'] as const;
/** El bollo que se le devuelve a la cara. */
export const BUN = { key: 'infinito_bollo', width: 64, height: 48 };
export const commanderKey = (face: CommanderFace) => `infinito_comandante_${face}`;

/** Con qué se dibuja al esbirro en la cola. */
export const MINION_ART: ClientArt = {
  sprites: {
    calm: 'infinito_esbirro_calm',
    upset: 'infinito_esbirro_upset',
    angry: 'infinito_esbirro_angry',
  },
  sweat: { x: 98, y: 30 },
};

export function bake(
  scene: Phaser.Scene,
  key: string,
  size: { width: number; height: number },
  scale: number,
  draw: (c: C) => void,
): void {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, size.width * scale, size.height * scale)!;
  const { context } = texture;
  context.scale(scale, scale);
  context.lineJoin = context.lineCap = 'round';
  context.strokeStyle = INK;
  draw(context);
  texture.refresh();
}

function paint(c: C, color: string, line: number, path: () => void): void {
  c.beginPath();
  path();
  c.fillStyle = color;
  c.fill();
  c.lineWidth = line;
  c.stroke();
}

const oval = (c: C, x: number, y: number, rx: number, ry: number) =>
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);

/** Ojos y cejas dentro del casco. `tilt`: lo que se inclinan las cejas; de enfadado, hacia dentro. */
function face(c: C, x: number, y: number, size: number, tilt: number, dizzy = false): void {
  for (const side of [-1, 1]) {
    const eye = x + side * size * 0.38;
    if (dizzy) {
      c.lineWidth = size * 0.09;
      c.beginPath();
      for (const way of [-1, 1]) {
        c.moveTo(eye - size * 0.14, y - way * size * 0.14);
        c.lineTo(eye + size * 0.14, y + way * size * 0.14);
      }
      c.stroke();
      continue;
    }
    paint(c, '#fff6e6', size * 0.05, () => oval(c, eye, y, size * 0.19, size * 0.21));
    paint(c, INK, 0.1, () =>
      oval(c, eye - side * size * 0.04, y + size * 0.03, size * 0.08, size * 0.09),
    );
    c.lineWidth = size * 0.1;
    c.beginPath();
    c.moveTo(eye - side * size * 0.22, y - size * 0.3 + tilt * size);
    c.lineTo(eye + side * size * 0.24, y - size * 0.3 - tilt * size);
    c.stroke();
  }
}

function drawMinion(c: C, mood: MoodState): void {
  const middle = CLIENT_SPRITE.width / 2;
  paint(c, SUIT.fill, 3, () => c.roundRect(middle - 40, 72, 80, 50, 18));
  paint(c, BRASS, 3, () => c.roundRect(middle - 14, 86, 28, 16, 4));
  // El casco es una pecera, y la antena, una cuchara.
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(middle, 16);
  c.lineTo(middle + 6, 9);
  c.stroke();
  paint(c, BRASS, 2.5, () => oval(c, middle + 9, 8, 6, 4));
  paint(c, GLASS, 3.5, () => oval(c, middle, 46, 37, 33));
  paint(c, SKIN, 2.5, () => oval(c, middle, 50, 27, 25));
  face(c, middle, 46, 30, { calm: -0.05, upset: 0.04, angry: 0.14 }[mood]);
  c.lineWidth = 3;
  c.beginPath();
  if (mood === 'calm') c.arc(middle, 58, 8, 0.2, Math.PI - 0.2);
  else c.arc(middle, 69, 8, Math.PI + 0.3, -0.3);
  c.stroke();
}

function drawCommander(c: C, look: CommanderFace): void {
  const { x, y, radius } = COMMANDER.helmet;
  const both = (draw: (side: number) => void) => [-1, 1].forEach(draw);
  both((side) => {
    paint(c, SUIT.dark, 6, () => c.roundRect(x + side * 48 - 32, 360, 64, 105, 20));
    paint(c, '#4a3a5c', 6, () => c.roundRect(x + side * 56 - 46, 450, 92, 44, 18));
    paint(c, SUIT.dark, 6, () => c.roundRect(x + side * 138 - 28, 215, 56, 140, 28));
    paint(c, '#fff6e6', 6, () => oval(c, x + side * 142, 360, 34, 30));
  });
  paint(c, SUIT.fill, 7, () => c.roundRect(x - 118, 190, 236, 200, 60));
  // Banda de general, con un cruasán por medalla.
  c.save();
  c.beginPath();
  c.roundRect(x - 114, 194, 228, 192, 56);
  c.clip();
  paint(c, '#b04a34', 5, () => {
    c.moveTo(x - 130, 200);
    c.lineTo(x - 88, 190);
    c.lineTo(x + 130, 360);
    c.lineTo(x + 100, 392);
  });
  c.restore();
  paint(c, CRUST, 5, () => {
    c.arc(x + 6, 292, 30, Math.PI * 0.95, Math.PI * 2.05);
    c.quadraticCurveTo(x + 6, 268, x - 24, 298);
  });
  both((side) => paint(c, BRASS, 5, () => c.roundRect(x + side * 96 - 30, 190, 60, 20, 9)));
  paint(c, GLASS, 8, () => oval(c, x, y, radius, radius * 0.96));
  paint(c, SKIN, 5, () => oval(c, x, y + 8, radius * 0.76, radius * 0.74));
  face(c, x, y - 6, 92, look === 'calm' ? 0.04 : 0.16, look === 'beaten');
  // Bigotazo de mando.
  paint(c, '#3a2219', 4, () => {
    c.moveTo(x, y + 26);
    c.quadraticCurveTo(x + 34, y + 12, x + 58, y + 38);
    c.quadraticCurveTo(x + 24, y + 46, x, y + 38);
    c.quadraticCurveTo(x - 24, y + 46, x - 58, y + 38);
    c.quadraticCurveTo(x - 34, y + 12, x, y + 26);
  });
  if (look !== 'calm') paint(c, '#7a2a20', 4, () => oval(c, x, y + 53, 16, 9));
  c.strokeStyle = '#ffffffaa';
  c.lineWidth = 9;
  c.beginPath();
  c.arc(x, y, radius * 0.82, Math.PI * 1.08, Math.PI * 1.32);
  c.stroke();
  c.strokeStyle = INK;
}

/** Cada grieta: dónde da el golpe, en radios del casco, y hacia dónde se abre. */
const IMPACTS = [
  { x: 0.5, y: -0.5, turn: 0.3 },
  { x: -0.58, y: -0.12, turn: 1.1 },
  { x: 0.1, y: -0.74, turn: 2 },
];

function drawCracks(c: C, count: number): void {
  const { x, y, radius } = COMMANDER.helmet;
  c.beginPath();
  oval(c, x, y, radius - 3, radius * 0.96 - 3);
  c.clip();
  for (const impact of IMPACTS.slice(0, count)) {
    const [cx, cy] = [x + impact.x * radius, y + impact.y * radius];
    // Dos pasadas: tinta gruesa y cristal roto encima, para que se vea sobre cualquier color.
    for (const [color, width] of [
      [INK, 7],
      ['#ffffff', 3],
    ] as const) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.beginPath();
      for (let ray = 0; ray < 6; ray++) {
        const angle = impact.turn + (ray * Math.PI) / 3;
        const long = radius * (ray % 2 === 0 ? 0.46 : 0.28);
        c.moveTo(cx, cy);
        c.lineTo(
          cx + Math.cos(angle + 0.25) * long * 0.5,
          cy + Math.sin(angle + 0.25) * long * 0.5,
        );
        c.lineTo(cx + Math.cos(angle) * long, cy + Math.sin(angle) * long);
      }
      c.stroke();
    }
  }
}

function drawBun(c: C): void {
  paint(c, '#c98a45', 4, () => oval(c, 32, 24, 28, 20));
  c.strokeStyle = '#f0cf94';
  for (const x of [20, 32, 44]) {
    c.beginPath();
    c.moveTo(x - 3, 13);
    c.lineTo(x + 3, 22);
    c.stroke();
  }
}

function drawFist(c: C): void {
  paint(c, SUIT.dark, 5, () => c.roundRect(20, -20, 52, 90, 14));
  paint(c, BRASS, 5, () => c.roundRect(13, 56, 66, 17, 7));
  paint(c, '#fff6e6', 5, () => c.roundRect(6, 72, 80, 66, 26));
  c.lineWidth = 4;
  for (const x of [27, 46, 65]) {
    c.beginPath();
    c.moveTo(x, 108);
    c.lineTo(x, 133);
    c.stroke();
  }
}

function drawSandwich(c: C): void {
  paint(c, '#c98a45', 3, () => c.roundRect(5, 34, 68, 16, 8));
  for (const x of [16, 31, 47, 62]) paint(c, '#b3301f', 2.5, () => oval(c, x, 32, 10, 6));
  paint(c, CRUST, 3, () => {
    c.moveTo(4, 28);
    c.quadraticCurveTo(4, 5, 39, 5);
    c.quadraticCurveTo(74, 5, 74, 28);
    c.closePath();
  });
  c.strokeStyle = '#a8692f';
  for (const x of [24, 38, 52]) {
    c.beginPath();
    c.moveTo(x - 3, 13);
    c.lineTo(x + 3, 20);
    c.stroke();
  }
  c.strokeStyle = INK;
}

function drawFloatingBuns(c: C): void {
  for (const [x, y, turn] of [
    [20, 36, -0.4],
    [40, 15, 0.2],
    [59, 37, 0.5],
  ] as const) {
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    paint(c, CRUST, 3, () => oval(c, 0, 0, 15, 11));
    c.restore();
  }
}

/** Prepara todas las texturas. Se puede llamar en cada arranque: las que existen no se repiten. */
export function bakeArt(scene: Phaser.Scene): void {
  for (const mood of ['calm', 'upset', 'angry'] as const) {
    bake(scene, MINION_ART.sprites[mood], CLIENT_SPRITE, RENDER_SCALE, (c) => drawMinion(c, mood));
  }
  // Se ve ampliado al asomarse: se dibuja con más detalle para que no se emborrone.
  for (const look of ['calm', 'angry', 'beaten'] as const) {
    bake(scene, commanderKey(look), COMMANDER, 3, (c) => drawCommander(c, look));
  }
  CRACKS.forEach((key, i) => bake(scene, key, COMMANDER, 3, (c) => drawCracks(c, i + 1)));
  bake(scene, BUN.key, BUN, RENDER_SCALE, drawBun);
  bake(scene, FIST.key, FIST, 3, drawFist);
  const icon = { width: 78, height: 55 };
  bake(scene, 'producto_bocata', icon, RENDER_SCALE, drawSandwich);
  bake(scene, 'producto_flotantes', icon, RENDER_SCALE, drawFloatingBuns);
  // El botón del pedo: la cara de Pansin, recortada en redondo.
  bake(scene, BADGE, { width: 80, height: 80 }, RENDER_SCALE, (c) => {
    const pansin = scene.textures.get('pansin_tranquilo').getSourceImage() as HTMLImageElement;
    c.arc(40, 40, 38, 0, Math.PI * 2);
    c.clip();
    c.fillStyle = '#b04a34';
    c.fillRect(0, 0, 80, 80);
    c.drawImage(pansin, -14, 2, 108, (108 * pansin.height) / pansin.width);
  });
}
