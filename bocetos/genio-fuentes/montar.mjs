// Monta el boceto del guía gaseoso. Uso, desde la raíz: node bocetos/genio-fuentes/montar.mjs   (escribe bocetos/genio.html)
import { readFileSync as r, readdirSync, writeFileSync as w } from 'node:fs';
import { generador } from '../intro-fuentes/voces.mjs';
const u = p => new URL('../../' + p, import.meta.url), b = (p, m) => `data:${m};base64,` + r(u(p)).toString('base64'), i = p => b(p + '.webp', 'image/webp');
const IMG = Object.fromEntries([...['fondo', 'bocata', 'boton', 'frag', 'vater', 'abuela', 'hamster', 'monja', 'luchador', 'caballero', 'gallina'].map(n => [n, i('bocetos/genio-fuentes/img/' + n)]),
  ...[['humoV1', 'humo_v1'], ['humoV2', 'humo_v2'], ['humoM1', 'humo_m1'], ['humoM2', 'humo_m2'], ['gula', 'pansin_gula']].map(([k, n]) => [k, i('bocetos/intro-fuentes/img/' + n)]),
  ...[['eloise', 'final_amada_enfadada'], ['barriga', 'historia_pansin_barriga'], ['drama', 'historia_pansin_drama'], ['barra', 'producto_barra'], ['magdalena', 'producto_magdalena'], ['cafe', 'producto_cafe']].map(([k, n]) => [k, i('assets/sprites/' + n)]), ['tienda', i('assets/backgrounds/historia_tienda')]]);
/** Todo provisional: los textos definitivos son del autor. */
const FRASES = [
  ['e1', 'eloise', '¿¡Se puede saber qué has comido!?', 'enfadado'], ['p1', 'pansin', 'Unos dulcecitos de nada...'], ['e2', 'eloise', '¡Echa ahora mismo lo que te quede dentro!', 'enfadado'],
  ['e3', 'eloise', '¿Y eso?'], ['p2', 'pansin', 'Eso... no es mío.'], ['h1', 'hamster', 'Entonces, ¿está abierto o no?'], ['a1', 'abuela', 'Huy, hijo. Qué olor a rosas.'],
  ['g1', 'gas', '¡Quieto todo el mundo! ¿Eso lleva chorizo?', 'alterado'], ['g2', 'gas', 'De ahí vengo yo. Dáselo, corre.'], ['g3', 'gas', 'Dos más como ese, y os saco de aquí.'],
  ['g4', 'gas', 'Un cacho de realidad. La rompisteis vosotros. No lo chupes.'], ['g5', 'gas', '¡Manos! ¡Tengo manos! Uno más.', 'alterado'],
  ['g6', 'gas', '¡Mírame, papá!', 'alterado'], ['g7', 'gas', 'Ahora aprieta. Como te enseñó tu señora.'], ['g8', 'gas', 'Ha sido un placer salir de ti.'],
].map(([id, quien, t, animo = 'tranquilo']) => ({ id, quien, t, animo }));
const VOZ = new Function((await generador()) + ';return VOZ;')(), HZ = 32000;
// El gas habla con los labios sueltos: `pedorreta` son aleteos por segundo
const GAS = { voice: { id: 'gas-1', nombre: 'Gas', descripcion: '', frase: '', tono: 150, velocidad: 3, onda: 'sawtooth', variacion: .75, coros: 1, filtro: 900, efecto: 'eco', eco: .55 }, rate: 6.6, tono: 135, mouth: { tension: .42, nariz: .35, abertura: .9, pedorreta: 19 } };
const wav = m => { const d = Buffer.alloc(44 + m.length * 2); d.write('RIFF', 0); d.writeUInt32LE(36 + m.length * 2, 4); d.write('WAVEfmt ', 8); d.writeUInt32LE(16, 16); d.writeUInt16LE(1, 20); d.writeUInt16LE(1, 22); d.writeUInt32LE(HZ, 24); d.writeUInt32LE(HZ * 2, 28); d.writeUInt16LE(2, 32); d.writeUInt16LE(16, 34); d.write('data', 36); d.writeUInt32LE(m.length * 2, 40); m.forEach((v, k) => d.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + k * 2)); return d.toString('base64'); };
const SON = {};
for (const f of FRASES) { const s = f.quien === 'gas' ? GAS : VOZ.SPEECH_STYLES[f.quien === 'eloise' ? 'opera' : f.quien], x = VOZ.speakText(s, 'A', f.t, f.animo, f.quien === 'gas' ? { velocidad: 1, tono: 1 } : VOZ.VOICE_SETTINGS[f.quien]); SON['voz-' + f.id] = wav(VOZ.renderLayers(x.sound, HZ)); console.log(f.id, x.totalS.toFixed(1) + ' s'); }
const sfx = readdirSync(u('assets/audio/sfx/'));
for (const [k, id] of [['pedo1', '518699'], ['pedo2', '555418'], ['pop', '245645'], ['cisterna', '274448']]) SON[k] = r(u('assets/audio/sfx/' + sfx.find(f => f.startsWith(id)))).toString('base64');
w(u('bocetos/genio.html'), `<!doctype html><html lang="es"><meta charset="utf-8"><title>Boceto: el guía gaseoso</title><style>@font-face{font-family:R;src:url(${b('assets/fonts/ranchers.woff2', 'font/woff2')})}@font-face{font-family:Ba;src:url(${b('assets/fonts/baloo2-bold.woff2', 'font/woff2')})}
body{margin:0;background:#10152e;height:100vh;display:flex;flex-direction:column;align-items:center;overflow:hidden;font:17px Ba;color:#d6e0ff}canvas{display:block;touch-action:none;cursor:pointer}#tapa{position:fixed;inset:0;background:#0a0d1ed0;display:flex;align-items:center;justify-content:center;font:50px R;color:#fff6d8;cursor:pointer;z-index:2}nav{display:flex;gap:9px;padding:14px;align-items:center;flex-wrap:wrap;justify-content:center}button{font:17px Ba;padding:7px 13px;border-radius:12px;border:3px solid #0a0d1e;background:#3a4c9a;color:#fff;cursor:pointer}button.puesto{background:#e0c060;color:#1e130f}</style>
<canvas width="1280" height="720"></canvas><nav>Ir a: <button data-k="abrazo">El abrazo</button><button data-k="mudo">El gas mudo</button><button data-k="primero">Primer bocata</button><button data-k="segundo">Fragmento y manos</button><button data-k="tercero">El genio y el adiós</button></nav><div id="tapa">Toca para empezar (con sonido)</div>
<script>const IMG=${JSON.stringify(IMG)},SON=${JSON.stringify(SON)},FRASES=${JSON.stringify(FRASES)};${r(new URL('genio.js', import.meta.url), 'utf8')}</script></html>`);
