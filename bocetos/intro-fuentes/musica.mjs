// Recorta de cada tema solo el trozo que usa la intro, por fotogramas de MP3 (sin recomprimir).
// Uso, desde esta carpeta: node musica.mjs   (lee musica/originales/, escribe musica/)
// Los temas, los segundos y los volúmenes los eligió el autor en la mesa; los tiempos de la película están en TEMAS, en peli.js.
import { readFileSync as r, writeFileSync as w } from 'node:fs';
const T = [['Krampus Workshop', 0, 30], ['Dvorak Polka', 0, 31], ['Moonlight Hall', 160, 34], ['Black Vortex', 60, 18], ['Dreamy Flashback', 0, 25]];
const KB = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], HZ = [44100, 48000, 32000];
for (const [n, desde, dura] of T) {
  const b = r(new URL(`musica/originales/${n}.mp3`, import.meta.url));
  let p = b.toString('latin1', 0, 3) === 'ID3' ? 10 + ((b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9]) : 0, t = 0, primero = true;
  const partes = [];
  while (p + 4 < b.length) {
    if (b[p] !== 0xff || (b[p + 1] & 0xfe) !== 0xfa) { p++; continue; }
    const kb = KB[b[p + 2] >> 4], hz = HZ[(b[p + 2] >> 2) & 3];
    if (!kb || !hz) { p++; continue; }
    const largo = Math.floor(144000 * kb / hz) + ((b[p + 2] >> 1) & 1), cuadro = b.subarray(p, p + largo);
    p += largo;
    if (primero) { primero = false; if (/Xing|Info/.test(cuadro.toString('latin1', 0, 60))) continue; }
    if (t >= desde && t < desde + dura) partes.push(cuadro);
    t += 1152 / hz;
  }
  const o = Buffer.concat(partes);
  w(new URL(`musica/${n}.mp3`, import.meta.url), o);
  console.log(n, `${t.toFixed(1)} s en total`, `${(o.length / 1024).toFixed(0)} KB`, `${partes.length} fotogramas`);
}
