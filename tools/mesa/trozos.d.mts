export function sinColumnas(
  ancho: number,
  franjas?: readonly (readonly [number, number])[],
): { tramos: [number, number][]; x: (v: number) => number };

export function trozos(spec: {
  caja: readonly [number, number, number, number];
  liso: readonly [number, number, number, number];
  escala: number;
  corte: readonly [number, number, number, number];
  area: { x: number; y: number; width: number; height: number };
  repetir?: readonly ('arriba' | 'abajo' | 'izquierda' | 'derecha')[];
}): {
  fuera: { x0: number; y0: number; x1: number; y1: number };
  partes: {
    src: { left: number; top: number; width: number; height: number };
    dst: { x0: number; y0: number; x1: number; y1: number };
  }[];
};
