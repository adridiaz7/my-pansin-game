// Recorta el tema del duelo al trozo que suena, sin recomprimir: un MP3 son trozos sueltos de 26 ms, y basta con quedarse los que tocan.
// Uso, desde la raíz: node bocetos/duelo-fuentes/recorta-musica.mjs   (de musica/Final Count.mp3, que no está en git, a assets/audio/music/)
import { readFileSync, writeFileSync } from 'node:fs';
const DESDE_S = 45, DURA_S = 75, TITULO = 'Final Count';
const b = readFileSync(new URL(`musica/${TITULO}.mp3`, import.meta.url));
const KBPS = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], HZ = [44100, 48000, 32000];
let i = b.toString('latin1', 0, 3) === 'ID3' ? 10 + ((b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9]) : 0, s = 0, ini = -1, fin = b.length;
while (i < b.length - 4 && b[i] === 255) {
  if (ini < 0 && s >= DESDE_S) ini = i;
  if (s >= DESDE_S + DURA_S) { fin = i; break; }
  const hz = HZ[(b[i + 2] >> 2) & 3]; i += Math.floor((144_000 * KBPS[b[i + 2] >> 4]) / hz) + ((b[i + 2] >> 1) & 1); s += 1152 / hz;
}
writeFileSync(new URL(`../../assets/audio/music/${TITULO}.mp3`, import.meta.url), b.subarray(ini, fin));
console.log(`${((fin - ini) / 1e6).toFixed(1)} MB`);
