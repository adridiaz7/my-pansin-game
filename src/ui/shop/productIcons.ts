import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import type { ProductId } from '../../core/recipes';

/**
 * Dibujo de cada producto en el bocadillo. Provisional, por código: cuando exista la textura
 * `producto_<id>` (assets/sprites/producto_<id>.png, al doble de tamaño) se usa sola en su lugar.
 */
export const ICON_SIZE = 64;

const CRUST = 0xc4924f;
const CRUMB = 0xecb891;
const DARK = 0x8c5a32;
const CREAM = 0xf7dcc0;
const PINK = 0xb04a34;
const INK_WIDTH = 2.5;

type Draw = (g: Phaser.GameObjects.Graphics) => void;

/** Rectángulo redondeado con relleno y contorno de tinta, desde el centro del icono. */
function box(
  g: Phaser.GameObjects.Graphics,
  color: number,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number | Phaser.Types.GameObjects.Graphics.RoundedRectRadius,
) {
  g.fillStyle(color).fillRoundedRect(x, y, width, height, radius);
  g.lineStyle(INK_WIDTH, COLORS.ink).strokeRoundedRect(x, y, width, height, radius);
}

const ICONS: Record<ProductId, Draw> = {
  pan_rebanadas: (g) => {
    // Dos rebanadas, con la copa redonda del pan de molde, una delante de otra.
    const top = { tl: 18, tr: 18, bl: 4, br: 4 };
    for (const [x, y] of [
      [-28, -24],
      [-10, -14],
    ] as const) {
      box(g, CRUST, x, y, 38, 40, top);
      g.fillStyle(CRUMB).fillRoundedRect(x + 6, y + 7, 26, 28, { tl: 12, tr: 12, bl: 2, br: 2 });
    }
  },
  barra: (g) => {
    box(g, CRUST, -30, -12, 60, 26, 13);
    for (const x of [-16, -2, 12]) g.lineBetween(x - 4, 6, x + 6, -6);
  },
  magdalena: (g) => {
    box(g, DARK, -18, 0, 36, 26, 5);
    for (const x of [-9, 0, 9]) g.lineBetween(x, 4, x, 22);
    box(g, CRUST, -26, -22, 52, 26, 13);
  },
  tarta: (g) => {
    box(g, CRUMB, -28, -4, 56, 30, 5);
    box(g, CREAM, -28, -12, 56, 14, 7);
    g.lineStyle(3, PINK).lineBetween(-24, 12, 24, 12);
    g.fillStyle(PINK).fillCircle(0, -18, 8);
    g.lineStyle(INK_WIDTH, COLORS.ink).strokeCircle(0, -18, 8);
  },
};

/** El icono centrado en (0, 0), de `ICON_SIZE` de lado. */
export function productIcon(
  scene: Phaser.Scene,
  product: ProductId,
): Phaser.GameObjects.Image | Phaser.GameObjects.Graphics {
  const texture = `producto_${product}`;
  if (scene.textures.exists(texture)) {
    return scene.add.image(0, 0, texture).setDisplaySize(ICON_SIZE, ICON_SIZE);
  }
  const g = scene.add.graphics();
  ICONS[product](g);
  return g;
}
