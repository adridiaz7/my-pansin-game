// Monta el boceto jugable del abrazo de Eloise, en cine. Uso, desde la raíz: node bocetos/abrazo-fuentes/montar.mjs   (escribe bocetos/abrazo.html)
import { readdirSync, readFileSync as r, writeFileSync as w } from 'node:fs';
import sharp from 'sharp';
const u = (p) => new URL('../../' + p, import.meta.url), b = (p, m = 'image/webp') => `data:${m};base64,` + r(u(p)).toString('base64'), s = (n) => b(`assets/sprites/${n}.webp`), i = (n) => b(`bocetos/intro-fuentes/img/${n}.webp`), jpg = async (p, width) => 'data:image/jpeg;base64,' + (await sharp(r(u(p))).resize({ width }).jpeg({ quality: 82 }).toBuffer()).toString('base64');
const IMG = { sala: await jpg('assets/backgrounds/historia_tienda.webp', 1700), tienda: b('bocetos/arranque-fuentes/fondo.jpg', 'image/jpeg'), drama: s('historia_pansin_drama'), panza: s('historia_pansin_barriga'), eloise: s('final_amada_enfadada'), hinchado: i('pansin_hinchado'), ojos: i('pansin_ojos_verde'), hamster: s('hamster_tranquilo'), pecera: s('infinito_pecera'), barra: s('producto_barra'), magdalena: s('producto_magdalena'), cafe: s('producto_cafe'), gas: s('gas_verde'), gas2: s('gas_marron'), voluta: s('gas_verde_voluta') };
for (const n of ['agarra', 'estruja', 'suelta', 'cerca_1', 'cerca_2']) IMG[n] = b(`bocetos/abrazo-fuentes/img/abrazo_${n}.webp`);
const sfx = readdirSync(u('assets/audio/sfx/')), son = (id) => r(u('assets/audio/sfx/' + sfx.find((f) => f.startsWith(id)))).toString('base64');
const SON = { pedo: son('518699'), humedo: son('555418'), tripas: son('695997'), madera: son('590147'), campana: son('494565') };
const comun = r(u('bocetos/fuerza-fuentes/fuerza.js'), 'utf8').split('// --- El villano')[0], fuentes = readdirSync(u('assets/fonts/')), baloo = fuentes.find((f) => /baloo/i.test(f));
w(u('bocetos/abrazo.html'), `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Boceto: el abrazo de Eloise</title><style>
@font-face{font-family:R;src:url(${b('assets/fonts/ranchers.woff2', 'font/woff2')})}@font-face{font-family:Ba;src:url(${b('assets/fonts/' + baloo, 'font/woff2')})}
body{margin:0;background:#0b0810;min-height:100vh;display:flex;flex-direction:column;align-items:center}
canvas{display:block;width:min(100vw,calc((100vh - 60px)*16/9));height:auto;touch-action:none}
nav{display:flex;flex-wrap:wrap;justify-content:center;gap:7px;padding:8px}button{font:clamp(13px,1.5vw,18px) R;padding:7px 12px;border-radius:10px;border:3px solid #1e130f;background:#f7dcc0;color:#1e130f;cursor:pointer}</style>
<canvas width="1280" height="720"></canvas><nav></nav><script>const IMG=${JSON.stringify(IMG)},SON=${JSON.stringify(SON)};${comun}${r(new URL('abrazo.js', import.meta.url), 'utf8')}</script></html>`);
