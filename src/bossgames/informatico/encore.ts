/** El bis del informático: la mesa se llena de avisos y se revientan tocándolos donde sea. Sin Phaser. */
import { randomInt, type Rng } from '../../core/rng';
import type { Rect } from '../../ui/coords';

/** Distancias en píxeles de juego y tiempos en ms. La velocidad del día los acelera. */
export const CASCADE = {
  /** Monedas por ventana. */
  coins: 1,
  /** Huecos: veinte ventanas a la vez. */
  columns: 5,
  rows: 4,
  width: 132,
  height: 92,
  /** La mesa, por debajo del cartel del extra. */
  zone: { x: 316, y: 222, width: 624, height: 298 } as Rect,
  /** Desorden de lado, para que no parezca una rejilla. Más de 8 taparía el centro de la de al lado. */
  jitterPx: 8,
  /** Lo que tardan en salir las primeras, una tras otra. */
  cascadeMs: 70,
  /** Lo que tarda en volver una reventada. */
  refillMs: 300,
};

export interface Notice extends Rect {
  readonly id: number;
  /** Posición del texto en la lista de ventanas de `es.ts`. */
  readonly text: number;
}

export interface Cascade {
  /** De abajo arriba: la última es la que está encima. */
  readonly windows: readonly Notice[];
  advance(ms: number): void;
  /** La ventana reventada, o `null` si ahí no había ninguna. */
  tap(x: number, y: number): Notice | null;
}

/** `texts`: cuántos hay. */
export function createCascade({
  rng,
  texts,
  speed = 1,
}: {
  rng: Rng;
  texts: number;
  speed?: number;
}): Cascade {
  const { columns, rows, width, height, zone, jitterPx } = CASCADE;
  // Primero en diagonal, desde arriba a la izquierda.
  const free = Array.from({ length: columns * rows }, (_, slot) => slot).sort(
    (a, b) =>
      Math.floor(a / columns) + (a % columns) - (Math.floor(b / columns) + (b % columns)) || a - b,
  );
  const open: (Notice & { slot: number })[] = [];
  let nextId = 1;
  let waitMs = 0;
  let filled = false;

  const spawn = () => {
    const slot = free.shift()!;
    const x = zone.x + ((slot % columns) * (zone.width - width)) / (columns - 1);
    const jittered = x + randomInt(rng, -jitterPx, jitterPx);
    open.push({
      id: nextId++,
      slot,
      text: nextText(),
      x: Math.min(zone.x + zone.width - width, Math.max(zone.x, jittered)),
      y: zone.y + (Math.floor(slot / columns) * (zone.height - height)) / (rows - 1),
      width,
      height,
    });
    filled ||= free.length === 0;
  };

  /** Los textos que aún no han salido en esta vuelta. */
  let bag: number[] = [];
  const nextText = () => {
    if (bag.length === 0) bag = Array.from({ length: texts }, (_, i) => i);
    return bag.splice(randomInt(rng, 0, bag.length - 1), 1)[0]!;
  };

  const interval = () => (filled ? CASCADE.refillMs : CASCADE.cascadeMs) / speed;

  return {
    get windows() {
      return open.map(({ id, text, x, y }) => ({ id, text, x, y, width, height }));
    },
    advance(ms) {
      if (!(ms > 0)) return;
      for (waitMs -= ms; waitMs <= 0 && free.length > 0; waitMs += interval()) spawn();
      // Sin hueco, no se acumulan salidas.
      if (free.length === 0) waitMs = interval();
    },
    tap(x, y) {
      for (let i = open.length - 1; i >= 0; i--) {
        const item = open[i]!;
        if (x < item.x || x > item.x + width || y < item.y || y > item.y + height) continue;
        open.splice(i, 1);
        free.push(item.slot);
        return { id: item.id, text: item.text, x: item.x, y: item.y, width, height };
      }
      return null;
    },
  };
}
