// Boceto jugable: Pansin cuelga del techo como un gancho. El dedo mueve la polea; mantener pulsado, baja; soltar, frena. Abajo, el bocata de una clienta dormida.
const P = { x: 24, y: 184, w: 1084, h: 512 }, FONDO = 1560, GOLPES = 3, MITAD = P.x + P.w / 2;
/** Medidas del mundo: `y` cuenta desde el techo. Su cuerpo son tres círculos en fila. */
const BAJA = 235, CUERPO = [[-62, 0, 34], [0, 0, 42], [62, 0, 34]], BOCATA = { x: 720, y: FONDO - 196 };
/** Un láser: cuánto está encendido, apagado, y lo que avisa antes de encenderse. */
const LASER = { on: 1.15, off: 1.5, avisa: 0.45 };
const GOLPE = [
  { nombre: '1. El plan', lema: '¡BAJA SIN TOCAR NADA!', pista: 'Mantén pulsado para bajar. Muévete a los lados', tiempo: 24, cosas: [{ y: 330, hueco: [330, 330] }, { y: 590, hueco: [780, 320] }, { y: 850, hueco: [400, 310] }, { y: 1110, hueco: [800, 310] }] },
  { nombre: '2. Los láseres', lema: '¡FRENA A TIEMPO!', pista: 'Suelta para frenar, y pasa cuando se apaguen', tiempo: 26, cosas: [{ y: 310, hueco: [760, 320] }, { y: 500, laser: 0 }, { y: 690, hueco: [360, 310] }, { y: 870, laser: 0.9 }, { y: 985, laser: 1.5 }, { y: 1170, hueco: [700, 300] }] },
  { nombre: '3. Las palomas', lema: '¡CUIDADO CON LAS PALOMAS!', pista: 'Se cruzan. Déjalas pasar', tiempo: 28, cosas: [{ y: 300, hueco: [380, 310] }, { y: 455, paloma: 1, v: 300 }, { y: 620, laser: 0.4 }, { y: 760, hueco: [780, 300] }, { y: 910, paloma: -1, v: 340 }, { y: 1010, paloma: 1, v: 270 }, { y: 1170, laser: 1.2 }] },
];
const FIN = { muerde: 0.3, tripas: 1.35, pedo: 2.35, sube: 2.4, inhala: 3.3, lleno: 4.7, sigue: 5.6 };
let plan = 0, solo = false, J, tiembla = 0, encendido = false, mudo = false, general = null, prisa = 1, pulsado = false;
const raton = { x: MITAD }, azar = Math.random, entre = (a, b) => a + azar() * (b - a);

function empieza(n = plan) {
  plan = n; pulsado = false; raton.x = MITAD; J = { fase: 'entra', t: 0, resta: GOLPE[n].tiempo, golpes: 0, polea: MITAD, x: MITAD, vx: 0, y: 130, vy: 0, cam: 0, herido: 9, tic: 0, polvo: [], gritos: [], hechos: {}, cosas: GOLPE[n].cosas.map((c, i) => ({ ...c, i, x: c.paloma > 0 ? P.x - 100 - i * 90 : P.x + P.w + 100 + i * 60, trastos: c.hueco && ['tetera', 'queso', 'cactus', 'tarro', 'pan', 'cubo'].map((k, j) => ({ k, j, u: ((i * 37 + j * 53) % 100) / 100 })) })) };
}
const cambia = (f) => { J.fase = f; J.t = 0; J.hechos = {}; }, unaVez = (k, f) => { if (!J.hechos[k]) { J.hechos[k] = true; f(); } };
const pant = (y) => P.y + y - J.cam, grita = (texto, x, y, f = 46, c = ORO) => J.gritos.push({ texto, x: cl(x, P.x + 150, P.x + P.w - 150), y, f, c, t: 0 });
const nubes = (x, y, n, c, fuerza = 160) => { for (let i = 0; i < n; i++) J.polvo.push({ x: x + entre(-20, 20), y: y + entre(-20, 20), vx: entre(-1, 1) * fuerza, vy: entre(-1, 0.6) * fuerza, r: entre(14, 32), t: 0, d: entre(0.5, 1.1), c }); };
const clonc = () => { nota(520, 0.4, 0.22, 430, 'triangle'); nota(1300, 0.25, 0.08, 1200); };
/** 0, apagado; 1, encendido; entre medias, avisando. */
const laser = (c) => { const t = (T * prisa + c.laser) % (LASER.on + LASER.off); return t < LASER.on ? 1 : t > LASER.on + LASER.off - LASER.avisa ? 0.5 : 0; };
function choca(c) {
  const toca = (f) => CUERPO.some(([dx, dy, r]) => f(J.x + dx, J.y + dy, r));
  if (c.hueco) { const [m, a] = c.hueco, iz = m - a / 2, de = m + a / 2; return toca((x, y, r) => Math.abs(y - c.y) < r + 9 && (x - r * 0.75 < iz || x + r * 0.75 > de)); }
  if (c.laser !== undefined) return laser(c) === 1 && toca((x, y, r) => Math.abs(y - c.y) < r * 0.72);
  return toca((x, y, r) => Math.hypot(x - c.x, y - c.y) < r + 26);
}

