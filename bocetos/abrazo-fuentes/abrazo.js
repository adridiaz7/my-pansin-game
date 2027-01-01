// El abrazo, a pantalla completa y como la intro: planos, cortes y subtítulos. Empieza donde ella acaba («¿Y ahora cómo volvemos a casa?») y termina con la campanilla y el primer cliente.
// Se juega igual que ahora: mantener pulsado y soltar en lo verde, tres veces. No se puede perder.
const VERDE = { de: 0.6, a: 0.93 }, LLENO = [1.7, 1.45, 1.25], C = { x: 640, y: 372 };
let G, plano = '', pt = 0, tiembla = 0, encendido = false, mudo = false, general = null, sub = '', subT = 0, cerca;
const ja = (v) => Math.sin(v * 91.7) * 0.5 + 0.5;
const nuevo = () => ({ apreton: 0, pulsado: false, bien: 0, gas: [], gritos: [], cam: 1, fallo: 0, boton: null, negro: 1, fogonazo: 0 });
const grita = (s, x, y, f, c = '#d6f04e', dura = 1.1) => G.gritos.push({ s, x, y, f, c, dura, t: 0 });
const peo = (x, y, n, f, arriba = 1) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = f * (0.3 + Math.random()); G.gas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - f * 0.3 * arriba, r: 50 + Math.random() * 90, g: a, t: 0, d: 0.8 + Math.random() * 1, im: Math.random() < 0.85 ? 'gas' : 'gas2' }); } };
/** Las voces balbucean, como en el juego: ella, grave y mandona; él, apurado. */
const voz = (quien, texto) => { const base = quien === 'e' ? 190 : 132; for (let i = 0; i < Math.min(26, texto.length / 2.6); i++) setTimeout(() => nota(base + ((i * 41) % 70), 0.075, 0.13, base - 20 + ((i * 29) % 60), quien === 'e' ? 'sawtooth' : 'triangle'), i * 68); };

/** La escena, plano a plano: [nombre, quién, frase, segundos]. Con frase, se pasa tocando o sola. */
const GUION = [
  ['general', 'e', '¡Rayos y retruécanos, Pansin! ¿Por qué ingeriste tales agasajos a todas luces adulterados?'],
  ['pansin', 'p', 'Yo qué sé... tenían buena pinta. Ese verde radiactivo me hacía ojitos.'],
  ['eloise', 'e', '¿Dónde diantres nos hallamos? Has vuelto a quebrar el tejido de la realidad...'],
  ['agarra', 'e', '¡Por los dioses, desata tu furia gaseosa de nuevo y devuélvenos a nuestro hogar!'],
  ['barriga'], ['reaccion'], ['barriga'], ['cara'], ['barriga'], ['ojos'], ['pedo'], ['humo'],
  ['eloiseB', 'e', '¿Un gatillazo?'], ['pansinB', 'p', 'Es que eres tan bonita...'], ['puerta'], ['tienda'],
];
let paso = 0;
const dura = (s) => 1.6 + s.length * 0.055;
function corta(n) {
  paso = n; const [nombre, quien, frase] = GUION[n]; plano = nombre; pt = 0; sub = frase || ''; subT = 0; G.pulsado = false; G.apreton = 0; hecho = {}; if (frase) voz(quien, frase);
  if (nombre === 'general') G.negro = 1; if (nombre === 'agarra') { nota(300, 0.5, 0.2, 90); } if (nombre === 'ojos') suena('tripas', 1);
}
let hecho = {};
const tras = (de, f) => { if (pt >= de && !hecho[de]) { hecho[de] = true; f(); } };
const sigue = () => corta((paso + 1) % GUION.length);
function empieza(n = 0) { G = nuevo(); if (n > 4) G.bien = n >= 8 ? 2 : n >= 6 ? 1 : 0; corta(n); }

