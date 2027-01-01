// Boceto animado: el villano levanta a los clientes con la Fuerza, los estruja y, al vencerlo, la Fuerza amasa por ti.
// Todo depende solo del tiempo `t` de cada capítulo: así se puede saltar a cualquier punto.
const cv = document.querySelector('canvas'), X = cv.getContext('2d'), K = '#1e130f', PI = Math.PI;
const ROJO = '#ff3b30', GUANTE = '#37313f', TELA = '#1d1826', FORRO = '#7a2230', ORO = '#e0c060', CACA = '#7b4a1f';
const BORDE = 163; // donde empieza el mostrador
const I = {}, V = {};
let ac, T = 0;
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const se = (t, a, b) => { const u = cl((t - a) / (b - a)); return u * u * (3 - 2 * u); };
const mx = (a, b, u) => a + (b - a) * u;
const rnd = (i) => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
const con = (f) => { X.save(); f(); X.restore(); };
const trazo = (p, w, c, x = X) => { x.lineWidth = w; x.strokeStyle = c; x.lineCap = x.lineJoin = 'round'; x.stroke(p); };
const forma = (d, f, w = 7, x = X) => { const p = new Path2D(d); if (f) { x.fillStyle = f; x.fill(p, 'evenodd'); } if (w) trazo(p, w, K, x); };
const bola = (x, y, a, b, f, l = 0, c = X) => { c.beginPath(); c.ellipse(x, y, Math.max(0, a), Math.max(0, b), 0, 0, 7); c.fillStyle = f; c.fill(); if (l) { c.lineWidth = l; c.strokeStyle = K; c.stroke(); } };
const letras = (s, x, y, f, c = '#fff6d8') => con(() => { X.font = f + 'px R'; X.textAlign = 'center'; X.textBaseline = 'middle'; X.lineJoin = 'round'; X.lineWidth = f * 0.22; X.strokeStyle = K; X.strokeText(s, x, y); X.fillStyle = c; X.fillText(s, x, y); });
/** Un grito que entra de golpe y se va. */
const grito = (s, t, de, dura, x, y, f, c) => { const q = t - de; if (q < 0 || q > dura) return; con(() => { X.globalAlpha = cl((dura - q) * 4); X.translate(x, y); const k = 1 + 0.6 * Math.exp(-q * 14); X.scale(k, k); letras(s, 0, 0, f, c); }); };

// --- Sonido ---
const suena = (k, vol = 0.6, v = 1) => { if (!ac || !V[k]) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = V[k]; s.playbackRate.value = v; g.gain.value = vol; s.connect(g).connect(ac.destination); s.start(); };
const nota = (f, d, vol, f2 = f, tipo = 'sine') => { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + d * 0.2); g.gain.linearRampToValueAtTime(0.0001, t + d); o.connect(g).connect(ac.destination); o.start(); o.stop(t + d); };
const soplo = (d, vol, f) => { if (!ac) return; const n = ac.sampleRate * d, b = ac.createBuffer(1, n, ac.sampleRate), c = b.getChannelData(0); for (let i = 0; i < n; i++) c[i] = (Math.random() * 2 - 1) * Math.sin((PI * i) / n); const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); q.type = 'bandpass'; q.frequency.value = f; q.Q.value = 1.5; g.gain.value = vol; s.buffer = b; s.connect(q).connect(g).connect(ac.destination); s.start(); };
const moneda = () => { nota(880, 0.1, 0.1); setTimeout(() => nota(1320, 0.2, 0.1), 80); };
const golpe = () => nota(130, 0.12, 0.35, 50, 'triangle');
const respira = () => { soplo(0.8, 0.5, 700); setTimeout(() => soplo(0.9, 0.5, 380), 950); };

