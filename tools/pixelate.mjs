// Pixelado automático: imagen IA -> sprite pixel art con paleta fija.
// Uso: node tools/pixelate.mjs <entrada.png> <carpeta-salida> [alturas=64,96,128] [paletas=calida,dramatica]
// Personajes de la cola: node tools/pixelate.mjs <entrada.png> <carpeta-salida> --cola [--con-rojos]
//   --cola       recorta por la cintura, 104 px de alto, paleta cálida y sin los rojos vivos (reservados para el enfado).
//   --con-rojos  con --cola, permite los rojos vivos (ropa roja).
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import { basename, extname, join } from 'node:path';

// ---------------- Paletas ----------------
const PALETAS = {
  // Cálida "panadería": tonos tostados, mostaza y piel; sombras marrones en lugar de negras.
  calida: [
    '#140c0a', '#24150f', '#3a2219', '#54321f', '#6e4528', '#8c5a32', '#a8743e', '#c4924f', '#ddb66c',
    '#7a5a1c', '#a07a26', '#c49c34', '#e0c060',
    '#5e2e22', '#8a4632', '#b46a4c', '#d38f6a', '#ecb891', '#f7dcc0',
    '#2c2a2c', '#444046', '#5e5a5e', '#7c7876', '#a09a92',
    '#7a2a20', '#b04a34',
    '#34485a', '#547088', '#7c9cb0',
  ],
  // Dramática: sombras profundas casi negras, medios apagados, pocas luces cálidas.
  dramatica: [
    '#0b0709', '#1a1014', '#2a1a1c', '#3d2620', '#573523', '#74482a', '#94622f', '#b8843a', '#dcb256',
    '#4a3a18', '#6b5420', '#8f7026', '#b8922e',
    '#4a2420', '#73382c', '#9e5540', '#c67a58', '#e3a57c',
    '#121218', '#1e1e26', '#33323a', '#4c4950', '#6a6568',
    '#f0d8a8',
  ],
};
// Ajustes de "look" por paleta: contraste, gamma (oscurece medios), saturación.
const LOOK = {
  calida: { contraste: 1.12, gamma: 1.0, sat: 1.05, luz: 0.0 },
  dramatica: { contraste: 1.35, gamma: 1.25, sat: 1.05, luz: 0.22 },
};

// ---------------- Color ----------------
const hex2rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function rgb2lab([r, g, b]) {
  const f = c => { c /= 255; return c > 0.04045 ? ((c + 0.055) / 1.055) ** 2.4 : c / 12.92; };
  const [R, G, B] = [f(r), f(g), f(b)];
  let x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
  let y = R * 0.2126 + G * 0.7152 + B * 0.0722;
  let z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const t = v => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116);
  [x, y, z] = [t(x), t(y), t(z)];
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
function nearest(lab, palLab) {
  let best = 0, bd = Infinity;
  for (let i = 0; i < palLab.length; i++) {
    const p = palLab[i];
    // Peso extra a la luminosidad: mantiene la lectura de luces y sombras.
    const d = 1.4 * (lab[0] - p[0]) ** 2 + (lab[1] - p[1]) ** 2 + (lab[2] - p[2]) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

// ---------------- Pasos ----------------
// 1) Máscara de fondo por relleno desde los bordes (tolera degradados suaves del fondo).
function mascaraFondo(data, w, h) {
  const bg = new Uint8Array(w * h);
  const px = i => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]];
  // Color medio del borde superior y laterales (el de abajo suele estar tapado por el personaje).
  let n = 0, m = [0, 0, 0];
  for (let x = 0; x < w; x++) { const c = px(x); m = m.map((v, k) => v + c[k]); n++; }
  for (let y = 0; y < h * 0.6; y++) for (const x of [0, w - 1]) { const c = px(y * w + x); m = m.map((v, k) => v + c[k]); n++; }
  m = m.map(v => v / n);
  const labM = rgb2lab(m);
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const stack = [];
  for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) stack.push(y * w, y * w + w - 1);
  while (stack.length) {
    const i = stack.pop();
    if (bg[i]) continue;
    const lab = rgb2lab(px(i));
    if (dist(lab, labM) > 12) continue; // distinto del fondo (con más tolerancia se borraban las canas)
    bg[i] = 1;
    const x = i % w, y = (i / w) | 0;
    if (x > 0) stack.push(i - 1); if (x < w - 1) stack.push(i + 1);
    if (y > 0) stack.push(i - w); if (y < h - 1) stack.push(i + w);
  }
  return bg;
}

