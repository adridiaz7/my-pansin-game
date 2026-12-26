/**
 * Prepara las grabaciones de Freesound para el juego: de cada una deja solo el trozo que se oye, en mono
 * y a 16 bits. Lo que dura cada trozo lo dice `src/audio/recorded.ts`. El nombre no cambia (el juego las
 * reconoce por el número del principio), salvo que lo que no es WAV y se puede abrir acaba en `.wav`.
 *
 *     node tools/sonidos.mjs <carpeta de las descargas> [destino]
 *     node tools/sonidos.mjs --musica=<archivo.mp3>    los primeros 75 s, a assets/audio/music
 *
 * Los MP3 y FLAC no se tocan si son pequeños; un MP3 largo se corta por fotogramas, sin recomprimir.
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

const [origen, destino = 'assets/audio/sfx'] = process.argv.slice(2);
if (!origen) {
  console.error('Uso: node tools/sonidos.mjs <carpeta de las descargas> [destino]');
  process.exit(1);
}
/** Más agudos no hacen falta para efectos cortos. */
const HERCIOS = 32_000;
/** Margen antes de que empiece a oírse y después de que se apague. */
const [ANTES_S, DESPUES_S] = [0.05, 0.15];
/** Por debajo de esta parte del pico se considera silencio, como `clipWindow`. */
const SILENCIO = 0.02;
const MP3_GRANDE = 300_000;
const MP3_S = 8;
const MUSICA_S = 75;

const catalogo = readFileSync(new URL('../src/audio/recorded.ts', import.meta.url), 'utf8');
const elegidos = new Map(
  [...catalogo.matchAll(/clip\('(\d+)', [\d.]+(?:, \{([^}]*)\})?/g)].map(([, id, resto = '']) => [
    id,
    Number(/lastsS: ([\d.]+)/.exec(resto)?.[1] ?? Infinity),
  ]),
);

/** Las muestras en mono, de -1 a 1. */
function mono(datos, canales, bits, leer) {
  const bytes = bits / 8;
  const total = Math.floor(datos.length / (bytes * canales));
  const salida = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    let suma = 0;
    for (let c = 0; c < canales; c++) suma += leer(datos, (i * canales + c) * bytes, bytes);
    salida[i] = suma / canales / 2 ** (bits - 1);
  }
  return salida;
}

function abrirWav(b) {
  let formato;
  for (let p = 12; p + 8 <= b.length;) {
    const [id, largo] = [b.toString('latin1', p, p + 4), b.readUInt32LE(p + 4)];
    if (id === 'fmt ') {
      formato = {
        canales: b.readUInt16LE(p + 10),
        hz: b.readUInt32LE(p + 12),
        bits: b.readUInt16LE(p + 22),
      };
    } else if (id === 'data') {
      const datos = b.subarray(p + 8, p + 8 + largo);
      const { canales, hz, bits } = formato;
      return { hz, muestras: mono(datos, canales, bits, (d, o, n) => d.readIntLE(o, n)) };
    }
    p += 8 + largo + (largo % 2);
  }
  throw new Error('WAV sin datos');
}

function abrirAiff(b) {
  let formato;
  for (let p = 12; p + 8 <= b.length;) {
    const [id, largo] = [b.toString('latin1', p, p + 4), b.readUInt32BE(p + 4)];
    if (id === 'COMM') {
      // La frecuencia viene en coma flotante de 80 bits; basta con su parte entera.
      const exponente = (b.readUInt16BE(p + 16) & 0x7fff) - 16383;
      formato = {
        canales: b.readUInt16BE(p + 8),
        bits: b.readUInt16BE(p + 14),
        hz: Math.round(b.readUInt32BE(p + 18) / 2 ** (31 - exponente)),
      };
    } else if (id === 'SSND') {
      const datos = b.subarray(p + 16, p + 8 + largo);
      const { canales, hz, bits } = formato;
      return { hz, muestras: mono(datos, canales, bits, (d, o, n) => d.readIntBE(o, n)) };
    }
    p += 8 + largo + (largo % 2);
  }
  throw new Error('AIFF sin datos');
}

function recortar({ hz, muestras }, duraS) {
  let pico = 0;
  for (const valor of muestras) pico = Math.max(pico, Math.abs(valor));
  const primera = muestras.findIndex((valor) => Math.abs(valor) > pico * SILENCIO);
  const desde = Math.max(0, primera - Math.round(ANTES_S * hz));
  const hasta = Math.min(
    muestras.length,
    primera + Math.round((duraS + DESPUES_S) * hz) || Infinity,
  );
  return muestras.subarray(desde, hasta);
}

