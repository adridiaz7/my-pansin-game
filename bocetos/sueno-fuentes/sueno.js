// Boceto jugable: Pansin sueña con el bocata, que está en la otra punta. Camina solo; el jugador agarra los trastos y los lanza fuera del camino.
const P = { x: 24, y: 184, w: 1084, h: 512 }, CAMINO = 600, LIBRE = 92, SUSTOS = 3, LLEGA = 900;
/** `peso`: lo que tarda en seguir al dedo (más, antes) y cuánto impulso guarda al soltarlo. */
const PESO = { ligero: { sigue: 20, lanza: 1 }, pesado: { sigue: 3, lanza: 0.35 }, vivo: { sigue: 15, lanza: 0.8 } };
const COSAS = { pato: [104, 'ligero'], bota: [108, 'ligero'], cactus: [132, 'ligero'], tetera: [104, 'ligero'], sombrero: [98, 'ligero'], seta: [112, 'ligero'], queso: [100, 'ligero'], caja: [104, 'ligero'], cofre: [98, 'ligero'], piano: [172, 'pesado'], yunque: [112, 'pesado'], armario: [190, 'pesado'], tren: [152, 'pesado'], sofa: [122, 'pesado'], vaca: [122, 'vivo'], pollo: [122, 'vivo'], oveja: [110, 'vivo'] };
/** Cada sueño añade una sola regla. Un montón es una lista: de abajo arriba. */
const SUENOS = [
  { nombre: '1. Siesta', lema: '¡DESPEJA EL CAMINO!', pista: 'Agarra los trastos y lánzalos fuera', v: 62, tinte: null, cosas: [[290, 'pato'], [400, 'bota'], [505, 'cactus'], [610, 'tetera'], [712, 'sombrero'], [815, 'seta']] },
  { nombre: '2. Sueño profundo', lema: '¡ESTO PESA!', pista: 'Los montones, empezando por arriba', v: 62, tinte: 'rgba(40,40,130,.28)', cosas: [[290, 'queso'], [400, 'piano'], [535, ['cofre', 'caja', 'pato']], [660, 'yunque'], [765, 'bota'], [845, ['cofre', 'cactus']]] },
  { nombre: '3. Pesadilla', lema: '¡ESTÁN VIVOS!', pista: 'Si no los lanzas lejos, vuelven', v: 66, tinte: 'rgba(110,10,50,.4)', cosas: [[285, 'pollo'], [385, 'cactus'], [480, 'oveja'], [580, 'armario'], [690, 'vaca'], [780, ['cofre', 'pollo']], [865, 'oveja']] },
];
const FIN = { muerde: 0.25, corte: 1.35, tripas: 2.5, pedo: 3.5, inhala: 3.9, lleno: 5.2, sigue: 6 };
const MURMURA = ['Chorizooo...', 'Ven con papá...', 'Mmm... con picante...', 'No, Eloise, estoy a dieta...'];
let sueno = 0, solo = false, J, tiembla = 0, encendido = false, mudo = false, general = null, mano = null, prisa = 1;
const raton = { x: 0, y: 0 }, rastro = [], azar = Math.random, entre = (a, b) => a + azar() * (b - a);

