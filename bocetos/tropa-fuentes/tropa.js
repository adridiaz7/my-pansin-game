// Boceto jugable: la Tropa Tostada dispara sin parar y no acierta nunca. Una sola regla: dale un sartenazo a los tiros que vienen hacia ti, y se los devuelves.
const P = { x: 24, y: 184, w: 1084, h: 512 }, MURO = 560, AZUL = '#3f9dff', CHISPAS = ['#fff6d8', '#ffd27a', '#ff8a5c'], MIGAS = ['#c98b3c', '#8a5a2a', '#3a2418'];
/** Los tres esbirros de una ronda. `aviso`: lo que tarda en llegar un tiro bueno; `cada`: cuánto pasa entre ellos; `finta`: cuántos se desvían solos. */
const NIVELES = [
  { nombre: '1. El recluta', x: [566], meta: 4, aviso: 1.55, cada: 1.3, rafaga: 1, finta: 0, malo: 0.2 },
  { nombre: '2. La pareja', x: [360, 772], meta: 6, aviso: 1.3, cada: 1, rafaga: 1, finta: 0, malo: 0.13 },
  { nombre: '3. El sargento', x: [310, 580, 850], meta: 8, aviso: 1.1, cada: 1.25, rafaga: 2, finta: 0.3, malo: 0.1 },
];
/** El final, en segundos: salen corriendo, uno se da con la puerta, y se oye al jefe. */
const FIN = { corre: 0.5, golpe: 1.35, oscuro: 2.1, cuenta: 3.1, sigue: 4.4 };
/** La primera vez, el tiro se queda quieto delante de ti hasta que le das. */
let aprendido = false, quieto = null, aguja = 0;
const raton = { x: 720, y: 600 }, sarten = { x: 720, y: 620, golpe: 9 };
let nivel = 0, solo = false, J, tiembla = 0, encendido = false, mudo = false, general = null;
const azar = Math.random, entre = (a, b) => a + azar() * (b - a), elige = (v) => v[Math.floor(azar() * v.length)];

function empieza(n = nivel) {
  nivel = n; const v = NIVELES[n];
  J = { fase: 'entra', t: 0, vidas: 3, dadas: 0, fallados: 0, tiros: [], marcas: [], chispas: [], gritos: [], hechos: {}, bueno: 0.7, malo: 0, dolor: 9, muro: 9, taza: { rota: false },
    tropa: v.x.map((x, i) => ({ x, i, jefe: n === 2 && i === 1, k: n === 2 && i === 1 ? 1 : 0.86, asoma: 0, retroceso: 9, mareo: 0, susto: 9, apunta: 0, giro: 0 })) };
  quieto = null; if (n === 0) aprendido = false;
  // Los panes, como sacos: tres filas a tresbolillo y, encima, montones con huecos por donde se asoman
  J.panes = []; const pon = (x, y) => J.panes.push({ x, y: y + entre(-4, 4), a: entre(-0.07, 0.07), da: azar() < 0.5 ? -1 : 1 });
  for (let x = P.x + 70; x < P.x + P.w; x += 128) if (v.x.every((s) => Math.abs(s - x) > 108) && x > P.x + 190) { pon(x, 512); if (azar() < 0.5) pon(x + 30, 482); }
  for (const [y, des] of [[548, 10], [596, 78], [646, 18]]) for (let x = P.x + des; x < P.x + P.w + 90; x += 142) pon(x, y);
}
const unaVez = (k, f) => { if (!J.hechos[k]) { J.hechos[k] = true; f(); } };
const cambia = (f) => { J.fase = f; J.t = 0; J.hechos = {}; };
const grita = (texto, x, y, f = 40, c = ORO) => J.gritos.push({ texto, x: cl(x, P.x + 120, P.x + P.w - 120), y: Math.max(P.y + 40, y), f, c, t: 0 });
function revienta(x, y, n, fuerza, colores) { for (let i = 0; i < n; i++) { const a = azar() * 2 * PI, v = fuerza * (0.3 + azar()); J.chispas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, t: 0, d: 0.3 + azar() * 0.4, c: colores[i % colores.length], w: 2 + azar() * 4 }); } }

