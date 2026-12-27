// Convierte las imágenes de personajes, fondos y objetos al estilo cómic retro (GUIA-ARTE §4).
// Uso: node tools/comic.mjs <personaje|todos> [carpeta-salida=assets/sprites] [--hoja=<ruta.png>]
//        --aumento=1.7: sprites mayores, para verlos de cerca (sin pasar de 3, que ya ampliaría)
//      node tools/comic.mjs --fondo=<fondo> [carpeta-salida=assets/backgrounds]
//      node tools/comic.mjs --objeto=<objeto> [carpeta-salida=assets/objects]
//      node tools/comic.mjs --mesa=<mesa> [carpeta-salida=assets/backgrounds]
// Cada uno tiene su ficha: tools/personajes/<personaje>.mjs, tools/fondos/, tools/objetos/ y tools/mesas/.
import sharp from 'sharp';
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  borrar,
  dibujar,
  enrojecer,
  moverCeja,
  oscurecerCejas,
  separarCejas,
} from './comic-caras.mjs';
import { LIENZO, ZONA } from './mesa/lienzo.mjs';
import { sinColumnas, trozos } from './mesa/trozos.mjs';

export const ESTADOS = ['tranquilo', 'alterado', 'enfadado'];

/** Franja de la imagen que se usa: de cintura para arriba (en tanto por uno de su alto). */
const RECORTE = { desde: 0.032, hasta: 0.593 };
/** Tamaño de trabajo de la franja; las fichas miden en píxeles de la imagen original de 832×1248. */
const ORIGINAL = { ancho: 832, alto: 1248 };
/** Sprite final: el doble de su tamaño en el juego (132×108), con sitio para el contorno. */
export const SPRITE = { ancho: 264, alto: 216, margen: 8 };

/** Cuántas veces mayor que el sprite de la tienda sale el personaje. */
const aumento = Number(process.argv.find((a) => a.startsWith('--aumento='))?.split('=')[1] ?? 1);

const TINTA = [30, 19, 15];

/** Fuerza del estilo. Los fondos van más apagados, para que los personajes destaquen (GUIA-ARTE §1). */
const ESTILO = {
  personaje: { saturacion: 0.86, contraste: 1.1, brillo: 126, papel: 0.42, tinta: 1, radio: 9 },
  fondo: { saturacion: 1, contraste: 0.82, brillo: 116, papel: 0.24, tinta: 0.72, radio: 16 },
};
/** Píxeles de trabajo por cada píxel del archivo: el mismo en todo, para que la trama sea igual. */
const ESCALA_TRABAJO =
  (ORIGINAL.alto * (RECORTE.hasta - RECORTE.desde)) / (SPRITE.alto - SPRITE.margen);