// --- El villano: el pirata de verdad, con el disfraz por encima ---
let traje = 'capucha';
const VW = 700, VH = 1060, lienzo = document.createElement('canvas');
lienzo.width = VW; lienzo.height = VH;
const L = lienzo.getContext('2d');
/** `oscuro`: 1 es solo silueta. `laser`: cuánto mide el porro, de 0 a 1. */
function prepara(pose, oscuro, laser) {
  L.setTransform(1, 0, 0, 1, 0, 0); L.globalCompositeOperation = 'source-over'; L.clearRect(0, 0, VW, VH);
  // La capa, por detrás
  forma('M350 300 C210 330 110 430 60 1060 H640 C590 430 490 330 350 300 Z', FORRO, 9, L);
  forma('M350 300 C190 330 80 430 20 1060 H170 C190 760 220 560 300 430 Z', TELA, 9, L);
  forma('M350 300 C510 330 620 430 680 1060 H530 C510 760 480 560 400 430 Z', TELA, 9, L);
  if (traje === 'capucha') forma('M350 40 C200 60 170 220 190 440 H510 C530 220 500 60 350 40 Z', '#0e0a14', 0, L);
  L.drawImage(pose === 'pierde' ? I.pierde : I.pirata, pose === 'pierde' ? 14 : 132, 100);
  if (pose !== 'pierde') { forma('M350 440 C250 430 150 500 110 1060 H590 C550 500 450 430 350 440 Z', TELA, 9, L); trazo(new Path2D('M350 470 V1060 M270 540 C240 700 230 860 226 1060 M430 540 C460 700 470 860 474 1060'), 7, '#463c55', L); }
  if (traje === 'capucha') {
    forma('M372 4 C300 30 196 84 172 210 C158 290 150 380 76 470 C150 520 250 548 350 556 C450 548 550 520 624 470 C550 380 542 290 528 210 C508 96 430 50 372 4 Z M352 112 C268 116 236 196 238 288 C240 370 286 432 350 470 C414 432 460 370 462 288 C464 196 436 116 352 112 Z', TELA, 9, L);
    trazo(new Path2D('M352 120 C276 124 245 200 247 288 C249 366 292 424 350 459 C408 424 451 366 453 288 C455 200 428 124 352 120 Z'), 12, FORRO, L);
    for (const d of ['M352 30 C270 70 222 120 208 210', 'M196 250 C192 330 170 400 128 458', 'M222 340 C214 400 196 450 170 492', 'M504 250 C508 330 530 400 572 458', 'M478 340 C486 400 504 450 530 492']) trazo(new Path2D(d), 7, '#463c55', L);
  } else {
    // Una olla del revés: se reconoce la idea, pero es un casco de panadero
    forma('M196 232 C150 300 138 360 132 424 L236 440 C232 360 238 300 250 246 Z', '#30333f', 9, L);
    forma('M504 232 C550 300 562 360 568 424 L464 440 C468 360 462 300 450 246 Z', '#30333f', 9, L);
    for (const s of [-1, 1]) trazo(new Path2D(`M${350 + s * 168} 120 C${350 + s * 226} 110 ${350 + s * 226} 184 ${350 + s * 168} 176`), 26, K, L), trazo(new Path2D(`M${350 + s * 168} 120 C${350 + s * 226} 110 ${350 + s * 226} 184 ${350 + s * 168} 176`), 11, '#8b8fa0', L);
    forma('M192 226 L202 66 C206 30 494 30 498 66 L508 226 Z', '#30333f', 9, L);
    forma('M176 212 H524 V246 C440 232 260 232 176 246 Z', '#4b4f60', 9, L);
    trazo(new Path2D('M232 80 L226 180 M258 70 L256 120'), 11, '#8b8fa0', L);
  }
  bola(350, 520, 25, 25, ORO, 7, L); bola(350, 520, 9, 9, FORRO, 4, L);
  if (oscuro > 0) { L.globalCompositeOperation = 'source-atop'; L.fillStyle = `rgba(12,7,20,${oscuro})`; L.fillRect(0, 0, VW, VH); L.globalCompositeOperation = 'source-over'; }
  // El porro láser y los ojos brillan también en la sombra
  if (oscuro > 0.5) for (const x of [312, 382]) { L.shadowColor = ROJO; L.shadowBlur = 24; bola(x, 250, 13, 7, '#ff6a55', 0, L); L.shadowBlur = 0; }
  if (laser > 0 && pose !== 'pierde') {
    const p = new Path2D(); p.moveTo(268, 340); p.lineTo(mx(268, 70, laser), mx(340, 432, laser));
    L.shadowColor = ROJO; L.shadowBlur = 34; trazo(p, 24, ROJO, L); L.shadowBlur = 0; trazo(p, 9, '#fff0ea', L);
    const m = new Path2D(); m.moveTo(298, 326); m.lineTo(262, 343); trazo(m, 28, K, L); trazo(m, 16, '#a9a9b8', L);
  }
}
/** `cabeza` es dónde queda su cara. */
const villano = (x, cabeza, k, halo = 0) => con(() => { X.shadowColor = '#ff4a3c'; X.shadowBlur = halo; X.drawImage(lienzo, x - 350 * k, cabeza - 255 * k, VW * k, VH * k); });