function empieza(n = sueno) {
  sueno = n; mano = null; J = { fase: 'entra', t: 0, p: { x: 100, paso: 0, v: 0, golpe: 9 }, sustos: 0, habla: 1.5, dice: null, polvo: [], gritos: [], hechos: {}, lanzados: 0, cosas: [] };
  for (const [x, k] of SUENOS[n].cosas) { let z = 0, abajo = null; for (const c of [].concat(k)) { const [alto, tipo] = COSAS[c], o = { k: c, tipo, alto, ancho: (alto * I[c].width) / I[c].height, x, y: CAMINO, z, vx: 0, vy: 0, giro: 0, vg: 0, abajo, tocado: false, no: 9, fase: azar() * 6 }; J.cosas.push(o); z += alto * 0.86; abajo = o; } }
}
const cambia = (f) => { J.fase = f; J.t = 0; J.hechos = {}; mano = null; }, unaVez = (k, f) => { if (!J.hechos[k]) { J.hechos[k] = true; f(); } };
const grita = (texto, x, y, f = 46, c = ORO) => J.gritos.push({ texto, x: cl(x, P.x + 150, P.x + P.w - 150), y: Math.max(P.y + 50, y), f, c, t: 0 });
const nubes = (x, y, n, c, fuerza = 160) => { for (let i = 0; i < n; i++) J.polvo.push({ x: x + entre(-20, 20), y: y + entre(-20, 20), vx: entre(-1, 1) * fuerza, vy: entre(-1, 0.3) * fuerza, r: entre(14, 32), t: 0, d: entre(0.5, 1.1), c }); };
const clonc = () => { nota(520, 0.4, 0.22, 430, 'triangle'); nota(1300, 0.25, 0.08, 1200); };
/** El montón se coge por arriba: si algo se apoya en él, no sale. */
const encima = (o) => J.cosas.find((c) => c.abajo === o && !c.tocado), estorba = (o) => !o.fuera && o !== mano && Math.abs(o.y - CAMINO) < LIBRE && o.x > J.p.x - 20;

function agarra(x, y) {
  if (J.fase === 'gana' && J.t > FIN.sigue) { empieza((sueno + 1) % 3); return; } if (J.fase === 'despierta' && J.t > 1.6) { empieza(); return; }
  if (J.fase !== 'anda' && J.fase !== 'entra') return; Object.assign(raton, { x, y }); rastro.length = 0;
  const o = J.cosas.filter((c) => !c.fuera && Math.abs(c.x - x) < c.ancho / 2 + 20 && y < c.y - c.z + 18 && y > c.y - c.z - c.alto - 20).sort((a, b) => b.z - a.z || Math.abs(a.x - x) - Math.abs(b.x - x))[0]; if (!o) return;
  if (encima(o)) { o.no = 0; nota(150, 0.15, 0.2, 110, 'square'); grita('¡Primero, el de arriba!', o.x, o.y - o.z - o.alto - 110, 32, '#ff9b7a'); return; }
  o.y -= o.z; o.z = 0; o.tocado = true; o.abajo = null; o.dx = o.x - x; o.dy = o.y - y; o.vx = o.vy = 0; mano = o; nota(o.tipo === 'pesado' ? 120 : 420, 0.12, 0.12, o.tipo === 'pesado' ? 90 : 640, 'triangle');
}
function suelta() {
  const o = mano; mano = null; if (!o) return; const k = PESO[o.tipo].lanza, a = rastro[0], z = rastro[rastro.length - 1]; let vx = 0, vy = 0; if (a && z && z.t - a.t > 0.01) { vx = (z.x - a.x) / (z.t - a.t); vy = (z.y - a.y) / (z.t - a.t); }
  const v = Math.hypot(vx, vy), tope = Math.min(1, 2200 / (v || 1)); o.vx = vx * k * tope; o.vy = vy * k * tope; o.vg = (vx / 260) * k; if (v * k > 500) soplo(0.25, 0.5, 1100);
}

