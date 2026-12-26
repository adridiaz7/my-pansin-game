/**
 * Piezas comunes de las fichas de ¡Busca!. `tools/comic.mjs` admite como `imagen` una imagen en memoria,
 * así que cada ficha puede recortar y retocar la hoja del autor antes del filtro, sin tocar ref/.
 */
import sharp from 'sharp';

export const GAFAS = 'ref/objetos/buscar_gafas.jpeg';
export const DIENTES = 'ref/objetos/buscar_dentadura.jpeg';
/** Gris del fondo de las hojas. */
const FONDO = { r: 216, g: 216, b: 216 };

/** Cajas [x0, y0, x1, y1] de cada dibujo, con aire alrededor. */
export const CAJAS = {
  gafas: [62, 112, 430, 326],
  buceo: [476, 102, 868, 306],
  broma: [928, 82, 1282, 336],
  monoculo: [122, 416, 376, 694],
  huevos: [484, 428, 860, 682],
  mazorca: [948, 418, 1260, 686],
  dentadura: [85, 143, 455, 452],
  labios: [565, 170, 944, 396],
  armonica: [57, 673, 482, 846],
  colmillos: [572, 614, 938, 904],
};

const region = ([x0, y0, x1, y1]) => ({ left: x0, top: y0, width: x1 - x0, height: y1 - y0 });

export const recortar = (hoja, caja) => sharp(hoja).extract(region(caja)).png().toBuffer();

const pegar = (base, capas) => sharp(base).composite(capas).png().toBuffer();

/** Solo los píxeles dorados de una zona, sobre transparente, engordados `radio` píxeles con `color`. */
async function dorado(hoja, caja, radio = 0, color = [214, 164, 52]) {
  const { data, info } = await sharp(hoja)
    .extract(region(caja))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const oro = new Uint8Array(width * height);
  for (let i = 0; i < oro.length; i++) {
    const [r, g, b] = data.subarray(i * 4, i * 4 + 3);
    oro[i] = r > 110 && g - b > 45 ? 1 : 0;
  }
  const salida = Buffer.alloc(data.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      if (oro[i]) {
        data.copy(salida, i * 4, i * 4, i * 4 + 4);
        continue;
      }
      let cerca = false;
      for (let dy = -radio; dy <= radio && !cerca; dy++) {
        for (let dx = -radio; dx <= radio && !cerca; dx++) {
          const [nx, ny] = [x + dx, y + dy];
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          cerca = dx * dx + dy * dy <= radio * radio && oro[ny * width + nx] === 1;
        }
      }
      if (cerca) salida.set([...color, 255], i * 4);
    }
  }
  return sharp(salida, { raw: { width, height, channels: 4 } })
    .png()
    .toBuffer();
}

/** Cambia el color de los píxeles casi iguales al fondo que caen dentro de esas cajas. */
async function repintarGris(imagen, cajas, color) {
  const { data, info } = await sharp(imagen)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  for (const [x0, y0, x1, y1] of cajas) {
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const i = (y * width + x) * channels;
        if ([0, 1, 2].every((c) => Math.abs(data[i + c] - 216) < 12)) data.set(color, i);
      }
    }
  }
  return sharp(data, { raw: { width, height, channels } }).png().toBuffer();
}

/** El hueco entre las dos arcadas, pintado como el interior de la boca. */
const BOCA = [74, 34, 32];

/**
 * Pinta las manchas de gris grandes de esa caja que no tocan sus lados: el hueco de la boca. Las pequeñas
 * son brillos de los dientes y se quedan como están.
 */
async function pintarBoca(imagen, [x0, y0, x1, y1]) {
  const { data, info } = await sharp(imagen)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const gris = (i) => [0, 1, 2].every((c) => Math.abs(data[i * channels + c] - 216) < 10);
  const visto = new Set();
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const inicio = y * width + x;
      if (visto.has(inicio) || !gris(inicio)) continue;
      const mancha = [inicio];
      visto.add(inicio);
      let fuera = false;
      for (let n = 0; n < mancha.length; n++) {
        const i = mancha[n];
        for (const j of [i - 1, i + 1, i - width, i + width]) {
          const [jx, jy] = [j % width, Math.floor(j / width)];
          if (jx < x0 || jx >= x1) fuera = true;
          else if (jy >= y0 && jy < y1 && !visto.has(j) && gris(j)) {
            visto.add(j);
            mancha.push(j);
          }
        }
      }
      if (!fuera && mancha.length > 200) for (const i of mancha) data.set(BOCA, i * channels);
    }
  }
  return sharp(data, { raw: { width, height, channels } }).png().toBuffer();
}

/** Las gafas rojas con la cadenita engordada: tal cual mide menos de 2 px en el juego. */
export async function gafasConCadena() {
  const [x0, y0] = CAJAS.gafas;
  // La cadena cuelga por el lado izquierdo.
  const cadena = [68, 160, 146, 322];
  const gafas = await pegar(await recortar(GAFAS, CAJAS.gafas), [
    { input: await dorado(GAFAS, cadena, 5), left: cadena[0] - x0, top: cadena[1] - y0 },
  ]);
  // La ficha vacía los huecos (el de la cadena). Las lentes, casi grises, se tiñen para que no caigan.
  const lentes = [
    [104 - x0, 145 - y0, 215 - x0, 232 - y0],
    [272 - x0, 145 - y0, 390 - x0, 232 - y0],
  ];
  return repintarGris(gafas, lentes, [200, 222, 230]);
}