/** La mano enguantada. `c`: 0 abierta como una garra, 1 puño cerrado. */
function garra(x, y, k, c, rot = 0) {
  con(() => {
    X.translate(x, y); X.rotate(rot); X.scale(k, k);
    forma('M-34 24 L-50 190 H50 L34 24 Z', TELA, 7); forma('M-42 30 H42 L46 58 H-46 Z', FORRO, 6);
    const dedos = [[-27, -8, -52, -40, -40, -74], [-10, -16, -20, -62, -6, -92], [9, -16, 14, -62, 22, -90], [26, -8, 44, -44, 46, -70], [-26, 12, -62, 4, -70, -24]];
    const puno = [[-27, -8, -34, -40, -20, -14], [-10, -16, -12, -48, -4, -16], [9, -16, 12, -48, 12, -16], [26, -8, 34, -40, 24, -12], [-26, 12, -44, -2, 2, 4]];
    for (const [w, col] of [[30, K], [19, GUANTE]]) {
      if (w === 30) bola(0, 6, 40, 36, K); else bola(0, 6, 34, 30, GUANTE);
      dedos.forEach((d, i) => { const q = d.map((v, j) => mx(v, puno[i][j], c)), p = new Path2D(); p.moveTo(q[0], q[1]); p.quadraticCurveTo(q[2], q[3], q[4], q[5]); trazo(p, w, col); });
    }
    trazo(new Path2D('M-20 16 Q0 28 20 14'), 4, '#5b5266');
  });
}

