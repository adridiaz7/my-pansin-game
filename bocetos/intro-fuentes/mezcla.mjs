// Mide la mezcla de la intro sin tener que oírla: genera el audio entero y saca el volumen (dBFS) de música y efectos.
// Uso, desde esta carpeta: node mezcla.mjs <carpeta con intro.html>
import { createRequire } from 'node:module';
const { chromium } = createRequire(new URL('../../package.json', import.meta.url))('@playwright/test');
const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.log('ERROR', e.message));
await p.goto('file:///' + process.argv[2] + '/intro.html'); await p.waitForFunction('window.LISTO');
const r = await p.evaluate(async () => {
  const HZ = 44100, rinde = async (mus, efe) => {
    const o = new OfflineAudioContext(2, Math.ceil(TOTAL * HZ), HZ); ac = o; T = 0; ci = 0;
    if (efe) { out = o.createGain(); out.gain.value = NIVEL_EFECTOS; const k = o.createDynamicsCompressor(); out.connect(k).connect(salida());
      const g = new Map(); for (const f of CUES) { const t = f[0]; const q = Math.max(1, Math.round(t * HZ / 128)) * 128 / HZ; g.set(q, [...(g.get(q) || []), f]); }
      for (const [t, l] of g) if (t < TOTAL - .1) o.suspend(t).then(() => { l.forEach(lanza); o.resume(); }); }
    if (mus) ponMusica();
    return (await o.startRendering());
  };
  const mide = (x, paso) => { const c = [x.getChannelData(0), x.getChannelData(1)], n = Math.round(paso * HZ), v = []; for (let i = 0; i + n <= c[0].length; i += n) { let e = 0; for (const k of c) for (let j = i; j < i + n; j++) e += k[j] * k[j]; v.push(Math.round(10 * Math.log10(e / (2 * n) + 1e-9))); } return v; };
  const pico = x => { let m = 0, s = 0; for (const k of [0, 1]) for (const v of x.getChannelData(k)) { const a = Math.abs(v); if (a > m) m = a; if (a > 1) s++; } return m.toFixed(2) + ' (muestras saturadas: ' + s + ')'; };
  const solo = async k => { const t = TEMAS.map(x => x.buf); TEMAS.forEach(x => { if (x.k !== k) x.buf = null; }); const o = await rinde(true, false); TEMAS.forEach((x, i) => { x.buf = t[i]; }); const L = o.getChannelData(0), R = o.getChannelData(1), n = HZ / 2, f = (c, i) => { let e = 0; for (let j = i; j < i + n; j++) e += c[j] ** 2; return 10 * Math.log10(e / n + 1e-9); }; return Array.from({ length: 16 }, (_, i) => { const a = Math.round((21 + plano('La visita') - 27.2 + i / 2) * 2) / 2 * HZ; return Math.round(f(L, a)) + '/' + Math.round(f(R, a)); }).join(' '); };
  const calle = [await solo('krampus'), await solo('polka')];
  const M = await rinde(true, false), E = await rinde(false, true), A = await rinde(true, true);
  return { des: plano('La visita') - 27.2, calle, planos: PLANOS.map(q => [q.n, q.i, q.i + q.d]), m: mide(M, .5), e: mide(E, .5), a: mide(A, .5), pm: pico(M), pe: pico(E), pa: pico(A), temas: TEMAS.map(t => [t.k, t.ini.toFixed(2), t.fin.toFixed(2)]) };
});
const med = (v, a, z) => { const l = v.slice(Math.floor(a * 2), Math.ceil(z * 2)); return Math.round(10 * Math.log10(l.reduce((s, x) => s + 10 ** (x / 10), 0) / l.length)); };
console.log('picos: música', r.pm, '· efectos', r.pe, '· todo', r.pa); console.log(r.temas.map(t => t.join(' ')).join(' | '));
for (const [n, i, f] of r.planos) console.log(`${i.toFixed(1).padStart(6)} ${n.padEnd(18)} música ${String(med(r.m, i, f)).padStart(4)}  efectos ${String(med(r.e, i, f)).padStart(4)}`);
const D = Math.round(r.des * 2);
console.log('(los segundos de los cruces, sin contar los', r.des.toFixed(1), 's añadidos al principio)');
console.log('cruce 2→3, de 46 a 60 s:', r.m.slice(92 + D, 120 + D).join(' '));
console.log('cruce 3→4, de 75 a 88 s:', r.m.slice(150 + D, 176 + D).join(' '));
console.log('       efectos, 75 a 88 s:', r.e.slice(150 + D, 176 + D).join(' '));
console.log('calle, de 21 a 29 s, izquierda/derecha\n  krampus', r.calle[0], '\n  polka  ', r.calle[1]);
console.log('cruce 1→2, de 21 a 31 s:', r.m.slice(42 + D, 62 + D).join(' '));
for (const [n, t] of [['1→2', 27.2], ['2→3', 46], ['3→4', 77.7], ['4→5', 94.3], ['final', 116.5]]) console.log(n.padEnd(6), 'música cada 0,5 s:', r.m.slice(Math.round((t - 2.5) * 2) + D, Math.round((t + 3) * 2) + D).join(' '));
await b.close();