// ---------------- Color ----------------
function rgb2lab([r, g, b]) {
  const f = (v) => {
    v /= 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const [R, G, B] = [f(r), f(g), f(b)];
  const h = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = h((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047);
  const y = h(0.2126 * R + 0.7152 * G + 0.0722 * B);
  const z = h((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const luz = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b;
const acotar = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));

/** Desenfoque de una imagen de un solo canal. */
const suavizar = (buf, width, height, radio) =>
  sharp(buf, { raw: { width, height, channels: 1 } })
    .blur(radio)
    .toColourspace('b-w')
    .raw()
    .toBuffer();

/** Agrupa los píxeles vecinos marcados y llama a `fn` con cada mancha. */
function porManchas(marcado, ancho, fn) {
  const visto = new Uint8Array(marcado.length);
  for (let i = 0; i < marcado.length; i++) {
    if (!marcado[i] || visto[i]) continue;
    const pila = [i];
    const mancha = [];
    visto[i] = 1;
    while (pila.length) {
      const j = pila.pop();
      mancha.push(j);
      const x = j % ancho;
      const vecinos = [j - ancho, j + ancho];
      if (x > 0) vecinos.push(j - 1);
      if (x < ancho - 1) vecinos.push(j + 1);
      for (const k of vecinos) {
        if (k < 0 || k >= marcado.length || !marcado[k] || visto[k]) continue;
        visto[k] = 1;
        pila.push(k);
      }
    }
    fn(mancha);
  }
}

// ---------------- 1) Recorte y fondo ----------------
/**
 * Carga la franja y deja transparente el fondo, también el atrapado entre brazos o tras un cristal.
 * `aire` (ficha): píxeles que sube la franja si el personaje roza el borde de arriba.
 * `escala` (ficha): encoge la imagen antes de cortar, para que quepa más cuerpo; el fondo rellena los lados.
 */
async function cargar(imagen, { aire = 0, escala = 1, huecos = true } = {}) {
  const desde = Math.round(ORIGINAL.alto * RECORTE.desde);
  const height = Math.round(ORIGINAL.alto * RECORTE.hasta) - desde;
  const top = desde - aire;
  const width = ORIGINAL.ancho;
  const ancho = Math.round(ORIGINAL.ancho * escala);
  const lado = Math.floor((width - ancho) / 2);
  const entera = await sharp(imagen)
    .resize(ancho, Math.round(ORIGINAL.alto * escala), { fit: 'fill' })
    .extend({ left: lado, right: width - ancho - lado, extendWith: 'copy' })
    .png()
    .toBuffer();
  const data = await sharp(entera)
    .extract({ left: 0, top, width, height })
    .ensureAlpha()
    .raw()
    .toBuffer();
  quitarFondo(data, width, height, huecos);
  return { data, width, height, top };
}

/** Deja transparente el fondo liso. `huecos`: también el encerrado dentro del dibujo. */
function quitarFondo(data, width, height, huecos = true, tolerancia = 12) {
  const color = (i) => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]];
  // El fondo es el color medio del borde superior y de los laterales altos.
  const borde = [];
  for (let x = 0; x < width; x++) borde.push(x);
  for (let y = 0; y < height * 0.6; y++) borde.push(y * width, y * width + width - 1);
  const fondo = [0, 1, 2].map((c) => borde.reduce((s, i) => s + data[i * 4 + c], 0) / borde.length);
  const labFondo = rgb2lab(fondo);

  const esFondo = new Uint8Array(width * height);
  const pila = [];
  for (let x = 0; x < width; x++) pila.push(x, (height - 1) * width + x);
  for (let y = 0; y < height; y++) pila.push(y * width, y * width + width - 1);
  while (pila.length) {
    const i = pila.pop();
    if (esFondo[i]) continue;
    const lab = rgb2lab(color(i));
    if (Math.hypot(lab[0] - labFondo[0], lab[1] - labFondo[1], lab[2] - labFondo[2]) > tolerancia)
      continue;
    esFondo[i] = 1;
    const x = i % width;
    if (x > 0) pila.push(i - 1);
    if (x < width - 1) pila.push(i + 1);
    if (i >= width) pila.push(i - width);
    if (i < width * (height - 1)) pila.push(i + width);
  }

  const atrapado = new Uint8Array(width * height);
  for (let i = 0; i < atrapado.length; i++) {
    if (huecos && !esFondo[i] && color(i).every((v, c) => Math.abs(v - fondo[c]) < 8))
      atrapado[i] = 1;
  }
  // Las manchas pequeñas son brillos del dibujo, no fondo.
  porManchas(atrapado, width, (mancha) => {
    if (mancha.length > 160) for (const i of mancha) esFondo[i] = 1;
  });
  for (let i = 0; i < esFondo.length; i++) data[i * 4 + 3] = esFondo[i] ? 0 : 255;
}

// ---------------- 2) Estado: los gestos se dibujan antes del estilo, para que lleven su tinta ----------------
async function aplicarEstado(base, ficha, estado) {
  const img = { ...base, data: Buffer.from(base.data) };
  if (estado === 'tranquilo') {
    if (ficha.cejas?.oscurecer) oscurecerCejas(img, ficha.cejas);
    return img;
  }
  const gesto = ficha.estados[estado];
  const cejas = ficha.cejas && separarCejas(img, ficha.cejas);
  borrar(
    img,
    [...(ficha.cejas?.trazos ?? []), ...(ficha.boca ? [ficha.boca] : [])],
    ficha.proteger,
  );
  if (gesto.debajo) await dibujar(img, gesto.debajo);
  if (gesto.rojez) await enrojecer(img, ficha.piel, gesto.rojez);
  gesto.cejas?.forEach((movimiento, i) => moverCeja(img, cejas[i], movimiento));
  if (gesto.encima) await dibujar(img, gesto.encima);
  return img;
}

// ---------------- 3) Estilo ----------------
/** Reparte los colores en `n` tonos planos propios del personaje. */
function paletaPropia(lab, plano, alfa, n, estilo) {
  const muestra = [];
  for (let i = 0; i < alfa.length; i += 37) if (alfa[i]) muestra.push(i);
  const distancia = (i, q) =>
    (lab[i * 3] - q[0]) ** 2 * 0.7 +
    (lab[i * 3 + 1] - q[1]) ** 2 * 1.6 +
    (lab[i * 3 + 2] - q[2]) ** 2 * 1.3;

  const punto = (i) => [...lab.subarray(i * 3, i * 3 + 3)];
  const centros = [punto(muestra[0])];
  while (centros.length < n) {
    let lejano = muestra[0];
    let max = -1;
    for (const i of muestra) {
      const d = Math.min(...centros.map((q) => distancia(i, q)));
      if (d > max) [max, lejano] = [d, i];
    }
    centros.push(punto(lejano));
  }
  const masCercano = (i) => {
    let mejor = 0;
    let min = Infinity;
    for (let k = 0; k < centros.length; k++) {
      const d = distancia(i, centros[k]);
      if (d < min) [min, mejor] = [d, k];
    }
    return mejor;
  };
  let colores = [];
  for (let vuelta = 0; vuelta < 14; vuelta++) {
    const suma = centros.map(() => new Float64Array(7));
    for (const i of muestra) {
      const s = suma[masCercano(i)];
      for (let c = 0; c < 3; c++) {
        s[c] += lab[i * 3 + c];
        s[c + 4] += plano[i * 3 + c];
      }
      s[3]++;
    }
    suma.forEach((s, k) => {
      if (s[3]) centros[k] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]];
    });
    colores = suma.map((s) => (s[3] ? [s[4] / s[3], s[5] / s[3], s[6] / s[3]] : [0, 0, 0]));
  }
  // Tonos algo apagados y con más contraste, como tinta sobre papel viejo.
  colores = colores.map((q) => {
    const l = luz(...q);
    return q.map((v) =>
      acotar((l + (v - l) * estilo.saturacion - 128) * estilo.contraste + estilo.brillo, 0, 255),
    );
  });
  return { colores, masCercano };
}

