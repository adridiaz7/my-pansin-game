import { GAME_HEIGHT, GAME_WIDTH, RENDER_SCALE } from '../config';

export interface Point {
  x: number;
  y: number;
}

export interface Rect extends Point {
  width: number;
  height: number;
}

export interface CanvasView {
  canvasWidth: number;
  canvasHeight: number;
  /** Ancho de la extensión lateral izquierda, en píxeles de juego. */
  margin: number;
}

/** Las medidas del lienzo en píxeles de juego: se dibuja a `RENDER_SCALE` veces su tamaño. */
export function canvasView(width: number, height: number): CanvasView {
  const canvasWidth = width / RENDER_SCALE;
  return {
    canvasWidth,
    canvasHeight: height / RENDER_SCALE,
    margin: (canvasWidth - GAME_WIDTH) / 2,
  };
}

/** De coordenadas de la ventana (CSS) a coordenadas de la zona segura. */
export function clientToGame(
  clientX: number,
  clientY: number,
  bounds: { left: number; top: number; width: number; height: number },
  view: CanvasView,
): Point {
  return {
    x: ((clientX - bounds.left) * view.canvasWidth) / bounds.width - view.margin,
    y: ((clientY - bounds.top) * view.canvasHeight) / bounds.height,
  };
}

export function isInside(point: Point, rect: Rect): boolean {
  return (
    point.x >= rect.x &&
    point.x < rect.x + rect.width &&
    point.y >= rect.y &&
    point.y < rect.y + rect.height
  );
}

export function clampToSafeZone({ x, y }: Point): Point {
  return {
    x: Math.min(GAME_WIDTH, Math.max(0, x)),
    y: Math.min(GAME_HEIGHT, Math.max(0, y)),
  };
}
