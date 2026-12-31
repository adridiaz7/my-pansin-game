// Hace masculina la risa del rival: baja el tono y, por separado, la resonancia de la garganta, sin cambiar la duración.
// Uso, desde esta carpeta: node risa.mjs [tono=0.57] [garganta=0.8]   (lee sonidos/maniacal_laughter_pack_1.ogg, escribe sonidos/risa_rival.wav)
import { createRequire } from 'node:module';
import { readFileSync as r, writeFileSync as w } from 'node:fs';
const TONO = +(process.argv[2] ?? .57), GARGANTA = +(process.argv[3] ?? .8), HZ = 32000;
/** Trozos del original que se usan [desde, dura]; en el archivo nuevo van seguidos, con 0,2 s entre medias. */
const TROZOS = [[.1, 2.95], [4.2, 2.5], [7.5, 1.2], [10.9, 1.35], [12.85, 1.7], [18.65, 2.4]];
const { chromium } = createRequire(new URL('../../package.json', import.meta.url))('@playwright/test');
const b = await chromium.launch(), p = await b.newPage();
const x = Float32Array.from(await p.evaluate(async ([d, HZ]) => { const o = new OfflineAudioContext(1, HZ, HZ), a = await o.decodeAudioData(Uint8Array.from(atob(d), c => c.charCodeAt(0)).buffer); return Array.from(a.getChannelData(0), v => Math.round(v * 32767)); }, [r(new URL('sonidos/maniacal_laughter_pack_1.ogg', import.meta.url)).toString('base64'), HZ]), v => v / 32767);
await b.close();
function fft(re, im, inv) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let k = n >> 1; for (; j & k; k >>= 1) j ^= k; j ^= k; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let l = 2; l <= n; l <<= 1) { const a = (inv ? 2 : -2) * Math.PI / l; for (let i = 0; i < n; i += l) for (let k = 0; k < l / 2; k++) { const c = Math.cos(a * k), s = Math.sin(a * k), u = i + k, v = u + l / 2, tr = re[v] * c - im[v] * s, ti = re[v] * s + im[v] * c; re[v] = re[u] - tr; im[v] = im[u] - ti; re[u] += tr; im[u] += ti; } }
  if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; } }
const hann = n => Float32Array.from({ length: n }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / n));
/** Cambia la duración sin tocar el tono (WSOLA): coloca trozos buscando que casen las ondas. */
function estira(x, k) { const N = 1024, H = 512, B = 300, v = hann(N), y = new Float32Array(Math.ceil(x.length * k) + N); let ant = 0;
  for (let o = 0; o + N < y.length; o += H) { const c = Math.round(o / k); let mejor = c, mx = -1e9; if (o) for (let d = -B; d <= B; d += 2) { const q = c + d, z = ant + H; if (q < 0 || q + N >= x.length || z + H >= x.length) continue; let s = 0, e = 1e-6; for (let i = 0; i < H; i += 2) { s += x[q + i] * x[z + i]; e += x[q + i] ** 2; } s /= Math.sqrt(e); if (s > mx) { mx = s; mejor = q; } }
    if (mejor < 0 || mejor + N >= x.length) break; for (let i = 0; i < N; i++) y[o + i] += x[mejor + i] * v[i]; ant = mejor; } return y; }
const lee = (x, vel, n) => Float32Array.from({ length: n }, (_, i) => { const q = i * vel, j = Math.floor(q), f = q - j; return (x[j] || 0) * (1 - f) + (x[j + 1] || 0) * f; });
const F = 2048;
/** La forma del espectro sin los armónicos: la resonancia de la garganta. */
function garganta(re, im) { const l = new Float64Array(F), z = new Float64Array(F); for (let i = 0; i < F; i++) l[i] = Math.log(Math.hypot(re[i], im[i]) + 1e-5); fft(l, z, true); const c = 34; for (let i = c; i <= F - c; i++) l[i] = 0, z[i] = 0; z.fill(0); fft(l, z, false); return l; }
function transforma(x) { const y = lee(estira(x, TONO), TONO, x.length), v = hann(F), H = F / 4, o = new Float32Array(x.length + F);
  for (let i = -F + H; i < x.length; i += H) { const a = new Float64Array(F), ai = new Float64Array(F), c = new Float64Array(F), ci = new Float64Array(F); for (let j = 0; j < F; j++) { a[j] = (x[i + j] || 0) * v[j]; c[j] = (y[i + j] || 0) * v[j]; }
    fft(a, ai); fft(c, ci); const g0 = garganta(a, ai), g1 = garganta(c, ci); for (let j = 0; j <= F / 2; j++) { const q = Math.min(F / 2, j / GARGANTA), k = Math.floor(q), f = q - k, meta = g0[k] * (1 - f) + g0[Math.min(F / 2, k + 1)] * f, G = Math.exp(Math.max(-3, Math.min(1.6, meta - g1[j]))); c[j] *= G; ci[j] *= G; if (j && j < F / 2) { c[F - j] = c[j]; ci[F - j] = -ci[j]; } }
    fft(c, ci, true); for (let j = 0; j < F; j++) if (i + j >= 0 && i + j < o.length) o[i + j] += c[j] * v[j] / 1.5; } return o.subarray(0, x.length); }
const tono = x => { const l = []; for (let i = 0; i + 2400 < x.length; i += 800) { let en = 0; for (let j = 0; j < 900; j++) en += x[i + j] ** 2; if (en / 900 < 3e-3) continue; let m = 0, k = 0; for (let q = 50; q < 460; q++) { let u = 0, z = 1e-9; for (let j = 0; j < 900; j++) { u += x[i + j] * x[i + j + q]; z += x[i + j + q] ** 2; } u /= Math.sqrt(en * z); if (u > m + .02) { m = u; k = q; } } if (m > .6) l.push(HZ / k); } l.sort((a, b) => a - b); return Math.round(l[l.length >> 1] || 0); };
const partes = [], hueco = new Float32Array(HZ * .2); let t = 0; const pico = q => q.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
for (const [de, du] of TROZOS) { const o = x.subarray(Math.round(de * HZ), Math.round((de + du) * HZ)), n = transforma(o), g = .85 / pico(n); for (let i = 0; i < n.length; i++) n[i] *= g * Math.min(1, i / 200, (n.length - i) / 900); console.log(`empieza en ${t.toFixed(2)}, dura ${du}: tono ${tono(o)} → ${tono(n)} Hz`); partes.push(n, hueco); t += du + .2; }
const m = partes.flatMap(q => Array.from(q)), W = Buffer.alloc(44 + m.length * 2); W.write('RIFF', 0); W.writeUInt32LE(36 + m.length * 2, 4); W.write('WAVEfmt ', 8); W.writeUInt32LE(16, 16); W.writeUInt16LE(1, 20); W.writeUInt16LE(1, 22); W.writeUInt32LE(HZ, 24); W.writeUInt32LE(HZ * 2, 28); W.writeUInt16LE(2, 32); W.writeUInt16LE(16, 34); W.write('data', 36); W.writeUInt32LE(m.length * 2, 40); m.forEach((v, i) => W.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2)); w(new URL('sonidos/risa_rival.wav', import.meta.url), W); console.log((W.length / 1024).toFixed(0) + ' KB');