function suelta() {
  if (plano !== 'barriga' || !G.pulsado) return; G.pulsado = false; const a = G.apreton;
  if (a < VERDE.de) { G.fallo = 1; grita('Más fuerte...', 640, 170, 54, '#cdd8ff'); return; }
  G.bien++; const n = G.bien; tiembla = [14, 24, 40][n - 1]; if (n < 3) { suena(n === 1 ? 'pedo' : 'humedo', 0.7 + n * 0.15, n === 1 ? 1.25 : 1); peo(C.x, C.y + 150, 14 + n * 10, 500 + n * 220); grita(['¡PFFF!', '¡PRRRT!'][n - 1], 640, 190, 90 + n * 26); G.boton = { x: n === 1 ? 470 : 640, y: n === 1 ? 364 : 600, vx: n === 1 ? -700 : 620, vy: -900, t: 0 }; nota(900, 0.25, 0.25, 1800); }
  setTimeout(sigue, n < 3 ? 620 : 60);
}
function mueve(dt) {
  T += dt; pt += dt; subT += dt; tiembla *= Math.exp(-dt * 5); G.fallo = Math.max(0, G.fallo - dt * 1.6); G.negro = Math.max(0, G.negro - dt * 1.8); G.fogonazo = Math.max(0, G.fogonazo - dt * 1.5);
  for (const g of G.gritos) g.t += dt; G.gritos = G.gritos.filter((g) => g.t < g.dura); for (const g of G.gas) { g.t += dt; g.x += g.vx * dt; g.y += g.vy * dt; g.vx *= 1 - dt * 1.9; g.vy *= 1 - dt * 1.9; } G.gas = G.gas.filter((g) => g.t < g.d);
  if (G.boton) { const b = G.boton; b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 2200 * dt; if (b.y > 900) G.boton = null; }
  if (plano === 'barriga') {
    if (G.pulsado) { const antes = G.apreton; G.apreton += dt / LLENO[G.bien]; if (Math.floor(antes * 9) !== Math.floor(G.apreton * 9)) { nota(150 + G.apreton * 260, 0.09, 0.1, 170 + G.apreton * 300, 'triangle'); if (G.apreton > 0.5 && Math.random() < 0.5) suena('madera', 0.25, 1.5); } if (antes < VERDE.de && G.apreton >= VERDE.de) nota(660, 0.2, 0.16, 990); if (G.apreton >= 1.06) { G.pulsado = false; G.fallo = 1; tiembla = 16; nota(120, 0.3, 0.35, 60, 'square'); grita('¡QUE ME PARTES!', 640, 170, 70, '#ff9b7a'); } } else G.apreton = mx(G.apreton, 0, 1 - Math.exp(-dt * 9));
  }
  const auto = { reaccion: 1.5, cara: 1.6, ojos: 2.7, pedo: 3.1, humo: 2, puerta: 3.9 }[plano];
  if (plano === 'reaccion') tras(0.1, () => { peo(430, 560, 16, 420); });
  if (plano === 'pedo') { tras(0.01, () => { G.fogonazo = 1; suena('pedo', 1, 0.62); suena('humedo', 0.9, 0.7); nota(70, 2.2, 0.5, 34, 'sawtooth'); tiembla = 90; grita('¡PRRROOOF!', 640, 300, 190, '#fff6d8', 2.4); }); for (let i = 0; i < 3; i++) peo(640 + (Math.random() - 0.5) * 500, 430, 1, 900, 0.2); if (pt < 1.9) tiembla = Math.max(tiembla, 34); }
  if (plano === 'puerta') { tras(0.5, () => { suena('campana', 0.9); grita('¡TILÍN!', 930, 180, 70, '#ffe9b0', 1.3); }); tras(1.8, () => { sub = '¿Está abierto?'; subT = 0; for (let i = 0; i < 6; i++) setTimeout(() => nota(260 + ((i * 47) % 90), 0.08, 0.14, 240, 'square'), i * 75); }); }
  if (sub && GUION[paso][2] && pt > dura(sub)) return sigue(); if (auto && pt > auto) sigue();
}

