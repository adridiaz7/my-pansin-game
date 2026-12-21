import type { BrowLine, ClientArt } from './clientArt';

export interface ColorPixel {
  x: number;
  y: number;
  /** Color de la paleta, hex sin `#`. */
  color: string;
}

const DARK = '24150f';
const TEETH = 'f7dcc0';
const TONGUE = 'b04a34';

const BROWS = {
  frown: { rise: 4, thickness: 2 },
  furious: { rise: 6, thickness: 4 },
};

/** Ceja como una franja inclinada: baja hacia la nariz. */
export function browPixels(line: BrowLine, style: 'frown' | 'furious'): ColorPixel[] {
  const { rise, thickness } = BROWS[style];
  const length = Math.abs(line.outerX - line.innerX);
  const direction = Math.sign(line.outerX - line.innerX);
  const pixels: ColorPixel[] = [];
  for (let i = 0; i <= length; i++) {
    const bottom = line.y - Math.round((rise * i) / length);
    // La punta de la sien es un píxel más fina.
    const height = i === length ? thickness - 1 : thickness;
    for (let t = 0; t < height; t++) {
      pixels.push({ x: line.innerX + direction * i, y: bottom - t, color: DARK });
    }
  }
  return pixels;
}

export function mouthPixels(
  { x, y, halfWidth }: NonNullable<ClientArt['mouth']>,
  style: 'sad' | 'shout' | 'shoutWide',
): ColorPixel[] {
  const pixels: ColorPixel[] = [];

  if (style === 'sad') {
    // Arco boca abajo, de dos píxeles de grosor y algo más estrecho que el grito.
    const half = halfWidth - 2;
    for (let dx = -half; dx <= half; dx++) {
      const sag = Math.round(3 * (dx / half) ** 2);
      pixels.push(
        { x: x + dx, y: y + sag, color: DARK },
        { x: x + dx, y: y + sag + 1, color: DARK },
      );
    }
    return pixels;
  }

  // Boca abierta de esquinas redondeadas: cuánto se estrecha cada fila respecto al ancho total.
  const insets = style === 'shoutWide' ? [3, 1, 0, 0, 0, 0, 1, 2, 4] : [3, 1, 0, 0, 0, 1, 3];
  insets.forEach((inset, row) => {
    const half = halfWidth - inset;
    const edge = row === 0 || row === insets.length - 1;
    for (let dx = -half; dx <= half; dx++) {
      const inside = !edge && Math.abs(dx) < half;
      let color = DARK;
      if (inside && row === 1) color = TEETH;
      else if (inside && row >= insets.length - 3 && Math.abs(dx) <= half - 3) color = TONGUE;
      pixels.push({ x: x + dx, y: y - 2 + row, color });
    }
  });
  return pixels;
}