// --- Sonido ---
const piu = () => nota(entre(1300, 1700), 0.13, 0.035, 260, 'square');
const clonc = (v = 1) => { nota(620, 0.5, 0.22 * v, 560, 'triangle'); nota(1480, 0.35, 0.08 * v, 1400); };
const tras = () => { soplo(0.16, 0.8, 1400); nota(190, 0.2, 0.2, 60, 'triangle'); };

// --- Los soldados: el cuerpo y, aparte, el brazo del rodillo, que salta al disparar ---
const HOMBRO = [70, 138], BOCA = [79, 6], CABEZA = [168, 62];
let piezas = null;
function prepara3() {
  const hoja = (filtro, bigote) => {
    const im = I.soldado, l = (f) => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.filter = filtro; f(x); return c; };
    const corte = new Path2D('M0 0 H92 V60 L66 112 L70 158 H0 Z');
    return { brazo: l((x) => { x.clip(corte); x.drawImage(im, 0, 0); }), cuerpo: l((x) => { x.drawImage(im, 0, 0); x.filter = 'none'; x.globalCompositeOperation = 'destination-out'; x.fill(corte); x.globalCompositeOperation = 'source-over'; if (bigote) { trazo(new Path2D('M150 103 Q164 92 173 101 Q184 92 198 103'), 11, K, x); trazo(new Path2D('M152 102 Q164 95 173 102 Q184 95 196 102'), 5, '#6b4526', x); } }) };
  };
  piezas = { raso: hoja('none', false), jefe: hoja('sepia(.55) saturate(1.5) brightness(.8)', true) };
}
/** De un punto del dibujo del soldado a la pantalla. El brazo va por su cuenta. */
function punto(s, [px, py], brazo = false) {
  let x = px, y = py; if (brazo) { const a = giraBrazo(s), dx = px - HOMBRO[0], dy = py - HOMBRO[1]; x = HOMBRO[0] + dx * Math.cos(a) - dy * Math.sin(a); y = HOMBRO[1] + dx * Math.sin(a) + dy * Math.cos(a); }
  const c = Math.cos(s.giro), n = Math.sin(s.giro), u = (x - 168) * s.k, v = (y - 200) * s.k; return { x: s.x + u * c - v * n, y: suelo(s) + u * n + v * c };
}
const suelo = (s) => MURO - 20 + (1 - s.asoma) * 290 + Math.sin(T * 5 + s.i * 2) * 3;
const giraBrazo = (s) => s.apunta - 0.55 * Math.exp(-s.retroceso * 14);