// --- Dibujo ---
const camara = (x, y, z, r = 0) => { X.translate(640, 360); X.rotate(r); X.scale(z, z); X.translate(-x, -y); };
const pj = (im, x, y, alto, rot = 0, kx = 1, ky = 1, c = X) => { c.save(); c.translate(x, y); c.rotate(rot); c.scale(kx, ky); const a = (alto * im.width) / im.height; c.drawImage(im, -a / 2, -alto, a, alto); c.restore(); };
const luzR = (x, y, r, rgb, a) => con(() => { X.globalCompositeOperation = 'lighter'; const g = X.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); X.fillStyle = g; X.fillRect(x - r, y - r, r * 2, r * 2); });
/** La tienda de la intro: torcida, morada y con los bollos flotando. `barrido`: lo que se los ha llevado el pedo. */
function sala(barrido = 0) {
  X.drawImage(I.sala, -180, -40, 1680, 756 * 1.02); X.fillStyle = 'rgba(64,58,140,.42)'; X.fillRect(-400, -300, 2100, 1400);
  for (let i = 0; i < 11; i++) con(() => { const x = 90 + i * 118 + Math.sin(T * 0.8 + i) * 18, y = 150 + ja(i) * 330 + Math.cos(T * 0.9 + i * 2) * 22, a = Math.atan2(y - 420, x - 560); X.translate(x + Math.cos(a) * barrido * 1500, y + Math.sin(a) * barrido * 1200); X.rotate(T * 0.35 * (i % 2 ? 1 : -1) + i + barrido * 9); X.drawImage(I[['barra', 'magdalena', 'cafe'][i % 3]], -44, -32, 88, i % 3 ? 76 : 44); });
}
const mezcla = Object.assign(document.createElement('canvas'), { width: 1280, height: 720 });
/** El primer plano donde se juega. Son dos dibujos calcados, flojo y apretando: se funden, y los dos se deforman a la vez, tela y brazos juntos. */
function barriga() {
  const a = Math.min(1.05, G.apreton), n = G.bien, z = 1.1 + n * 0.07 + a * 0.07, tem = a > VERDE.de ? (a - VERDE.de) * 14 : 0, fuerza = se(a, 0.1, 0.75), resp = Math.sin(T * 2.3) * (1 - a), [flojo, duro] = cerca[Math.min(1, n)];
  con(() => { X.translate(Math.sin(T * 70) * tem, Math.cos(T * 61) * tem); camara(640, 372, z); X.fillStyle = '#4a2a1c'; X.fillRect(-300, -300, 1900, 1400);
    // Por la línea de los brazos se estrecha y sube; por encima y por debajo, la barriga se infla
    // Primero se funden los dos y después se deforma uno solo: a tiras transparentes se notarían las juntas
    const q = mezcla.getContext('2d'); q.globalAlpha = 1; q.drawImage(flojo, 0, 0, 1280, 720); q.globalAlpha = fuerza; q.drawImage(duro, 0, 0, 1280, 720);
    for (let y = 0; y < 720; y += 2) { const medio = Math.exp(-(((y - 500) / 120) ** 2)), arriba = Math.exp(-(((y - 215) / 150) ** 2)), k = 1.03 - a * 0.13 * medio + a * 0.1 * arriba + resp * 0.006 * arriba, dy = y - a * 22 * medio - a * 14 * arriba; X.drawImage(mezcla, 0, y, 1280, Math.min(4, 720 - y), 640 - 640 * k, dy, 1280 * k, Math.min(4, 720 - y) * 1.12); }
    luzR(640, 250, 480, '120,255,60', 0.05 + n * 0.1 + a * 0.28); });
  const r = 178 - a * 14, desde = -PI * 1.25, todo = PI * 1.5, arco = (q, p, w, c) => { X.beginPath(); X.arc(640, 262, r, desde + todo * q, desde + todo * p); X.lineWidth = w; X.lineCap = 'butt'; X.strokeStyle = c; X.stroke(); }, listo = a >= VERDE.de && a <= 1;
  con(() => { arco(-0.014, 1.014, 38, K); arco(0, 1, 26, '#4a2a20'); arco(VERDE.de, 1, 26, listo ? '#b6ff3a' : '#5f9a2c'); arco(0, Math.min(1, a), 13, listo ? '#fff6d8' : ORO); if (listo) { X.globalAlpha = 0.5 + 0.5 * Math.sin(T * 24); arco(VERDE.de, 1, 48, 'rgba(182,255,58,.35)'); } });
  for (let i = 0; i < 3; i++) bola(590 + i * 50, 40, 15, 15, i < n ? '#b6ff3a' : '#3a2620', 6);
  if (!G.pulsado && G.fallo <= 0 && a < 0.08) letras(n ? '¡OTRA VEZ!' : 'MANTÉN PULSADO', 640, 664 + Math.sin(T * 6) * 4, 54); else if (G.pulsado) letras(listo ? '¡SUELTA!' : '¡ESTRUJA!', 640, 664, listo ? 78 + Math.sin(T * 30) * 5 : 54, listo ? '#b6ff3a' : '#fff6d8');
}
/** Los dos abrazados, en un solo dibujo cada vez. `suelo`: dónde pisa ella. */
const ALTO = { agarra: 560, estruja: 535, suelta: 542 };
const pareja = (pose, x = 640, kx = 1, ky = 1, rot = 0) => pj(I[pose], x, 690, ALTO[pose], rot, kx, ky);
/** El cambio de pose, a lo dibujo animado: una nube de polvo que tapa el instante. */
const polvareda = (t, x, y, k = 1) => { if (t < 0 || t > 0.6) return; con(() => { for (let i = 0; i < 9; i++) { const a = i * 0.7, d = (60 + t * 420) * k; X.globalAlpha = 1 - t / 0.6; bola(x + Math.cos(a) * d * (0.5 + ja(i) * 0.7), y + Math.sin(a) * d * 0.7, (80 - t * 50) * k, (70 - t * 44) * k, '#d9cfe0', 5); } }); };
const PLANO = {
  general() { const e = se(pt, 0, 4); con(() => { camara(mx(560, 600, e), 380, mx(1.04, 1.12, e), 0.02); sala(); pj(I.drama, 300 + Math.sin(T) * 6, 215 + Math.sin(T * 1.3) * 14, 430, PI + 0.16 + Math.sin(T) * 0.06); pj(I.eloise, 700 + (subT < 3 ? Math.sin(T * 55) * 2 : 0), 672, 450, -0.03 + Math.sin(T * 0.9) * 0.02); }); },
  // Él sigue boca abajo: el plano, también
  pansin() { con(() => { camara(640, 372, 1.05 + pt * 0.012, Math.sin(T * 0.8) * 0.02); X.filter = 'blur(5px)'; sala(); X.filter = 'none'; pj(I.drama, 640 + Math.sin(T) * 8, -340 + Math.sin(T * 1.3) * 10, 1000, PI + 0.05); }); },
  eloise(mirada = 1) { con(() => { camara(640, 360, 1.05 + pt * 0.014); X.filter = 'blur(5px)'; sala(mirada ? 0 : 1); X.filter = 'none'; pj(I.eloise, 690 + Math.sin(T * 50) * 1.5 * mirada, 1290, 1180); }); },
  // Lo pone derecho de un tirón y, entre la polvareda, ya lo tiene agarrado
  agarra() { const g = se(pt, 0.3, 0.75), ya = pt > 1.5; tras(0.35, () => soplo(0.3, 0.6, 900)); tras(0.75, () => { tiembla = 18; nota(110, 0.3, 0.5, 45, 'triangle'); grita('¡CLONC!', 330, 560, 60, ORO); }); tras(1.38, () => { soplo(0.25, 0.9, 1600); tiembla = 16; nota(260, 0.25, 0.35, 110, 'triangle'); grita('¡ZAS!', 1010, 250, 96, ORO, 0.9); }); con(() => { const e = se(pt, 1.5, 4.5); camara(mx(600, 640, e), mx(380, 400, e), mx(1.04, 1.3, e)); sala(); if (!ya) { const s = se(pt, 1.2, 1.5); pj(I.eloise, mx(790, 660, s), 688, 540, -0.1 * s); pj(g < 1 ? I.drama : I.panza, mx(330, 470, s), mx(215, 690, g), 430, mx(PI, 0, g)); } else { const q = Math.exp(-(pt - 1.5) * 7); pareja('agarra', 640, 1 + q * 0.12, 1 - q * 0.1); } polvareda(pt - 1.38, 620, 470, 1.3); }); },
  barriga,
  // Suelta el primero: lo levanta del suelo y patalea
  reaccion() { con(() => { const q = Math.exp(-pt * 4); camara(640, 420, 1.3 - pt * 0.05); sala(); pareja('estruja', 640 + Math.sin(T * 40) * 5 * q, 1 - q * 0.08, 1 + q * 0.07, Math.sin(T * 9) * 0.02); }); },
  cara() { con(() => { camara(640, 360, 1.08 + pt * 0.03); X.filter = 'blur(5px)'; sala(); X.filter = 'none'; luzR(640, 420, 620, '120,255,60', 0.3); pj(I.hinchado, 640 + Math.sin(T * 46) * 4, 1510, 1400); }); grito('«Ay...»', pt, 0.4, 1.1, 940, 200, 64, '#d6f04e'); },
  // Silencio. Solo sus ojos. Y entonces...
  ojos() { const q = se(pt, 0, 2.6), l = Math.max(0, Math.sin(pt * (5 + q * 7))) ** 8; con(() => { camara(640 + Math.sin(T * 63) * q * 9, 350 + Math.cos(T * 71) * q * 9, mx(1.25, 1.75, q) * (1 + l * 0.02)); X.drawImage(I.ojos, 0, 0, 1280, (1280 * I.ojos.height) / I.ojos.width); }); luzR(640, 400, 700, '120,255,60', 0.25 * q + 0.2 * l); const v = X.createRadialGradient(640, 360, 260, 640, 360, 800); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${0.5 + q * 0.45})`); X.fillStyle = v; X.fillRect(0, 0, 1280, 720); },
  pedo() { const e = se(pt, 0, 2.6); con(() => { camara(620, 430, mx(1.6, 1, e), Math.sin(T * 21) * 0.03 * (1 - e)); sala(e); luzR(600, 520, 900, '150,255,70', 0.7 * (1 - e * 0.6)); pareja('estruja', 640 + Math.sin(T * 50) * 8 * (1 - e), 1 + 0.1 * (1 - e), 1 - 0.06 * (1 - e), Math.sin(T * 23) * 0.05 * (1 - e)); }); con(() => { X.globalAlpha = 0.5 * (1 - e); X.translate(600, 470); for (let i = 0; i < 18; i++) { X.rotate(PI / 9); X.fillStyle = i % 2 ? '#eaffb0' : '#7dff3a'; X.beginPath(); X.moveTo(0, 0); X.lineTo(-60, -1500); X.lineTo(60, -1500); X.fill(); } }); },
  humo() { con(() => { camara(640, 400, 1.02); sala(1); pareja('suelta'); }); con(() => { for (let i = 0; i < 16; i++) { X.globalAlpha = (1 - se(pt, 0.4, 2)) * 0.9; const r = 190 + ja(i) * 150; X.drawImage(I.gas, 60 + (i % 6) * 220 + Math.sin(T + i) * 30 - r, 130 + Math.floor(i / 6) * 230 - pt * 60 - r, r * 2, r * 2); } }); },
  // Siguen abrazados: la cámara sube a la cara de ella y baja a la de él
  eloiseB() { con(() => { camara(648, 292, 2.1 + pt * 0.03); X.filter = 'blur(3px)'; sala(1); X.filter = 'none'; pareja('suelta', 640, 1, 1 + Math.sin(T * 2) * 0.004); }); },
  pansinB() { con(() => { const e = se(pt, 0, 0.7); camara(mx(648, 606, e), mx(292, 362, e), 2.15 + pt * 0.03); X.filter = 'blur(3px)'; sala(1); X.filter = 'none'; luzR(600, 380, 260, '255,120,150', 0.3 * e); pareja('suelta', 640, 1, 1 + Math.sin(T * 2) * 0.004); }); for (let i = 0; i < 5; i++) { const q = (T * 0.35 + i / 5) % 1; con(() => { X.globalAlpha = Math.sin(q * PI) * se(pt, 0.5, 0.9); X.translate(330 + Math.sin(q * 6 + i) * 26 - i * 20, 430 - q * 260); X.scale(0.5 + ja(i) * 0.5, 0.5 + ja(i) * 0.5); forma('M0 30 C-50 -6 -30 -44 0 -18 C30 -44 50 -6 0 30 Z', '#ff6a7a', 6); }); } },
  // La campanilla y el hámster con su pecera: tal cual acababa la intro. Y por abajo se escapa la nube
  puerta() { const e = se(pt, 1.3, 1.9); con(() => { camara(mx(620, 690, e), 390, mx(1.02, 1.1, e)); sala(1); pareja('suelta', 560); const x = mx(1500, 1090, e), y = 560 + Math.sin(T * 1.8) * 8, k = 1.25; X.drawImage(I.hamster, x - 132 * k, y - 108 * k, 264 * k, 216 * k); const p = (86 / 125) * k; X.drawImage(I.pecera, x + (135 - 132) * k - 145 * p, y + (88 - 108) * k - 168 * p, 290 * p, 339 * p); }); const q = cl((pt - 2.2) / 1.7); if (q > 0) con(() => { X.globalAlpha = cl(q * 5); const x = mx(560, 240, q), y = mx(640, 560, q) + Math.sin(q * 9) * 40; for (let i = 1; i < 4; i++) { X.globalAlpha = 0.25; X.drawImage(I.voluta, x + i * 46, y + Math.sin(q * 9 - i * 0.6) * 20, 44, 44); } X.globalAlpha = 1; X.drawImage(I.gas, x - 42, y - 40, 84, 80); }); },
  tienda() { X.drawImage(I.tienda, 0, 0, 1280, 720); const q = T * 0.55, x = 580 + Math.sin(q) * 400, y = 430 + Math.sin(q * 1.7 + 1) * 150; X.drawImage(I.gas, x - 39, y - 37, 78, 74); if (pt > 1) { letras('Y aquí empieza la partida', 566, 360, 60, ORO); letras('Toca para volver a verlo', 566, 424, 32); } },
};
function subtitulo() {
  if (!sub) return; X.font = 'italic 35px Ba'; const l = ['']; for (const p of `«${sub}»`.split(' ')) { const n = l[l.length - 1]; if (n && X.measureText(n + ' ' + p).width > 900) l.push(p); else l[l.length - 1] = n ? n + ' ' + p : p; }
  con(() => { X.globalAlpha = cl(subT * 5); X.textAlign = 'center'; X.textBaseline = 'middle'; X.lineJoin = 'round'; l.forEach((s, i) => { const y = 668 - (l.length - 1 - i) * 44; X.lineWidth = 9; X.strokeStyle = '#140c0ae6'; X.strokeText(s, 640, y); X.fillStyle = '#fff3da'; X.fillText(s, 640, y); }); });
}
function pinta() {
  X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.filter = 'none'; X.globalCompositeOperation = 'source-over'; X.fillStyle = '#120c18'; X.fillRect(0, 0, 1280, 720);
  con(() => { const s = tiembla * 0.5; camara(640 + Math.sin(T * 91) * s, 360 + Math.cos(T * 77) * s, 1 + tiembla * 0.0012); PLANO[plano](); });
  for (const g of G.gas) con(() => { X.globalAlpha = 0.92 * (1 - g.t / g.d); X.translate(g.x, g.y); X.rotate(g.g + g.t); const r = g.r * (1 + g.t * 1.4); X.drawImage(I[g.im], -r, -r, r * 2, r * 2); });
  if (G.boton) con(() => { X.translate(G.boton.x, G.boton.y); X.rotate(G.boton.t * 20); bola(0, 0, 30, 30, '#6b4326', 7); for (const [a, b] of [[-8, -8], [8, 8], [-8, 8], [8, -8]]) bola(a, b, 4, 4, K); });
  for (const g of G.gritos) grito(g.s, g.t, 0, g.dura, g.x, g.y, g.f, g.c); subtitulo();
  if (G.fogonazo) { X.fillStyle = `rgba(240,255,200,${G.fogonazo})`; X.fillRect(0, 0, 1280, 720); } if (G.negro) { X.fillStyle = `rgba(0,0,0,${G.negro})`; X.fillRect(0, 0, 1280, 720); }
}

// --- Control ---
async function enciende() { if (encendido) return; encendido = true; ac = new AudioContext(); general = ac.createGain(); general.gain.value = mudo ? 0 : 1; general.connect(ac.destination); Object.defineProperty(ac, 'destination', { value: general }); for (const [k, s] of Object.entries(SON)) V[k] = await ac.decodeAudioData(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer); }
const pulsa = () => { if (plano === 'barriga') { if (G.fallo < 0.5 && pt > 0.15) G.pulsado = true; } else if (plano === 'tienda') { if (pt > 1) empieza(); } else if (GUION[paso][2] && pt > 0.35) sigue(); };
cv.onpointerdown = (e) => { if (!encendido) { enciende(); empieza(); return; } cv.setPointerCapture(e.pointerId); pulsa(); }; cv.onpointerup = cv.onpointercancel = suelta;
const nav = document.querySelector('nav'), boton = (texto, f) => { const b = document.createElement('button'); b.textContent = texto; b.onclick = () => { if (!encendido) enciende(); f(b); }; nav.append(b); };
boton('Desde el principio', () => empieza()); boton('Directo a estrujar', () => empieza(4)); boton('El pedo final', () => empieza(9)); boton('Después del pedo', () => empieza(11));
boton('Silenciar', (b) => { mudo = !mudo; b.textContent = mudo ? 'Con sonido' : 'Silenciar'; if (general) general.gain.value = mudo ? 0 : 1; });
let antes = performance.now();
function bucle(ahora) { const dt = Math.min(0.033, (ahora - antes) / 1000); antes = ahora; if (!window.MANUAL && G) { if (encendido) mueve(dt); pinta(); if (!encendido) { X.fillStyle = 'rgba(3,2,10,.6)'; X.fillRect(0, 0, 1280, 720); letras('Toca para empezar', 640, 360, 60, ORO); } } requestAnimationFrame(bucle); }
window.prueba = { va: (n) => { encendido = true; window.MANUAL = true; empieza(n); }, avanza: (s) => { for (let i = 0; i < Math.round(s * 60); i++) mueve(1 / 60); pinta(); }, pulsa, suelta, nombre: () => plano + ' ' + G.bien };
Promise.all([...Object.entries(IMG).map(([k, s]) => new Promise((ok, mal) => { const i = new Image(); i.onload = () => { I[k] = i; ok(); }; i.onerror = () => mal(Error(k)); i.src = s; })), document.fonts.load('40px R'), document.fonts.load('italic 40px Ba')]).then(() => {
  // Los dos primeros planos, con el botón grande y sin él: el hueco se tapa con tela de al lado, difuminada
  const sin = (im) => { const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const q = c.getContext('2d'); q.drawImage(im, 0, 0, 1280, 720); const t = document.createElement('canvas'); t.width = t.height = 84; const p = t.getContext('2d'); p.drawImage(im, 494 - 42 - 92, 364 - 42, 84, 84, 0, 0, 84, 84); p.globalCompositeOperation = 'destination-in'; const g = p.createRadialGradient(42, 42, 24, 42, 42, 42); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); p.fillStyle = g; p.fillRect(0, 0, 84, 84); q.drawImage(t, 452, 322); return c; };
  cerca = [[I.cerca_1, I.cerca_2], [sin(I.cerca_1), sin(I.cerca_2)]];
  G = nuevo(); G.negro = 0; corta(0); window.listo = true; requestAnimationFrame(bucle); });