/** Ruido con semilla: la misma imagen da siempre el mismo sprite. */
function grano(n) {
  let semilla = 7;
  return Buffer.from(
    Uint8Array.from({ length: n }, () => {
      semilla = (semilla * 1103515245 + 12345) & 0x7fffffff;
      return (semilla / 0x7fffffff) * 255;
    }),
  );
}

async function estiloComic(img, tonos) {
  const pad = Math.round((SPRITE.margen * img.height) / (SPRITE.alto - SPRITE.margen));
  const w = img.width + pad * 2;
  const h = img.height + pad;
  const n = w * h;

  // Sitio alrededor para el contorno; por abajo no, porque el personaje sigue tras el mostrador.
  const rgb = Buffer.alloc(n * 3);
  const alfa = Buffer.alloc(n);
  const tono = Buffer.alloc(n);
  const media = [0, 0, 0];
  let dentro = 0;
  for (let i = 0; i < img.width * img.height; i++) {
    if (!img.data[i * 4 + 3]) continue;
    dentro++;
    for (let c = 0; c < 3; c++) media[c] += img.data[i * 4 + c];
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const sx = x - pad;
      const sy = y - pad;
      const o = (sy * img.width + sx) * 4;
      const i = y * w + x;
      const visible = sx >= 0 && sx < img.width && sy >= 0 && img.data[o + 3] > 127;
      alfa[i] = visible ? 255 : 0;
      for (let c = 0; c < 3; c++) rgb[i * 3 + c] = visible ? img.data[o + c] : media[c] / dentro;
      tono[i] = luz(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]);
    }
  }

  const out = await entintar({ rgb, alfa, tono, w, h }, tonos, ESTILO.personaje);
  return sharp(out, { raw: { width: w, height: h, channels: 4 } })
    .resize(Math.round(SPRITE.ancho * aumento), Math.round(SPRITE.alto * aumento), { fit: 'fill' })
    .png({ compressionLevel: 9 })
    .toBuffer();
}

/** Colores planos, tinta, trama y grano: lo que comparten personajes y fondos. */
async function entintar({ rgb, alfa, tono, w, h }, tonos, estilo) {
  const { grosor = 1 } = estilo;
  const n = w * h;
  // Colores planos.
  const plano = await sharp(rgb, { raw: { width: w, height: h, channels: 3 } })
    .median(13)
    .median(9)
    .raw()
    .toBuffer();
  const lab = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    if (alfa[i]) lab.set(rgb2lab([plano[i * 3], plano[i * 3 + 1], plano[i * 3 + 2]]), i * 3);
  }
  const { colores, masCercano } = paletaPropia(lab, plano, alfa, tonos, estilo);

  // Tinta: donde el dibujo es más oscuro que sus alrededores.
  const [fino, amplio, borde, bordeFino, ruido] = await Promise.all([
    suavizar(tono, w, h, 1.3),
    suavizar(tono, w, h, estilo.radio),
    suavizar(alfa, w, h, 5.5 * grosor),
    suavizar(alfa, w, h, 3 * grosor),
    suavizar(grano(n), w, h, 1.4),
  ]);
  const lineas = Buffer.alloc(n);
  for (let i = 0; i < n; i++) {
    if (alfa[i] && fino[i] < 150) lineas[i] = acotar((amplio[i] - fino[i] - 15) * 12, 0, 255);
  }
  const tinta = await suavizar(lineas, w, h, 1.6);

  const out = Buffer.alloc(n * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const opacidad = acotar((borde[i] - 14) / 22);
      if (!opacidad) continue;
      const color = alfa[i] ? colores[masCercano(i)] : TINTA;
      const l = luz(...color);
      // Trama de imprenta en los tonos medios y oscuros.
      const u = ((x + y) / 9) * Math.SQRT1_2;
      const v = ((x - y) / 9) * Math.SQRT1_2;
      const punto = Math.hypot(u - Math.round(u), v - Math.round(v)) < 0.27;
      const trama = l > 45 && l < 135 && punto ? 0.87 : 1;
      const papel = 1 + ((ruido[i] - 127) / 127) * estilo.papel;
      const k = Math.max(
        acotar(tinta[i] / 105) * estilo.tinta,
        1 - acotar((bordeFino[i] - 150) / 40),
      );
      for (let c = 0; c < 3; c++) {
        out[i * 4 + c] = acotar(color[c] * trama * papel * (1 - k) + TINTA[c] * k, 0, 255);
      }
      out[i * 4 + 3] = opacidad * 255;
    }
  }
  return out;
}