function mueve(dt) {
  T += dt; J.t += dt; const p = J.p, S = SUENOS[sueno]; p.golpe += dt;
  for (const q of J.polvo) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 1 - dt * 2; q.vy *= 1 - dt * 2; if (q.iman) { q.x = mx(q.x, 690, dt * 5); q.y = mx(q.y, 350, dt * 5); } } J.polvo = J.polvo.filter((q) => q.t < q.d);
  for (const g of J.gritos) g.t += dt; J.gritos = J.gritos.filter((g) => g.t < 1.05); if (solo) robot(dt);
  rastro.push({ x: raton.x, y: raton.y, t: T }); while (rastro.length > 2 && T - rastro[0].t > 0.09) rastro.shift();
  for (const o of J.cosas) {
    o.no += dt; if (o.fuera) continue;
    if (o === mano) { const u = 1 - Math.exp(-dt * PESO[o.tipo].sigue); o.x = mx(o.x, raton.x + o.dx, u); o.y = mx(o.y, raton.y + o.dy, u); o.giro = mx(o.giro, cl((raton.x + o.dx - o.x) / 300, -0.4, 0.4) + (o.tipo === 'vivo' ? Math.sin(T * 26) * 0.13 : 0), dt * 9); }
    else if (o.tocado) { o.x += o.vx * dt; o.y += o.vy * dt; const f = Math.exp(-dt * 1.7); o.vx *= f; o.vy *= f; o.giro += o.vg * dt; o.vg *= f;
      // Lo vivo, si se queda cerca, vuelve al camino por delante de Pansin
      if (o.tipo === 'vivo' && Math.hypot(o.vx, o.vy) < 90 && J.fase === 'anda') { o.anda = true; o.giro = mx(o.giro, 0, dt * 6); const meta = Math.max(o.x, p.x + 190); o.x += cl(meta - o.x, -1, 1) * 70 * dt; o.y += cl((CAMINO - o.y) / 8, -1, 1) * 84 * dt; } else o.anda = false; }
    // Se queda sin lo que lo sostenía: cae
    else if (o.z > 0 && !o.abajo) o.z = Math.max(0, o.z - 500 * dt);
    if (o !== mano && (o.x < P.x - o.ancho * 0.45 || o.x > P.x + P.w + o.ancho * 0.45 || o.y < P.y - 10 || o.y - o.alto > P.y + P.h - 20)) { o.fuera = true; J.lanzados++; nota(900, 0.12, 0.1, 1500, 'triangle'); }
    if (o.tipo === 'vivo' && o !== mano && !o.fuera && azar() < dt * 0.5) nota(entre(300, 500), 0.12, 0.05, entre(200, 300), 'sawtooth');
  }
  if (J.fase === 'entra' && J.t > 1.3) cambia('anda');
  if (J.fase === 'anda') {
    p.v = mx(p.v, p.golpe > 0.75 ? S.v * prisa : 0, 1 - Math.exp(-dt * 6)); p.x += p.v * dt; const antes = p.paso; p.paso += p.v * dt; if (Math.floor(antes / 34) !== Math.floor(p.paso / 34)) nota(130, 0.06, 0.05, 80, 'triangle');
    const o = J.cosas.filter(estorba).sort((a, b) => a.x - b.x)[0];
    if (o && o.x - p.x < 42 + o.ancho * 0.3) { p.golpe = 0; p.v = 0; J.sustos++; tiembla = 16; clonc(); nubes(o.x, CAMINO - 60, 9, 'polvo'); grita(['¡AY!', '¡CLONC!', '¡AUCH!'][J.sustos - 1] ?? '¡AY!', p.x + 40, CAMINO - 260); for (const c of J.cosas) if (!c.fuera && Math.abs(c.x - o.x) < 30 && Math.abs(c.y - CAMINO) < LIBRE) { c.tocado = true; c.y -= c.z; c.z = 0; c.abajo = null; c.vx = entre(200, 500); c.vy = -entre(1500, 1900); c.vg = 7; if (c === mano) mano = null; } if (J.sustos >= SUSTOS) cambia('despierta'); }
    if (J.fase === 'anda' && p.x > LLEGA) cambia('gana'); if ((J.habla -= dt) < 0) { J.habla = entre(2.8, 4.2); J.dice = { texto: MURMURA[Math.floor(azar() * MURMURA.length)], t: 0 }; suena('suspiro', 0.15, 0.7); }
  }
  if (J.dice && (J.dice.t += dt) > 1.7) J.dice = null; if (J.fase === 'despierta') unaVez('ay', () => { nota(300, 0.5, 0.2, 700, 'square'); });
  if (J.fase === 'gana') {
    for (let i = 0; i < 3; i++) if (J.t > FIN.muerde + i * 0.34) unaVez('m' + i, () => { nota(190 + i * 20, 0.12, 0.25, 90, 'square'); grita('¡ÑAM!', 880 - i * 40, 300 + i * 34, 52); });
    if (J.t > FIN.corte) unaVez('corte', () => { nota(1200, 0.3, 0.16, 500, 'triangle'); J.gritos = []; grita('¿Y MI BOCATA?', 330, 300, 50, '#ff9b7a'); }); if (J.t > FIN.tripas) unaVez('tripas', () => suena('tripas', 0.8));
    if (J.t > FIN.pedo) unaVez('pedo', () => { suena('pedo', 1); tiembla = 30; nubes(900, 560, 42, 'gas', 520); }); if (J.t > FIN.inhala && J.t < FIN.lleno - 0.4) { unaVez('aire', () => soplo(1.4, 1, 900)); if (azar() < dt * 34) J.polvo.push({ x: 900 + entre(-90, 70), y: 560 - entre(0, 130), vx: 0, vy: 0, r: entre(12, 28), t: 0, d: 0.7, c: 'gas', iman: true }); }
    if (J.t > FIN.lleno) unaVez('lleno', () => { J.polvo = []; nota(300, 0.5, 0.2, 900, 'triangle'); grita(['¡QUÉ RICO!', '¡MÁS!', '¡QUE REVIENTO!'][sueno], 690, 232, 56, '#d6f04e'); tiembla = 10; });
  }
  if (solo && ((J.fase === 'gana' && J.t > FIN.sigue + 0.6) || (J.fase === 'despierta' && J.t > 2.4))) agarra(0, 0);
}
/** Juega solo, con pausas de persona: coge el que toca y lo lanza hacia arriba. */
let espera = 0, tira = 0;
function robot(dt) {
  if (J.fase !== 'anda') return; espera -= dt; if (mano) { tira += dt; const v = mano.tipo === 'pesado' ? 620 : 2100; raton.y -= v * dt; if (raton.y < (mano.tipo === 'pesado' ? 60 : 330)) { suelta(); espera = 0.45; } return; }
  if (espera > 0) return; const o = J.cosas.filter(estorba).sort((a, b) => a.x - b.x || b.z - a.z)[0]; if (o && o.x - J.p.x < 430) { const q = encima(o) ? J.cosas.filter((c) => !c.fuera && Math.abs(c.x - o.x) < 4).sort((a, b) => b.z - a.z)[0] : o; tira = 0; agarra(q.x, q.y - q.z - q.alto / 2); }
}

