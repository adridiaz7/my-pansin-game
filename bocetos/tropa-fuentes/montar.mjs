// Monta el boceto jugable de la Tropa Tostada, los esbirros del espacio. Uso, desde la raíz: node bocetos/tropa-fuentes/montar.mjs   (escribe bocetos/tropa.html)
// La columna y el dibujo básico salen del boceto de la Fuerza; la respiración, la nave y el jefe, del duelo.
import { readFileSync as r, readdirSync, writeFileSync as w } from 'node:fs';
const u = (p) => new URL('../../' + p, import.meta.url);
const b = (p, m = 'image/webp') => `data:${m};base64,` + r(u(p)).toString('base64');
const IMG = {};
for (const n of ['fondo', 'vater', 'bocata', 'frag']) IMG[n] = b(`bocetos/genio-fuentes/img/${n}.webp`);
Object.assign(IMG, { soldado: b('bocetos/tropa-fuentes/img/soldado.webp'), nave: b('bocetos/duelo-fuentes/img/infinito_nave.webp'), jefe: b('bocetos/duelo-fuentes/img/infinito_pirata_guardia.webp'), pan: b('assets/sprites/producto_barra.webp'), taza: b('assets/sprites/infinito_vuelo_taza.webp'), mano: b('src/microgames/duelo/assets/mano.webp'), cartel: b('assets/sprites/menu_cartel_pequeno.webp') });
const sfx = readdirSync(u('assets/audio/sfx/')), SON = { respira: r(u('bocetos/duelo-fuentes/respira.wav')).toString('base64') };
SON.pies = r(u('assets/audio/sfx/' + sfx.find((f) => f.startsWith('316924')))).toString('base64');
const comun = r(u('bocetos/fuerza-fuentes/fuerza.js'), 'utf8').split('// --- Los capítulos ---')[0];
w(u('bocetos/tropa.html'), `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Boceto: ¡Ni una!</title><style>
@font-face{font-family:R;src:url(${b('assets/fonts/ranchers.woff2', 'font/woff2')})}
body{margin:0;background:#10152e;min-height:100vh;display:flex;flex-direction:column;align-items:center}
canvas{display:block;width:min(100vw,calc((100vh - 70px)*16/9));height:auto;touch-action:none}
nav{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;padding:10px}
button{font:18px R;padding:8px 14px;border-radius:10px;border:3px solid #1e130f;background:#f7dcc0;color:#1e130f;cursor:pointer}button.si{background:#e0c060}</style>
<canvas width="1280" height="720"></canvas><nav></nav>
<script>const IMG=${JSON.stringify(IMG)},SON=${JSON.stringify(SON)};${comun}${r(new URL('tropa.js', import.meta.url), 'utf8')}</script></html>`);