function dispara(s, tiro) { s.retroceso = 0; s.apunta = entre(-0.25, 0.5); const o = punto(s, BOCA, true); J.tiros.push({ x0: o.x, y0: o.y, x: o.x, y: o.y, t: 0, s, ...tiro }); piu(); }
/** Uno malo: al techo, a la pared, al pan, a la taza o al compañero. */
function falla(s) {
  const otros = J.tropa.filter((o) => o !== s && o.asoma > 0.9 && !o.mareo), d = azar(); J.fallados++;
  if (otros.length && d < 0.07) { const o = elige(otros), c = punto(o, CABEZA); dispara(s, { X: c.x, Y: c.y, d: 0.2, da: o }); }
  else if (!J.taza.rota && d < 0.11) dispara(s, { X: 1008, Y: MURO - 58, d: 0.24, taza: true });
  else if (d < 0.3) dispara(s, { X: entre(P.x + 30, P.x + P.w - 30), Y: entre(MURO - 10, MURO + 70), d: 0.2, muro: true });
  else dispara(s, { X: elige([entre(P.x, P.x + 200), entre(P.x, P.x + P.w), entre(P.x + P.w - 200, P.x + P.w)]), Y: entre(P.y + 4, MURO - 140), d: entre(0.18, 0.34) });
}
/** Uno bueno: crece hacia ti. Nunca cae encima de otro. */
function acierta(retraso = 0) {
  const v = NIVELES[nivel], vivos = J.tropa.filter((s) => s.asoma > 0.9 && !s.mareo); if (!vivos.length) return false;
  const llegan = J.tiros.filter((t) => t.hacia); let X, Y, n = 0; do { X = entre(P.x + 130, P.x + P.w - 130); Y = entre(P.y + 150, P.y + P.h - 90); } while (++n < 30 && llegan.some((t) => Math.hypot(t.X - X, t.Y - Y) < 210));
  dispara(elige(vivos), { X, Y, d: v.aviso, hacia: true, finta: azar() < v.finta ? elige([-1, 1]) : 0, t: -retraso }); return true;
}
function toca(x, y) {
  raton.x = x; raton.y = y; if (J.fase === 'entra' || J.fase === 'pelea') { Object.assign(sarten, { x, y, golpe: 0 }); soplo(0.14, 0.35, 900); }
  if (J.fase === 'entra' || J.fase === 'pelea') {
    const t = J.tiros.filter((t) => t.hacia && t.t / t.d > 0.12 && Math.hypot(t.x - x, t.y - y) < Math.max(85, t.r + 45)).sort((a, b) => b.t / b.d - a.t / a.d)[0]; if (!t) return;
    const c = punto(t.s, CABEZA); revienta(t.x, t.y, 14, 520, ['#9fd0ff', '#fff6d8']); nota(500, 0.16, 0.16, 1500, 'triangle'); soplo(0.12, 0.5, 2400); tiembla = 7; clonc(0.8); J.destello = { x: t.x, y: t.y, t: 0 }; if (quieto) { quieto = null; aprendido = true; }
    Object.assign(t, { hacia: false, vuelve: true, x0: t.x, y0: t.y, X: c.x, Y: c.y, t: 0, d: 0.2 });
  } else if (J.fase === 'gana' && J.t > FIN.sigue) empieza((nivel + 1) % 3); else if (J.fase === 'pierde' && J.t > 1.2) empieza();
}
function llega(t) {
  if (t.vuelve) { J.dadas++; t.s.mareo = 1.1; t.s.susto = 0; clonc(); tiembla = 9; revienta(t.X, t.Y, 22, 620, CHISPAS); grita(elige(['¡CLONC!', '¡DEVUELTO!', '¡TOMA!', '¡COLADOR!']), t.X, t.Y - 90, 46); return; }
  if (t.hacia) { J.vidas--; J.dolor = 0; tiembla = 20; tras(); revienta(t.X, t.Y, 34, 760, MIGAS); J.marcas.push({ x: t.X, y: t.Y, r: 46, t: 0, cerca: true }); return; }
  revienta(t.X, t.Y, 5, 260, t.muro ? MIGAS : CHISPAS);
  if (t.da) { if (t.da.asoma > 0.5) { t.da.mareo = 0.7; t.da.susto = 0; clonc(0.6); grita(elige(['¡QUE SOY YO!', '¡AY!', '¡GARCÍA!']), t.X, t.Y - 80, 34, '#ff9b7a'); } return; }
  if (t.taza) { J.taza.rota = true; revienta(t.X, t.Y, 16, 420, ['#f4ead8', '#5a3420']); nota(2100, 0.2, 0.1, 1500, 'triangle'); return; }
  if (t.muro) J.muro = 0; J.marcas.push({ x: t.X, y: t.Y, r: entre(6, 11), t: 0, muro: t.muro }); if (J.marcas.length > 90) J.marcas.shift();
}