// --- Dibujo ---
function luz(x, y, r, rgb, a) { const g = X.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); X.fillStyle = g; X.fillRect(x - r, y - r, r * 2, r * 2); }
const pies = (im, x, y, alto, { mira = 1, gira = 0, sy = 1 } = {}) => con(() => { X.translate(x, y); X.rotate(gira); X.scale(mira, sy); const a = (alto * im.width) / im.height; X.drawImage(im, -a / 2, -alto, a, alto); }), sombra = (x, y, a) => bola(x, y, a, a * 0.2, 'rgba(40,20,80,.35)');
function cielo() {
  const S = SUENOS[sueno], im = I.cielo, k = Math.max((P.w + 80) / im.width, 400 / im.height); X.drawImage(im, P.x - 40 + Math.sin(T * 0.2) * 20, P.y - 20, im.width * k, im.height * k); pies(I.luna, 860, 330 + Math.sin(T * 0.8) * 6, 120);
  X.fillStyle = '#8fa6d8'; X.fillRect(P.x - 30, 462, P.w + 60, 260); const f = I.suelo; X.drawImage(f, f.width * 0.07, f.height * 0.12, f.width * 0.86, f.height * 0.76, P.x - 30, 470, P.w + 60, 250); if (S.tinte) { X.fillStyle = S.tinte; X.fillRect(P.x, P.y, P.w, P.h); }
  for (let i = 0; i < 9; i++) { const x = P.x + 40 + i * 132; X.drawImage(I.nubecita, x - 80 + Math.sin(T * 0.7 + i) * 8, 436 + (i % 2) * 10, 170, 92); }
  // El camino por el que va
  con(() => { X.globalAlpha = 0.5; X.setLineDash([22, 22]); X.lineDashOffset = -T * 40; X.lineWidth = 8; X.strokeStyle = '#fff6d8'; X.beginPath(); X.moveTo(J.p.x + 50, CAMINO + 6); X.lineTo(930, CAMINO + 6); X.stroke(); });
}
function premio() { if (J.fase === 'gana' && J.t > FIN.muerde + 1) return; const q = J.fase === 'gana' ? Math.max(0, Math.floor((J.t - FIN.muerde) / 0.34) + 1) : 0, k = 1 + Math.sin(T * 3) * 0.05; con(() => { X.globalCompositeOperation = 'lighter'; luz(1010, 500, 190, '255,230,120', 0.55); }); con(() => { X.translate(1010, 500 + Math.sin(T * 2) * 8); X.scale(k, k); for (let i = 0; i < 10; i++) { X.rotate(PI / 5); X.fillStyle = 'rgba(255,240,150,.22)'; X.beginPath(); X.moveTo(0, 0); X.lineTo(-16, -150); X.lineTo(16, -150); X.fill(); } X.rotate(-0.1); const u = Math.min(0.9, q * 0.3), a = 176; X.drawImage(I.bocata, I.bocata.width * u, 0, I.bocata.width * (1 - u), I.bocata.height, -a / 2 + a * u, -70, a * (1 - u), 141); }); }
function trasto(o) {
  if (o.fuera) return; const cogido = o === mano, y = o.y - o.z, aire = Math.abs(o.y - CAMINO) > 30; if (!o.z && !aire) sombra(o.x, o.y, o.ancho * 0.46); const no = Math.sin(o.no * 50) * 7 * Math.exp(-o.no * 7), vivo = o.tipo === 'vivo' ? Math.abs(Math.sin(T * (o.anda ? 11 : 5) + o.fase)) * (o.anda ? 12 : 6) : 0;
  con(() => { X.translate(o.x + no, y - o.alto / 2 - vivo); X.rotate(o.giro + (o.tipo === 'vivo' && !cogido ? Math.sin(T * 5 + o.fase) * 0.06 : 0)); const k = cogido ? 1.08 : 1; X.scale((o.tipo === 'vivo' ? -1 : 1) * k, k); if (cogido) { X.shadowColor = '#fff6d8'; X.shadowBlur = 22; } X.drawImage(I[o.k], -o.ancho / 2, -o.alto / 2, o.ancho, o.alto); });
  if (o.tipo === 'pesado' && cogido) letras('¡UUUF!', o.x, y - o.alto - 24, 26, '#d6e0ff');
}
function pansin() {
  const p = J.p, x = p.x; sombra(x, CAMINO + 4, 62); if (J.fase === 'despierta') { pies(I.feliz, x, CAMINO + 6 - 40 * Math.exp(-J.t * 5), 226); return; }
  const a = cl(p.v / 50), s = Math.sin((p.paso / 34) * PI); pies(I.anda, x, CAMINO + 6 - Math.abs(s) * 10 * a, 226, { gira: s * 0.06 * a + 0.05 + (p.golpe < 0.6 ? Math.sin(p.golpe * 40) * 0.16 : 0), sy: 1 + Math.sin(T * 2) * 0.012 });
  for (let i = 0; i < 3; i++) { const q = (T * 0.45 + i / 3) % 1; con(() => { X.globalAlpha = 1 - q; letras('Z', x - 30 - q * 44 + Math.sin(q * 7) * 8, CAMINO - 226 - q * 60, 20 + q * 22, '#fff6d8'); }); }
}
/** La verdad: se ha zampado el del cliente. */
function realidad() {
  const t = J.t; { const alto = P.h + 60, ancho = (alto * I.tienda.width) / I.tienda.height, a = Math.max(ancho, P.w + 40); X.drawImage(I.tienda, P.x + P.w / 2 - a / 2, P.y - 30, a, Math.max(alto, (a * I.tienda.height) / I.tienda.width)); } X.fillStyle = 'rgba(20,12,30,.25)'; X.fillRect(P.x, P.y, P.w, P.h); pies(I.monja, 250, P.y + P.h + 6, 300); const r = t > FIN.tripas && t < FIN.pedo ? Math.sin(T * 60) * 5 : 0, salto = t > FIN.pedo ? 70 * Math.exp(-(t - FIN.pedo) * 4) * Math.abs(Math.sin((t - FIN.pedo) * 12)) : 0; sombra(900, 672, 90); pies(t < FIN.tripas ? I.feliz : I.barriga, 900 + r, 676 - salto, 400, { mira: -1 }); if (t < FIN.tripas) for (let i = 0; i < 7; i++) bola(852 + i * 15, 452 + ((i * 37) % 40) + ((t * 70 + i * 23) % 110), 4.5, 3.5, '#d9a25a', 2);
  if (t > FIN.inhala - 0.3) { const a = se(t, FIN.inhala - 0.3, FIN.inhala + 0.1), u = se(t, FIN.inhala, FIN.lleno), im = u < 0.96 ? I[sueno ? 'carga' : 'vacio'] : I[['carga', 'carga', 'lleno'][sueno]], alto = 250 * [0.8, 1, 1.2][sueno] * mx(0.72, 1, u) * (u > 0.96 ? 1 + 0.12 * Math.exp(-(t - FIN.lleno) * 5) : 1); con(() => { X.globalAlpha = a; X.globalCompositeOperation = 'lighter'; luz(620, 420, 260, '200,240,70', 0.35 * u); }); con(() => { X.globalAlpha = a; pies(im, 620 + Math.sin(T * 40) * 3 * u, 560, alto); }); }
  const d = cl(1 - (t - FIN.corte) * 4); if (d) { X.fillStyle = `rgba(255,255,255,${d})`; X.fillRect(P.x, P.y, P.w, P.h); }
}
function pinta() {
  X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; X.drawImage(I.marco, 0, 0, 1280, 720); const caja = new Path2D(); caja.roundRect(P.x, P.y, P.w, P.h, 18); const S = SUENOS[sueno], real = J.fase === 'gana' && J.t > FIN.corte;
  con(() => { X.clip(caja); X.translate(Math.sin(T * 91) * tiembla * 0.6, Math.cos(T * 77) * tiembla * 0.6); if (real) realidad(); else { cielo(); premio(); J.cosas.filter((o) => o !== mano && o.y <= CAMINO).sort((a, b) => a.z - b.z).forEach(trasto); pansin(); J.cosas.filter((o) => o !== mano && o.y > CAMINO).forEach(trasto); if (mano) trasto(mano); }
    for (const q of J.polvo) con(() => { X.globalAlpha = 0.8 * (1 - q.t / q.d); if (q.c === 'polvo') bola(q.x, q.y, q.r, q.r * 0.8, '#fff6e6'); else { const r = q.r * (1.6 + q.t * 2); X.drawImage(I.nube, q.x - r, q.y - r, r * 2, r * 2); } }); }); tiembla *= 0.88; trazo(caja, 6, K);
  if (J.fase === 'entra' || J.fase === 'anda') { for (let i = 0; i < SUSTOS; i++) con(() => { X.globalAlpha = i < SUSTOS - J.sustos ? 1 : 0.22; letras('Z', 56 + i * 34, 216, 36, '#fff6d8'); }); if (J.fase === 'entra' || J.t < 4) letras(S.pista, 566, 670, 32); }
  if (J.dice && J.fase === 'anda') con(() => { X.globalAlpha = cl(J.dice.t * 6) * cl((1.7 - J.dice.t) * 4); letras(J.dice.texto, cl(J.p.x, 180, 900), CAMINO - 300, 28, '#fff6d8'); });
  if (J.fase === 'entra') grito(S.lema, J.t, 0, 1.2, 566, 320, 80, ORO); for (const g of J.gritos) grito(g.texto, g.t, 0, 1.05, g.x, g.y, g.f, g.c);
  if (J.fase === 'gana' && J.t > FIN.sigue) letras(sueno < 2 ? 'Toca para el siguiente bocata' : 'Ventosín, cargado. Toca para volver a empezar', 566, 664, 30);
  if (J.fase === 'despierta' && J.t > 0.9) { con(() => { X.globalAlpha = 0.55 * se(J.t, 0.9, 1.3); X.fillStyle = '#0a0412'; X.fill(caja); }); letras('SE HA DESPERTADO', 566, 400, 74, '#ff9b7a'); letras('Y con hambre. Toca para repetir', 566, 466, 30); }
}

