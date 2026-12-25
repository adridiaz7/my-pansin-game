/**
 * La cubierta del pirata, con su cuerda: los bordes se repiten para no estirar el trenzado, y son finos para
 * que las tablas no se corten. Los nudos van sueltos, encima de las esquinas.
 */
/** Lo que asoma de cada nudo fuera de su esquina se tapa con cuerda lisa: si no, se repetiría con el borde. */
const TAPAR = [
  ...[117, 1085].map((x) => ({ zona: [x, 108, 48, 84], de: [x < 600 ? x + 200 : x - 200, 108] })),
  ...[117, 1085].map((x) => ({ zona: [x, 645, 48, 90], de: [x < 600 ? x + 200 : x - 200, 645] })),
  ...[30, 1128].map((x) => ({ zona: [x, 192, 90, 42], de: [x, 300] })),
  ...[30, 1128].map((x) => ({ zona: [x, 596, 90, 42], de: [x, 500] })),
];

export default {
  imagen: 'ref/fondos/mesa_pirata.jpeg',
  limpiar: TAPAR.map((zona) => ({ ...zona, borde: 4 })),
  liso: [106, 183, 1146, 650],
  escala: 0.26,
  corte: [72, 70, 72, 70],
  repetir: ['arriba', 'abajo', 'izquierda', 'derecha'],
  piezas: [
    { de: [44, 121, 94, 94], en: [309, 132], escala: 0.27, ovalo: true },
    { de: [1110, 121, 94, 94], en: [947, 132], escala: 0.27, ovalo: true },
    { de: [43, 618, 98, 96], en: [309, 528], escala: 0.27, ovalo: true },
    { de: [1110, 618, 96, 96], en: [947, 528], escala: 0.27, ovalo: true },
  ],
};
