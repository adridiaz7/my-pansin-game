// Monta el boceto jugable de Pansin sonámbulo, el microjuego del bocata. Uso, desde la raíz: node bocetos/sonambulo-fuentes/montar.mjs   (escribe bocetos/sonambulo.html)
import { readdirSync, readFileSync as r, writeFileSync as w } from 'node:fs';
import sharp from 'sharp';
const u = (p) => new URL('../../' + p, import.meta.url), b = (p, m = 'image/webp') => `data:${m};base64,` + r(u(p)).toString('base64'), s = (n) => b(`assets/sprites/${n}.webp`);
const IMG = { anda: s('final_pansin_aplaude_1'), sentado: s('historia_pansin_bano'), verde: b('bocetos/intro-fuentes/img/pansin_hinchado.webp'), despierto: s('final_pansin_feliz'), vater: s('infinito_vater_chulo'), bocata: s('infinito_bocata'), cubo: b('src/microgames/clasificar/assets/clasificar_cubo.webp'), paloma: s('alcalde_paloma_posada'), gallina: s('gallina_tranquilo'), vacio: s('infinito_ventosin_vacio'), carga: s('infinito_ventosin_carga'), lleno: s('infinito_ventosin_lleno'), nube: b('bocetos/intro-fuentes/img/humo_v1.webp'), marco: 'data:image/jpeg;base64,' + r(u('bocetos/sonambulo-fuentes/marco.jpg')).toString('base64'), pared: 'data:image/jpeg;base64,' + (await sharp(r(u('assets/backgrounds/historia_tienda.webp'))).resize({ width: 1084 }).jpeg({ quality: 82 }).toBuffer()).toString('base64') };
const sfx = readdirSync(u('assets/audio/sfx/')), son = (id) => r(u('assets/audio/sfx/' + sfx.find((f) => f.startsWith(id)))).toString('base64'), SON = { tripas: son('695997'), pedo: son('518699'), grillos: son('467097'), suspiro: son('799579') };
const comun = r(u('bocetos/fuerza-fuentes/fuerza.js'), 'utf8').split('// --- El villano')[0];
w(u('bocetos/sonambulo.html'), `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Boceto: Pansin sonámbulo</title><style>
@font-face{font-family:R;src:url(${b('assets/fonts/ranchers.woff2', 'font/woff2')})}
body{margin:0;background:#10152e;min-height:100vh;display:flex;flex-direction:column;align-items:center}
canvas{display:block;width:min(100vw,calc((100vh - 62px)*16/9));height:auto;touch-action:none}
nav{display:flex;flex-wrap:wrap;justify-content:center;gap:7px;padding:8px}button{font:clamp(13px,1.5vw,18px) R;padding:7px 12px;border-radius:10px;border:3px solid #1e130f;background:#f7dcc0;color:#1e130f;cursor:pointer}</style>
<canvas width="1280" height="720"></canvas><nav></nav><script>const IMG=${JSON.stringify(IMG)},SON=${JSON.stringify(SON)};${comun}${r(new URL('sonambulo.js', import.meta.url), 'utf8')}</script></html>`);