// --- Control ---
async function enciende() { if (encendido) return; encendido = true; ac = new AudioContext(); general = ac.createGain(); general.gain.value = mudo ? 0 : 1; general.connect(ac.destination); Object.defineProperty(ac, 'destination', { value: general }); empieza(); await Promise.all(Object.entries(SON).map(async ([k, s]) => { V[k] = await ac.decodeAudioData(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer); })); }
const donde = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) * 1280) / r.width, ((e.clientY - r.top) * 720) / r.height]; };
cv.onpointermove = (e) => { if (!solo) [raton.x, raton.y] = donde(e); }; cv.onpointerdown = (e) => { if (!encendido) { enciende(); return; } if (solo) return; cv.setPointerCapture(e.pointerId); agarra(...donde(e)); }; cv.onpointerup = cv.onpointercancel = () => { if (!solo) suelta(); };
const nav = document.querySelector('nav'), boton = (texto, f) => { const b = document.createElement('button'); b.textContent = texto; b.onclick = () => { if (!encendido) enciende(); f(b); }; nav.append(b); };
SUENOS.forEach((v, i) => boton(v.nombre, () => empieza(i))); boton('Dimensión avanzada: no', (b) => { prisa = prisa === 1 ? 1.35 : 1; b.textContent = 'Dimensión avanzada: ' + (prisa > 1 ? 'sí' : 'no'); empieza(); });
boton('Silenciar', (b) => { mudo = !mudo; b.textContent = mudo ? 'Con sonido' : 'Silenciar'; general.gain.value = mudo ? 0 : 1; }); boton('Que juegue solo', (b) => { solo = !solo; b.textContent = solo ? 'Juego yo' : 'Que juegue solo'; empieza(); }); boton('Ver el final', () => { J.p.x = LLEGA + 5; cambia('gana'); });
let antes = performance.now();
function paso(ahora) { const dt = Math.min(0.033, (ahora - antes) / 1000); antes = ahora; if (!window.MANUAL) { if (encendido) mueve(dt); pinta(); if (!encendido) { X.fillStyle = '#10152ecc'; X.fillRect(0, 0, 1280, 720); letras('Toca para empezar, con sonido', 640, 360, 54); } } requestAnimationFrame(paso); }
window.prueba = { empieza: (n, s) => { encendido = true; window.MANUAL = true; solo = s; espera = 0; empieza(n); }, avanza: (seg, ve) => { for (let i = 0; i < Math.round(seg * 60); i++) mueve(1 / 60); if (ve) { tiembla = Math.min(tiembla, 4); pinta(); } } };
Promise.all([...Object.entries(IMG).map(([k, s]) => new Promise((ok, mal) => { const i = new Image(); i.onload = () => { I[k] = i; ok(); }; i.onerror = () => mal(Error(k)); i.src = s; })), document.fonts.load('40px R')]).then(() => { empieza(0); window.LISTO = true; requestAnimationFrame(paso); });
