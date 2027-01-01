// Mesa para elegir la respiración del jefe espacial, sobre su sombra. Uso, desde la raíz: node bocetos/respiracion-fuentes/montar.mjs   (escribe bocetos/respiracion.html)
// Las sintéticas se calculan con el motor de sonido del juego (src/audio/layers.ts): la que se elija se copia tal cual. La humana parte de un suspiro CC0 que ya usa el juego (CREDITOS.md).
import { readdirSync, readFileSync as r, writeFileSync as w } from 'node:fs';
import { createServer } from 'vite';
const u = (p) => new URL('../../' + p, import.meta.url), HZ = 32000;
const ruido = (at, durationS, gain, cutoff, q, envelope) => ({ kind: 'noise', at, durationS, gain, cutoff, q, envelope });
const golpe = (at, gain, modes, hits = [[0, 1]], durationS = 0.2) => ({ kind: 'knock', at, durationS, gain, hits, modes });
/** Aire por un tubo: entra y sale de golpe, sin crecer, que es lo que suena a máquina. Las tres notas del tubo son siempre las mismas. */
const tubo = (at, d, tonos, pesos, baja = 1) => tonos.map((f, i) => ruido(at, d, pesos[i], [[0, f], [d, f * baja]], [7, 9, 10][i], [[0, 0], [0.05, 0.85], [d * 0.75, 1], [d - 0.05, 0.8], [d, 0]]));
const VALVULA = [[900, 0.012, 1], [2300, 0.007, 0.6]];
const BUZO = [...tubo(0, 1.05, [620, 1480, 2900], [0.7, 1, 0.5], 1.06), golpe(1.08, 0.35, VALVULA), ...tubo(1.4, 1.25, [330, 790, 1600], [1, 0.75, 0.25], 0.9), golpe(2.68, 0.25, VALVULA)];
const crepita = Array.from({ length: 26 }, (_, i) => [0.04 + i * 0.043 + ((i * 7) % 5) * 0.006, 0.4 + ((i * 13) % 7) / 10]);
/** La calada sin la válvula. `g`: por cuánto se baja de tono. */
const calada = (g) => [...tubo(0, 1.2, [700 * g, 1600 * g, 3100 * g], [0.7, 0.8, 0.25], 1.1), golpe(0, 0.42, [[2600 * g, 0.007, 1], [4300 * g, 0.005, 0.7]], crepita, 1.25), ...tubo(1.85, 1.65, [300 * g, 720 * g, 1500 * g], [1, 0.65, 0.18], 0.82)];
const OPCIONES = [
  { id: 'ahora', n: 'La elegida: calada grave y corta', d: 'La que suena ya en el juego y en los bocetos: la calada grave, con el ritmo de Vader.' },
  { id: 'calada2', n: 'La calada grave', d: 'Sin el «tin» al soltar el aire, y bastante más grave.', layers: calada(0.66) },
  { id: 'calada3', n: 'La calada muy grave', d: 'Nueva. Igual, pero todavía más profunda. En el altavoz de un móvil se oye menos.', layers: calada(0.48) },
  { id: 'buzo', n: 'El buzo', d: 'Aire por un tubo, con ritmo de máquina: entra silbando, chasca la válvula y sale grave. Es lo más parecido a lo que todo el mundo reconoce.', layers: BUZO },
  { id: 'caverna', n: 'La caverna', d: 'Lo mismo, pero lento y muy grave. Más miedo y menos gracia.', layers: [...tubo(0, 1.35, [400, 930, 1900], [0.9, 1, 0.35], 1.05), golpe(1.4, 0.3, [[420, 0.03, 1], [1100, 0.012, 0.5]]), ...tubo(1.85, 1.75, [190, 430, 900], [1, 0.9, 0.3], 0.85)], echo: { delayS: 0.13, feedback: 0.35 } },
  { id: 'humana', n: 'La humana', d: 'Un suspiro de verdad, ya en el juego, frenado y metido en un tubo. La más natural.' },
  { id: 'calada', n: 'La calada de antes', d: 'El chiste: lo que hace es darle una calada al porro. Crepita, aguanta el aire y lo suelta.', layers: [...tubo(0, 1.15, [700, 1600, 3100], [0.5, 0.8, 0.35], 1.1), golpe(0, 0.5, [[2600, 0.006, 1], [4300, 0.004, 0.7]], crepita, 1.25), golpe(1.2, 0.25, VALVULA), ...tubo(1.85, 1.5, [300, 720, 1500], [1, 0.7, 0.25], 0.85)] },
  { id: 'olla', n: 'La tapa de la olla', d: 'El buzo, pero al soltar el aire le tiembla la tapa del casco. La más cómica.', layers: [...BUZO, golpe(1.5, 0.45, [[1250, 0.05, 1], [2780, 0.03, 0.6], [690, 0.06, 0.5]], Array.from({ length: 13 }, (_, i) => [i * 0.075 + (i % 2) * 0.012, 1 - i * 0.06]), 1.3)] },
];
const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true }, ssr: { noExternal: ['pink-trombone-mod'] }, logLevel: 'error' });
const { renderLayers } = await vite.ssrLoadModule('/src/audio/layers.ts'), { RECORDED } = await vite.ssrLoadModule('/src/audio/recorded.ts'); await vite.close();

