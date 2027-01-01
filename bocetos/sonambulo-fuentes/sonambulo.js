// Boceto jugable: Pansin va dormido detrás del olor del bocata. Lo llevas hasta el váter sin que tropiece ni lo cace antes, y allí dejas que se lo coma.
const P = { x: 24, y: 184, w: 1084, h: 512 }, SUELO = 300; // donde acaba la pared
/** La nariz va por encima de los pies: el bocata se pone a esa altura. `caza`: a esta distancia se lo come. `huele`: más lejos, lo pierde. */
const NARIZ = 118, CAZA = 50, HUELE = 285, SUSTOS = 3, META = { x: 985, y: 560, r: 74 };
const NOCHES = [
  { nombre: 'Primera noche', v: 150, oscuro: 0, cosas: [['cubo', 380, 430], ['cubo', 560, 620], ['cubo', 745, 455]] },
  { nombre: 'Segunda noche', v: 172, oscuro: 0, cosas: [['cubo', 330, 590], ['paloma', 480, 430], ['gallina', 620, 520, 0, 95], ['cubo', 800, 640], ['cubo', 815, 420]] },
  { nombre: 'Tercera noche', v: 190, oscuro: 0.86, cosas: [['cubo', 300, 420], ['paloma', 400, 630], ['gallina', 530, 520, 0, 105], ['cubo', 660, 410], ['gallina', 760, 540, 0, -100], ['cubo', 860, 655]] },
];
const MURMURA = ['Chorizooo...', 'Mmm... cinco minutos más...', 'No, Eloise, estoy a dieta...', 'Con picante...', 'Ya voy, mamá...'];
const FIN = { muerde: 0.35, tripas: 1.5, pedo: 2.7, inhala: 3.3, lleno: 4.8, sigue: 5.6 };
let noche = 0, solo = false, J, tiembla = 0, encendido = false, mudo = false, general = null, grillos = null;
const raton = { x: 330, y: 400 }, azar = Math.random, entre = (a, b) => a + azar() * (b - a);

function empieza(n = noche) {
  noche = n; raton.x = 330; raton.y = 420;
  J = { fase: 'entra', t: 0, p: { x: 130, y: 540, paso: 0, mira: 1, golpe: 9, v: 0 }, s: { x: 330, y: 420 }, sustos: 0, lejos: 0, habla: 1.6, dice: null, polvo: [], gritos: [], hechos: {}, cosas: NOCHES[n].cosas.map(([k, x, y, ax = 0, ay = 0], i) => ({ k, x0: x, y0: y, x, y, ax, ay, i, r: k === 'cubo' ? 46 : 42, salta: 9 })) };
}
const cambia = (f) => { J.fase = f; J.t = 0; J.hechos = {}; }, unaVez = (k, f) => { if (!J.hechos[k]) { J.hechos[k] = true; f(); } };
const grita = (texto, x, y, f = 46, c = ORO) => J.gritos.push({ texto, x: cl(x, P.x + 140, P.x + P.w - 140), y: Math.max(P.y + 50, y), f, c, t: 0 });
const nubes = (x, y, n, c, fuerza = 160) => { for (let i = 0; i < n; i++) J.polvo.push({ x: x + entre(-20, 20), y: y + entre(-20, 20), vx: entre(-1, 1) * fuerza, vy: entre(-1, 0.3) * fuerza, r: entre(14, 34), t: 0, d: entre(0.6, 1.3), c }); };
const clonc = () => { nota(520, 0.4, 0.22, 430, 'triangle'); nota(1300, 0.25, 0.08, 1200); }, pasito = () => nota(130, 0.07, 0.07, 70, 'triangle');
const distancia = () => Math.hypot(J.s.x - J.p.x, J.s.y + NARIZ - J.p.y), enMeta = () => Math.hypot(J.p.x - META.x, (J.p.y - META.y) * 1.2) < META.r + 26;