/**
 * Alarga una imagen por sus cuatro lados reflejando una banda de cada orilla, de ida y vuelta: para
 * que un dibujo de 16:9 cubra pantallas más anchas sin repetir lo del centro. En píxeles del original:
 * `lados` y `vertical`, cuánto se añade; `bandas`, lo ancho que es lo que se refleja a cada lado.
 */
async function alargar(imagen, { lados, vertical, bandas: [izquierda, derecha] }) {
  const { data, info } = await sharp(imagen)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const [w, h] = [width + lados * 2, height + vertical * 2];
  const vaiven = (d, n) => (d % (n * 2) < n ? d % (n * 2) : n * 2 - 1 - (d % (n * 2)));
  const columna = (x) =>
    x < 0 ? vaiven(-x - 1, izquierda) : x >= width ? width - 1 - vaiven(x - width, derecha) : x;
  const fila = (y) => (y < 0 ? -y - 1 : y >= height ? height * 2 - 1 - y : y);
  const out = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++) {
    const sy = fila(y - vertical);
    for (let x = 0; x < w; x++) {
      const i = (sy * width + columna(x - lados)) * 3;
      data.copy(out, (y * w + x) * 3, i, i + 3);
    }
  }
  return sharp(out, { raw: { width: w, height: h, channels: 3 } })
    .png()
    .toBuffer();
}

/** Si un punto cae dentro de un contorno. */
function dentroDe(puntos, x, y) {
  let dentro = false;
  for (let i = 0, j = puntos.length - 1; i < puntos.length; j = i++) {
    const [[ax, ay], [bx, by]] = [puntos[i], puntos[j]];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) dentro = !dentro;
  }
  return dentro;
}

/** Un trozo de la imagen: [x, y, ancho, alto], de 0 a 1. */
async function recortar(imagen, [x, y, ancho, alto]) {
  const { width, height } = await sharp(imagen).metadata();
  return sharp(imagen)
    .extract({
      left: Math.round(x * width),
      top: Math.round(y * height),
      width: Math.round(ancho * width),
      height: Math.round(alto * height),
    })
    .png()
    .toBuffer();
}

/**
 * Un fondo: la franja que pide su ficha, al doble de su tamaño en el juego y sin transparencia.
 * Opcional en la ficha: `lados` recorta esa parte del ancho por cada lado, `estilo` usa otra fuerza y
 * `ajustes` cambia alguno de sus valores solo en esa imagen. Con `borde`, la imagen se alarga antes
 * reflejando sus orillas (ver `alargar`). Con `recorte`, sale de ese trozo de una lámina, como los objetos.
 */
export async function generarFondo(ficha) {
  const [ancho, alto] = [ficha.ancho * 2, ficha.alto * 2];
  const entera = ficha.borde ? await alargar(ficha.imagen, ficha.borde) : ficha.imagen;
  const fuente = ficha.recorte ? await recortar(entera, ficha.recorte) : entera;
  const original = await sharp(fuente).metadata();
  const left = Math.round(original.width * (ficha.lados ?? 0));
  const width = original.width - left * 2;
  const franja = Math.round((width * alto) / ancho);
  const w = Math.round(ancho * ESCALA_TRABAJO);
  const h = Math.round(alto * ESCALA_TRABAJO);
  const rgb = await sharp(fuente)
    .extract({
      left,
      top: Math.round(original.height * ficha.desde),
      width,
      height: franja,
    })
    .resize(w, h, { fit: 'fill' })
    .removeAlpha()
    .raw()
    .toBuffer();
  const tono = Buffer.alloc(w * h);
  for (let i = 0; i < tono.length; i++) {
    tono[i] = luz(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]);
  }
  const out = await entintar({ rgb, alfa: Buffer.alloc(w * h, 255), tono, w, h }, ficha.tonos, {
    ...ESTILO[ficha.estilo ?? 'fondo'],
    ...ficha.ajustes,
  });
  return sharp(out, { raw: { width: w, height: h, channels: 4 } })
    .resize(ancho, alto, { fit: 'fill' })
    .removeAlpha()
    .webp({ quality: 90 })
    .toBuffer();
}

