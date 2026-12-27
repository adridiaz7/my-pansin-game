/**
 * Encuentra el bigote de Pansin en un trozo de su dibujo: la mancha oscura más grande, sin las líneas finas del
 * contorno. Puro, para probarlo con dibujos de mentira.
 */

const DARK = 70;

/** Crece (`value` 1) o encoge (`value` 0) la mancha con un pincel redondo. */
function brush(mask: Uint8Array, width: number, height: number, radius: number, value: 0 | 1) {
  const reach = Math.ceil(radius);
  return mask.map((current, i) => {
    if (current === value) return value;
    const [x, y] = [i % width, Math.floor(i / width)];
    for (let dy = -reach; dy <= reach; dy++) {
      for (let dx = -reach; dx <= reach; dx++) {
        const [px, py] = [x + dx, y + dy];
        if (dx * dx + dy * dy > radius * radius) continue;
        if (px < 0 || py < 0 || px >= width || py >= height) continue;
        if (mask[py * width + px] === value) return value;
      }
    }
    return current;
  });
}

function largest(mask: Uint8Array, width: number): Uint8Array {
  const seen = new Uint8Array(mask.length);
  let best: number[] = [];
  mask.forEach((value, start) => {
    if (!value || seen[start]) return;
    const blot: number[] = [];
    const pending = [start];
    seen[start] = 1;
    while (pending.length > 0) {
      const i = pending.pop()!;
      blot.push(i);
      const x = i % width;
      const around = [x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1, i - width, i + width];
      for (const next of around) {
        if (!mask[next] || seen[next]) continue;
        seen[next] = 1;
        pending.push(next);
      }
    }
    if (blot.length > best.length) best = blot;
  });
  const result = new Uint8Array(mask.length);
  for (const i of best) result[i] = 1;
  return result;
}

/** 1 donde hay bigote. `line`: grosor del contorno, en píxeles; se lleva además un borde, para no dejar cerco. */
export function mustacheMask(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  line: number,
): Uint8Array {
  const dark = Uint8Array.from({ length: width * height }, (_, i) => {
    const [r, g, b, a] = [rgba[i * 4]!, rgba[i * 4 + 1]!, rgba[i * 4 + 2]!, rgba[i * 4 + 3]!];
    return a > 128 && 0.3 * r + 0.59 * g + 0.11 * b < DARK ? 1 : 0;
  });
  const core = brush(dark, width, height, line, 0);
  return brush(largest(core, width), width, height, line + 1.5, 1);
}

/** Dónde se mira la piel de debajo, saltándose la sombra que hace el bigote, y con cuántas columnas se mezcla. */
const SKIN = { skip: 4, rows: 5, blend: 6 };

/** Pinta la piel donde estaba el bigote: la que hay debajo, promediada para que no salgan rayas. */
export function shave(rgba: Uint8ClampedArray, width: number, height: number, mask: Uint8Array) {
  const source = new Uint8ClampedArray(rgba);
  /** La última fila con bigote de cada columna, o -1. */
  const bottoms = Array.from({ length: width }, (_, x) => {
    let y = height - 1;
    while (y >= 0 && !mask[y * width + x]) y--;
    return y;
  });
  const skinAt = (x: number): number[] => {
    const sum = [0, 0, 0];
    let count = 0;
    for (let px = Math.max(0, x - SKIN.blend); px <= Math.min(width - 1, x + SKIN.blend); px++) {
      if (bottoms[px]! < 0) continue;
      for (let row = 0; row < SKIN.rows; row++) {
        const from = ((bottoms[px]! + SKIN.skip + row) * width + px) * 4;
        // Ni lo transparente ni lo oscuro son piel.
        if (!((source[from + 3] ?? 0) > 128 && source[from]! > 150)) continue;
        for (let c = 0; c < 3; c++) sum[c]! += source[from + c]!;
        count++;
      }
    }
    return count === 0 ? [] : [...sum.map((value) => value / count), 255];
  };
  for (let x = 0; x < width; x++) {
    if (bottoms[x]! < 0) continue;
    const skin = skinAt(x);
    if (skin.length === 0) continue;
    for (let y = 0; y <= bottoms[x]!; y++) {
      if (mask[y * width + x]) rgba.set(skin, (y * width + x) * 4);
    }
  }
}