function mueve(dt) {
  T += dt; J.t += dt; const p = J.p, v = NOCHES[noche]; p.golpe += dt;
  for (const c of J.cosas) { c.salta += dt; const f = Math.sin(T * 1.15 + c.i * 2); c.x = c.x0 + c.ax * f; c.y = c.y0 + c.ay * f; }
  for (const q of J.polvo) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 1 - dt * 2; q.vy *= 1 - dt * 2; } J.polvo = J.polvo.filter((q) => q.t < q.d);
  for (const g of J.gritos) g.t += dt; J.gritos = J.gritos.filter((g) => g.t < 1);
  if (solo) robot();
  const juega = J.fase === 'anda' || J.fase === 'entra';
  if (juega) { const u = 1 - Math.exp(-dt * 16); J.s.x = mx(J.s.x, cl(raton.x, P.x + 40, P.x + P.w - 30), u); J.s.y = mx(J.s.y, cl(raton.y, SUELO - 60, P.y + P.h - 120), u); }
  if (J.fase === 'entra' && J.t > 1.1) cambia('anda');
  if (J.fase === 'anda') {
    const d = distancia(), dx = J.s.x - p.x, dy = J.s.y + NARIZ - p.y, huele = d < HUELE;
    J.lejos = huele ? Math.max(0, J.lejos - dt * 2) : J.lejos + dt;
    // Cuanto más cerca lo tiene, más corre: no vale con pegárselo a la nariz
    const quiere = huele && p.golpe > 0.55 ? v.v * mx(1.35, 0.6, cl((d - CAZA) / (HUELE - CAZA))) : 0; p.v = mx(p.v, quiere, 1 - Math.exp(-dt * 5));
    // Haciendo eses, que va dormido
    const vaiven = Math.sin(T * 2.6) * 0.42, a = Math.atan2(dy, dx) + vaiven * cl((d - 60) / 90); p.x += Math.cos(a) * p.v * dt; p.y += Math.sin(a) * p.v * dt * 0.9; if (Math.abs(dx) > 20) p.mira = Math.sign(dx);
    if (p.golpe < 0.3) { p.x += p.gx * dt; p.y += p.gy * dt; }
    p.x = cl(p.x, P.x + 50, P.x + P.w - 60); p.y = cl(p.y, SUELO + 70, P.y + P.h - 12);
    const antes = p.paso; p.paso += p.v * dt; if (Math.floor(antes / 62) !== Math.floor(p.paso / 62)) pasito();
    for (const c of J.cosas) { const q = Math.hypot(p.x - c.x, (p.y - c.y) * 1.3); if (q < c.r + 22 && p.golpe > 0.9) { p.golpe = 0; p.v = 0; c.salta = 0; const g = Math.atan2(p.y - c.y, p.x - c.x); p.gx = Math.cos(g) * 420; p.gy = Math.sin(g) * 320; J.sustos++; tiembla = 14; clonc(); nubes(c.x, c.y - 20, 8, '#cfc8d8'); grita(['¡CLONC!', '¡AY!', '¡POC!'][J.sustos - 1] ?? '¡CLONC!', c.x, c.y - 120); if (J.sustos >= SUSTOS) { cambia('despierta'); J.porque = 'HA DESPERTADO'; } } }
    if (J.fase === 'anda' && d < CAZA && p.golpe > 0.5) { if (enMeta()) cambia('gana'); else { cambia('aqui'); } }
    if (J.fase === 'anda' && J.lejos > 2.6) { cambia('despierta'); J.porque = 'SE LE HA IDO EL OLOR'; }
    if ((J.habla -= dt) < 0) { J.habla = entre(2.6, 4); J.dice = { texto: MURMURA[Math.floor(azar() * MURMURA.length)], t: 0 }; suena('suspiro', 0.18, 0.7); }
  }
  if (J.dice && (J.dice.t += dt) > 1.7) J.dice = null;
  if (J.fase === 'despierta') unaVez('ay', () => { nota(300, 0.5, 0.2, 700, 'square'); tiembla = 10; });
  if (J.fase === 'aqui') { unaVez('nam', () => { nota(200, 0.15, 0.25, 90, 'square'); grita('¡ÑAM!', p.x, p.y - 220, 60); }); if (J.t > 0.7) unaVez('pum', () => { suena('pedo', 0.9); tiembla = 24; nubes(p.x, p.y - 50, 34, '#9ab53a', 420); }); }
  if (J.fase === 'gana') {
    if (J.t > FIN.muerde) for (let i = 0; i < 3; i++) if (J.t > FIN.muerde + i * 0.32) unaVez('m' + i, () => { nota(190 + i * 20, 0.12, 0.25, 90, 'square'); grita('¡ÑAM!', META.x - 100 - i * 30, 300 + i * 30, 44); });
    if (J.t > FIN.tripas) unaVez('tripas', () => suena('tripas', 0.8)); if (J.t > FIN.pedo) unaVez('pedo', () => { suena('pedo', 1); tiembla = 30; nubes(META.x - 20, META.y - 40, 44, '#a7cf33', 520); });
    if (J.t > FIN.inhala && J.t < FIN.lleno) { unaVez('aire', () => soplo(1.5, 1, 900)); if (azar() < dt * 34 && J.t < FIN.lleno - 0.5) J.polvo.push({ x: META.x + entre(-120, 60), y: META.y - entre(0, 160), r: entre(12, 30), t: 0, d: 0.7, c: '#a7cf33', iman: true, vx: 0, vy: 0 }); }
    for (const q of J.polvo) if (q.iman) { q.x = mx(q.x, 560, dt * 5); q.y = mx(q.y, 330, dt * 5); }
    if (J.t > FIN.lleno) unaVez('lleno', () => { J.polvo = J.polvo.filter((q) => !q.iman); nota(300, 0.5, 0.2, 900, 'triangle'); grita(['¡QUÉ RICO!', '¡MÁS!', '¡QUE REVIENTO!'][noche], 560, 220, 60, '#d6f04e'); tiembla = 10; });
  }
  if (solo && ['gana', 'despierta', 'aqui'].includes(J.fase) && J.t > FIN.sigue + 0.6) toca();
}
/** Juega solo: lo lleva por delante de la nariz, rodeando lo que haya. */
function robot() {
  const p = J.p; let x = META.x - p.x, y = (META.y - p.y) * 1.1; const l = Math.hypot(x, y) || 1; x /= l; y /= l;
  for (const c of J.cosas) { const dx = p.x - c.x, dy = (p.y - c.y) * 1.3, d = Math.hypot(dx, dy); if (d < 185 && c.x > p.x - 70) { const f = ((185 - d) / 185) * 2.3, s = Math.abs(dy) < 14 ? (c.y > 540 ? -1 : 1) : Math.sign(dy); y += s * f; x += (dx / d) * f * 0.35; } }
  const k = Math.hypot(x, y) || 1, lejos = enMeta() ? 8 : 150; raton.x = p.x + (x / k) * lejos; raton.y = p.y - NARIZ + (y / k) * lejos;
}
function toca() { if (J.fase === 'gana' && J.t > FIN.sigue) empieza((noche + 1) % 3); else if ((J.fase === 'despierta' || J.fase === 'aqui') && J.t > 1.6) empieza(); }