/**
 * Un objeto entero, recortado y con contorno por todos lados, al doble de su `ancho` en el juego. Admite
 * `ajustes`, como los fondos. `recorte` ([x, y, ancho, alto], de 0 a 1) usa solo ese trozo de la imagen:
 * para sacar una pieza de una lámina o quitar un borde que sobra. `fuera` es un contorno, en píxeles de la
 * imagen: lo de dentro se quita, para separar dos cosas que se tocan. `parches` pone encima, ya al final,
 * trozos de otro sprite: así cambia un gesto y lo demás queda idéntico (ver `parchear`).
 */
export async function generarObjeto(ficha) {
  const original = await sharp(ficha.imagen).metadata();
  const [rx, ry, rw, rh] = ficha.recorte ?? [0, 0, 1, 1];
  const { data, info } = await sharp(ficha.imagen)
    .extract({
      left: Math.round(rx * original.width),
      top: Math.round(ry * original.height),
      width: Math.round(rw * original.width),
      height: Math.round(rh * original.height),
    })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  quitarFondo(data, width, height, ficha.huecos ?? false, ficha.tolerancia);
  if (ficha.fuera) {
    const [dx, dy] = [Math.round(rx * original.width), Math.round(ry * original.height)];
    for (let i = 0; i < width * height; i++) {
      if (dentroDe(ficha.fuera, (i % width) + dx, Math.floor(i / width) + dy)) data[i * 4 + 3] = 0;
    }
  }

  // Solo la pieza más grande: fuera motas sueltas del fondo. Con `partida`, todas menos las motas: para las
  // siluetas, que sus propias líneas claras parten en trozos.
  const visible = Uint8Array.from({ length: width * height }, (_, i) => data[i * 4 + 3] && 1);
  let pieza = [];
  porManchas(visible, width, (mancha) => {
    if (ficha.partida) {
      if (mancha.length > width * height * 0.0004) pieza = pieza.concat(mancha);
    } else if (mancha.length > pieza.length) pieza = mancha;
  });
  const mascara = Buffer.alloc(width * height);
  let [x0, y0, x1, y1] = [width, height, 0, 0];
  for (const i of pieza) {
    mascara[i] = 255;
    const [x, y] = [i % width, Math.floor(i / width)];
    [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
  }
  // Un poco de aire, para que el borde se suavice igual en los extremos.
  [x0, y0] = [Math.max(0, x0 - 6), Math.max(0, y0 - 6)];
  [x1, y1] = [Math.min(width - 1, x1 + 6), Math.min(height - 1, y1 + 6)];
  const caja = { left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };

  // El dibujo ocupa el ancho pedido menos el margen, que es el sitio del contorno.
  const util = ficha.ancho * 2 - SPRITE.margen * 2;
  const alto = Math.round((util * caja.height) / caja.width);
  const dw = Math.round(util * ESCALA_TRABAJO);
  const dh = Math.round(alto * ESCALA_TRABAJO);
  const pad = Math.round(SPRITE.margen * ESCALA_TRABAJO);
  const [w, h] = [dw + pad * 2, dh + pad * 2];
  const grande = (buf, channels) =>
    sharp(buf, { raw: { width, height, channels } }).extract(caja).resize(dw, dh, { fit: 'fill' });
  const [color, forma] = await Promise.all([
    grande(data, 4).removeAlpha().raw().toBuffer(),
    grande(mascara, 1)
      .blur((1.5 * dw) / caja.width)
      .toColourspace('b-w')
      .raw()
      .toBuffer(),
  ]);

  const n = w * h;
  const [rgb, alfa, tono] = [Buffer.alloc(n * 3), Buffer.alloc(n), Buffer.alloc(n)];
  const media = [0, 0, 0];
  for (const i of pieza) for (let c = 0; c < 3; c++) media[c] += data[i * 4 + c] / pieza.length;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [sx, sy, i] = [x - pad, y - pad, y * w + x];
      const o = sy * dw + sx;
      // Come 1,5 px del original por el borde, donde el color se mezcla con el gris del fondo.
      const dentro = sx >= 0 && sx < dw && sy >= 0 && sy < dh && forma[o] > 214;
      alfa[i] = dentro ? 255 : 0;
      for (let c = 0; c < 3; c++) rgb[i * 3 + c] = dentro ? color[o * 3 + c] : media[c];
      tono[i] = luz(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]);
    }
  }
  const out = await entintar({ rgb, alfa, tono, w, h }, ficha.tonos ?? 13, {
    ...ESTILO.personaje,
    // Las piezas grandes piden un contorno más gordo, como el resto del microjuego.
    grosor: ficha.ancho > 300 ? 2.2 : 1,
    ...ficha.ajustes,
  });
  const entero = await sharp(out, { raw: { width: w, height: h, channels: 4 } })
    .resize(ficha.ancho * 2, alto + SPRITE.margen * 2, { fit: 'fill' })
    .png()
    .toBuffer();
  const imagen = await sharp(await parchear(entero, ficha.parches ?? []))
    .webp({ quality: 90 })
    .toBuffer();
  return { imagen, ampliado: util / caja.width };
}