/** Baja la frecuencia promediando, que además quita lo que sonaría a chirrido. */
function bajar(muestras, hz) {
  if (hz <= HERCIOS) return { muestras, hz };
  const paso = hz / HERCIOS;
  const salida = new Float32Array(Math.floor(muestras.length / paso));
  for (let i = 0; i < salida.length; i++) {
    let [suma, peso] = [0, 0];
    for (let j = Math.floor(i * paso); j < (i + 1) * paso; j++) {
      const parte = Math.min(j + 1, (i + 1) * paso) - Math.max(j, i * paso);
      suma += (muestras[j] ?? 0) * parte;
      peso += parte;
    }
    salida[i] = suma / peso;
  }
  return { muestras: salida, hz: HERCIOS };
}

function escribirWav({ muestras, hz }) {
  const b = Buffer.alloc(44 + muestras.length * 2);
  b.write('RIFF', 0);
  b.writeUInt32LE(b.length - 8, 4);
  b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(hz, 24);
  b.writeUInt32LE(hz * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write('data', 36);
  b.writeUInt32LE(muestras.length * 2, 40);
  // Muchas vienen muy flojas: se suben antes de redondear a 16 bits, para no perder detalle.
  let pico = 0;
  for (const valor of muestras) pico = Math.max(pico, Math.abs(valor));
  const subida = pico > 0 ? 0.9 / pico : 1;
  muestras.forEach((valor, i) => {
    b.writeInt16LE(Math.round(valor * subida * 32767), 44 + i * 2);
  });
  return b;
}

const KBPS = {
  1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320],
  2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160],
};
/** Los primeros segundos de un MP3 (capa III), fotograma a fotograma. */
function cortarMp3(b, segundos) {
  let p =
    b.toString('latin1', 0, 3) === 'ID3'
      ? 10 + ((b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9])
      : 0;
  const desde = p;
  for (let s = 0; s < segundos && p + 4 < b.length;) {
    if (b[p] !== 0xff || (b[p + 1] & 0xe6) !== 0xe2) throw new Error('MP3 no reconocido');
    const version = (b[p + 1] >> 3) & 3;
    const uno = version === 3;
    const hz = [44100, 48000, 32000][(b[p + 2] >> 2) & 3] / (uno ? 1 : version === 2 ? 2 : 4);
    const kbps = KBPS[uno ? 1 : 2][b[p + 2] >> 4];
    p += Math.floor(((uno ? 144 : 72) * kbps * 1000) / hz) + ((b[p + 2] >> 1) & 1);
    s += (uno ? 1152 : 576) / hz;
  }
  return b.subarray(desde, p);
}

if (origen.startsWith('--musica=')) {
  const tema = origen.slice('--musica='.length);
  const corte = cortarMp3(readFileSync(tema), MUSICA_S);
  writeFileSync(join('assets/audio/music', basename(tema)), corte);
  console.log('·', basename(tema), `${Math.round(corte.length / 1024)} kB`);
  process.exit(0);
}

mkdirSync(destino, { recursive: true });
const archivos = readdirSync(origen);
for (const [id, dura] of elegidos) {
  const archivo = archivos.find((nombre) => nombre.startsWith(`${id}_`));
  if (!archivo) {
    console.warn('· falta', id);
    continue;
  }
  const bytes = readFileSync(join(origen, archivo));
  const tipo = archivo.split('.').pop().toLowerCase();
  let [nombre, salida] = [archivo.replace(/ \(\d+\)(?=\.)/, ''), bytes];
  if (tipo === 'wav' || tipo.startsWith('aif')) {
    const abierto = tipo === 'wav' ? abrirWav(bytes) : abrirAiff(bytes);
    salida = escribirWav(bajar(recortar(abierto, dura), abierto.hz));
    nombre = nombre.replace(/\.\w+$/, '.wav');
  } else if (tipo === 'mp3' && bytes.length > MP3_GRANDE) salida = cortarMp3(bytes, MP3_S);
  writeFileSync(join(destino, nombre), salida);
  console.log(
    '·',
    nombre,
    `${Math.round(bytes.length / 1024)} → ${Math.round(salida.length / 1024)} kB`,
  );
}
