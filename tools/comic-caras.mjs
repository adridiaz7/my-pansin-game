// Gestos de los personajes: borrar cejas y boca, moverlas, dibujar encima y enrojecer la piel.
// Las coordenadas de las fichas son píxeles de la imagen original de 832×1248.
import sharp from 'sharp';

export const TINTA = '#5a2612';

/** Trazo a tinta, como los del dibujo original. */
export const trazo = (d, grosor = 4, opacidad = 1) =>
  `<path d="${d}" fill="none" stroke="${TINTA}" stroke-width="${grosor}" stroke-opacity="${opacidad}" stroke-linecap="round" stroke-linejoin="round"/>`;

const GRITO =
  'M297,492 Q318,478 345,483 Q374,477 396,490 Q404,521 374,534 Q346,541 317,534 Q290,521 297,492 Z';
/** Boca gritando, centrada en (x, y); a escala 1 mide unos 100×60. */
export const bocaGritando = ({ x, y, ancho = 1, alto = 1 }) =>
  `<g transform="translate(${x} ${y}) scale(${ancho} ${alto}) translate(-346 -509)">${gritoBase}</g>`;
const gritoBase = `
  <defs><clipPath id="boca"><path d="${GRITO}"/></clipPath></defs>
  <path d="${GRITO}" fill="#3a120c"/>
  <g clip-path="url(#boca)">
    <path d="M300,482 L396,480 L392,499 Q346,506 302,500 Z" fill="#f3e4c8"/>
    <path d="M302,500 Q346,506 392,499" stroke="#b79c7c" stroke-width="3" fill="none"/>
    <ellipse cx="347" cy="537" rx="34" ry="15" fill="#c25a48"/>
  </g>
  ${trazo(GRITO, 4.5)}`;

/** Párpado caído: tapa el ojo (una elipse) por encima de la línea que va de `desde` a `hasta`. */
export const parpado = ({ id, ojo: [cx, cy, rx, ry], desde, hasta, color }) => `
  <defs><clipPath id="${id}"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/></clipPath></defs>
  <g clip-path="url(#${id})">
    <path d="M${desde[0] - 4},${cy - ry - 4} H${hasta[0] + 4} L${hasta} L${desde} Z" fill="${color}"/>
  </g>
  ${trazo(`M${desde} L${hasta}`, 4.5)}`;

/** Sofoco para pieles que no se enrojecen solas (verdes, pelo): una mancha roja de borde difuminado.
 * `ojos` ([cx, cy, rx, ry]) son las elipses que se dejan sin teñir. */
