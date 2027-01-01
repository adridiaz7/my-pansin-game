// Monta el boceto de la entrada del jefe espacial. Uso, desde la raíz: node bocetos/entrada-jefe-fuentes/montar.mjs   (escribe bocetos/entrada-jefe.html)
import { readdirSync, readFileSync as r, writeFileSync as w } from 'node:fs';
const u = (p) => new URL('../../' + p, import.meta.url), b = (p, m = 'image/webp') => `data:${m};base64,` + r(u(p)).toString('base64');
const IMG = { tienda: b('bocetos/entrada-jefe-fuentes/tienda.jpg', 'image/jpeg'), duelo: b('bocetos/entrada-jefe-fuentes/duelo.jpg', 'image/jpeg'), nave: b('src/microgames/duelo/assets/nave.webp'), jefe: b('src/microgames/duelo/assets/guardia.webp'), reliquia: b('assets/sprites/infinito_reliquia.webp') };
for (const n of ['monja', 'dibujo', 'medio_senor', 'bailarina', 'abuela']) for (const e of ['tranquilo', 'alterado']) IMG[`${n}_${e}`] = b(`assets/sprites/${n}_${e}.webp`);
const sfx = readdirSync(u('assets/audio/sfx/')), son = (id) => r(u('assets/audio/sfx/' + sfx.find((f) => f.startsWith(id)))).toString('base64');
const SON = { respira: r(u('bocetos/duelo-fuentes/respira.wav')).toString('base64'), luz: son('257958'), corren: son('316924') };
const comun = r(u('bocetos/fuerza-fuentes/fuerza.js'), 'utf8').split('// --- El villano')[0];
w(u('bocetos/entrada-jefe.html'), `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Boceto: la entrada del jefe</title><style>
@font-face{font-family:R;src:url(${b('assets/fonts/ranchers.woff2', 'font/woff2')})}
body{margin:0;background:#10152e;min-height:100vh;display:flex;flex-direction:column;align-items:center}
canvas{display:block;width:min(100vw,calc((100vh - 62px)*16/9));height:auto;touch-action:none}
nav{display:flex;flex-wrap:wrap;justify-content:center;gap:7px;padding:8px}button{font:clamp(13px,1.5vw,18px) R;padding:7px 12px;border-radius:10px;border:3px solid #1e130f;background:#f7dcc0;color:#1e130f;cursor:pointer}</style>
<canvas width="1280" height="720"></canvas><nav></nav><script>const IMG=${JSON.stringify(IMG)},SON=${JSON.stringify(SON)};${comun}${r(new URL('entrada.js', import.meta.url), 'utf8')}</script></html>`);
