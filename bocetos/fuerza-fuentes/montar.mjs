// Monta el boceto del villano que levanta a los clientes y de su sello, la Fuerza.
// Uso, desde la raíz: node bocetos/fuerza-fuentes/montar.mjs   (escribe bocetos/fuerza.html)
import { readFileSync as r, readdirSync, writeFileSync as w } from 'node:fs';
const u = (p) => new URL('../../' + p, import.meta.url);
const b = (p, m) => `data:${m};base64,` + r(u(p)).toString('base64');
const IMG = {};
for (const n of ['fondo', 'vater', 'bocata', 'frag']) IMG[n] = b(`bocetos/genio-fuentes/img/${n}.webp`, 'image/webp');
for (const q of ['hamster', 'abuela', 'gallina', 'monja'])
  for (const a of ['tranquilo', 'alterado', 'enfadado', 'contento']) IMG[`${q}_${a}`] = b(`assets/sprites/${q}_${a}.webp`, 'image/webp');
IMG.pirata = b('assets/sprites/pirata_grande.webp', 'image/webp');
IMG.pierde = b('assets/sprites/pirata_grande_pierde.webp', 'image/webp');
IMG.masa = b('src/microgames/amasar/assets/masa.webp', 'image/webp');
IMG.puno = b('src/microgames/amasar/assets/mano_puno.webp', 'image/webp');
IMG.pan = b('assets/sprites/producto_barra.webp', 'image/webp');
const sfx = readdirSync(u('assets/audio/sfx/'));
const SON = {};
for (const [k, id] of [['plop', '245645'], ['cisterna', '274448']]) SON[k] = r(u('assets/audio/sfx/' + sfx.find((f) => f.startsWith(id)))).toString('base64');
w(u('bocetos/fuerza.html'), `<!doctype html><html lang="es"><meta charset="utf-8"><title>Boceto: la Fuerza</title><style>
@font-face{font-family:R;src:url(${b('assets/fonts/ranchers.woff2', 'font/woff2')})}
body{margin:0;background:#10152e;min-height:100vh;display:flex;flex-direction:column;align-items:center;font:17px system-ui;color:#d6e0ff}
canvas{display:block;width:min(100vw,calc((100vh - 120px)*16/9));height:auto}
nav{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;padding:10px}
button{font:18px R;padding:8px 14px;border-radius:10px;border:3px solid #1e130f;background:#f7dcc0;color:#1e130f;cursor:pointer}
button.si{background:#e0c060}#pie{min-height:24px;text-align:center;padding:0 12px 8px}
#tapa{position:fixed;inset:0;display:grid;place-items:center;background:#10152ecc;font:44px R;cursor:pointer}</style>
<canvas width="1280" height="720"></canvas><nav id="caps"></nav><div id="pie"></div><div id="tapa">Toca para empezar, con sonido</div>
<script>const IMG=${JSON.stringify(IMG)},SON=${JSON.stringify(SON)};${r(new URL('fuerza.js', import.meta.url), 'utf8')}</script></html>`);