// 1b) Balance de blancos: el fondo se toma como "papel" y se lleva hacia un blanco cálido.
// Quita la dominante sepia de algunas imágenes IA para que grises y mostazas se lean bien.
// Apagado por defecto: con un fondo gris neutro no hay sepia que quitar y amarillea la piel. Se activa con BALANCE=1.
const PAPEL = [228, 218, 200];
function balanceBlancos(data, bg, w, h, fuerza) {
  let m = [0, 0, 0], n = 0;
  for (let i = 0; i < w * h; i++) if (bg[i]) { m[0] += data[i * 4]; m[1] += data[i * 4 + 1]; m[2] += data[i * 4 + 2]; n++; }
  if (!n || !fuerza) return;
  const k = m.map((v, c) => 1 + (PAPEL[c] / (v / n) - 1) * fuerza);
  for (let i = 0; i < w * h; i++) for (let c = 0; c < 3; c++) data[i * 4 + c] = Math.min(255, data[i * 4 + c] * k[c]);
}

// 2) Reducción por bloques: media de los píxeles del personaje en cada bloque.
function reducir(data, bg, w, h, tw, th) {
  const out = new Float32Array(tw * th * 4);
  for (let ty = 0; ty < th; ty++) for (let tx = 0; tx < tw; tx++) {
    const x0 = Math.floor(tx * w / tw), x1 = Math.floor((tx + 1) * w / tw);
    const y0 = Math.floor(ty * h / th), y1 = Math.floor((ty + 1) * h / th);
    let r = 0, g = 0, b = 0, fg = 0, tot = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = y * w + x; tot++;
      if (bg[i]) continue;
      fg++; r += data[i * 4]; g += data[i * 4 + 1]; b += data[i * 4 + 2];
    }
    const o = (ty * tw + tx) * 4;
    if (fg / tot >= 0.5) { out[o] = r / fg; out[o + 1] = g / fg; out[o + 2] = b / fg; out[o + 3] = 255; }
  }
  return out;
}

// 3) Look: contraste, gamma, saturación y luz lateral (izquierda iluminada, derecha en sombra).
function aplicarLook(px, tw, th, L) {
  for (let i = 0; i < tw * th; i++) {
    const o = i * 4; if (!px[o + 3]) continue;
    const x = i % tw;
    let [r, g, b] = [px[o], px[o + 1], px[o + 2]].map(v => v / 255);
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    [r, g, b] = [r, g, b].map(v => lum + (v - lum) * L.sat);
    [r, g, b] = [r, g, b].map(v => Math.max(0, (v - 0.5) * L.contraste + 0.5) ** L.gamma);
    const luz = 1 + L.luz * (0.5 - x / tw) * 2; // >1 a la izquierda, <1 a la derecha
    [px[o], px[o + 1], px[o + 2]] = [r, g, b].map(v => Math.min(255, v * luz * 255));
  }
}

// 2b) Reducción por moda: en cada bloque gana el índice de paleta más frecuente (colores nítidos, conserva los cuadros).
function reducirModa(idx, w, h, tw, th) {
  const out = new Int16Array(tw * th).fill(-1);
  for (let ty = 0; ty < th; ty++) for (let tx = 0; tx < tw; tx++) {
    const x0 = Math.floor(tx * w / tw), x1 = Math.floor((tx + 1) * w / tw);
    const y0 = Math.floor(ty * h / th), y1 = Math.floor((ty + 1) * h / th);
    const cuenta = new Map(); let fg = 0, tot = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const v = idx[y * w + x]; tot++;
      if (v < 0) continue;
      fg++; cuenta.set(v, (cuenta.get(v) || 0) + 1);
    }
    if (fg / tot < 0.5) continue;
    let mejor = -1, n = 0; for (const [k, c] of cuenta) if (c > n) { n = c; mejor = k; }
    out[ty * tw + tx] = mejor;
  }
  return out;
}