/**
 * Trozos ovalados de otros sprites sobre este, con el borde difuminado. `zona` ([x, y, ancho, alto]) es del otro,
 * en píxeles de su archivo; `en`, la esquina donde cae aquí.
 */
async function parchear(entero, parches) {
  if (parches.length === 0) return entero;
  const trozos = parches.map(async ({ sprite, zona: [left, top, width, height], en }) => {
    const mascara = Buffer.from(
      `<svg width="${width}" height="${height}"><rect x="1.5" y="1.5" width="${width - 3}" height="${height - 3}" rx="${height * 0.4}" fill="#fff"/></svg>`,
    );
    const suave = await sharp(mascara).blur(0.9).toBuffer();
    const input = await sharp(sprite)
      .extract({ left, top, width, height })
      .ensureAlpha()
      .composite([{ input: suave, blend: 'dest-in' }])
      .png()
      .toBuffer();
    return { input, left: en[0], top: en[1] };
  });
  return sharp(entero)
    .composite(await Promise.all(trozos))
    .png()
    .toBuffer();
}

/** Copia un trozo limpio del dibujo sobre lo que sobra, con el borde difuminado. */
function limpiar(data, ancho, { zona: [x, y, w, h], de: [ox, oy], borde = 10 }) {
  const original = Buffer.from(data);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const mezcla = acotar(Math.min(i, j, w - 1 - i, h - 1 - j) / borde);
      const a = ((y + j) * ancho + x + i) * 4;
      const b = ((oy + j) * ancho + ox + i) * 4;
      for (let c = 0; c < 4; c++) {
        data[a + c] = original[a + c] * (1 - mezcla) + original[b + c] * mezcla;
      }
    }
  }
}

/** Una pieza suelta del original ya recortado, para recolocarla; `ovalo` la saca redonda. */
function pieza(data, ancho, [x, y, w, h], ovalo) {
  const out = Buffer.alloc(w * h * 4);
  for (let j = 0; j < h; j++) {
    data.copy(out, j * w * 4, ((y + j) * ancho + x) * 4, ((y + j) * ancho + x + w) * 4);
    for (let i = 0; ovalo && i < w; i++) {
      if (Math.hypot((i + 0.5) / w - 0.5, (j + 0.5) / h - 0.5) > 0.5) out[(j * w + i) * 4 + 3] = 0;
    }
  }
  return { input: out, raw: { width: w, height: h, channels: 4 } };
}

/**
 * La mesa de un jefe: recortada del gris y troceada (tools/mesa/trozos.mjs) para que su parte lisa caiga justo
 * sobre la zona de juego, en un lienzo igual para todas, al doble de su tamaño en el juego. La ficha da
 * `liso`, `escala`, `corte` y `repetir` (ver `trozos`) en píxeles del original. Opcional: `limpiar` borra
 * adornos, `piezas` los recoloca, `franjas` quita columnas enteras y `ajustes` cambia el estilo.
 */