// --- Dibujo ---
function luz(x, y, r, rgb, a) { const g = X.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); X.fillStyle = g; X.fillRect(x - r, y - r, r * 2, r * 2); }
const pies = (im, x, y, alto, { mira = 1, gira = 0, sx = 1, sy = 1 } = {}) => con(() => { X.translate(x, y); X.rotate(gira); X.scale(mira * sx, sy); const a = (alto * im.width) / im.height; X.drawImage(im, -a / 2, -alto, a, alto); });
const sombra = (x, y, a) => bola(x, y, a, a * 0.24, 'rgba(8,5,20,.5)');
function sala() {
  X.drawImage(I.pared, P.x, P.y - 170, P.w, (P.w * I.pared.height) / I.pared.width);
  for (let f = 0; f < 7; f++) for (let c = -1; c < 15; c++) { const y = SUELO + f * 60, k = 78; X.fillStyle = (f + c) % 2 ? '#8b7f8f' : '#6c6178'; X.fillRect(P.x + c * k, y, k + 1, 61); } X.fillStyle = '#3a2a24'; X.fillRect(P.x, SUELO - 10, P.w, 14);
  X.fillStyle = 'rgba(18,16,60,.56)'; X.fillRect(P.x, P.y, P.w, P.h); con(() => { X.globalCompositeOperation = 'lighter'; luz(250, 470, 300, '90,110,190', 0.22); });
}
function meta() {
  const k = 1 + Math.sin(T * 4) * 0.05; con(() => { X.globalCompositeOperation = 'lighter'; luz(META.x, META.y, 170, '190,230,80', 0.35); }); con(() => { X.translate(META.x, META.y); X.scale(k, 0.42 * k); X.lineWidth = 9; X.setLineDash([26, 16]); X.lineDashOffset = -T * 40; X.strokeStyle = '#d6f04e'; X.beginPath(); X.arc(0, 0, META.r, 0, 7); X.stroke(); });
  if (J.fase !== 'gana') { sombra(META.x + 30, META.y - 18, 60); pies(I.vater, META.x + 30, META.y - 12, 190, { mira: -1 }); }
}
function pansin() {
  const p = J.p; if (J.fase === 'gana') { const r = J.t > FIN.tripas && J.t < FIN.pedo ? Math.sin(T * 60) * 4 : 0, salto = J.t > FIN.pedo ? 60 * Math.exp(-(J.t - FIN.pedo) * 4) * Math.abs(Math.sin((J.t - FIN.pedo) * 12)) : 0; sombra(META.x, META.y, 86); pies(I.sentado, META.x + r, META.y + 4 - salto, 262, { mira: -1 }); return; }
  if (J.fase === 'aqui' && J.t > 0.7) { sombra(p.x, p.y, 70); pies(I.verde, p.x + Math.sin(T * 50) * 3, p.y, 215, { mira: p.mira }); return; }
  if (J.fase === 'despierta') { sombra(p.x, p.y, 62); pies(I.despierto, p.x, p.y - 40 * Math.exp(-J.t * 5), 205, { mira: p.mira }); return; }
  const anda = cl(p.v / 120), b1 = Math.sin((p.paso / 62) * PI), inclina = 0.1 * p.mira * anda; sombra(p.x, p.y, 60);
  pies(I.anda, p.x, p.y - Math.abs(b1) * 9 * anda, 205, { mira: p.mira, gira: b1 * 0.07 * anda + inclina + (p.golpe < 0.5 ? Math.sin(p.golpe * 40) * 0.2 : 0), sy: 1 + Math.sin(T * 2) * 0.012 });
  for (let i = 0; i < 3; i++) { const q = (T * 0.45 + i / 3) % 1; con(() => { X.globalAlpha = 1 - q; letras('Z', p.x - p.mira * (26 + q * 44) + Math.sin(q * 7) * 8, p.y - 206 - q * 66, 20 + q * 22, '#d6e0ff'); }); }
  if (J.fase === 'anda' && J.lejos > 0.5) letras('¿?', p.x, p.y - 250 + Math.sin(T * 12) * 4, 54, '#ff9b7a');
}
function bocata() {
  if (J.fase === 'gana' || (J.fase === 'aqui' && J.t > 0.1)) { if (J.fase === 'gana' && J.t < FIN.muerde + 0.96) { const q = Math.max(0, Math.floor((J.t - FIN.muerde) / 0.32) + 1), a = 96 * (1 - q * 0.28); X.drawImage(I.bocata, 0, 0, I.bocata.width * (1 - q * 0.28), I.bocata.height, META.x - 46, META.y - 186, a, 77); } return; }
  const { x, y } = J.s, d = distancia(), cerca = J.fase === 'anda' && d < CAZA + 42, p = J.p;
  // El olor, mientras lo alcance
  if (d < HUELE && J.fase !== 'despierta') con(() => { X.globalAlpha = 0.75; for (const o of [-9, 9]) { const q = new Path2D(), nx = p.x + p.mira * 16, ny = p.y - 142; for (let i = 0; i <= 20; i++) { const u = i / 20, l = Math.sin(u * 13 - T * 8 + o) * 9 * Math.sin(u * PI); q[i ? 'lineTo' : 'moveTo'](mx(x - 10, nx, u) + l * 0.4, mx(y, ny, u) + l + o * 0.5); } trazo(q, 7, '#b7dc4a'); } });
  // Colgado de un palo, como la zanahoria del burro
  trazo(new Path2D(`M${x + 210} ${y - 128} L${x + 4} ${y - 92}`), 16, K); trazo(new Path2D(`M${x + 210} ${y - 128} L${x + 4} ${y - 92}`), 8, '#b07a3c'); trazo(new Path2D(`M${x + 4} ${y - 92} Q${x + Math.sin(T * 3) * 6} ${y - 60} ${x} ${y - 26}`), 4, '#f3e6c8');
  con(() => { X.globalCompositeOperation = 'lighter'; luz(x, y, cerca ? 120 : 84, cerca ? '255,90,60' : '230,255,120', 0.4); }); con(() => { X.translate(x + (cerca ? Math.sin(T * 55) * 3 : 0), y); X.rotate(Math.sin(T * 3) * 0.1); X.drawImage(I.bocata, -50, -40, 100, 80); });
}
function final() {
  const t = J.t, e = ['carga', 'carga', 'lleno'][noche]; if (t < FIN.inhala - 0.3) return; const a = se(t, FIN.inhala - 0.3, FIN.inhala + 0.1), u = se(t, FIN.inhala, FIN.lleno), g = [0.8, 1, 1.25][noche] * mx(0.72, 1, u), im = u < 0.96 ? I[noche ? 'carga' : 'vacio'] : I[e], alto = 250 * g * (u > 0.96 ? 1 + 0.12 * Math.exp(-(t - FIN.lleno) * 5) : 1);
  con(() => { X.globalAlpha = a; X.globalCompositeOperation = 'lighter'; luz(560, 400, 260, '200,240,70', 0.35 * u); }); con(() => { X.globalAlpha = a; pies(im, 560 + Math.sin(T * 40) * 3 * u, 530, alto); });
}
function pinta() {
  X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; X.drawImage(I.marco, 0, 0, 1280, 720); const caja = new Path2D(); caja.roundRect(P.x, P.y, P.w, P.h, 18); const p = J.p, v = NOCHES[noche];
  con(() => { X.clip(caja); X.translate(Math.sin(T * 91) * tiembla * 0.6, Math.cos(T * 77) * tiembla * 0.6); sala(); meta();
    const capas = [...J.cosas.map((c) => [c.y, () => { sombra(c.x, c.y, c.r); const s = 30 * Math.exp(-c.salta * 5) * Math.abs(Math.sin(c.salta * 14)); const alto = { cubo: 96, paloma: 84, gallina: 112 }[c.k]; pies(I[c.k], c.x, c.y + 6 - s, alto, { mira: c.ay ? Math.sign(Math.cos(T * 1.15 + c.i * 2)) || 1 : 1, gira: s / 90 }); }]), [J.fase === 'gana' ? META.y : p.y, pansin]]; capas.sort((a, b) => a[0] - b[0]).forEach(([, f]) => f());
    if (v.oscuro && J.fase !== 'gana') { const o = oscura.getContext('2d'); o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, 1280, 720); o.fillStyle = `rgba(4,3,18,${v.oscuro})`; o.fillRect(0, 0, 1280, 720); o.globalCompositeOperation = 'destination-out'; for (const [x, y, r] of [[J.s.x, J.s.y + 50, 250], [META.x, META.y - 40, 130], [p.x, p.y - 100, 130]]) { const g = o.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.55, 'rgba(0,0,0,.8)'); g.addColorStop(1, 'rgba(0,0,0,0)'); o.fillStyle = g; o.fillRect(x - r, y - r, r * 2, r * 2); } X.drawImage(oscura, 0, 0); }
    bocata(); if (J.fase === 'gana') final();
    for (const q of J.polvo) con(() => { X.globalAlpha = 0.8 * (1 - q.t / q.d); if (q.c === '#cfc8d8') bola(q.x, q.y, q.r, q.r * 0.8, q.c); else { const r = q.r * (1.6 + q.t * 2); X.drawImage(I.nube, q.x - r, q.y - r, r * 2, r * 2); } });
  }); tiembla *= 0.88; trazo(caja, 6, K);
  if (J.fase === 'entra' || J.fase === 'anda') { for (let i = 0; i < SUSTOS; i++) con(() => { X.globalAlpha = i < SUSTOS - J.sustos ? 1 : 0.22; letras('Z', 56 + i * 34, 216, 36, '#d6e0ff'); }); if (noche === 0) letras(enMeta() ? '¡Ahora, dale el bocata!' : J.t < 5 || J.fase === 'entra' ? 'Llévalo hasta el váter sin que lo cace antes' : '', 566, 672, 32); }
  if (J.dice && J.fase === 'anda') con(() => { X.globalAlpha = cl(J.dice.t * 6) * cl((1.7 - J.dice.t) * 4); letras(J.dice.texto, cl(p.x, 190, 920), p.y - 268, 28, '#d6e0ff'); });
  if (J.fase === 'entra') grito('¡NO LO DESPIERTES!', J.t, 0, 1, 566, 360, 80, ORO); for (const g of J.gritos) grito(g.texto, g.t, 0, 1, g.x, g.y, g.f, g.c);
  if (J.fase === 'gana' && J.t > FIN.sigue) letras(noche < 2 ? 'Toca para la noche siguiente' : 'Ventosín, cargado. Toca para volver a empezar', 566, 664, 30);
  const mal = J.fase === 'despierta' ? J.porque : J.fase === 'aqui' ? '¡AQUÍ NO, PANSIN!' : null; if (mal && J.t > 1.2) { con(() => { X.globalAlpha = 0.55 * se(J.t, 1.2, 1.6); X.fillStyle = '#0a0412'; X.fill(caja); }); letras(mal, 566, 400, 74, '#ff9b7a'); letras('Toca para repetir', 566, 466, 30); }
}
const oscura = document.createElement('canvas'); oscura.width = 1280; oscura.height = 720;