// 4) Cuantizar a la paleta. Devuelve índices (-1 = transparente).
function cuantizar(px, tw, th, palLab) {
  const idx = new Int16Array(tw * th).fill(-1);
  for (let i = 0; i < tw * th; i++) if (px[i * 4 + 3]) idx[i] = nearest(rgb2lab([px[i * 4], px[i * 4 + 1], px[i * 4 + 2]]), palLab);
  return idx;
}

// 5) Limpieza: un píxel cuyo color no comparte ningún vecino adopta el color mayoritario de alrededor.
function limpiar(idx, tw, th) {
  const out = idx.slice();
  for (let y = 1; y < th - 1; y++) for (let x = 1; x < tw - 1; x++) {
    const i = y * tw + x; if (idx[i] < 0) continue;
    const vec = [i - 1, i + 1, i - tw, i + tw].map(j => idx[j]);
    if (vec.includes(idx[i])) continue;
    const cuenta = {}; for (const v of vec) if (v >= 0) cuenta[v] = (cuenta[v] || 0) + 1;
    const [mejor, n] = Object.entries(cuenta).sort((a, b) => b[1] - a[1])[0] || [];
    if (n >= 2) out[i] = +mejor;
  }
  return out;
}

// 6) Contorno exterior de 1 px con el color más oscuro de la paleta (excepto en el borde inferior: el personaje sigue).
function contorno(idx, tw, th, oscuro) {
  const out = idx.slice();
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
    const i = y * tw + x; if (idx[i] >= 0) continue;
    const vec = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]];
    if (vec.some(([a, b]) => a >= 0 && b >= 0 && a < tw && b < th && idx[b * tw + a] >= 0)) out[i] = oscuro;
  }
  return out;
}

// ---------------- Principal ----------------
// Modo cola: franja de la imagen que se usa (en tanto por uno de su alto) y alto del sprite,
// que es el hueco entre la reputación (y = 16) y el mostrador (y = 120).
const COLA = { desde: 0.032, hasta: 0.593, altura: 104 };
const ROJOS_ENFADO = ['#7a2a20', '#b04a34'];

async function procesar(entrada, salida, altura, nombrePaleta) {
  const pal = PALETAS[nombrePaleta].filter(c => !SIN_ROJOS || !ROJOS_ENFADO.includes(c)).map(hex2rgb);
  const palLab = pal.map(rgb2lab);
  const oscuro = palLab.reduce((b, p, i) => (p[0] < palLab[b][0] ? i : b), 0);

  // Trabajamos a resolución media (rápido y suficiente para la máscara).
  let meta = await sharp(entrada).metadata();
  let origen = entrada;
  if (MODO_COLA) {
    const top = Math.round(meta.height * COLA.desde), height = Math.round(meta.height * COLA.hasta) - top;
    origen = await sharp(entrada).extract({ left: 0, top, width: meta.width, height }).png().toBuffer();
    meta = { width: meta.width, height };
  }
  const mh = Math.min(meta.height, altura * 4), mw = Math.round(meta.width * mh / meta.height);
  const { data } = await sharp(origen).resize(mw, mh, { kernel: 'lanczos3' }).removeAlpha().ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const bg = mascaraFondo(data, mw, mh);
  balanceBlancos(data, bg, mw, mh, Number(process.env.BALANCE ?? 0));

  const th = altura, tw = Math.round(mw * th / mh);
  let idx;
  if (MODO === 'media') {
    const px = reducir(data, bg, mw, mh, tw, th);
    aplicarLook(px, tw, th, LOOK[nombrePaleta]);
    idx = cuantizar(px, tw, th, palLab);
  } else {
    // Look y paleta a resolución media; luego cada bloque toma su color más frecuente.
    const px = new Float32Array(mw * mh * 4);
    for (let i = 0; i < mw * mh; i++) if (!bg[i]) px.set([data[i * 4], data[i * 4 + 1], data[i * 4 + 2], 255], i * 4);
    aplicarLook(px, mw, mh, LOOK[nombrePaleta]);
    idx = reducirModa(cuantizar(px, mw, mh, palLab), mw, mh, tw, th);
  }
  idx = limpiar(idx, tw, th);
  idx = contorno(idx, tw, th, oscuro);

  const buf = Buffer.alloc(tw * th * 4);
  for (let i = 0; i < tw * th; i++) if (idx[i] >= 0) { const c = pal[idx[i]]; buf.set([c[0], c[1], c[2], 255], i * 4); }
  const base = basename(entrada, extname(entrada));
  const nombre = MODO_COLA ? `${base}_cola.png` : `${base}_${altura}px_${nombrePaleta}.png`;
  await sharp(buf, { raw: { width: tw, height: th, channels: 4 } }).png().toFile(join(salida, nombre));
  return { nombre, buf, tw, th, altura, nombrePaleta };
}