/** El suspiro: se coge su soplo más parejo, se frena a la mitad y se repite cruzado para el aire que entra y el que sale. */
function humana() {
  const f = readdirSync(u('assets/audio/sfx/')).find((n) => n.startsWith('799579')), b = r(u('assets/audio/sfx/' + f)), p = b.indexOf('data') + 8, N = (b.length - p) >> 1, x = Float32Array.from({ length: N }, (_, i) => b.readInt16LE(p + i * 2) / 32768);
  // Se iguala la energía: el original se apaga enseguida, y aquí hace falta aire sostenido
  const ini = Math.floor(0.03 * HZ), fin = Math.floor(0.42 * HZ), plano = new Float32Array(fin - ini); let e = 1e-4; for (let i = 0; i < ini; i++) e += (x[i] ** 2 - e) * 0.004; for (let i = ini; i < fin; i++) { e += (x[i] ** 2 - e) * 0.004; plano[i - ini] = x[i] / Math.sqrt(e + 1e-7); }
  const grano = (pos, v) => { const q = ((pos * v) % (plano.length - 2) + plano.length - 2) % (plano.length - 2), k = Math.floor(q); return plano[k] + (plano[k + 1] - plano[k]) * (q - k); };
  const soplo = (d, v) => { const o = new Float32Array(Math.floor(d * HZ)), L = plano.length / v; for (let i = 0; i < o.length; i++) { const u1 = (i % L) / L, a = Math.sin(Math.PI * u1) ** 2; o[i] = grano(i % L, v) * Math.sqrt(a) + grano((i + L / 2) % L, v) * Math.sqrt(1 - a); } return o; };
  const filtra = (s, tonos, qs, pesos) => { const o = new Float32Array(s.length); tonos.forEach((f, j) => { let lo = 0, ba = 0; const g = Math.tan((Math.PI * f) / HZ), k = 1 / qs[j]; for (let i = 0; i < s.length; i++) { const hi = (s[i] - lo - (g + k) * ba) / (1 + g * (g + k)), nb = ba + g * hi; lo += 2 * g * nb; ba = nb + g * hi; o[i] += nb * k * pesos[j]; } }); return o; };
  const total = new Float32Array(Math.floor(2.75 * HZ)), pon = (s, at, vol) => { let m = 0; for (const v of s) m = Math.max(m, Math.abs(v)); s.forEach((v, i) => { const t = i / HZ, d = s.length / HZ, env = Math.min(1, t / 0.07, (d - t) / 0.09); total[Math.floor(at * HZ) + i] += (v / m) * vol * env; }); };
  pon(filtra(soplo(1.05, 0.85), [620, 1480, 2900], [2.5, 3, 3], [0.8, 1, 0.5]), 0, 0.75); pon(filtra(soplo(1.3, 0.5), [320, 760, 1500], [2.5, 3, 3], [1, 0.7, 0.2]), 1.4, 1); return total;
}
/** Todas igual de fuertes: si no, gana siempre la que más suena. */
function iguala(m) { let s = 0, n = 0; for (const v of m) if (Math.abs(v) > 0.01) { s += v * v; n++; } const g = 0.17 / Math.sqrt(s / n); return m.map((v) => Math.tanh(v * g)); }
function wav(m) { const b = Buffer.alloc(44 + m.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + m.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(HZ, 24); b.writeUInt32LE(HZ * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(m.length * 2, 40); m.forEach((v, i) => b.writeInt16LE(Math.round(v * 32767), 44 + i * 2)); return b; }
const b64 = (p, m) => `data:${m};base64,` + r(u(p)).toString('base64');
const lista = OPCIONES.map(({ id, n, d, layers, echo }) => { const m = iguala(id === 'humana' ? humana() : id === 'ahora' ? renderLayers(RECORDED['duelo.respira'].sound, HZ) : renderLayers({ seed: 'respira-' + id, volume: 0.9, layers, ...(echo && { echo }) }, HZ)); console.log(n.padEnd(20), (m.length / HZ).toFixed(2) + ' s'); return { id, n, d, s: m.length / HZ, a: wav(m).toString('base64') }; });

/** Lo que corre en la página. */
function pagina() {
  const q = (s) => document.querySelector(s), cv = q('canvas'), X = cv.getContext('2d'), I = {}; let ac, general, mudo = false, B = {}, toca = null, elegida = null, musica = null;
  const activa = async () => { if (ac) return; ac = new AudioContext(); general = ac.createGain(); general.gain.value = mudo ? 0 : 1; general.connect(ac.destination); for (const o of LISTA) B[o.id] = await ac.decodeAudioData(Uint8Array.from(atob(o.a), (c) => c.charCodeAt(0)).buffer); };
  const para = () => { toca?.s.stop(); toca = null; for (const b of document.querySelectorAll('.op')) b.classList.remove('suena'); };
  async function pon(o) { await activa(); await ac.resume(); const misma = toca?.o === o; para(); if (misma) return; const s = ac.createBufferSource(), vacio = ac.createBuffer(1, Math.ceil((o.s + 0.55) * ac.sampleRate), ac.sampleRate); vacio.getChannelData(0).set(B[o.id].getChannelData(0)); s.buffer = vacio; s.loop = true; s.connect(general); s.start(); toca = { o, s, t: ac.currentTime }; q('#' + o.id).classList.add('suena'); window.estado = o.id; }
  q('#lista').innerHTML = LISTA.map((o) => `<div class="op" id="${o.id}"><button>▶</button><p><b>${o.n}</b><br>${o.d}</p><label><input type="radio" name="e" value="${o.id}"> Esta</label></div>`).join('');
  for (const o of LISTA) { q(`#${o.id} button`).onclick = () => pon(o); q(`#${o.id} input`).onchange = () => { elegida = o; q('#ok').textContent = ''; if (toca?.o !== o) pon(o); }; }
  q('#mudo').onclick = (e) => { mudo = !mudo; e.target.textContent = mudo ? 'Con sonido' : 'Silenciar'; if (general) general.gain.value = mudo ? 0 : 1; if (musica) musica.muted = mudo; };
  q('#mus').onclick = (e) => { musica ??= Object.assign(new Audio('../assets/audio/music/Final Count.mp3'), { loop: true, volume: 0.35, muted: mudo }); if (musica.paused) musica.play(); else musica.pause(); e.target.textContent = musica.paused ? 'Oírla en plena pelea' : 'Quitar la música'; };
  q('#co').onclick = async () => { const t = elegida ? 'Respiración: ' + elegida.n : 'Marca antes una'; try { await navigator.clipboard.writeText(t); q('#ok').textContent = elegida ? 'Copiada' : t; } catch { q('#ok').textContent = t; } };
  const luz = (x, y, r, rgb, a) => { const g = X.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); X.fillStyle = g; X.fillRect(x - r, y - r, r * 2, r * 2); };
  function pinta() {
    X.drawImage(I.nave, 0, 0, 1280, 720); X.fillStyle = 'rgba(3,2,10,.9)'; X.fillRect(0, 0, 1280, 720); let aire = 0;
    if (toca) { const t = (ac.currentTime - toca.t) % (toca.o.s + 0.55), d = B[toca.o.id].getChannelData(0), i = Math.floor(t * ac.sampleRate); let s = 0; for (let j = i; j < i + 1500 && j < d.length; j++) s += d[j] * d[j]; aire = Math.sqrt(s / 1500); }
    pinta.v = (pinta.v ?? 0) + (aire - (pinta.v ?? 0)) * 0.15; const k = 1.3 + pinta.v * 0.22, w = 376 * k, h = 606 * k, y = 790 - h; luz(640, 380, 560, '150,18,18', 0.35 + pinta.v * 1.4); X.filter = 'brightness(0) blur(2px)'; X.drawImage(I.jefe, 640 - w / 2, y, w, h); X.filter = 'none'; for (const s of [-24, 24]) luz(640 - w / 2 + (172 + s) * k, y + 97 * k, 20, '255,40,24', 0.8); requestAnimationFrame(pinta);
  }
  Promise.all(Object.entries(IMG).map(([k, s]) => new Promise((ok) => { const i = new Image(); i.onload = () => { I[k] = i; ok(); }; i.src = s; }))).then(() => { window.LISTO = true; pinta(); });
}
w(u('bocetos/respiracion.html'), `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Boceto: la respiración del jefe</title><style>
@font-face{font-family:R;src:url(${b64('assets/fonts/ranchers.woff2', 'font/woff2')})}
body{margin:0;background:#10152e;color:#d6e0ff;font:16px/1.35 system-ui;display:flex;flex-wrap:wrap;gap:20px;justify-content:center;padding:16px;box-sizing:border-box}
canvas{width:min(100%,680px);align-self:flex-start;border-radius:14px}main{width:min(100%,520px)}h1{font:30px R;margin:0 0 4px;color:#e0c060}p{margin:0}
.op{display:flex;gap:12px;align-items:center;padding:10px;margin:8px 0;border:3px solid #2a3358;border-radius:12px}.op p{flex:1}.op b{font:20px R;color:#f7dcc0}.op.suena{border-color:#ff5a48;background:#221a30}label{white-space:nowrap;cursor:pointer}
button{font:18px R;padding:8px 14px;border-radius:10px;border:3px solid #1e130f;background:#f7dcc0;color:#1e130f;cursor:pointer;margin:4px 4px 0 0}</style>
<canvas width="1280" height="720"></canvas><main><h1>La respiración del jefe</h1><p>Dale al ▶ para oírla en bucle, y otra vez para pararla. Todas suenan igual de fuertes.</p><div id="lista"></div>
<button id="mudo">Silenciar</button><button id="mus">Oírla en plena pelea</button><button id="co">Copiar mi selección</button> <span id="ok"></span></main>
<script>const LISTA=${JSON.stringify(lista)},IMG=${JSON.stringify({ nave: b64('bocetos/duelo-fuentes/img/infinito_nave.webp', 'image/webp'), jefe: b64('bocetos/duelo-fuentes/img/infinito_pirata_guardia.webp', 'image/webp') })};(${pagina})();</script></html>`);