// --- La tienda ---
const X0 = [150, 330, 510, 690];
/** Humo rojizo de la Fuerza: tapa el corte del dibujo por abajo y dice quién lo levanta. */
function humo(x, arriba, fuerza, ancho = 62) {
  for (let i = 0; i < 9; i++) { const q = (T * 0.6 + i / 9) % 1, a = i * 2.4 + T * 2; con(() => { X.globalAlpha = 0.75 * fuerza * (1 - q * 0.5); bola(x + Math.cos(a) * ancho * (0.55 + 0.35 * q), BORDE - arriba - 4 + Math.sin(a) * 9 + 8, 21 - q * 6, 13 - q * 3, i % 2 ? '#b8323a' : '#e2604f', 3); }); }
  con(() => { X.globalAlpha = 0.9 * fuerza; X.lineWidth = 5; X.strokeStyle = '#ffb09a'; X.beginPath(); X.ellipse(x, BORDE - arriba, ancho + 6, 12, 0, T * 4, T * 4 + 4.4); X.stroke(); });
}
function cliente(q, x, animo, { sube = 0, gira = 0, sx = 1, sy = 1 } = {}) {
  con(() => { X.beginPath(); X.rect(0, -60, 1280, BORDE + 64 - (sube > 3 ? 0 : 4)); X.clip(); X.translate(x, BORDE - sube + Math.sin(T * 2.4 + x) * 2); X.rotate(gira); X.scale(0.57 * sx, 0.57 * sy); X.drawImage(I[`${q}_${animo}`], -132, -216); });
  if (sube > 3) humo(x, sube, cl(sube / 20));
}
function zurullo(x, y, k, rot) {
  con(() => { X.translate(x, y); X.rotate(rot); X.scale(k, k); for (const [g, c] of [[5, K], [0, CACA]]) { bola(0, 20, 34 + g, 14 + g, c); bola(0, 2, 24 + g, 13 + g, c); bola(2, -14, 13 + g, 12 + g, c); } for (const s of [-1, 1]) { bola(s * 9, 2, 6, 7, '#fff', 3); bola(s * 9, 3, 2.4, 2.4, K); } });
}
const VATER = { x: 1195, y: 490 }, FRAG = { x: 1195, y: 372 }, SELLO = { x: 1195, y: 612 };
function medalla(x, y, k, llena, brillo = 0) {
  con(() => {
    X.translate(x, y); X.scale(k, k);
    if (!llena) { X.setLineDash([9, 8]); X.lineWidth = 5; X.strokeStyle = '#d6e0ff'; X.globalAlpha = 0.65; X.beginPath(); X.arc(0, 0, 37, 0, 7); X.stroke(); X.setLineDash([]); letras('?', 0, 2, 38, '#d6e0ff'); return; }
    if (brillo > 0) { X.shadowColor = ROJO; X.shadowBlur = 50 * brillo; }
    bola(0, 0, 40, 40, ORO, 6); X.shadowBlur = 0; bola(0, 0, 30, 30, '#8c1f2b', 4); X.beginPath(); X.arc(0, 0, 28, 0, 7); X.clip(); garra(1, 10, 0.3, 0.15);
  });
}
function columna({ frags = 0, bote = 0, vater = 0, sello = null, golpeVater = 9, oro = 0 }) {
  X.fillStyle = '#f7dcc0'; X.fillRect(1140, 26, 70, 32); X.fillStyle = K; X.font = '32px R'; X.textAlign = 'center'; X.textBaseline = 'middle'; X.fillText(oro, 1175, 43);
  const pon = (i, x, y, alto) => X.drawImage(i, x - (alto * i.width) / i.height / 2, y - alto / 2, (alto * i.width) / i.height, alto);
  pon(I.bocata, 1195, 184, 36); letras(`${bote}/3`, 1195, 220, 26, ORO); gas(1195, 288, bote >= 3);
  pon(I.frag, FRAG.x, FRAG.y, 44); letras(`${frags}/3`, FRAG.x, 410, 26, ORO);
  con(() => { const k = 1 + 0.35 * Math.exp(-golpeVater * 7) * Math.cos(golpeVater * 25); X.translate(VATER.x, VATER.y); X.scale(k, 2 - k); pon(I.vater, 0, 0, 104); });
  if (vater) letras(`${vater}/5`, VATER.x + 52, VATER.y + 34, 24);
  medalla(SELLO.x, SELLO.y, 1, !!sello, sello?.brillo ?? 0);
  if (sello) letras(sello.cuenta, SELLO.x, SELLO.y + 60, 30, sello.brillo > 0.5 ? '#ff9b7a' : '#fff6d8');
}
/** El gas guía, que es el botón del pedo. */
function gas(x, y, listo) { bola(x, y, 48, 48, listo ? ORO : '#4a3b2a', 5); bola(x, y, 39, 39, '#26391c', 4); for (const [a, b, r] of [[-17, 4, 18], [17, 4, 18], [0, -14, 20], [0, 10, 22]]) bola(x + a, y + b, r, r, '#6ea52f'); for (const k of [-1, 1]) { bola(x + k * 11, y - 7, 8, 9, '#fff', 3); bola(x + k * 9, y - 6, 3, 3, K); } trazo(new Path2D(`M${x - 20} ${y + 12} Q${x - 9} ${y + 2} ${x} ${y + 9} Q${x + 9} ${y + 2} ${x + 20} ${y + 12}`), 9, K); }
const mostrador = () => X.drawImage(I.fondo, 0, 160, 1280, 560, 0, 160, 1280, 560);
/** El microjuego de Amasar, jugado por ti. */
const CICLO = 0.62;
function amasa(t, jugando = true) {
  const q = (t % CICLO) / CICLO, baja = jugando ? se(q, 0.1, 0.35) * (1 - se(q, 0.5, 0.95)) : 0, lado = Math.floor(t / CICLO) % 2 ? 90 : -90;
  con(() => { X.translate(560, 640); X.scale(1 + 0.07 * baja, 1 - 0.14 * baja); X.drawImage(I.masa, -340, -350, 680, 373); });
  if (jugando) X.drawImage(I.puno, 560 + lado - 85, mx(165, 250, baja), 170, 261);
}
const oscurece = (a) => { X.fillStyle = `rgba(10,4,18,${a})`; X.fillRect(0, 0, 1280, BORDE); X.drawImage(I.fondo, 1052, 14, 220, 86, 1052, 14, 220, 86); };
/** El villano, al fondo de la cola. `nivel`, los fragmentos que llevas: 0 solo la mano, 3 entero. */
function alFondo(nivel, cierra, tiembla = 0) {
  const sale = se(nivel, 0, 1) * 0.45 + se(nivel, 1, 2) * 0.35 + se(nivel, 2, 3) * 0.2;
  if (nivel > 0) { prepara('pirata', mx(0.94, 0.25, se(nivel, 1.6, 3)), se(nivel, 1.7, 2.4)); con(() => { X.beginPath(); X.rect(0, 0, 1280, BORDE); X.clip(); villano(968, mx(270, 92, sale) + Math.sin(T * 1.6) * 3, 0.42, 26); }); }
  garra(840 + Math.sin(T * 60) * tiembla, 112 + Math.sin(T * 1.9) * 4, 0.82, cierra, -0.12);
}
/** El rastro que une la mano con su víctima. */
function lazo(x, y, a) { if (a <= 0) return; con(() => { X.globalAlpha = 0.65 * a; const p = new Path2D(); p.moveTo(806, 84); p.bezierCurveTo(770, 30 + Math.sin(T * 5) * 14, x + 90, 40, x + 34, y); X.setLineDash([4, 15]); X.lineDashOffset = T * 70; trazo(p, 9, ROJO); }); }