// --- Reglas y movimiento ---
function mueve(dt) {
  aguja += dt; sarten.golpe += dt; { const u = 1 - Math.exp(-dt * 22); sarten.x = mx(sarten.x, raton.x, u); sarten.y = mx(sarten.y, raton.y, u); } if (J.destello) J.destello.t += dt;
  if (quieto) { if (solo && (quieto.espera = (quieto.espera ?? 0) + dt) > 1.2) toca(quieto.x, quieto.y); return; }
  T += dt; J.t += dt; J.dolor += dt; J.muro += dt; const v = NIVELES[nivel];
  for (const s of J.tropa) {
    s.retroceso += dt; s.susto += dt; s.mareo = Math.max(0, s.mareo - dt);
    const fuera = J.fase === 'gana' ? 1 : s.mareo > 0.15 ? 0.52 : J.fase === 'entra' && J.t < s.i * 0.18 ? 0 : 1;
    s.asoma += (fuera - s.asoma) * (1 - Math.exp(-dt * 11)); s.giro += ((s.mareo > 0 ? Math.sin(T * 22) * 0.16 : 0) - s.giro) * (1 - Math.exp(-dt * 14));
  }
  if (J.fase === 'entra') { if (J.t > 0.3) unaVez('alto', () => { const s = J.tropa[J.tropa.length >> 1]; grita(['¡ALTO! ¡DE AQUÍ NO PASAS!', '¡NI UN PASO MÁS!', '¡A FORMAR! ¡CERRADLE EL PASO!'][nivel], s.x, 322, 42, '#fff6d8'); nota(260, 0.25, 0.1, 340, 'square'); }); if (J.t > 2.1) cambia('pelea'); }
  if (J.fase === 'pelea') {
    if ((J.malo -= dt) < 0) { J.malo = v.malo * entre(0.5, 1.6); const vivos = J.tropa.filter((s) => s.asoma > 0.9 && !s.mareo); if (vivos.length) falla(elige(vivos)); }
    const faltan = v.meta - J.dadas - J.tiros.filter((t) => t.vuelve).length;
    if ((J.bueno -= dt) < 0 && faltan > 0) { J.bueno = v.cada; for (let i = 0; i < Math.min(v.rafaga, faltan); i++) if (!acierta(i * 0.32)) J.bueno = 0.2; }
  }
  for (const t of J.tiros) {
    t.t += dt; if (t.t < 0) continue; const u = cl(t.t / t.d), e = t.hacia ? u ** 1.7 : u; t.ax = t.x; t.ay = t.y; t.x = mx(t.x0, t.X, e); t.y = mx(t.y0, t.Y, e); t.r = t.hacia ? mx(7, 54, e) : 5;
    if (t.hacia && !aprendido && u > 0.5) { if (nivel === 0) { quieto = t; nota(700, 0.3, 0.1, 1100); } else aprendido = true; }
    if (t.hacia && t.finta && u > 0.6) { t.hacia = false; t.huye = true; t.vx = t.finta * 1500; t.vy = -500; J.fallados++; soplo(0.25, 0.4, 1700); }
    if (t.huye) { t.hx = (t.hx ?? 0) + t.vx * dt; t.hy = (t.hy ?? 0) + t.vy * dt; t.x += t.hx; t.y += t.hy; t.r = 34; if (t.x < P.x - 80 || t.x > P.x + P.w + 80) t.fin = true; }
    else if (u >= 1) { t.fin = true; if (J.fase === 'pelea' || !t.hacia) llega(t); }
  }
  J.tiros = J.tiros.filter((t) => !t.fin);
  if (J.fase === 'pelea' && J.vidas <= 0) { cambia('pierde'); J.tiros = []; nota(300, 0.9, 0.2, 70, 'sawtooth'); }
  if (J.fase === 'pelea' && J.dadas >= v.meta) { cambia('gana'); J.tiros = []; }
  if (J.fase === 'gana') {
    unaVez('grito', () => grita('¡RETIRADA!', 566, 300, 74)); if (J.t > FIN.corre) unaVez('pies', () => suena('pies', 0.5, 1.5));
    const ultimo = J.tropa[J.tropa.length - 1];
    for (const s of J.tropa) if (J.t > FIN.corre) { const choca = s === ultimo && J.t > FIN.golpe; if (!choca) { s.x = s === ultimo ? mx(s.x, 1030, 1 - Math.exp(-dt * 7)) : s.x + dt * 1100; s.giro = Math.sin(J.t * 24 + s.i) * 0.13; } else { unaVez('puerta', () => { clonc(1.3); tiembla = 14; const c = punto(s, CABEZA); revienta(c.x + 50, c.y, 20, 500, CHISPAS); grita('¡CLONC!', 960, 300, 50); }); s.giro = mx(s.giro, -1.5, 1 - Math.exp(-dt * 8)); s.asoma = mx(s.asoma, -0.5, 1 - Math.exp(-dt * 9)); } }
    if (J.t > FIN.oscuro) unaVez('aire', () => suena('respira', 1));
  }
  for (const c of J.chispas) { c.t += dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 900 * dt; } J.chispas = J.chispas.filter((c) => c.t < c.d);
  for (const m of J.marcas) m.t += dt; J.marcas = J.marcas.filter((m) => !m.cerca || m.t < 1.6);
  for (const g of J.gritos) g.t += dt; J.gritos = J.gritos.filter((g) => g.t < 0.9);
  if (solo && !quieto) { const t = J.tiros.find((t) => t.hacia && t.t / t.d > 0.5); if (t) toca(t.x, t.y); if (J.fase === 'gana' && J.t > FIN.sigue + 0.8) toca(0, 0); }
}

