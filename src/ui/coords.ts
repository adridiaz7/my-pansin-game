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

/** Una escena dibujada más pequeña: el punto `world` del dibujo se ve en el punto `screen` del juego. */
export interface View {
  scale: number;
  world: Point;
  screen: Point;
}

/** Sin encoger ni mover nada. */
export const FULL_VIEW: View = { scale: 1, world: { x: 0, y: 0 }, screen: { x: 0, y: 0 } };

/** De lo que toca el dedo a su sitio en el dibujo encogido. Conserva los demás datos. */
export const toWorld = <P extends Point>(point: P, { scale, world, screen }: View): P => ({
  ...point,
  x: (point.x - screen.x) / scale + world.x,
  y: (point.y - screen.y) / scale + world.y,
});

/** Al revés: del dibujo encogido a la pantalla del juego. */
export const toScreen = <P extends Point>(point: P, { scale, world, screen }: View): P => ({
  ...point,
  x: (point.x - world.x) * scale + screen.x,
  y: (point.y - world.y) * scale + screen.y,
});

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
