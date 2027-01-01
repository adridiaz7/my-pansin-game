// Monta el boceto del arranque del infinito: la nube, Ventosín y lo que enseña. Uso, desde la raíz: node bocetos/arranque-fuentes/montar.mjs   (escribe bocetos/arranque.html)
import { readdirSync, readFileSync as r, writeFileSync as w } from 'node:fs';
import sharp from 'sharp';
const u = (p) => new URL('../../' + p, import.meta.url), b = (p, m = 'image/webp') => `data:${m};base64,` + r(u(p)).toString('base64'), s = (n) => b(`assets/sprites/${n}.webp`), jpg = async (p, width) => 'data:image/jpeg;base64,' + (await sharp(r(u(p))).resize({ width }).jpeg({ quality: 80 }).toBuffer()).toString('base64');
const IMG = { fondo: b('bocetos/arranque-fuentes/fondo.jpg', 'image/jpeg'), sala: await jpg('assets/backgrounds/historia_tienda.webp', 1300), pecera: s('infinito_pecera'), eloise: s('final_amada_enfadada'), barriga: s('historia_pansin_barriga'), pansin: s('historia_pansin_drama'), gas: s('gas_verde'), gas2: s('gas_marron'), voluta: s('gas_verde_voluta'), bocata: s('infinito_bocata'), barra: s('producto_barra'), cafe: s('producto_cafe'), reliquia: s('infinito_reliquia'), zurullo: s('infinito_zurullo'), chulo: s('infinito_vater_chulo'), agobiado: s('infinito_vater_agobiado'), panico: s('infinito_vater_panico'), soldado: b('src/microgames/devolver/assets/soldado.webp'), jefe: b('src/microgames/duelo/assets/guardia.webp') };
for (const p of ['alto', 'calla', 'habla', 'senala', 'vacio', 'carga', 'lleno']) IMG['v_' + p] = s('infinito_ventosin_' + p);
for (const c of ['dibujo', 'medio_senor', 'momia', 'abuela', 'bailarina', 'monja']) for (const e of ['tranquilo', 'alterado', 'enfadado']) IMG[`${c}_${e}`] = s(`${c}_${e}`);
const sfx = readdirSync(u('assets/audio/sfx/')), son = (id) => r(u('assets/audio/sfx/' + sfx.find((f) => f.startsWith(id)))).toString('base64');
const SON = { respira: r(u('bocetos/duelo-fuentes/respira.wav')).toString('base64'), pedo: son('518699'), plof: son('771698'), cisterna: son('274448') };
const comun = r(u('bocetos/fuerza-fuentes/fuerza.js'), 'utf8').split('// --- El villano')[0];
w(u('bocetos/arranque.html'), `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Boceto: el arranque del infinito</title><style>
@font-face{font-family:R;src:url(${b('assets/fonts/ranchers.woff2', 'font/woff2')})}
body{margin:0;background:#10152e;min-height:100vh;display:flex;flex-direction:column;align-items:center}
canvas{display:block;width:min(100vw,calc((100vh - 96px)*16/9));height:auto;touch-action:none}
nav{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;padding:7px}button{font:clamp(12px,1.3vw,16px) R;padding:6px 10px;border-radius:10px;border:3px solid #1e130f;background:#f7dcc0;color:#1e130f;cursor:pointer}button.b{background:#e0c060}</style>
<canvas width="1280" height="720"></canvas><nav></nav><script>const IMG=${JSON.stringify(IMG)},SON=${JSON.stringify(SON)};${comun}${r(new URL('arranque.js', import.meta.url), 'utf8')}</script></html>`);