/** Sin cadenita: la mitad derecha, que está limpia, y su espejo. */
export async function gafasSinCadena() {
  const [, y0, , y1] = CAJAS.gafas;
  const [centro, borde] = [246, 430];
  const derecha = await recortar(GAFAS, [centro, y0, borde, y1]);
  const izquierda = await sharp(derecha).flop().png().toBuffer();
  const ancho = borde - centro;
  return sharp({
    create: { width: ancho * 2, height: y1 - y0, channels: 3, background: FONDO },
  })
    .composite([
      { input: izquierda, left: 0, top: 0 },
      { input: derecha, left: ancho, top: 0 },
    ])
    .png()
    .toBuffer();
}

/**
 * Sube la arcada de abajo hasta que las muelas se tocan: el conversor solo conserva la pieza más grande
 * y, separadas, una de las dos se perdería.
 */
async function cerrar(boca, corte, subida) {
  const { width, height } = await sharp(boca).metadata();
  const abajo = await sharp(boca)
    .extract({ left: 0, top: corte, width, height: height - corte })
    .png()
    .toBuffer();
  const arriba = await sharp(boca)
    .extract({ left: 0, top: 0, width, height: corte })
    .png()
    .toBuffer();
  const cerrada = await sharp({ create: { width, height, channels: 3, background: FONDO } })
    .composite([
      { input: abajo, left: 0, top: corte - subida, blend: 'darken' },
      { input: arriba, left: 0, top: 0, blend: 'darken' },
    ])
    .png()
    .toBuffer();
  // Solo entre las muelas: por fuera, el gris tiene que seguir siendo fondo.
  const interior = [Math.round(width * 0.2), corte - 40, Math.round(width * 0.8), corte + 30];
  return pintarBoca(cerrada, interior);
}

/** La dentadura sin diente de oro: el diente blanco de al lado, en espejo, lo tapa. */
async function sinOro() {
  const blanco = await sharp(DIENTES)
    .extract(region([270, 212, 324, 290]))
    .flop()
    .png()
    .toBuffer();
  const [x0, y0] = CAJAS.dentadura;
  return pegar(await recortar(DIENTES, CAJAS.dentadura), [
    { input: blanco, left: 216 - x0, top: 212 - y0 },
  ]);
}

export const dentaduraSinOro = async () => cerrar(await sinOro(), 137, 18);

/**
 * La buena: el diente de oro pasa a un lado y crece. En el revoltijo solo asoma media dentadura, y en el
 * centro (como en la hoja) se quedaba tapado.
 */
export async function dentaduraConOro() {
  const original = [214, 212, 274, 290];
  const diente = await sharp(await dorado(DIENTES, original))
    .resize(78, 101)
    .png()
    .toBuffer();
  const [x0, y0] = CAJAS.dentadura;
  return pegar(await cerrar(await sinOro(), 137, 18), [
    { input: diente, left: 312 - x0, top: 204 - y0 },
  ]);
}

export async function colmillos() {
  return cerrar(await recortar(DIENTES, CAJAS.colmillos), 143, 20);
}

/** La mazorca tumbada, para que haga de dientes. */
export async function mazorcaTumbada() {
  return sharp(await recortar(GAFAS, CAJAS.mazorca))
    .rotate(36, { background: FONDO })
    .png()
    .toBuffer();
}

const ROSARIO = 'ref/objetos/buscar_rosario.jpeg';

/** El rosario sin cruz: se borra con el gris del fondo y otra cuenta ocupa el hueco de la anilla. */
export async function rosarioSinCruz() {
  const borrar = (x0, y0, x1, y1) => ({
    input: { create: { width: x1 - x0, height: y1 - y0, channels: 3, background: FONDO } },
    left: x0,
    top: y0,
  });
  const radio = 29;
  const [cx, cy] = [296, 106];
  const circulo = `<svg width="${radio * 2}" height="${radio * 2}"><circle cx="${radio}" cy="${radio}" r="${radio}"/></svg>`;
  const cuenta = await sharp(ROSARIO)
    .extract({ left: cx - radio, top: cy - radio, width: radio * 2, height: radio * 2 })
    .composite([{ input: Buffer.from(circulo), blend: 'dest-in' }])
    .png()
    .toBuffer();
  const limpio = await pegar(ROSARIO, [
    borrar(105, 324, 226, 505),
    borrar(105, 341, 262, 505),
    { input: cuenta, left: 214 - radio, top: 311 - radio },
  ]);
  return recortar(limpio, [95, 60, 460, 360]);
}

/** La máscara con los colores al revés: cambiar el rojo por el azul deja el oro azul y el azul, oro. */
export async function mascaraAlReves() {
  const mascara = await recortar('ref/objetos/buscar_mascara.jpeg', [112, 86, 430, 498]);
  const { data, info } = await sharp(mascara).raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += info.channels) {
    [data[i], data[i + 2]] = [data[i + 2], data[i]];
  }
  const { width, height, channels } = info;
  return sharp(data, { raw: { width, height, channels } }).png().toBuffer();
}

/** El despertador, que en la hoja viene sin agujas. */
export async function relojConAgujas() {
  const hoja = 'ref/objetos/trastos_2.jpeg';
  const { width, height } = await sharp(hoja).metadata();
  const [cx, cy] = [width * 0.823, height * 0.551];
  const largo = width * 0.045;
  const agujas = `<svg width="${width}" height="${height}"><g stroke="#24150f" stroke-width="9"
    stroke-linecap="round"><path d="M${cx} ${cy}v${-largo}"/><path d="M${cx} ${cy}l${largo * 0.7}
    ${largo * 0.4}"/></g><circle cx="${cx}" cy="${cy}" r="8" fill="#24150f"/></svg>`;
  const caja = [0.705, 0.24, 0.935, 0.755].map((n, i) => Math.round(n * (i % 2 ? height : width)));
  return recortar(await pegar(hoja, [{ input: Buffer.from(agujas) }]), caja);
}