// --- Dibujo ---
function luz(x, y, r, rgb, a) { const g = X.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); X.fillStyle = g; X.fillRect(x - r, y - r, r * 2, r * 2); }
function soldado(s, sombra = true) {
  const p = s.jefe ? piezas.jefe : piezas.raso;
  con(() => { X.translate(s.x, suelo(s)); X.rotate(s.giro); X.scale(s.k, s.k); X.translate(-168, -200); X.drawImage(p.cuerpo, 0, 0); con(() => { X.translate(...HOMBRO); X.rotate(giraBrazo(s)); X.translate(-HOMBRO[0], -HOMBRO[1]); X.drawImage(p.brazo, 0, 0); }); });
  if (s.mareo > 0) { const c = punto(s, [168, 8]); for (let i = 0; i < 3; i++) { const a = T * 7 + i * 2.1; letras('★', c.x + Math.cos(a) * 62, c.y + Math.sin(a) * 15, 26, ORO); } }
  if (s.retroceso < 0.06) { const o = punto(s, BOCA, true); con(() => { X.globalCompositeOperation = 'lighter'; luz(o.x, o.y, 62, '255,120,80', 0.9); }); }
}
function tiro(t) {
  if (t.t < 0) return; const c = t.vuelve ? AZUL : ROJO, rgb = t.vuelve ? '80,160,255' : '255,70,50';
  if (t.hacia || t.huye) {
    con(() => { X.globalCompositeOperation = 'lighter'; luz(t.x, t.y, t.r * 2.6, rgb, 0.75); }); bola(t.x, t.y, t.r, t.r, c); bola(t.x, t.y, t.r * 0.62, t.r * 0.62, '#fff4ee');
    if (t.hacia) { const u = cl(t.t / t.d); X.lineWidth = 7; X.strokeStyle = '#fff6d8'; X.beginPath(); X.arc(t.x, t.y, mx(t.r + 78, t.r + 8, u), 0, 7); X.stroke(); X.lineWidth = 3; X.strokeStyle = ROJO; X.stroke(); }
    return;
  }
  const d = Math.hypot(t.X - t.x0, t.Y - t.y0) || 1, l = Math.min(70, d * 0.6), q = new Path2D(); q.moveTo(t.x, t.y); q.lineTo(t.x - ((t.X - t.x0) / d) * l, t.y - ((t.Y - t.y0) / d) * l);
  con(() => { X.globalCompositeOperation = 'lighter'; X.globalAlpha = 0.45; trazo(q, t.vuelve ? 26 : 15, c); }); trazo(q, t.vuelve ? 12 : 7, c); trazo(q, t.vuelve ? 6 : 3, '#fff');
}
/** La trinchera: panes amontonados como sacos, un cartel clavado y la taza de alguien encima. */
function trinchera() {
  const k = 3 * Math.exp(-J.muro * 12) * Math.sin(J.muro * 70); con(() => { X.translate(k, 0); 
    const c = { x: P.x + 104, y: 430 }; con(() => { X.translate(c.x, c.y); X.rotate(-0.05); trazo(new Path2D('M0 20 V150'), 26, K); trazo(new Path2D('M0 20 V150'), 14, '#8a5a2a'); X.drawImage(I.cartel, 0, 96, 224, 176, -84, -66, 168, 120); letras('NO', 0, -24, 34, ORO); letras('PASARÁS', 0, 14, 34, ORO); });
    for (const p of J.panes) con(() => { X.translate(p.x, p.y + 30); bola(0, 30, 84, 16, 'rgba(10,5,4,.55)'); X.rotate(p.a); X.scale(p.da, 1); X.drawImage(I.pan, -88, -42, 176, 84); }); });
  if (!J.taza.rota) X.drawImage(I.taza, 966, MURO - 92, 84, 69);
}
function quemadura(m) { con(() => { X.globalAlpha = m.cerca ? cl(1.6 - m.t) * 0.85 : 0.75; bola(m.x, m.y, m.r * 1.5, m.r * 1.3, '#1a0f0a'); bola(m.x, m.y, m.r * 0.8, m.r * 0.7, m.t < 0.5 ? '#ff7a3c' : '#4a2a18'); }); }
let fistol = null;
/** El puño del duelo, sin la barra: lo que asoma entre los dedos hace de mango de madera. */
function preparaPuno() { const c = document.createElement('canvas'); c.width = I.mano.width; c.height = I.mano.height; const x = c.getContext('2d'); x.drawImage(I.mano, 0, 500, 394, 261, 0, 500, 394, 261); x.clearRect(0, 672, 146, 89); fistol = c; }
function pintaSarten() {
  const s = sarten, g = s.golpe, pega = Math.exp(-g * 11), k = 1 + 0.24 * pega, a = -0.42 - 0.35 * pega + 0.12 * Math.exp(-g * 5) * Math.sin(g * 26);
  con(() => {
    X.translate(s.x, s.y); X.rotate(a); X.scale(k, k);
    trazo(new Path2D('M0 70 V226'), 40, K); trazo(new Path2D('M0 70 V226'), 27, '#a8692f'); trazo(new Path2D('M-6 80 V220'), 6, '#d09552');
    trazo(new Path2D('M0 66 V104'), 46, K); trazo(new Path2D('M0 66 V104'), 32, '#4b4f5c');
    con(() => { X.translate(-92 * 0.6, 168 - 560 * 0.6); X.scale(0.6, 0.6); forma('M296 742 L382 640 C560 760 700 900 860 1180 L560 1260 C500 1020 420 860 296 742 Z', '#c9bd9b', 9); trazo(new Path2D('M400 760 C520 880 590 1000 640 1180'), 10, '#a3967a'); X.drawImage(fistol, 0, 0); });
    bola(0, 0, 90, 90, '#3b3e4a', 7); bola(0, 0, 73, 73, '#17181f', 4);
    forma('M-6 -50 C22 -62 50 -42 46 -16 C64 0 50 34 26 32 C14 54 -22 54 -30 34 C-56 34 -62 4 -46 -10 C-52 -36 -28 -52 -6 -50 Z', '#f6efe0', 6); trazo(new Path2D('M-34 24 C-46 20 -50 6 -40 -4 M30 24 C42 18 46 6 40 -4'), 5, '#d3bf98'); bola(-1, -6, 23, 22, '#f2a51e', 5); bola(-8, -14, 8, 6, '#ffe08a');
    con(() => { X.lineWidth = 7; X.lineCap = 'round'; X.strokeStyle = '#7d8294'; X.beginPath(); X.arc(0, 0, 82, 3.5, 4.6); X.stroke(); });
  });
  const d = J.destello; if (d && d.t < 0.25) con(() => { const u = d.t / 0.25; X.globalCompositeOperation = 'lighter'; luz(d.x, d.y, 190, '170,210,255', 0.9 * (1 - u)); X.translate(d.x, d.y); X.fillStyle = `rgba(255,255,255,${1 - u})`; for (let i = 0; i < 4; i++) { X.rotate(PI / 4); const l = (i % 2 ? 80 : 150) * (0.6 + u), q = 9 * (1 - u); X.beginPath(); X.moveTo(-l, 0); X.lineTo(0, -q); X.lineTo(l, 0); X.lineTo(0, q); X.fill(); } });
}
/** La lección: todo se para y solo se ve el tiro que hay que devolver. */
function leccion() {
  const t = quieto; X.fillStyle = 'rgba(8,5,18,.62)'; X.fillRect(P.x, P.y, P.w, P.h); tiro(t);
  const r = 92 + Math.sin(aguja * 7) * 12; X.lineWidth = 9; X.strokeStyle = ORO; X.beginPath(); X.arc(t.x, t.y, r, 0, 7); X.stroke();
  const arriba = t.y > 440, y = arriba ? t.y - 168 : t.y + 150, x = cl(t.x, P.x + 300, P.x + P.w - 300); letras('¡DALE UN SARTENAZO!', x, y, 54 + Math.sin(aguja * 7) * 2, ORO); letras('Y se lo devuelves', x, y + 46, 30);
}
/** Lo que se ve al apagarse la luz: su silueta, más cerca con cada esbirro. */
function amenaza() {
  const t = J.t - FIN.oscuro; if (t < 0) return; const parpadeo = t < 0.5 ? (Math.sin(t * 60) > 0 ? 0.35 : 0.9) : 0.9; X.fillStyle = `rgba(3,2,10,${parpadeo})`; X.fillRect(P.x, P.y, P.w, P.h);
  const k = 1.02, x = 566, pies = MURO + 230, w = 376 * k, h = 606 * k, a = se(t, 0.35, 0.9), o = { x: x - w / 2 + 172 * k, y: pies - h + 97 * k };
  con(() => { X.globalAlpha = a; X.globalCompositeOperation = 'lighter'; luz(x, pies - h * 0.62, h * 0.72, '150,18,18', 0.42); }); con(() => { X.globalAlpha = a; X.filter = 'brightness(0) blur(2px)'; X.drawImage(I.jefe, x - w / 2, pies - h, w, h); X.filter = 'none'; X.globalCompositeOperation = 'lighter'; for (const d of [-24, 24]) luz(o.x + d * k, o.y, 13 * k + 4, '255,40,24', 0.7 * (Math.sin(t * 1.9) > -0.9 ? 1 : 0)); });
}
function escena() {
  X.drawImage(I.nave, 0, 90, 1280, 720, P.x - 60, P.y - 40, P.w + 120, 680); X.fillStyle = 'rgba(10,8,24,.38)'; X.fillRect(P.x, P.y, P.w, P.h);
  J.marcas.filter((m) => !m.muro && !m.cerca).forEach(quemadura); con(() => { X.beginPath(); X.rect(P.x, P.y - 50, P.w, MURO + 50 - P.y); X.clip(); J.tropa.forEach((s) => soldado(s)); }); X.fillStyle = '#1c1210'; X.fillRect(P.x - 20, MURO + 8, P.w + 40, 200); trinchera(); J.marcas.filter((m) => m.muro).forEach(quemadura);
  J.tiros.filter((t) => !t.hacia).forEach(tiro); J.tiros.filter((t) => t.hacia).sort((a, b) => a.t / a.d - b.t / b.d).forEach(tiro); J.marcas.filter((m) => m.cerca).forEach(quemadura);
  con(() => { X.globalCompositeOperation = 'lighter'; for (const c of J.chispas) { const u = 1 - c.t / c.d, q = new Path2D(); q.moveTo(c.x, c.y); q.lineTo(c.x - c.vx * 0.03, c.y - c.vy * 0.03); X.globalAlpha = u; if (MIGAS.includes(c.c)) X.globalCompositeOperation = 'source-over'; trazo(q, c.w * u, c.c); } });
  if (quieto) leccion(); if (J.fase === 'entra' || J.fase === 'pelea') pintaSarten();
  if (J.dolor < 0.35) { X.fillStyle = `rgba(255,59,48,${0.45 * (1 - J.dolor / 0.35)})`; X.fillRect(P.x, P.y, P.w, P.h); }
  if (J.fase === 'gana') amenaza();
}
function pinta() {
  const v = NIVELES[nivel]; X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; X.drawImage(I.fondo, 0, 0, 1280, 720);
  // El esbirro, en la cola como un cliente más
  con(() => { X.beginPath(); X.rect(0, 0, 1280, 160); X.clip(); X.translate(214, 168 + Math.sin(T * 3) * 2); X.scale(0.62, 0.62); X.translate(-168, -200); const p = nivel === 2 ? piezas.jefe : piezas.raso; X.drawImage(p.cuerpo, 0, 0); X.drawImage(p.brazo, 0, 0); });
  const caja = new Path2D(); caja.roundRect(P.x, P.y, P.w, P.h, 18); con(() => { X.clip(caja); X.translate(Math.sin(T * 91) * tiembla * 0.6, Math.cos(T * 77) * tiembla * 0.6); escena(); }); tiembla *= 0.87; trazo(caja, 6, K);
  columna({ frags: nivel + (J.fase === 'gana' && J.t > FIN.corre ? 1 : 0), bote: 2, vater: 1 });
  if (J.fase === 'entra' || J.fase === 'pelea') {
    for (let i = 0; i < v.meta; i++) bola(566 + (i - (v.meta - 1) / 2) * 38, 212, 13, 13, i < J.dadas ? ORO : '#3a3550', 5);
    for (let i = 0; i < 3; i++) con(() => { X.globalAlpha = i < J.vidas ? 1 : 0.22; X.drawImage(I.pan, 44 + i * 62, 196, 56, 26); });
    if (nivel === 0 && J.dadas < 2) if (!quieto && J.fase === 'pelea') letras('Devuélveles los que vienen hacia ti', 566, 668, 32);
  }
  if (J.fase === 'entra') grito('¡DEVUÉLVELOS!', J.t, 1.2, 0.9, 566, 400, 90, ORO);
  for (const g of J.gritos) grito(g.texto, g.t, 0, 0.9, g.x, g.y, g.f, g.c);
  if (J.fase === 'gana' && J.t > FIN.cuenta) { const dieron = 3 - J.vidas; letras(dieron ? `${J.fallados + dieron} disparos. ${dieron === 1 ? 'Uno' : 'Dos'}, de chiripa.` : `${J.fallados} disparos. Ni una.`, 566, 606, 50, ORO); if (J.t > FIN.sigue) letras(nivel < 2 ? 'Toca para el siguiente esbirro' : 'Y ahora, el jefe. Toca para volver a empezar', 566, 660, 28); }
  if (J.fase === 'pierde') { X.fillStyle = `rgba(10,4,18,${0.6 * se(J.t, 0.2, 0.7)})`; X.fill(caja); if (J.t > 0.5) { letras('TE HAN TOSTADO', 566, 400, 78, '#ff9b7a'); letras('Y mira que era difícil. Toca para repetir', 566, 470, 30); } }
}