export const sofoco = (d, { opacidad = 0.42, ojos = [] } = {}) => `
  <defs><filter id="difuminar" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="16"/></filter>
  <mask id="sin-ojos"><rect width="832" height="1248" fill="#fff"/>${ojos.map(([cx, cy, rx, ry]) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#000"/>`).join('')}</mask></defs>
  <g mask="url(#sin-ojos)"><path d="${d}" fill="#c8371f" opacity="${opacidad}" filter="url(#difuminar)"/></g>`;

function distanciaASegmento(x, y, [ax, ay], [bx, by]) {
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
}
const cerca = (x, y, { puntos, radio }) =>
  puntos.slice(1).some((q, k) => distanciaASegmento(x, y, puntos[k], q) < radio);

/** Recorre los píxeles que cubre un trazo de la ficha. */
function* pixelesDe(img, linea, proteger = []) {
  const xs = linea.puntos.map((p) => p[0]);
  const ys = linea.puntos.map((p) => p[1]);
  const r = Math.ceil(linea.radio);
  for (let y = Math.min(...ys) - r; y <= Math.max(...ys) + r; y++) {
    for (let x = Math.min(...xs) - r; x <= Math.max(...xs) + r; x++) {
      if (!cerca(x, y, linea)) continue;
      if (proteger.some((c) => Math.hypot(x - c.x, y - c.y) < c.radio)) continue;
      yield (y - img.top) * img.width + x;
    }
  }
}

/** Borra unos trazos rellenándolos con la piel de alrededor (`proteger`: círculos que no se tocan). */
export function borrar(img, lineas, proteger) {
  const pixeles = [...new Set(lineas.flatMap((l) => [...pixelesDe(img, l, proteger)]))];
  const valor = Float32Array.from(img.data);
  for (const i of pixeles) valor.set([240, 190, 145], i * 4);
  const { width } = img;
  for (let vuelta = 0; vuelta < 1500; vuelta++) {
    for (const i of pixeles) {
      for (let c = 0; c < 3; c++) {
        valor[i * 4 + c] =
          (valor[(i - 1) * 4 + c] +
            valor[(i + 1) * 4 + c] +
            valor[(i - width) * 4 + c] +
            valor[(i + width) * 4 + c]) /
          4;
      }
    }
  }
  for (const i of pixeles) for (let c = 0; c < 3; c++) img.data[i * 4 + c] = valor[i * 4 + c];
}

/** Copia las cejas originales, sin la piel, para poder moverlas. */
export function separarCejas(img, { trazos, proteger }) {
  const limpia = { ...img, data: Buffer.from(img.data) };
  borrar(limpia, trazos, proteger);
  return trazos.map((linea) => {
    const pixeles = new Map();
    for (const i of pixelesDe(img, linea, proteger)) {
      const color = [0, 1, 2].map((c) => img.data[i * 4 + c]);
      const resto = Math.hypot(...color.map((v, c) => v - limpia.data[i * 4 + c]));
      pixeles.set(i, [...color, Math.max(0, Math.min(1, (resto - 14) / 30))]);
    }
    const media = (k) => linea.puntos.reduce((s, p) => s + p[k], 0) / linea.puntos.length;
    return { pixeles, x: Math.round(media(0)), y: Math.round(media(1)) };
  });
}

/** Pinta una ceja girada (grados, en sentido horario), ampliada, desplazada y oscurecida. */
export function moverCeja(img, ceja, { giro, escala, dx, dy, brillo }) {
  const a = (giro * Math.PI) / 180;
  const [cos, sin] = [Math.cos(a), Math.sin(a)];
  const R = 75;
  for (let y = ceja.y - R; y < ceja.y + R; y++) {
    for (let x = ceja.x - R; x < ceja.x + R; x++) {
      const u = (x - ceja.x - dx) / escala;
      const v = (y - ceja.y - dy) / (escala * 1.15);
      const sx = ceja.x + u * cos + v * sin;
      const sy = ceja.y - u * sin + v * cos - img.top;
      const [x0, y0] = [Math.floor(sx), Math.floor(sy)];
      const suma = [0, 0, 0];
      let peso = 0;
      for (const [p, q] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ]) {
        const px = ceja.pixeles.get((y0 + q) * img.width + x0 + p);
        if (!px) continue;
        const k = (p ? sx - x0 : 1 - sx + x0) * (q ? sy - y0 : 1 - sy + y0) * px[3];
        for (let c = 0; c < 3; c++) suma[c] += px[c] * k;
        peso += k;
      }
      if (peso < 0.02) continue;
      const i = ((y - img.top) * img.width + x) * 4;
      const alfa = Math.min(1, peso * 1.25);
      for (let c = 0; c < 3; c++) {
        img.data[i + c] = img.data[i + c] * (1 - alfa) + (suma[c] / peso) * brillo * alfa;
      }
    }
  }
}

/** Oscurece las cejas claras (canas) para que la tinta las recoja. */
export function oscurecerCejas(img, { trazos, oscurecer }) {
  for (const linea of trazos) {
    for (const i of pixelesDe(img, linea)) {
      const o = i * 4;
      if (img.data[o] - img.data[o + 2] >= 48) continue; // piel
      for (let c = 0; c < 3; c++) img.data[o + c] *= oscurecer;
    }
  }
}

/** Dibuja un SVG sobre la imagen, en coordenadas de la original, sin salirse del personaje. */
export async function dibujar(img, contenido) {
  const { width, height, top } = img;
  const alfa = Buffer.alloc(width * height);
  for (let i = 0; i < alfa.length; i++) alfa[i] = img.data[i * 4 + 3];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 ${top} ${width} ${height}">${contenido}</svg>`;
  img.data = await sharp(img.data, { raw: { width, height, channels: 4 } })
    .composite([{ input: Buffer.from(svg) }])
    .raw()
    .toBuffer();
  for (let i = 0; i < alfa.length; i++) img.data[i * 4 + 3] = alfa[i];
}

/**
 * Enrojece la piel de una o varias zonas. La reconoce por el color: ni el pelo, ni la ropa, ni los ojos cambian.
 * `zona.matiz` (0,75 por defecto) baja el límite cuando hay ropa crema o mostaza junto a la cara.
 */
export async function enrojecer(img, zonas, fuerza) {
  const { width, height, top, data } = img;
  const piel = Buffer.alloc(width * height);
  for (const zona of [zonas].flat())
    for (let y = zona.y - top; y < zona.y - top + zona.alto; y++) {
      for (let x = zona.x; x < zona.x + zona.ancho; x++) {
        const i = y * width + x;
        const [r, g, b, a] = data.subarray(i * 4, i * 4 + 4);
        const matiz = (g - b) / (r - b || 1);
        if (a && r - b > 38 && r > 95 && matiz > 0.05 && matiz < (zona.matiz ?? 0.75)) {
          piel[i] = Math.min(255, (r - b - 38) * 9);
        }
      }
    }
  const suave = await sharp(piel, { raw: { width, height, channels: 1 } })
    .blur(1.4)
    .toColourspace('b-w')
    .raw()
    .toBuffer();
  for (let i = 0; i < suave.length; i++) {
    const k = (suave[i] / 255) * fuerza;
    data[i * 4] *= 1 - k * 0.07;
    data[i * 4 + 1] *= 1 - k * 0.42;
    data[i * 4 + 2] *= 1 - k * 0.45;
  }
}