// --- Los capítulos ---
const ESTRUJA = 8, PLOP = 8.9, CAE = 10.1;
const CAPS = [
  { nombre: '1. Te roba la clientela', dura: 12.5, pie: 'La mano levanta al que pierde la paciencia. Arriba del todo lo estruja y cae al váter. Fíjate: ¿ves la mano mientras miras la masa?',
    sonidos: [[2.5, () => nota(90, 2, 0.12, 140)], [ESTRUJA, () => nota(300, 0.85, 0.12, 900, 'sawtooth')], [PLOP, () => suena('plop')], [CAE, () => suena('cisterna', 0.3, 1.4)]],
    pinta(t) {
      const p = 1 - se(t, 1, ESTRUJA), ap = se(t, ESTRUJA, PLOP), sube = 42 * se(t, 2, ESTRUJA) - 20 * ap, vivo = t < PLOP, abre = 1 - se(t, PLOP + 0.4, PLOP + 1);
      const cierra = mx(0.12 + 0.3 * se(t, 2, ESTRUJA), 1, ap) * abre;
      alFondo(0, cierra, ap * abre * 3);
      cliente('hamster', X0[0], 'tranquilo'); cliente('abuela', X0[1], 'tranquilo', { sube: 5 }); cliente('monja', X0[3], 'alterado', { sube: 15 });
      if (vivo) { lazo(X0[2], 100 - sube, se(t, 2, 3)); cliente('gallina', X0[2] + Math.sin(T * 70) * (p < 0.3 ? 2 + ap * 4 : 0), p > 0.6 ? 'tranquilo' : p > 0.3 ? 'alterado' : 'enfadado', { sube, sx: 1 - 0.55 * ap, sy: 1 + 0.22 * ap }); }
      mostrador(); amasa(t);
      columna({ vater: t > CAE ? 1 : 0, golpeVater: t > CAE ? t - CAE : 9 });
      if (!vivo && t < CAE) { const u = (t - PLOP) / (CAE - PLOP); zurullo(mx(X0[2], VATER.x, u), mx(80, VATER.y - 20, u) - Math.sin(u * PI) * 60, mx(1, 0.6, u), u * 9); }
      const n = t - PLOP; if (n > 0 && n < 0.5) for (let i = 0; i < 9; i++) bola(X0[2] + Math.cos(i * 0.7) * n * 190, 90 + Math.sin(i * 0.7) * n * 130, 26 * (1 - n * 2), 26 * (1 - n * 2), i % 2 ? '#c9a06a' : '#e2604f', 4);
      grito('¡PLOP!', t, PLOP, 1.1, X0[2], 210, 58);
    } },
  { nombre: '2. Cada vez más cerca', dura: 11, pie: 'Cada fragmento lo acerca: asoma, le brillan los ojos y, con el tercero, tapa la luz. Nadie tiene que explicarte que viene un jefe.',
    sonidos: [[1.5, moneda], [2.4, respira], [4.5, moneda], [5.4, respira], [7.5, moneda], [8.4, respira], [8.3, () => nota(70, 2.4, 0.3, 45, 'triangle')]],
    pinta(t) {
      const golpes = [1.5, 4.5, 7.5], nivel = golpes.reduce((s, g) => s + se(t, g + 0.7, g + 1.7), 0), frags = golpes.filter((g) => t > g + 0.7).length;
      oscurece(nivel * 0.16); alFondo(nivel, 0.25 + 0.15 * Math.sin(T * 2));
      const miedo = nivel > 2.3; X0.forEach((x, i) => cliente(['hamster', 'abuela', 'gallina', 'monja'][i], x + (miedo ? Math.sin(T * 45 + i) * 2 : 0), miedo ? 'enfadado' : nivel > 1 ? 'alterado' : 'tranquilo', { sube: 5 + i * 3 + nivel * 7 }));
      mostrador(); amasa(t, t < 8.6); columna({ frags, bote: Math.min(3, frags + 1), vater: 1 });
      golpes.forEach((g, i) => { const u = (t - g) / 0.7; if (u > 0 && u < 1) { const k = 70; X.drawImage(I.frag, mx(X0[0], FRAG.x, u) - k / 2, mx(150, FRAG.y, u) - Math.sin(u * PI) * 70 - k / 2, k, (k * I.frag.height) / I.frag.width); } grito(`¡FRAGMENTO ${i + 1}!`, t, g, 1.3, 560, 230, 50, ORO); });
    } },
  { nombre: '3. El jefe', dura: 14, pie: 'La cola huye y se te echa encima. Su juego está por diseñar: aquí solo se ve cómo entra, cómo pierde y que el premio es suyo.',
    sonidos: [[0.4, () => soplo(0.7, 0.5, 1200)], [1.6, respira], [3, golpe], [5.4, golpe], [6.3, golpe], [7.2, golpe], [8, () => nota(400, 0.9, 0.15, 60, 'sawtooth')], [9.4, () => nota(220, 1.2, 0.16, 880)], [10.7, moneda]],
    pinta(t) {
      const huye = se(t, 0.3, 1.2), entra = se(t, 1, 3), cae = t > 8, hundido = se(t, 11.8, 13.6), golpes = [5.4, 6.3, 7.2], dados = golpes.filter((g) => t > g).length, ult = golpes[dados - 1] ?? -9;
      oscurece(0.48 * (1 - se(t, 8, 9)));
      if (entra === 0) alFondo(3, 0.3);
      if (huye < 1) X0.forEach((x, i) => cliente(['hamster', 'abuela', 'gallina', 'monja'][i], x - huye * 900, 'enfadado', { sube: 26, gira: -0.25 * huye }));
      mostrador();
      if (entra > 0 && hundido < 1) {
        const suelo = 520, x = mx(968, 560, entra) + (t - ult < 0.35 ? Math.sin(T * 80) * 12 : 0), y = mx(130, cae ? 250 : 205, entra) + hundido * 560 + Math.sin(T * 1.7) * 5;
        prepara(cae ? 'pierde' : 'pirata', 0.25 * (1 - entra), cae ? 0 : 1 - dados * 0.27);
        con(() => { X.beginPath(); X.rect(0, 0, 1280, mx(BORDE, suelo, entra)); X.clip(); villano(x, y, mx(0.42, 0.98, entra)); });
        if (entra > 0.9) { con(() => { X.globalAlpha = 0.5 * (1 - hundido); bola(560, suelo, 380, 20, '#0b0714'); }); if (!cae) for (const s of [-1, 1]) con(() => { X.beginPath(); X.rect(0, 0, 1280, suelo + 24); X.clip(); garra(560 + s * 300, suelo - 30, 1.15, 1, s * -0.1); }); }
        const h = t - 8; if (h > 0 && h < 2.4) for (let i = 0; i < 6; i++) { const q = cl(h * 0.6 - i * 0.1); con(() => { X.globalAlpha = (1 - q) * 0.8; bola(450 + Math.sin(i * 2 + q * 5) * 30, 330 - q * 170, 16 + q * 30, 14 + q * 24, '#cfc8d8', 4); }); }
      }
      const sello = t > 10.7 ? { cuenta: '0/5', brillo: 1 - se(t, 10.9, 12) } : null; columna({ frags: t > 10.7 ? 0 : 3, bote: 3, vater: 1, sello });
      if (t > 9.2 && t < 10.7) { const u = se(t, 9.9, 10.7); medalla(mx(560, SELLO.x, u), mx(490, SELLO.y, u), mx(2.2 * se(t, 9.2, 9.6), 1, u), true, 1); }
      if (t > 3.4 && t < 7.9) { X.fillStyle = '#10152ecc'; X.fillRect(230, 575, 660, 100); letras('AQUÍ IRÁ SU JUEGO', 560, 625, 50, '#d6e0ff'); }
      golpes.forEach((g) => grito('¡ZAS!', t, g, 0.7, 760, 250, 64, '#ff9b7a')); grito('SE LE APAGA EL PORRO', t, 8, 1.3, 560, 600, 46); grito('¡LA FUERZA ES TUYA!', t, 10.7, 2.6, 560, 600, 62, ORO);
    } },
  { nombre: '4. La Fuerza amasa por ti', dura: 12, pie: 'El quinto microjuego se hace solo. El contador del sello avisa antes, para que lo esperes.',
    sonidos: [[2.5, moneda], [3.6, () => nota(160, 1.4, 0.2, 640)], [4.6, golpe], [5.3, golpe], [6, golpe], [6.7, golpe], [7.5, () => suena('plop', 0.7, 0.7)], [8.8, moneda]],
    pinta(t) {
      const activa = t > 3.6 && t < 8, listo = t > 7.5, servido = t > 8.8, q = ((t - 4.6) / 0.7) % 1, ap = t > 4.6 && !listo ? Math.exp(-q * 5) : 0, vuela = se(t, 3.6, 4.4);
      cliente('hamster', X0[0], servido ? 'contento' : 'tranquilo', { gira: servido ? Math.sin(T * 12) * 0.06 : 0 }); cliente('abuela', X0[1], 'tranquilo'); cliente('monja', X0[2], 'tranquilo', { sube: 7 });
      mostrador();
      if (t < 2.5) amasa(t); else if (t < 3.6) amasa(0, false);
      else if (!listo) {
        con(() => { X.globalAlpha = 0.25 + 0.3 * vuela; bola(560, 645, 250 - 60 * vuela, 22, '#0b0714'); });
        con(() => { X.translate(560, mx(465, 400, vuela) + Math.sin(T * 3) * 9); X.rotate(Math.sin(T * 2.2) * 0.07); const vert = Math.floor((t - 4.6) / 0.7) % 2; X.scale(mx(1, 0.8, vuela) * (vert ? 1 + 0.25 * ap : 1 - 0.3 * ap), mx(1, 0.8, vuela) * (vert ? 1 - 0.3 * ap : 1 + 0.25 * ap)); X.shadowColor = ROJO; X.shadowBlur = 45 * vuela; X.drawImage(I.masa, -340, -187, 680, 373); });
        for (let i = 0; i < 12; i++) { const a = (i * PI) / 6 + T * 2.4; con(() => { X.globalAlpha = 0.8 * vuela; bola(560 + Math.cos(a) * 340, 400 + Math.sin(a) * 150, 15, 10, i % 2 ? '#b8323a' : '#e2604f', 3); }); }
      } else if (!servido) { const u = se(t, 8.1, 8.8), k = mx(1, 0.25, u) * (1 + 0.4 * Math.exp(-(t - 7.5) * 9)), w = 380, h = (w * I.pan.height) / I.pan.width; con(() => { X.translate(mx(560, X0[0], u), mx(400, 110, u)); X.scale(k, k); X.rotate(u * 5); X.shadowColor = ROJO; X.shadowBlur = 30; X.drawImage(I.pan, -w / 2, -h / 2, w, h); }); }
      const hechos = t < 2.5 ? 3 : t < 7.5 ? 4 : 5; columna({ vater: 1, oro: servido ? 8 : 0, sello: { cuenta: t > 9.6 ? '0/5' : `${hechos}/5`, brillo: activa ? 0.7 + 0.3 * Math.sin(T * 8) : t > 2.5 && t < 3.6 ? 0.4 : 0 } });
      grito('¡LA FUERZA!', t, 3.6, 1.6, 560, 230, 70, '#ff9b7a'); grito('+8', t, 8.8, 1.3, X0[0] + 110, 100, 46, ORO); grito('(tú, ni tocarlo)', t, 5.4, 2, 560, 650, 34);
    } },
];

