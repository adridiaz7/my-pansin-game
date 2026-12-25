/**
 * La estatua de chocolate del alcalde: su propio dibujo, ya en cómic, con los colores cambiados por los del
 * chocolate según su luz. Uso: `node tools/estatua.mjs`
 */
import sharp from 'sharp';

const SOURCE = 'assets/sprites/alcalde_grande.webp';
const TARGET = 'assets/sprites/alcalde_estatua.webp';
/** Alto del archivo: el doble de lo que mide en el juego. */
const HEIGHT = 600;
/** De lo más oscuro a lo más claro. */
const RAMP = [
  [0, [30, 19, 15]],
  [0.16, [48, 27, 19]],
  [0.42, [107, 58, 34]],
  [0.72, [158, 96, 56]],
  [1, [224, 170, 116]],
];

const { data, info } = await sharp(SOURCE)
  .resize({ height: HEIGHT })
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });
for (let i = 0; i < data.length; i += 4) {
  // Se aclara un poco: el traje es muy oscuro y la estatua quedaría en silueta.
  const light = ((data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) / 255) ** 0.75;
  const next = Math.max(
    1,
    RAMP.findIndex(([stop]) => stop >= light),
  );
  const [[from, a], [to, b]] = [RAMP[next - 1], RAMP[next]];
  const mix = (light - from) / (to - from);
  for (let c = 0; c < 3; c++) data[i + c] = a[c] + (b[c] - a[c]) * mix;
}
await sharp(data, { raw: info }).webp({ quality: 90 }).toFile(TARGET);
console.log(`${TARGET}: ${info.width}×${info.height}`);
