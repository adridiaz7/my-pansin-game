import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import { SHOW } from '../shared/show';
import { CASCADE, createCascade, type Cascade } from './encore';

const setup = (seed = 'ventanas', speed = 1) =>
  createCascade({ rng: createRng(seed), speed, texts: 14 });

const pass = (cascade: Cascade, ms: number, stepMs = 10) => {
  for (let t = 0; t < ms; t += stepMs) cascade.advance(stepMs);
};
const top = (cascade: Cascade) => cascade.windows.at(-1)!;
const popTop = (cascade: Cascade) => {
  const { x, y, width, height } = top(cascade);
  return cascade.tap(x + width / 2, y + height / 2);
};

describe('la cascada de ventanas', () => {
  it('salen una tras otra hasta llenar la mesa con veinte, y ni una más', () => {
    const cascade = setup();
    cascade.advance(10);
    expect(cascade.windows).toHaveLength(1);
    pass(cascade, CASCADE.cascadeMs * 5);
    expect(cascade.windows.length).toBeGreaterThan(3);
    expect(cascade.windows.length).toBeLessThan(10);
    pass(cascade, 5_000);
    expect(cascade.windows).toHaveLength(CASCADE.columns * CASCADE.rows);
    expect(cascade.windows).toHaveLength(20);
  });

  it('caben en la mesa, sin meterse bajo el cartel del extra', () => {
    for (const seed of ['a', 'b', 'c', 'd']) {
      const cascade = setup(seed);
      pass(cascade, 5_000);
      for (const { x, y, width, height, text } of cascade.windows) {
        expect(x).toBeGreaterThanOrEqual(316);
        expect(x + width).toBeLessThanOrEqual(940);
        // El cartel del extra acaba en 216.
        expect(y).toBeGreaterThanOrEqual(220);
        expect(y + height).toBeLessThanOrEqual(520);
        expect(text).toBeGreaterThanOrEqual(0);
        expect(text).toBeLessThan(14);
      }
    }
  });

  it('a todas les queda a la vista de sobra para un dedo', () => {
    const cascade = setup();
    pass(cascade, 5_000);
    const { windows } = cascade;
    for (const [i, { x, y, width, height }] of windows.entries()) {
      // Un cuadrado de 44 en el centro que no tapa ninguna de las que están encima.
      const [cx, cy] = [x + width / 2, y + height / 2];
      for (const above of windows.slice(i + 1)) {
        const apart =
          above.x >= cx + 22 ||
          above.x + above.width <= cx - 22 ||
          above.y >= cy + 22 ||
          above.y + above.height <= cy - 22;
        expect(apart).toBe(true);
      }
    }
  });

  it('no repite aviso hasta que han salido todos', () => {
    const cascade = setup();
    pass(cascade, 5_000);
    expect(new Set(cascade.windows.slice(0, 14).map(({ text }) => text)).size).toBe(14);
  });

  it('se revienta tocando en cualquier parte, y el toque se lo lleva la de encima', () => {
    const cascade = setup();
    pass(cascade, 5_000);
    const window = top(cascade);
    expect(cascade.tap(window.x + 2, window.y + 2)).toEqual(window);
    expect(cascade.windows).toHaveLength(19);
    expect(cascade.windows.map(({ id }) => id)).not.toContain(window.id);
  });

  it('fuera de las ventanas no hay nada', () => {
    const cascade = setup();
    pass(cascade, 5_000);
    expect(cascade.tap(100, 100)).toBeNull();
    expect(cascade.windows).toHaveLength(20);
  });

  it('las reventadas vuelven a salir en su hueco, poco a poco', () => {
    const cascade = setup();
    pass(cascade, 5_000);
    for (let i = 0; i < 5; i++) popTop(cascade);
    expect(cascade.windows).toHaveLength(15);
    cascade.advance(CASCADE.refillMs);
    expect(cascade.windows).toHaveLength(16);
    pass(cascade, 3_000);
    expect(cascade.windows).toHaveLength(20);
    expect(new Set(cascade.windows.map(({ id }) => id)).size).toBe(20);
  });

  it('con la misma semilla sale igual, y un salto de tiempo da lo mismo', () => {
    const [jump, steps] = [setup(), setup()];
    jump.advance(3_000);
    pass(steps, 3_000);
    expect(jump.windows).toEqual(steps.windows);
  });

  it('más deprisa con más velocidad', () => {
    const [slow, fast] = [setup('v', 1), setup('v', 2)];
    for (const cascade of [slow, fast]) pass(cascade, 500);
    expect(fast.windows.length).toBeGreaterThan(slow.windows.length);
  });
});

/** Lo que saca quien revienta una cada `everyMs`, con ese tiempo de bis. */
function extra(ms: number, everyMs: number): number {
  const cascade = setup();
  let coins = 0;
  for (let t = 10, wait = everyMs; t <= ms; t += 10) {
    cascade.advance(10);
    wait -= 10;
    if (wait > 0 || !cascade.windows.length) continue;
    popTop(cascade);
    coins = Math.min(SHOW.encore.maxCoins, coins + CASCADE.coins);
    wait = everyMs;
  }
  return coins;
}

describe('lo que paga el bis', () => {
  it('un jugador bueno roza el máximo con 15 s, y uno tranquilo se queda cerca de la mitad', () => {
    expect(extra(15_000, 350)).toBeGreaterThanOrEqual(36);
    expect(extra(15_000, 600)).toBeLessThan(30);
    expect(extra(15_000, 600)).toBeGreaterThan(18);
  });

  it('con lo mínimo de reloj no se llega ni de lejos', () => {
    expect(extra(SHOW.encore.minLeftMs, 350)).toBeLessThan(20);
  });
});