function mueve(dt) {
  T += dt; J.t += dt; J.herido += dt; const S = GOLPE[plan];
  for (const q of J.polvo) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 1 - dt * 2; q.vy *= 1 - dt * 2; if (q.iman) { q.x = mx(q.x, 380, dt * 5); q.y = mx(q.y, FONDO - 300, dt * 5); } } J.polvo = J.polvo.filter((q) => q.t < q.d);
  for (const g of J.gritos) g.t += dt; J.gritos = J.gritos.filter((g) => g.t < 1.05); for (const c of J.cosas) if (c.paloma) { c.x += c.paloma * c.v * prisa * dt; if (c.x > P.x + P.w + 160) c.x = P.x - 160; if (c.x < P.x - 160) c.x = P.x + P.w + 160; }
  if (solo) robot(); if (J.fase === 'entra' && J.t > 1.2) cambia('baja');
  if (J.fase === 'entra' || J.fase === 'baja') {
    // La polea va al dedo y él la sigue sin pasarse: `c` es 2·√k, el freno justo para que no oscile
    J.polea = mx(J.polea, cl(raton.x, P.x + 120, P.x + P.w - 120), 1 - Math.exp(-dt * 18)); const k = 140, c = 2 * Math.sqrt(k); J.vx += ((J.polea - J.x) * k - J.vx * c) * dt; J.x += J.vx * dt; J.x = cl(J.x, P.x + 95, P.x + P.w - 95);
  }
  if (J.fase === 'baja') {
    J.resta -= dt * prisa; if (J.resta <= 0) { J.porque = 'SE HA DESPERTADO LA MONJA'; cambia('pierde'); }
    // Al chocar retrocede un poco y se queda quieto un instante, para recolocarse
    const quiere = J.herido < 0.25 ? -170 : J.herido < 0.6 ? 0 : pulsado ? BAJA * prisa : 0; J.vy = mx(J.vy, quiere, 1 - Math.exp(-dt * (pulsado ? 12 : 22))); J.y = cl(J.y + J.vy * dt, 120, FONDO - 120);
    if ((J.tic += dt * (Math.abs(J.vy) > 30 ? 2 : 1)) > 0.5) { J.tic = 0; nota(Math.abs(J.vy) > 30 ? 98 : 82, 0.14, 0.09, 78, 'triangle'); }
    if (J.herido > 0.9) for (const c of J.cosas) if (choca(c)) { J.herido = 0; J.golpes++; tiembla = 17; if (c.laser !== undefined) { nota(1600, 0.25, 0.14, 200, 'square'); nubes(J.x, c.y, 8, 'chispa', 300); grita('¡QUE QUEMA!', J.x, pant(J.y) - 110, 50, '#ff9b7a'); } else { clonc(); nubes(J.x, c.y, 9, 'polvo'); grita(c.paloma ? '¡CURRUCÚ!' : '¡CLONC!', J.x, pant(J.y) - 110, 50); } if (J.golpes >= GOLPES) { J.porque = '¡ALARMA!'; cambia('pierde'); } break; }
    if (J.fase === 'baja' && Math.abs(J.x - BOCATA.x) < 92 && Math.abs(J.y - BOCATA.y) < 62) { cambia('gana'); nota(700, 0.2, 0.2, 1300, 'triangle'); }
  }
  J.cam = mx(J.cam, cl(J.fase === 'gana' && J.t > FIN.sube ? FONDO - P.h : J.y - 190, 0, FONDO - P.h), 1 - Math.exp(-dt * 7));
  if (J.fase === 'pierde') { unaVez('sirena', () => { for (let i = 0; i < 4; i++) setTimeout(() => nota(700, 0.28, 0.16, 460, 'square'), i * 300); tiembla = 14; }); J.y = mx(J.y, J.y - 60, dt); }
  if (J.fase === 'gana') {
    J.x = mx(J.x, BOCATA.x, dt * 8); if (J.t < FIN.sube) J.y = mx(J.y, BOCATA.y - 46, dt * 8); for (let i = 0; i < 3; i++) if (J.t > FIN.muerde + i * 0.32) unaVez('m' + i, () => { nota(190 + i * 20, 0.12, 0.25, 90, 'square'); grita('¡ÑAM!', J.x - 150 + i * 120, pant(J.y) - 120 - i * 20, 48); });
    if (J.t > FIN.tripas) unaVez('tripas', () => suena('tripas', 0.8)); if (J.t > FIN.pedo) unaVez('pedo', () => { suena('pedo', 1); tiembla = 34; nubes(J.x, J.y + 40, 46, 'gas', 560); grita('¿¡Y MI BOCATA!?', 480, 560, 50, '#ff9b7a'); });
    if (J.t > FIN.sube) { J.vy = mx(J.vy, -1500, dt * 4); J.y += J.vy * dt; if (J.y > J.cam - 200 && azar() < dt * 60) nubes(J.x, J.y + 50, 1, 'gas', 120); }
    if (J.t > FIN.inhala && J.t < FIN.lleno - 0.45) { unaVez('aire', () => soplo(1.3, 1, 900)); if (azar() < dt * 36) J.polvo.push({ x: BOCATA.x + entre(-160, 160), y: FONDO - 200 + entre(-120, 60), vx: 0, vy: 0, r: entre(12, 28), t: 0, d: 0.7, c: 'gas', iman: true }); }
    if (J.t > FIN.lleno) unaVez('lleno', () => { J.polvo = []; nota(300, 0.5, 0.2, 900, 'triangle'); grita(['¡QUÉ RICO!', '¡MÁS!', '¡QUE REVIENTO!'][plan], 380, 228, 56, '#d6f04e'); tiembla = 10; });
  }
  if (solo && ((J.fase === 'gana' && J.t > FIN.sigue + 0.6) || (J.fase === 'pierde' && J.t > 2.4))) sigue();
}
const sigue = () => { if (J.fase === 'gana' && J.t > FIN.sigue) empieza((plan + 1) % 3); else if (J.fase === 'pierde' && J.t > 1.5) empieza(); };
/** Juega solo: se coloca encima del hueco y solo baja si lo siguiente está libre. */
function robot() {
  if (J.fase !== 'baja') return; const c = J.cosas.filter((o) => o.y > J.y - 46).sort((a, b) => a.y - b.y)[0], h = J.cosas.filter((o) => o.hueco && o.y > J.y - 60).sort((a, b) => a.y - b.y)[0]; raton.x = h ? h.hueco[0] : BOCATA.x;
  const cerca = c && c.y - J.y < 130, cruza = 105 / (BAJA * prisa); let libre = true; if (c && cerca && c.y - J.y > 42) { if (c.hueco) libre = Math.abs(J.x - c.hueco[0]) < 50 && Math.abs(J.vx) < 110; else if (c.laser !== undefined) { const t = (T * prisa + c.laser) % (LASER.on + LASER.off); libre = t > LASER.on + 0.05 && LASER.on + LASER.off - t > cruza * prisa + 0.25; } else { const d = (J.x - c.x) * c.paloma; libre = d < -150 || d > c.v * prisa * 1.15 + 130; } } if (!h && Math.abs(J.x - BOCATA.x) > 70 && J.y > FONDO - 330) libre = false; pulsado = libre;
}

