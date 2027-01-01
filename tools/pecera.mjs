// La pecera que llevan los clientes en la dimensión espacial: la de la intro, con el cristal transparente.
// Uso, desde la raíz: node tools/pecera.mjs   (escribe assets/sprites/infinito_pecera.webp)
import sharp from 'sharp';

const { data, info } = await sharp('bocetos/intro-fuentes/img/pecera.webp')
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });
const { width, height } = info;
/** La bola y el borde de delante del aro, en píxeles del dibujo. */
const BALL = { x: 145, y: 168, radius: 125 };
const rim = (x) => 264 + 23 * Math.sqrt(Math.max(0, 1 - ((x - BALL.x) / 98) ** 2));

for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4;
    const inside = Math.hypot(x - BALL.x, y - BALL.y) < BALL.radius - 5 && y < rim(x) - 3;
    if (!inside || data[i + 3] === 0) continue;
    const light = (data[i] + data[i + 1] + data[i + 2]) / 3;
    // Casi nada en el centro, para que se vea la cara; algo más en el reborde y en el aro de atrás.
    data[i + 3] = light > 205 ? 26 : light > 95 ? 70 : 60;
  }
}
const shine = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
  <g fill="none" stroke="#fff" stroke-linecap="round">
    <path d="M44 150 A104 104 0 0 1 92 78" stroke-width="11" stroke-opacity=".7"/>
    <path d="M108 69 A104 104 0 0 1 120 65" stroke-width="10" stroke-opacity=".7"/>
    <path d="M246 196 A104 104 0 0 1 222 240" stroke-width="7" stroke-opacity=".45"/>
  </g></svg>`;
await sharp(data, { raw: { width, height, channels: 4 } })
  .composite([{ input: Buffer.from(shine) }])
  .webp({ quality: 90 })
  .toFile('assets/sprites/infinito_pecera.webp');
