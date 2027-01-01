// Boceto comparativo, sin juego: ¿mango de pan con láser, o la barra entera como láser?
const cvs = [...document.querySelectorAll('canvas')], I = {}, K = '#1e130f', PI = Math.PI, AZUL = '#3f9dff', ROJO = '#ff3b30';
let X, T = 0, encendida, nucleo;
const con = (f) => { X.save(); f(); X.restore(); };
const trazo = (p, w, c) => { X.lineWidth = w; X.strokeStyle = c; X.lineCap = X.lineJoin = 'round'; X.stroke(p); };
const luz = (x, y, r, rgb, a) => { const g = X.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); X.fillStyle = g; X.fillRect(x - r, y - r, r * 2, r * 2); };
const recta = (x, y, a, de, l) => { const p = new Path2D(); p.moveTo(x + Math.cos(a) * de, y + Math.sin(a) * de); p.lineTo(x + Math.cos(a) * (de + l), y + Math.sin(a) * (de + l)); return p; };
function laser(x, y, a, de, l, c) { const p = recta(x, y, a, de, l); con(() => { X.globalCompositeOperation = 'lighter'; for (const [w, o] of [[74, 0.1], [50, 0.18], [34, 0.4]]) { X.globalAlpha = o + Math.sin(T * 61) * 0.02; trazo(p, w, c); } }); trazo(p, 21, c); trazo(p, 11, '#fff'); }
/** Dos versiones de la barra: con luz en los cortes, y toda de luz. La mano se queda como está. */
function prepara() {
  const hecha = (f) => { const l = document.createElement('canvas'); l.width = I.barra.width; l.height = I.barra.height; const x = l.getContext('2d'); x.drawImage(I.barra, 0, 0); const o = x.getImageData(0, 0, l.width, l.height), d = o.data; for (let j = 0; j < 474; j++) for (let i = 0; i < l.width; i++) { const n = (j * l.width + i) * 4; if (d[n + 3]) f(d, n, (d[n] * 0.3 + d[n + 1] * 0.59 + d[n + 2] * 0.11) / 255, Math.min(1, (474 - j) / 70), Math.abs(i - 92) / 42); } x.putImageData(o, 0, 0); return l; };
  const mez = (d, n, c, u) => { for (let k = 0; k < 3; k++) d[n + k] += (c[k] - d[n + k]) * u; };
  encendida = hecha((d, n, v, sube) => { const corte = Math.max(0, Math.min(1, (v - 0.56) * 5)); mez(d, n, [40, 70, 130], 0.28 * sube); mez(d, n, v > 0.74 ? [225, 246, 255] : [70, 175, 255], corte * sube); });
  nucleo = hecha((d, n, v, sube, lado) => { const c = lado < 0.45 ? [255, 255, 255] : lado < 0.75 ? [150, 210, 255] : [63, 157, 255]; mez(d, n, v < 0.2 ? [40, 110, 215] : c, sube * (v < 0.34 ? 0.75 : 1)); });
}
function manga(x, y, a, k, im, gx, gy) { con(() => { X.translate(x, y); X.rotate(a + PI / 2); X.scale(k, k); const p = new Path2D('M300 228 C430 330 520 520 560 900 L250 900 C300 640 280 470 222 340 Z'); X.translate(-gx, -188); X.fillStyle = '#c9bd9b'; X.fill(p); trazo(p, 9, K); X.translate(0, 188 - gy); X.drawImage(im, 0, 0); }); }
const PX = 352, PY = 640, A = -1.0, KM = 0.62;
function escena(n) {
  X.setTransform(1, 0, 0, 1, 0, 0); X.drawImage(I.nave, 0, 0, 1280, 720); X.fillStyle = 'rgba(6,4,16,.45)'; X.fillRect(0, 0, 1280, 720);
  const k = n ? 0.8 : KM, D = n ? 250 : 300, cx = PX + Math.cos(A) * D, cy = PY + Math.sin(A) * D; con(() => { X.globalCompositeOperation = 'lighter'; luz(cx, cy, 460, '40,120,255', 0.3); luz(cx + 200, cy, 420, '255,40,30', 0.28); });
  X.drawImage(I.lado, cx + 108, cy - 222, 664 * 0.96, 602 * 0.96); laser(cx + 122, cy + 30, -2.87, 0, 235, ROJO);
  if (n === 0) { manga(PX, PY, A, KM, I.mango, 92, 188); laser(PX, PY, A, 168 * KM + 4, 420, AZUL); }
  else {
    const p = recta(PX, PY, A, 30, 400); con(() => { X.globalCompositeOperation = 'lighter'; const v = 1 + Math.sin(T * 9) * 0.06; for (const [w, o] of n === 1 ? [[130, 0.07], [96, 0.12], [74, 0.16]] : [[150, 0.1], [110, 0.18], [80, 0.32]]) { X.globalAlpha = o; trazo(p, w * v, AZUL); } });
    manga(PX, PY, A, k, n === 1 ? encendida : nucleo, 92, 548);
    if (n === 1) con(() => { X.globalCompositeOperation = 'lighter'; X.globalAlpha = 0.22 + Math.sin(T * 13) * 0.06; X.translate(PX, PY); X.rotate(A + PI / 2); X.scale(k, k); X.beginPath(); X.rect(0, -548, 184, 470); X.clip(); X.drawImage(encendida, -92, -548); });
  }
  con(() => { X.globalCompositeOperation = 'lighter'; const f = 1 + Math.sin(T * 40) * 0.1; luz(cx, cy, 95 * f, '255,245,220', 0.9); X.translate(cx, cy); X.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { X.rotate(PI / 4); const l = (i % 2 ? 60 : 125) * f; X.beginPath(); X.moveTo(-l, 0); X.lineTo(0, -6); X.lineTo(l, 0); X.lineTo(0, 6); X.fill(); } });
}
function paso(t) { T = t / 1000; cvs.forEach((c, i) => { X = c.getContext('2d'); escena(i); }); requestAnimationFrame(paso); }
Promise.all(Object.entries(IMG).map(([k, s]) => new Promise((ok, mal) => { const i = new Image(); i.onload = () => { I[k] = i; ok(); }; i.onerror = mal; i.src = s; }))).then(() => { prepara(); window.LISTO = true; requestAnimationFrame(paso); });
