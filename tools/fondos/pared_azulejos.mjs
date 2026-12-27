/**
 * La pared de azulejos, sin el zócalo: cada microjuego la tiñe.
 * Se genera con: node tools/comic.mjs --fondo=pared_azulejos src/microgames/assets
 */
export default {
  imagen: 'ref/fondos/pared_azulejos.jpeg',
  tonos: 44,
  ancho: 1344,
  alto: 600,
  desde: 0,
  lados: 0,
  ajustes: { contraste: 0.9, brillo: 175, papel: 0.12 },
};
