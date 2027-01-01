// Monta el boceto jugable del duelo a barrazos. Uso, desde la raíz: node bocetos/duelo-fuentes/montar.mjs   (escribe bocetos/duelo.html y bocetos/barra-laser.html)
// El villano, los sonidos y la columna salen del boceto de la Fuerza, para que haya un solo dibujo.
import { readFileSync as r, readdirSync, writeFileSync as w } from 'node:fs';
const u = (p) => new URL('../../' + p, import.meta.url);
const b = (p, m) => `data:${m};base64,` + r(u(p)).toString('base64');
const IMG = {};
for (const n of ['fondo', 'vater', 'bocata', 'frag']) IMG[n] = b(`bocetos/genio-fuentes/img/${n}.webp`, 'image/webp');
for (const [k, n] of Object.entries({ nave: 'nave', cae: 'pirata_pierde', guardia: 'pirata_guardia', arma: 'pirata_arma', baja: 'pirata_baja', lado: 'pirata_lado', fuerza: 'pirata_fuerza', olla: 'pirata_olla', porro: 'pirata_porro', tuya: 'mano_barra' }))
  IMG[k] = b(`bocetos/duelo-fuentes/img/infinito_${n}.webp`, 'image/webp');
const sfx = readdirSync(u('assets/audio/sfx/'));
const SON = {};
for (const [k, id] of [['plop', '245645'], ['cisterna', '274448']]) SON[k] = r(u('assets/audio/sfx/' + sfx.find((f) => f.startsWith(id)))).toString('base64');
SON.respira = r(new URL('respira.wav', import.meta.url)).toString('base64');
const comun = r(u('bocetos/fuerza-fuentes/fuerza.js'), 'utf8').split('// --- Los capítulos ---')[0];
w(u('bocetos/duelo.html'), `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Boceto: duelo a barrazos</title><style>
@font-face{font-family:R;src:url(${b('assets/fonts/ranchers.woff2', 'font/woff2')})}
body{margin:0;background:#10152e;min-height:100vh;display:flex;flex-direction:column;align-items:center;font:17px system-ui;color:#d6e0ff}
canvas{display:block;width:min(100vw,calc((100vh - 70px)*16/9));height:auto;touch-action:none}
nav{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;padding:10px}
button{font:18px R;padding:8px 14px;border-radius:10px;border:3px solid #1e130f;background:#f7dcc0;color:#1e130f;cursor:pointer}</style>
<canvas width="1280" height="720"></canvas><nav></nav>
<script>const IMG=${JSON.stringify(IMG)},SON=${JSON.stringify(SON)};${comun}${r(new URL('duelo.js', import.meta.url), 'utf8')}</script></html>`);

// El boceto aparte: tres maneras de llevar el láser, para comparar
const TRES = Object.fromEntries(Object.entries({ nave: 'nave', lado: 'pirata_lado', mango: 'mano_mango', barra: 'mano_barra' }).map(([k, n]) => [k, b(`bocetos/duelo-fuentes/img/infinito_${n}.webp`, 'image/webp')]));
const pies = ['A. Mango de pan y hoja láser (la de ahora)', 'B. Barra entera, con la luz saliendo por los cortes', 'C. Barra entera, toda de luz'];
w(u('bocetos/barra-laser.html'), `<!doctype html><html lang="es"><meta charset="utf-8"><title>Boceto: la barra láser</title><style>
@font-face{font-family:R;src:url(${b('assets/fonts/ranchers.woff2', 'font/woff2')})}
body{margin:0;padding:20px;background:#10152e;color:#f7dcc0;font:22px R;display:flex;flex-wrap:wrap;gap:20px;justify-content:center}
figure{margin:0;width:min(100%,760px)}canvas{width:100%;display:block;border-radius:12px}figcaption{text-align:center;padding:8px}</style>
${pies.map((p) => `<figure><canvas width="1280" height="720"></canvas><figcaption>${p}</figcaption></figure>`).join('')}
<script>const IMG=${JSON.stringify(TRES)};${r(new URL('barra.js', import.meta.url), 'utf8')}</script></html>`);
