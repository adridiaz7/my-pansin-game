// Monta el boceto jugable de Pansin gancho, el microjuego del bocata. Uso, desde la raíz: node bocetos/gancho-fuentes/montar.mjs   (escribe bocetos/gancho.html)
import { readdirSync, readFileSync as r, writeFileSync as w } from 'node:fs';
import sharp from 'sharp';
const u = (p) => new URL('../../' + p, import.meta.url), b = (p, m = 'image/webp') => `data:${m};base64,` + r(u(p)).toString('base64'), s = (n) => b(`assets/sprites/${n}.webp`), jpg = async (p, width) => 'data:image/jpeg;base64,' + (await sharp(r(u(p))).resize({ width }).jpeg({ quality: 82 }).toBuffer()).toString('base64');
const IMG = { cuelga: s('historia_pansin_drama'), verde: b('bocetos/intro-fuentes/img/pansin_hinchado.webp'), bocata: s('infinito_bocata'), dormida: s('monja_tranquilo'), furiosa: s('monja_enfadado'), paloma1: s('alcalde_paloma_vuelo_1'), paloma2: s('alcalde_paloma_vuelo_3'), cubo: b('src/microgames/clasificar/assets/clasificar_cubo.webp'), tetera: s('jefe_dormilon_cosa_tetera'), queso: s('jefe_escritor_queso'), cactus: s('jefe_dormilon_cosa_cactus'), tarro: s('jefe_dormilon_tarro'), pan: s('producto_barra'), vacio: s('infinito_ventosin_vacio'), carga: s('infinito_ventosin_carga'), lleno: s('infinito_ventosin_lleno'), nube: b('bocetos/intro-fuentes/img/humo_v1.webp'), tienda: await jpg('assets/backgrounds/historia_tienda.webp', 1200), marco: await jpg('tests/e2e/screenshots/infinito-2-servicio.png', 1280) };
const sfx = readdirSync(u('assets/audio/sfx/')), son = (id) => r(u('assets/audio/sfx/' + sfx.find((f) => f.startsWith(id)))).toString('base64'), SON = { tripas: son('695997'), pedo: son('518699') };
const comun = r(u('bocetos/fuerza-fuentes/fuerza.js'), 'utf8').split('// --- El villano')[0];
w(u('bocetos/gancho.html'), `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Boceto: Pansin gancho</title><style>
@font-face{font-family:R;src:url(${b('assets/fonts/ranchers.woff2', 'font/woff2')})}
body{margin:0;background:#10152e;min-height:100vh;display:flex;flex-direction:column;align-items:center}
canvas{display:block;width:min(100vw,calc((100vh - 62px)*16/9));height:auto;touch-action:none}
nav{display:flex;flex-wrap:wrap;justify-content:center;gap:7px;padding:8px}button{font:clamp(13px,1.5vw,18px) R;padding:7px 12px;border-radius:10px;border:3px solid #1e130f;background:#f7dcc0;color:#1e130f;cursor:pointer}</style>
<canvas width="1280" height="720"></canvas><nav></nav><script>const IMG=${JSON.stringify(IMG)},SON=${JSON.stringify(SON)};${comun}${r(new URL('gancho.js', import.meta.url), 'utf8')}</script></html>`);