// --- Dibujo: todo en medidas del mundo, con la cámara ya puesta ---
function luz(x, y, r, rgb, a) { const g = X.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); X.fillStyle = g; X.fillRect(x - r, y - r, r * 2, r * 2); }
const pies = (im, x, y, alto, mira = 1) => con(() => { X.translate(x, y); X.scale(mira, 1); const a = (alto * im.width) / im.height; X.drawImage(im, -a / 2, -alto, a, alto); });
function pared() {
  X.fillStyle = '#2a2140'; X.fillRect(P.x - 20, -60, P.w + 40, FONDO + 120); for (let i = 0; i < 15; i++) { X.fillStyle = i % 2 ? '#31274a' : '#2b2242'; X.fillRect(P.x - 10 + i * 76, -60, 74, FONDO); } for (let y = 60; y < FONDO - 400; y += 300) { X.fillStyle = '#1f1833'; X.fillRect(P.x - 20, y, P.w + 40, 26); X.fillStyle = '#3a2f58'; X.fillRect(P.x - 20, y, P.w + 40, 5); }
  // Abajo, la tienda de noche
  const a = P.w + 40, h = (a * I.tienda.height) / I.tienda.width; X.drawImage(I.tienda, P.x - 20, FONDO - h + 20, a, h); const g = X.createLinearGradient(0, FONDO - h + 10, 0, FONDO - h + 170); g.addColorStop(0, '#2b2242'); g.addColorStop(1, 'rgba(43,34,66,0)'); X.fillStyle = g; X.fillRect(P.x - 20, FONDO - h + 10, a, 170); X.fillStyle = 'rgba(16,12,52,.5)'; X.fillRect(P.x - 20, FONDO - h + 20, a, h);
  con(() => { X.globalCompositeOperation = 'lighter'; luz(BOCATA.x, BOCATA.y + 20, 260, '255,225,120', 0.5); }); X.fillStyle = '#171028'; X.fillRect(P.x - 20, -60, P.w + 40, 84); X.fillStyle = '#54486e'; X.fillRect(P.x - 20, 20, P.w + 40, 7);
}
function clienta() {
  const gana = J.fase === 'gana' && J.t > FIN.pedo, mal = J.fase === 'pierde', y = FONDO - 118; pies(gana || mal ? I.furiosa : I.dormida, 480, y + 4, 230); if (!gana && !mal) { trazo(new Path2D(`M440 ${y - 146} Q484 ${y - 158} 524 ${y - 146}`), 7, K); for (const d of [-17, 17]) bola(484 + d, y - 144, 20, 13, '#8f6bb8', 5); bola(484, y - 146, 9, 7, '#8f6bb8'); } if (!gana && !mal) for (let i = 0; i < 3; i++) { const q = (T * 0.45 + i / 3) % 1; con(() => { X.globalAlpha = 1 - q; letras('Z', 540 + q * 44, y - 200 - q * 56, 20 + q * 22, '#d6e0ff'); }); }
  X.fillStyle = K; X.fillRect(P.x - 20, y - 4, P.w + 40, 140); X.fillStyle = '#6b4a30'; X.fillRect(P.x - 20, y, P.w + 40, 136); X.fillStyle = '#8a6240'; X.fillRect(P.x - 20, y, P.w + 40, 16); X.fillStyle = '#53371f'; for (let i = 0; i < 8; i++) X.fillRect(P.x + i * 146, y + 20, 5, 116);
  const q = J.fase === 'gana' ? Math.max(0, Math.floor((J.t - FIN.muerde) / 0.32) + 1) : 0, u = q * 0.34; if (u < 1) X.drawImage(I.bocata, I.bocata.width * u, 0, I.bocata.width * (1 - u), I.bocata.height, BOCATA.x - 74 + 148 * u, BOCATA.y - 40, 148 * (1 - u), 118);
}
function cosa(c) {
  if (c.hueco) { const [m, a] = c.hueco, iz = m - a / 2, de = m + a / 2; for (const [x0, x1, s] of [[P.x - 20, iz, 0], [de, P.x + P.w + 20, 1]]) { const n = Math.floor((x1 - x0 - 30) / 96); for (let i = 0; i < n; i++) { const o = c.trastos[(i * 2 + s + c.i) % 6], im = I[o.k], alto = 66 + 22 * o.u; X.drawImage(im, x0 + 22 + i * 96, c.y - 8 - alto, (alto * im.width) / im.height, alto); } X.fillStyle = K; X.fillRect(x0, c.y - 13, x1 - x0, 30); X.fillStyle = '#9a6a3c'; X.fillRect(x0 + (s ? 5 : 0), c.y - 8, x1 - x0 - 5, 20); X.fillStyle = '#c08a52'; X.fillRect(x0 + (s ? 5 : 0), c.y - 8, x1 - x0 - 5, 6); } return; }
  if (c.laser !== undefined) { const e = laser(c); for (const x of [P.x + 4, P.x + P.w - 4]) { bola(x, c.y, 24, 24, '#4b4f5c', 6); bola(x, c.y, 11, 11, e ? '#ff5a48' : '#5a2020'); } const q = new Path2D(`M${P.x + 26} ${c.y} L${P.x + P.w - 26} ${c.y}`); if (e === 1) { con(() => { X.globalCompositeOperation = 'lighter'; X.globalAlpha = 0.4 + Math.sin(T * 50) * 0.08; trazo(q, 26, ROJO); }); trazo(q, 9, ROJO); trazo(q, 3.5, '#fff'); } else con(() => { X.globalAlpha = e ? 0.5 + 0.5 * Math.sin(T * 40) : 0.16; X.setLineDash([10, 18]); trazo(q, e ? 4 : 3, ROJO); X.setLineDash([]); }); return; }
  const im = Math.floor(T * 9) % 2 ? I.paloma1 : I.paloma2; con(() => { X.translate(c.x, c.y + Math.sin(T * 9) * 5); X.scale(-c.paloma, 1); X.drawImage(im, -58, -45, 116, (116 * im.height) / im.width); });
}
function pansin() {
  const gana = J.fase === 'gana', cohete = gana && J.t > FIN.sube, x = J.x, y = J.y; if (cohete && y < J.cam - 260) return;
  if (!cohete) { const q = new Path2D(`M${J.polea} 30 Q${mx(J.polea, x, 0.5) + (J.polea - x) * 0.25} ${mx(30, y, 0.5)} ${x} ${y - 30}`); trazo(q, 13, K); trazo(q, 6, '#d9c08c'); } X.fillStyle = K; X.fillRect(J.polea - 36, 18, 72, 24); X.fillStyle = '#8b8fa0'; X.fillRect(J.polea - 31, 22, 62, 15); bola(J.polea, 42, 13, 13, '#4b4f5c', 5);
  const inclina = cl(J.vx / 3000, -0.18, 0.18), nervio = gana && J.t > FIN.tripas && J.t < FIN.pedo ? Math.sin(T * 60) * 5 : 0, pata = Math.sin(T * (pulsado ? 9 : 4)) * 0.04, im = gana && J.t > FIN.tripas ? I.verde : I.cuelga;
  // Tumbado en el aire, boca abajo, con los brazos abiertos
  con(() => { X.translate(x + nervio, y); X.rotate((cohete ? -0.2 : 0) + inclina + pata); if (J.herido < 0.9 && J.fase === 'baja' && Math.sin(J.herido * 40) > 0) X.globalAlpha = 0.45; X.rotate(cohete ? 0 : PI / 2); const alto = 218, a = (alto * im.width) / im.height; X.drawImage(im, -a / 2, -alto / 2, a, alto); });
  if (!gana) { const s = (T * 0.8) % 1; bola(x + 70, y + 46 + s * s * 130, 5, 7, `rgba(160,215,255,${1 - s})`); }
}
function final() { const t = J.t; if (t < FIN.inhala - 0.3) return; const a = se(t, FIN.inhala - 0.3, FIN.inhala + 0.1), u = se(t, FIN.inhala, FIN.lleno), im = u < 0.96 ? I[plan ? 'carga' : 'vacio'] : I[['carga', 'carga', 'lleno'][plan]], alto = 250 * [0.8, 1, 1.2][plan] * mx(0.72, 1, u) * (u > 0.96 ? 1 + 0.12 * Math.exp(-(t - FIN.lleno) * 5) : 1); con(() => { X.globalAlpha = a; X.globalCompositeOperation = 'lighter'; luz(300, FONDO - 290, 260, '200,240,70', 0.35 * u); }); con(() => { X.globalAlpha = a; pies(im, 300 + Math.sin(T * 40) * 3 * u, FONDO - 140, alto); }); }
function pinta() {
  X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; X.drawImage(I.marco, 0, 0, 1280, 720); const caja = new Path2D(); caja.roundRect(P.x, P.y, P.w, P.h, 18); const S = GOLPE[plan];
  con(() => { X.clip(caja); X.translate(Math.sin(T * 91) * tiembla * 0.6, Math.cos(T * 77) * tiembla * 0.6); X.translate(0, P.y - J.cam); pared(); J.cosas.filter((o) => J.fase !== 'gana' || o.hueco).forEach(cosa); clienta(); pansin(); if (J.fase === 'gana') final();
    for (const q of J.polvo) con(() => { X.globalAlpha = 0.85 * (1 - q.t / q.d); if (q.c === 'gas') { const r = q.r * (1.6 + q.t * 2); X.drawImage(I.nube, q.x - r, q.y - r, r * 2, r * 2); } else bola(q.x, q.y, q.c === 'chispa' ? 6 : q.r, q.c === 'chispa' ? 6 : q.r * 0.8, q.c === 'chispa' ? '#ffb06a' : '#cfc8d8'); }); });
  if (J.fase === 'pierde' && J.porque === '¡ALARMA!' || J.fase === 'baja' && J.herido < 0.4) { X.fillStyle = `rgba(255,40,30,${0.22 + 0.16 * Math.sin(T * 14)})`; X.fill(caja); } tiembla *= 0.88; trazo(caja, 6, K);
  if (J.fase === 'entra' || J.fase === 'baja') { const u = cl(J.resta / S.tiempo); X.fillStyle = K; X.fillRect(P.x + 8, P.y - 12, P.w - 16, 12); X.fillStyle = u < 0.25 ? '#ff5a48' : ORO; X.fillRect(P.x + 11, P.y - 9, (P.w - 22) * u, 6); for (let i = 0; i < GOLPES; i++) bola(62 + i * 40, 222, 13, 13, i < GOLPES - J.golpes ? '#7ad06a' : '#ff5a48', 5);
    // Lo que falta hasta el bocata
    const v = cl((J.y - 120) / (BOCATA.y - 120)); X.fillStyle = K; X.fillRect(1070, 226, 12, 420); X.fillStyle = '#54486e'; X.fillRect(1073, 229, 6, 414); bola(1076, 232 + 395 * v, 13, 13, '#c9843c', 5); X.drawImage(I.bocata, 1048, 628, 56, 45); if (J.fase === 'entra' || J.t < 3.5) letras(S.pista, 560, 668, 32); }
  if (J.fase === 'entra') grito(S.lema, J.t, 0, 1.15, 566, 420, 74, ORO); for (const g of J.gritos) grito(g.texto, g.t, 0, 1.05, g.x, cl(g.y, P.y + 50, P.y + P.h - 40), g.f, g.c);
  if (J.fase === 'gana' && J.t > FIN.sigue) letras(plan < 2 ? 'Toca para el siguiente bocata' : 'Ventosín, cargado. Toca para volver a empezar', 566, 664, 30);
  if (J.fase === 'pierde' && J.t > 0.9) { con(() => { X.globalAlpha = 0.55 * se(J.t, 0.9, 1.3); X.fillStyle = '#0a0412'; X.fill(caja); }); letras(J.porque, 566, 400, 74, '#ff9b7a'); letras('Toca para repetir', 566, 466, 30); }
}