// --- Control ---
async function enciende() { if (encendido) return; encendido = true; ac = new AudioContext(); general = ac.createGain(); general.gain.value = mudo ? 0 : 1; general.connect(ac.destination); Object.defineProperty(ac, 'destination', { value: general }); empieza(); await Promise.all(Object.entries(SON).map(async ([k, s]) => { V[k] = await ac.decodeAudioData(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer); })); grillos = ac.createBufferSource(); const g = ac.createGain(); g.gain.value = 0.12; grillos.buffer = V.grillos; grillos.loop = true; grillos.connect(g).connect(general); grillos.start(); }
const donde = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) * 1280) / r.width, ((e.clientY - r.top) * 720) / r.height - (e.pointerType === 'touch' ? 70 : 0)]; };
cv.onpointermove = (e) => { if (!solo) [raton.x, raton.y] = donde(e); }; cv.onpointerdown = (e) => { if (!encendido) { enciende(); return; } if (!solo) [raton.x, raton.y] = donde(e); toca(); };
const nav = document.querySelector('nav'), boton = (texto, f) => { const b = document.createElement('button'); b.textContent = texto; b.onclick = () => { if (!encendido) enciende(); f(b); }; nav.append(b); };
NOCHES.forEach((v, i) => boton(v.nombre, () => empieza(i))); boton('Silenciar', (b) => { mudo = !mudo; b.textContent = mudo ? 'Con sonido' : 'Silenciar'; general.gain.value = mudo ? 0 : 1; });
boton('Que juegue solo', (b) => { solo = !solo; b.textContent = solo ? 'Juego yo' : 'Que juegue solo'; empieza(); }); boton('Ver el final', () => { J.p.x = META.x; J.p.y = META.y; cambia('gana'); });
let antes = performance.now();
function paso(ahora) { const dt = Math.min(0.033, (ahora - antes) / 1000); antes = ahora; if (!window.MANUAL) { if (encendido) mueve(dt); pinta(); if (!encendido) { X.fillStyle = '#10152ecc'; X.fillRect(0, 0, 1280, 720); letras('Toca para empezar, con sonido', 640, 360, 54); } } requestAnimationFrame(paso); }
window.prueba = { empieza: (n, s) => { encendido = true; window.MANUAL = true; solo = s; empieza(n); }, avanza: (seg, ve) => { for (let i = 0; i < Math.round(seg * 60); i++) mueve(1 / 60); if (ve) { tiembla = Math.min(tiembla, 4); pinta(); } } };
Promise.all([...Object.entries(IMG).map(([k, s]) => new Promise((ok, mal) => { const i = new Image(); i.onload = () => { I[k] = i; ok(); }; i.onerror = () => mal(Error(k)); i.src = s; })), document.fonts.load('40px R')]).then(() => { empieza(0); window.LISTO = true; requestAnimationFrame(paso); });
