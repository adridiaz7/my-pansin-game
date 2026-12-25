// Cómo se trocea el dibujo de una mesa (nine-slice): las esquinas y los bordes conservan su proporción y
// solo se estira el centro. Cuentas puras, sin imágenes.

/** Los trozos del original que quedan al quitar las `franjas` verticales, y dónde acaba cada `x`. */
export function sinColumnas(ancho, franjas = []) {
  const tramos = [];
  let desde = 0;
  for (const [x0, x1] of franjas) {
    tramos.push([desde, x0]);
    desde = x1;
  }
  tramos.push([desde, ancho]);
  const x = (v) => v - franjas.reduce((s, [x0, x1]) => s + Math.max(0, Math.min(v, x1) - x0), 0);
  return { tramos, x };
}

/** Parte un tramo en copias iguales, cada una lo más cerca posible de su tamaño a escala. */
function copias([s0, s1], [d0, d1], escala) {
  const n = Math.max(1, Math.round((d1 - d0) / ((s1 - s0) * escala)));
  const paso = (d1 - d0) / n;
  return Array.from({ length: n }, (_, i) => [d0 + paso * i, d0 + paso * (i + 1)]);
}

/**
 * `caja` ([x0, y0, x1, y1]): lo que ocupa el dibujo en el original. `liso`: su parte lisa, que cae justo sobre
 * `area` (px de juego). `escala`: px de juego por px del original en esquinas y bordes. `corte` ([izquierda,
 * arriba, derecha, abajo], desde la caja): lo que miden las esquinas. `repetir`: bordes que se copian en vez
 * de estirarse.
 */
export function trozos({ caja, liso, escala, corte, area, repetir = [] }) {
  const margen = [liso[0] - caja[0], liso[1] - caja[1], caja[2] - liso[2], caja[3] - liso[3]];
  margen.forEach((m, i) => {
    if (corte[i] < m) throw new Error(`El corte ${corte[i]} parte el borde, que mide ${m}`);
  });
  const fuera = {
    x0: area.x - margen[0] * escala,
    y0: area.y - margen[1] * escala,
    x1: area.x + area.width + margen[2] * escala,
    y1: area.y + area.height + margen[3] * escala,
  };
  const xs = [caja[0], caja[0] + corte[0], caja[2] - corte[2], caja[2]];
  const ys = [caja[1], caja[1] + corte[1], caja[3] - corte[3], caja[3]];
  const dx = [fuera.x0, fuera.x0 + corte[0] * escala, fuera.x1 - corte[2] * escala, fuera.x1];
  const dy = [fuera.y0, fuera.y0 + corte[1] * escala, fuera.y1 - corte[3] * escala, fuera.y1];
  const bordes = { '0,1': 'arriba', '2,1': 'abajo', '1,0': 'izquierda', '1,2': 'derecha' };

  const partes = [];
  for (let f = 0; f < 3; f++) {
    for (let c = 0; c < 3; c++) {
      const src = {
        left: xs[c],
        top: ys[f],
        width: xs[c + 1] - xs[c],
        height: ys[f + 1] - ys[f],
      };
      const repite = repetir.includes(bordes[`${f},${c}`]);
      const horizontales =
        repite && c === 1 ? copias([xs[1], xs[2]], [dx[1], dx[2]], escala) : [[dx[c], dx[c + 1]]];
      const verticales =
        repite && f === 1 ? copias([ys[1], ys[2]], [dy[1], dy[2]], escala) : [[dy[f], dy[f + 1]]];
      for (const [y0, y1] of verticales) {
        for (const [x0, x1] of horizontales) partes.push({ src, dst: { x0, y0, x1, y1 } });
      }
    }
  }
  return { fuera, partes };
}