// --- Control ---
async function enciende() { if (encendido) return; encendido = true; ac = new AudioContext(); general = ac.createGain(); general.gain.value = mudo ? 0 : 1; general.connect(ac.destination); Object.defineProperty(ac, 'destination', { value: general }); empieza(); await Promise.all(Object.entries(SON).map(async ([k, s]) => { V[k] = await ac.decodeAudioData(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer); })); }
const donde = (e) => { const r = cv.getBoundingClientRect(); return ((e.clientX - r.left) * 1280) / r.width; };
cv.onpointermove = (e) => { if (!solo) raton.x = donde(e); }; cv.onpointerdown = (e) => { if (!encendido) { enciende(); return; } sigue(); if (solo) return; cv.setPointerCapture(e.pointerId); raton.x = donde(e); pulsado = true; }; cv.onpointerup = cv.onpointercancel = () => { if (!solo) pulsado = false; };
const nav = document.querySelector('nav'), boton = (texto, f) => { const b = document.createElement('button'); b.textContent = texto; b.onclick = () => { if (!encendido) enciende(); f(b); }; nav.append(b); };
GOLPE.forEach((v, i) => boton(v.nombre, () => empieza(i))); boton('Dimensión avanzada: no', (b) => { prisa = prisa === 1 ? 1.3 : 1; b.textContent = 'Dimensión avanzada: ' + (prisa > 1 ? 'sí' : 'no'); empieza(); });
boton('Silenciar', (b) => { mudo = !mudo; b.textContent = mudo ? 'Con sonido' : 'Silenciar'; general.gain.value = mudo ? 0 : 1; }); boton('Que juegue solo', (b) => { solo = !solo; b.textContent = solo ? 'Juego yo' : 'Que juegue solo'; empieza(); }); boton('Ver el final', () => { J.x = BOCATA.x; J.y = BOCATA.y - 46; J.cam = FONDO - P.h; J.vy = 0; cambia('gana'); });
let antes = performance.now();
function paso(ahora) { const dt = Math.min(0.033, (ahora - antes) / 1000); antes = ahora; if (!window.MANUAL) { if (encendido) mueve(dt); pinta(); if (!encendido) { X.fillStyle = '#10152ecc'; X.fillRect(0, 0, 1280, 720); letras('Toca para empezar, con sonido', 640, 360, 54); } } requestAnimationFrame(paso); }
window.prueba = { empieza: (n, s) => { encendido = true; window.MANUAL = true; solo = s; empieza(n); }, avanza: (seg, ve) => { for (let i = 0; i < Math.round(seg * 60); i++) mueve(1 / 60); if (ve) { tiembla = Math.min(tiembla, 4); pinta(); } } };
Promise.all([...Object.entries(IMG).map(([k, s]) => new Promise((ok, mal) => { const i = new Image(); i.onload = () => { I[k] = i; ok(); }; i.onerror = () => mal(Error(k)); i.src = s; })), document.fonts.load('40px R')]).then(() => { empieza(0); window.LISTO = true; requestAnimationFrame(paso); });