// --- Control ---
async function enciende() { if (encendido) return; encendido = true; ac = new AudioContext(); general = ac.createGain(); general.gain.value = mudo ? 0 : 1; general.connect(ac.destination); Object.defineProperty(ac, 'destination', { value: general }); empieza(); await Promise.all(Object.entries(SON).map(async ([k, s]) => { V[k] = await ac.decodeAudioData(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer); })); }
const donde = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) * 1280) / r.width, ((e.clientY - r.top) * 720) / r.height]; };
cv.onpointermove = (e) => { if (!solo) [raton.x, raton.y] = donde(e); };
cv.onpointerdown = (e) => { if (!encendido) { enciende(); return; } toca(...donde(e)); };
const nav = document.querySelector('nav');
const boton = (texto, f) => { const b = document.createElement('button'); b.textContent = texto; b.onclick = () => { if (!encendido) enciende(); f(b); }; nav.append(b); };
NIVELES.forEach((v, i) => boton(v.nombre, () => empieza(i)));
boton('Silenciar', (b) => { mudo = !mudo; b.textContent = mudo ? 'Con sonido' : 'Silenciar'; general.gain.value = mudo ? 0 : 1; });
boton('Que juegue solo', (b) => { solo = !solo; b.textContent = solo ? 'Juego yo' : 'Que juegue solo'; empieza(); });
boton('Ver el final', () => { J.vidas = 3; J.fallados ||= 47; cambia('gana'); J.tiros = []; });
let antes = performance.now();
function paso(ahora) {
  const dt = Math.min(0.033, (ahora - antes) / 1000); antes = ahora; if (!window.MANUAL) { if (encendido) mueve(dt); pinta(); if (!encendido) { X.fillStyle = '#10152ecc'; X.fillRect(0, 0, 1280, 720); letras('Toca para empezar, con sonido', 640, 360, 54); } }
  requestAnimationFrame(paso);
}
/** Para las pruebas: partidas a tiempo simulado. */
window.prueba = { empieza: (n, s) => { encendido = true; window.MANUAL = true; solo = s; empieza(n); }, avanza: (seg, ve) => { for (let i = 0; i < Math.round(seg * 60); i++) mueve(1 / 60); if (ve) { tiembla = Math.min(tiembla, 4); pinta(); } }, estado: () => ({ nivel, fase: J.fase, t: J.t, vidas: J.vidas, dadas: J.dadas, fallados: J.fallados }) };
Promise.all([...Object.entries(IMG).map(([k, s]) => new Promise((ok, mal) => { const i = new Image(); i.onload = () => { I[k] = i; ok(); }; i.onerror = mal; i.src = s; })), document.fonts.load('40px R')]).then(() => { prepara3(); preparaPuno(); empieza(0); window.LISTO = true; requestAnimationFrame(paso); });