// --- Control ---
let cap = 0, t = 0, antes = performance.now(), parado = false;
const nav = document.querySelector('#caps'), pie = document.querySelector('#pie');
const boton = (texto, f) => { const b = document.createElement('button'); b.textContent = texto; b.onclick = () => f(b); nav.append(b); return b; };
const ir = (i, cuando = 0) => { cap = i; t = cuando; pie.textContent = CAPS[i].pie; botones.forEach((b, j) => b.classList.toggle('si', j === i)); };
const botones = CAPS.map((c, i) => boton(c.nombre, () => ir(i)));
boton('Traje: capucha', (b) => { traje = traje === 'capucha' ? 'olla' : 'capucha'; b.textContent = `Traje: ${traje === 'capucha' ? 'capucha' : 'casco de olla'}`; });
boton('Pausa', (b) => { parado = !parado; b.textContent = parado ? 'Seguir' : 'Pausa'; });
const dibuja = () => { X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.drawImage(I.fondo, 0, 0); CAPS[cap].pinta(t); };
function paso(ahora) {
  const dt = Math.min(0.05, (ahora - antes) / 1000); antes = ahora;
  if (!parado) {
    T += dt; const de = t; t += dt;
    for (const [cuando, f] of CAPS[cap].sonidos) if (cuando >= de && cuando < t) f();
    if (t > CAPS[cap].dura) ir((cap + 1) % CAPS.length);
  }
  dibuja(); requestAnimationFrame(paso);
}
/** Para las capturas: se planta en un punto, parado. */
window.foto = (i, cuando, ropa = 'capucha') => { parado = true; traje = ropa; T = cuando; ir(i, cuando); dibuja(); };
Promise.all([...Object.entries(IMG).map(([k, s]) => new Promise((ok, mal) => { const i = new Image(); i.onload = () => { I[k] = i; ok(); }; i.onerror = mal; i.src = s; })), document.fonts.load('40px R')]).then(() => { ir(0); window.LISTO = true; requestAnimationFrame(paso); });
document.querySelector('#tapa').onclick = async (e) => { e.target.remove(); ir(0); ac = new AudioContext(); await Promise.all(Object.entries(SON).map(async ([k, s]) => { V[k] = await ac.decodeAudioData(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer); })); };