// Hoja de contacto: cada sprite ampliado con vecino más cercano a ~512 px de alto, con etiqueta.
async function hojaContacto(res, destino) {
  const ALTO = 512, M = 24, ETQ = 36;
  const celdas = res.map(r => { const k = Math.floor(ALTO / r.th); return { ...r, k, w: r.tw * k, h: r.th * k }; });
  const alturas = [...new Set(res.map(r => r.altura))], paletas = [...new Set(res.map(r => r.nombrePaleta))];
  const colW = Math.max(...celdas.map(c => c.w));
  const W = M + alturas.length * (colW + M), H = M + paletas.length * (ALTO + ETQ + M);
  const capas = [];
  let etiquetas = '';
  for (const c of celdas) {
    const col = alturas.indexOf(c.altura), fila = paletas.indexOf(c.nombrePaleta);
    const x = M + col * (colW + M), y = M + fila * (ALTO + ETQ + M);
    const img = await sharp(c.buf, { raw: { width: c.tw, height: c.th, channels: 4 } }).resize(c.w, c.h, { kernel: 'nearest' }).png().toBuffer();
    capas.push({ input: img, left: x + Math.round((colW - c.w) / 2), top: y + ETQ + (ALTO - c.h) });
    etiquetas += `<text x="${x}" y="${y + 24}" font-family="Segoe UI, sans-serif" font-size="22" fill="#f3e6cc">${c.altura}px · ${c.nombrePaleta} (x${c.k})</text>`;
  }
  capas.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${etiquetas}</svg>`), left: 0, top: 0 });
  await sharp({ create: { width: W, height: H, channels: 4, background: '#6b5a48' } }).composite(capas).png().toFile(destino);
}

const args = process.argv.slice(2);
const MODO_COLA = args.includes('--cola');
const SIN_ROJOS = MODO_COLA && !args.includes('--con-rojos');
const [entrada, salida = 'sprites', alts = MODO_COLA ? String(COLA.altura) : '64,96,128', pals = MODO_COLA ? 'calida' : 'calida,dramatica'] = args.filter(a => !a.startsWith('--'));
const MODO = process.env.MODO || 'moda'; // 'moda' (nítido) o 'media' (suave)
mkdirSync(salida, { recursive: true });
const res = [];
for (const p of pals.split(',')) for (const a of alts.split(',').map(Number)) {
  const r = await procesar(entrada, salida, a, p);
  console.log('·', r.nombre, `${r.tw}x${r.th}`);
  res.push(r);
}
const hoja = join(salida, `${basename(entrada, extname(entrada))}_hoja.png`);
await hojaContacto(res, hoja);
console.log('hoja de contacto:', hoja);