export async function generarMesa(ficha) {
  const { data, info } = await sharp(ficha.imagen)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  quitarFondo(data, width, height, true, ficha.tolerancia);
  const recortada = Buffer.from(data);
  for (const zona of ficha.limpiar ?? []) limpiar(data, width, zona);

  // Sin las franjas que sobran.
  const { tramos, x: correr } = sinColumnas(width, ficha.franjas);
  const ancho = correr(width);
  const junta = Buffer.alloc(ancho * height * 4);
  for (let j = 0; j < height; j++) {
    let o = j * ancho * 4;
    for (const [x0, x1] of tramos) {
      data.copy(junta, o, (j * width + x0) * 4, (j * width + x1) * 4);
      o += (x1 - x0) * 4;
    }
  }
  const caja = [ancho, height, 0, 0];
  for (let i = 0; i < ancho * height; i++) {
    if (!junta[i * 4 + 3]) continue;
    const [x, y] = [i % ancho, Math.floor(i / ancho)];
    caja[0] = Math.min(caja[0], x);
    caja[1] = Math.min(caja[1], y);
    caja[2] = Math.max(caja[2], x + 1);
    caja[3] = Math.max(caja[3], y + 1);
  }

  const [ix0, iy0, ix1, iy1] = ficha.liso;
  const { partes } = trozos({
    caja,
    liso: [correr(ix0), iy0, correr(ix1), iy1],
    escala: ficha.escala,
    corte: ficha.corte,
    repetir: ficha.repetir,
    area: ZONA,
  });

  // De píxeles de juego a píxeles de trabajo.
  const zoom = 2 * ESCALA_TRABAJO;
  const [w, h] = [Math.round(LIENZO.width * zoom), Math.round(LIENZO.height * zoom)];
  const enX = (v) => Math.round((v - LIENZO.x) * zoom);
  const enY = (v) => Math.round((v - LIENZO.y) * zoom);
  const capa = async (origen, tamano, left, top) => {
    let escalado = sharp(origen.input, { raw: origen.raw });
    if (origen.extract) escalado = escalado.extract(origen.extract);
    const input = await escalado
      .resize(...tamano, { fit: 'fill' })
      .raw()
      .toBuffer();
    return { input, raw: { width: tamano[0], height: tamano[1], channels: 4 }, left, top };
  };
  const capas = await Promise.all([
    ...partes.map(({ src, dst }) =>
      capa(
        { input: junta, raw: { width: ancho, height, channels: 4 }, extract: src },
        [enX(dst.x1) - enX(dst.x0), enY(dst.y1) - enY(dst.y0)],
        enX(dst.x0),
        enY(dst.y0),
      ),
    ),
    ...(ficha.piezas ?? []).map(({ de, en: [cx, cy], escala, ovalo }) => {
      const tamano = [Math.round(de[2] * escala * zoom), Math.round(de[3] * escala * zoom)];
      return capa(
        pieza(recortada, width, de, ovalo),
        tamano,
        enX(cx) - Math.round(tamano[0] / 2),
        enY(cy) - Math.round(tamano[1] / 2),
      );
    }),
  ]);
  const lienzo = await sharp({
    create: { width: w, height: h, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite(capas)
    .raw()
    .toBuffer();

  const forma = await suavizar(
    Buffer.from(Uint8Array.from({ length: w * h }, (_, i) => (lienzo[i * 4 + 3] > 127 ? 255 : 0))),
    w,
    h,
    Math.max(1, ficha.escala * zoom),
  );
  const n = w * h;
  const [rgb, alfa, tono] = [Buffer.alloc(n * 3), Buffer.alloc(n), Buffer.alloc(n)];
  const media = [0, 0, 0];
  let dentro = 0;
  for (let i = 0; i < n; i++) {
    // Come un píxel del original por el borde, donde el color se mezcla con el gris.
    if (forma[i] <= (ficha.umbral ?? 200)) continue;
    alfa[i] = 255;
    dentro++;
    for (let c = 0; c < 3; c++) media[c] += lienzo[i * 4 + c];
  }
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < 3; c++) rgb[i * 3 + c] = alfa[i] ? lienzo[i * 4 + c] : media[c] / dentro;
    tono[i] = luz(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]);
  }
  const out = await entintar({ rgb, alfa, tono, w, h }, ficha.tonos ?? 16, {
    ...ESTILO.personaje,
    papel: 0.22,
    contraste: 1,
    brillo: 122,
    ...ficha.ajustes,
  });
  return sharp(out, { raw: { width: w, height: h, channels: 4 } })
    .resize(LIENZO.width * 2, LIENZO.height * 2, { fit: 'fill' })
    .webp({ quality: 82 })
    .toBuffer();
}

// ---------------- Principal ----------------
/**
 * Genera los estados que tenga la ficha (el tranquilo siempre) y sus `poses`: las que no salen de retocar
 * el gesto, sino de otra imagen con el mismo encuadre. Una pose es la ruta de su imagen, o
 * `{ imagen, aire }` si roza el borde de arriba más que la tranquila.
 */
