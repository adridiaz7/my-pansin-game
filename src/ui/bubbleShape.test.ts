import { describe, expect, it } from 'vitest';
import { bubbleDots, bubbleOutline, burstOutline, isShout, tailOutline } from './bubbleShape';

const rect = { x: 100, y: 50, width: 400, height: 120 };
const span = (points: { x: number; y: number }[]) => ({
  left: Math.min(...points.map(({ x }) => x)),
  right: Math.max(...points.map(({ x }) => x)),
  top: Math.min(...points.map(({ y }) => y)),
  bottom: Math.max(...points.map(({ y }) => y)),
});

describe('el bocadillo entintado', () => {
  it('no se sale de su caja más que un pelo, y la llena', () => {
    const { left, right, top, bottom } = span(bubbleOutline(rect));
    for (const [edge, value] of [
      [100, left],
      [500, right],
      [50, top],
      [170, bottom],
    ] as const) {
      expect(Math.abs(value - edge)).toBeLessThanOrEqual(5);
    }
  });

  it('el pulso tiembla, pero siempre igual: no baila de un fotograma a otro', () => {
    expect(bubbleOutline(rect)).toEqual(bubbleOutline(rect));
    const tops = bubbleOutline(rect).filter(({ x, y }) => y < 70 && x > 160 && x < 440);
    expect(new Set(tops.map(({ y }) => y.toFixed(1))).size).toBeGreaterThan(5);
  });

  it('los pinchos del grito salen hacia fuera y dejan libre el sitio del texto', () => {
    const points = burstOutline(rect);
    expect(span(points).top).toBeLessThan(rect.y - 8);
    for (const { x, y } of points) {
      const inside = x > 108 && x < 492 && y > 58 && y < 162;
      expect(inside, `${x},${y}`).toBe(false);
    }
  });

  it('el rabito acaba en la boca, salga por el lado que salga', () => {
    for (const tip of [
      { x: 560, y: 150 },
      { x: 60, y: 120 },
      { x: 300, y: 230 },
      { x: 300, y: 10 },
    ]) {
      const points = tailOutline(rect, tip);
      expect(points.some(({ x, y }) => Math.hypot(x - tip.x, y - tip.y) < 1)).toBe(true);
      // Y nace dentro de la caja, para que no quede hueco.
      const first = points[0]!;
      expect(first.x > 100 && first.x < 500 && first.y > 50 && first.y < 170).toBe(true);
    }
  });

  it('la trama solo ocupa el borde de abajo: no pisa el texto', () => {
    const dots = bubbleDots(rect);
    expect(dots.length).toBeGreaterThan(20);
    for (const { y } of dots) expect(y).toBeGreaterThan(rect.y + rect.height - 22);
  });

  it('grita quien acaba gritando', () => {
    for (const text of [
      '¡YA VOY!',
      '¡Toca aquí, joder!',
      '¡Putos críos! ¡Se la han llevado!',
      'Pues ya sabes. ¡ME CAGO!',
    ]) {
      expect(isShout(text), text).toBe(true);
    }
    for (const text of ['…Ocupado.', '¿Sigues ahí?', '¡Eh, tú! ¿Te gustaría trabajar aquí?']) {
      expect(isShout(text), text).toBe(false);
    }
  });
});
