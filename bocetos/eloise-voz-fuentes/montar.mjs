// Mesa para elegir la voz de Eloise. Uso, desde la raíz: node bocetos/eloise-voz-fuentes/montar.mjs   (escribe bocetos/eloise-voz.html)
// Las voces se calculan con la garganta del juego y van ya hechas dentro de la página.
import { readFileSync as r, writeFileSync as w } from 'node:fs';
import { createServer } from 'vite';
import { generador } from '../intro-fuentes/voces.mjs';
const VOZ = new Function((await generador()) + ';return VOZ;')(), HZ = 24000, servidor = await createServer({ configFile: false, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom' }), g = (await servidor.ssrLoadModule('/src/i18n/es.ts')).es.infinite.guide;
await servidor.close();
const v = (id, nombre, texto, tono, rate, variacion, mouth, eco) => ({ id, nombre, texto, estilo: { tono, rate, mouth, voice: { id: 'eloise-' + id, nombre, descripcion: texto, frase: '', tono, velocidad: 3, onda: 'sawtooth', variacion, coros: 1, filtro: 1000, efecto: eco ? 'eco' : 'ninguno', ...(eco && { eco }) } } });
export const VOCES = [
  v(1, 'Contralto de hierro', 'Grave, redonda y mandona, con boca grande. Impone sin gritar. Mi favorita.', 168, 6.3, 0.6, { tension: 0.6, nariz: 0.05, abertura: 1 }),
  v(2, 'Barítono con lacito', 'Mucho más grave que él. El chiste es que salga de ese vestido.', 108, 6.1, 0.45, { tension: 0.5, nariz: 0.05, abertura: 1 }),
  v(3, 'Dama de teatro', 'Media y muy cantarina, declamando cada frase, con un poco de sala.', 226, 5.5, 1, { tension: 0.5, nariz: 0.1, abertura: 1 }, 0.35),
  v(4, 'Ogra ronca', 'Grave, apretada y rasposa: parece que gruñe hasta cuando te quiere.', 136, 6.6, 0.5, { tension: 0.95, nariz: 0.25, abertura: 0.85 }),
];
const wav = (estilo, texto, animo, ajuste) => { const s = VOZ.speakText(estilo, 'A', texto, animo, ajuste), m = VOZ.renderLayers(s.sound, HZ), b = Buffer.alloc(44 + m.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + m.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(HZ, 24); b.writeUInt32LE(HZ * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(m.length * 2, 40); m.forEach((x, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x)) * 32767), 44 + i * 2)); return 'data:audio/wav;base64,' + b.toString('base64'); };
const FRASES = [['scold', g.scold, 'enfadado'], ['where', g.where, 'tranquilo'], ['misfire', g.misfire, 'tranquilo']];
const SON = { pansin: wav(VOZ.SPEECH_STYLES.pansin, g.excuse, 'tranquilo', VOZ.VOICE_SETTINGS.pansin), ventosin: wav(VOZ.SPEECH_STYLES.gas, g.trustMe, 'alterado', VOZ.VOICE_SETTINGS.gas) };
for (const [k, t, a] of FRASES) { SON['0' + k] = wav(VOZ.SPEECH_STYLES.opera, t, a); for (const x of VOCES) SON[x.id + k] = wav(x.estilo, t, a); }
const u = (p, m) => `data:${m};base64,` + r(new URL('../../' + p, import.meta.url)).toString('base64');
const fila = (id, nombre, texto) => `<section><h2>${nombre}</h2><p>${texto}</p><div><button class="p" data-s="${id}scold,pansin,${id}where">Conversación con Pansin</button>${FRASES.map(([k, t]) => `<button data-s="${id + k}">«${t.length > 34 ? t.slice(0, 32) + '…' : t}»</button>`).join('')}</div></section>`;
w(new URL('../eloise-voz.html', import.meta.url), `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Mesa: la voz de Eloise</title><style>
@font-face{font-family:R;src:url(${u('assets/fonts/ranchers.woff2', 'font/woff2')})}@font-face{font-family:B;src:url(${u('assets/fonts/baloo2-bold.woff2', 'font/woff2')})}
body{margin:0;background:#3a3156;color:#fff3da;font:17px/1.4 B;padding:22px 20px 60px}main{max-width:860px;margin:auto;display:grid;gap:14px}h1{font:38px R;color:#e0c060;margin:0}h2{font:26px R;margin:0;color:#e0c060}p{margin:2px 0 10px}
header{display:flex;gap:20px;align-items:center}header img{height:170px}section{background:#2a2342;border:3px solid #1e130f;border-radius:16px;padding:14px 18px}section.hoy{opacity:.75}div{display:flex;flex-wrap:wrap;gap:8px}
button{font:16px B;padding:8px 13px;border-radius:10px;border:3px solid #1e130f;background:#f7dcc0;color:#1e130f;cursor:pointer}button.p{background:#e0c060}button.suena{background:#b6ff3a}#callar{position:fixed;right:18px;top:16px}</style>
<button id="callar">Silenciar</button><main><header><img src="${u('src/microgames/estrujar/assets/abrazo_eloise.webp', 'image/webp')}" alt=""><div style="display:block"><h1>La voz de Eloise</h1><p>Escucha cada una hablando con Pansin y dime el número.</p></div></header>
${VOCES.map((x) => fila(x.id, `${x.id}. ${x.nombre}`, x.texto)).join('')}
<section class="hoy"><h2>Para comparar</h2><p>La de ahora habla en la misma nota que Pansin: por eso se confunden.</p><div><button data-s="0scold,pansin,0where">La de ahora, con Pansin</button><button data-s="pansin">Pansin solo</button><button data-s="ventosin">Ventosín</button></div></section></main>
<script>const SON=${JSON.stringify(SON)};let cola=[],a,b,mudo=false;const para=()=>{a?.pause();a=null;b?.classList.remove('suena');b=null;cola=[];},sigue=()=>{const k=cola.shift();if(!k)return para();a=new Audio(SON[k]);a.volume=.75;a.muted=mudo;a.onended=()=>setTimeout(sigue,220);a.play();};
document.querySelectorAll('[data-s]').forEach(x=>x.onclick=()=>{const era=b===x;para();if(era)return;b=x;x.classList.add('suena');cola=x.dataset.s.split(',');sigue();});document.querySelector('#callar').onclick=e=>{mudo=!mudo;if(a)a.muted=mudo;e.target.textContent=mudo?'Con sonido':'Silenciar';};</script></html>`);