export async function generar(nombre, ficha) {
  const base = await cargar(ficha.imagen, ficha);
  const estados = ESTADOS.filter((e) => e === 'tranquilo' || ficha.estados?.[e]);
  const poses = Object.entries(ficha.poses ?? {}).map(async ([pose, valor]) => {
    const { imagen, ...propio } = typeof valor === 'string' ? { imagen: valor } : valor;
    return {
      archivo: `${nombre}_${pose}.png`,
      png: await estiloComic(await cargar(imagen, { ...ficha, ...propio }), ficha.tonos ?? 13),
    };
  });
  return Promise.all([
    ...estados.map(async (estado) => ({
      archivo: `${nombre}_${estado}.png`,
      png: await estiloComic(
        await aplicarEstado(base, ficha, estado),
        ficha.estados?.[estado]?.tonos ?? ficha.tonos ?? 13,
      ),
    })),
    ...poses,
  ]);
}

/** Todos los sprites sobre los colores de la tienda, ampliados al doble y a tamaño real. */
async function hojaContacto(filas, destino) {
  const { ancho, alto } = SPRITE;
  const columnas = Math.max(...filas.map((f) => f.length));
  const W = columnas * (ancho * 2 + 20) + ancho + 40;
  const H = filas.length * (alto * 2 + 20);
  const capas = [];
  for (const [f, fila] of filas.entries()) {
    for (const [c, { png }] of fila.entries()) {
      const grande = await sharp(png)
        .resize(ancho * 2, alto * 2)
        .toBuffer();
      capas.push({ input: grande, left: c * (ancho * 2 + 20), top: f * (alto * 2 + 20) });
    }
    capas.push({ input: fila[0].png, left: W - ancho - 10, top: f * (alto * 2 + 20) + alto });
  }
  await sharp({ create: { width: W, height: H, channels: 3, background: '#54321f' } })
    .composite(capas)
    .png()
    .toFile(destino);
}

const args = process.argv.slice(2);
const opcion = (nombre) => args.find((a) => a.startsWith(`--${nombre}=`))?.split('=')[1];
const sueltos = args.filter((a) => !a.startsWith('--'));

const fondo = opcion('fondo');
if (fondo) {
  const { default: ficha } = await import(new URL(`./fondos/${fondo}.mjs`, import.meta.url));
  const [destino = 'assets/backgrounds'] = sueltos;
  mkdirSync(destino, { recursive: true });
  const imagen = await generarFondo(ficha);
  writeFileSync(join(destino, `${fondo}.webp`), imagen);
  console.log('·', `${fondo}.webp`, `${Math.round(imagen.length / 1024)} kB`);
  process.exit(0);
}

const mesa = opcion('mesa');
if (mesa) {
  const { default: ficha } = await import(new URL(`./mesas/${mesa}.mjs`, import.meta.url));
  const [destino = 'assets/backgrounds'] = sueltos;
  mkdirSync(destino, { recursive: true });
  const imagen = await generarMesa(ficha);
  writeFileSync(join(destino, `mesa_${mesa}.webp`), imagen);
  console.log('·', `mesa_${mesa}.webp`, `${Math.round(imagen.length / 1024)} kB`);
  process.exit(0);
}

const objeto = opcion('objeto');
if (objeto) {
  const { default: ficha } = await import(new URL(`./objetos/${objeto}.mjs`, import.meta.url));
  const [destino = 'assets/objects'] = sueltos;
  mkdirSync(destino, { recursive: true });
  const { imagen, ampliado } = await generarObjeto(ficha);
  writeFileSync(join(destino, `${objeto}.webp`), imagen);
  const { width, height } = await sharp(imagen).metadata();
  const aviso = ampliado > 1.15 ? ` · original pequeño: ampliado ×${ampliado.toFixed(2)}` : '';
  console.log(
    '·',
    `${objeto}.webp`,
    `${width}×${height}, ${Math.round(imagen.length / 1024)} kB${aviso}`,
  );
  process.exit(0);
}

const [quien, salida = 'assets/sprites'] = sueltos;
const hoja = opcion('hoja');
const carpeta = new URL('./personajes/', import.meta.url);
const todos = readdirSync(carpeta).map((f) => f.replace(/\.mjs$/, ''));
if (quien !== 'todos' && !todos.includes(quien)) {
  console.error(
    `Personaje desconocido: ${quien ?? '(ninguno)'}. Hay: ${todos.join(', ')} o todos.`,
  );
  process.exit(1);
}
mkdirSync(salida, { recursive: true });
const filas = await Promise.all(
  (quien === 'todos' ? todos : [quien]).map(async (nombre) => {
    const { default: ficha } = await import(new URL(`${nombre}.mjs`, carpeta));
    const sprites = await generar(nombre, ficha);
    for (const { archivo, png } of sprites) {
      await sharp(png).toFile(join(salida, archivo));
      console.log('·', archivo, `${Math.round(png.length / 1024)} kB`);
    }
    return sprites;
  }),
);
if (hoja) await hojaContacto(filas, hoja);
