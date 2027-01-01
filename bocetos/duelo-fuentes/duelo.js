// Boceto jugable: el porro láser contra la barra de pan. Una sola regla: pon tu láser donde brilla la línea.
const CERCA = 88, LARGO = 430, AZUL = '#3f9dff', PIES = 612, ESC = 0.66, CAIDO = ESC * 0.9, MANO = 0.6, AGARRE = 62, CORTA = 474, FINA = 0.6;
/**
 * Las poses del jefe, medidas en su dibujo: la boca del sable y hacia dónde apunta, los pies y cuánto hay que
 * escalarla para que la cabeza mida lo mismo en todas. `mango`: los tramos de papel a la vista, desde la boca.
 */
const POSES = {
  guardia: { mango: [[0, 138]], boca: [48, 66], dir: -1.83, pies: [190, 590], k: 1, ondea: 1 },
  arma: { mango: [[0, 108]], boca: [128, 22], dir: -1.17, pies: [195, 592], k: 1.09, ondea: 1 },
  baja: { mango: [[0, 100]], boca: [200, 490], dir: 1.94, pies: [220, 530], k: 1.04, ondea: 0 },
  lado: { mango: [[0, 112]], boca: [20, 262], dir: -2.85, pies: [370, 585], k: 0.94, ondea: 0 },
  fuerza: { mango: [[0, 30], [76, 124]], boca: [428, 436], dir: 2.25, pies: [290, 622], k: 0.95, ondea: 1, mano: [70, 160] },
};
const NIVELES = {
  normal: { nombre: 'Primeras rondas', aviso: 1.25, doble: 0.62, fintas: 0, empuje: 0.12 },
  alta: { nombre: 'Rondas altas', aviso: 0.85, doble: 0.45, fintas: 0.35, empuje: 0.18 },
};
const TANTEO = 4, ROBO2 = 7, CHOQUE = 10, TAJO = 0.16;
/** La entrada, en segundos: a oscuras respira una vez, prende el porro y luego tu barra. */
const ENTRA = { respira: 0.1, rojo: 2, azul: 2.6, titulo: 2.75, fin: 3.7 };
/** En qué segundo de la derrota pasa cada cosa. */
const FIN = { pose: 0.55, arde: 1.5, ceniza: 5, sello: 5.1, llega: 6.3, repite: 7 };
let nivel = 'normal', solo = false, S, pausa = 0, tiembla = 0, ritmo = 1;
const raton = { x: 560, y: 520 }, azar = Math.random, cam = { x: 640, y: 360, z: 1 };
const giro = (de, a) => { let d = (a - de) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return d; };

/** Los cortes: dónde pone la mano y hacia dónde va el láser. */
const CORTES = [
  { x: 210, y: 420, a: PI / 2 }, { x: 560, y: 420, a: PI / 2 }, { x: 910, y: 420, a: PI / 2 },
  { x: 452, y: 470, a: PI }, { x: 668, y: 470, a: 0 }, { x: 330, y: 400, a: 1 }, { x: 790, y: 400, a: PI - 1 },
].map((c) => ({ ...c, pose: Math.abs(Math.sin(c.a)) < 0.3 ? 'lado' : 'baja', vuelta: Math.cos(c.a) > 0.1 }));
const lejos = (p, c) => { const u = cl((p.x - c.x) * Math.cos(c.a) + (p.y - c.y) * Math.sin(c.a), 10, LARGO); return Math.hypot(p.x - c.x - Math.cos(c.a) * u, p.y - c.y - Math.sin(c.a) * u); };
/** Uno al azar que no repita el último ni pase ya por donde está tu láser: siempre hay que moverse. */
const elige = (evita = []) => { const v = CORTES.map((_, k) => k).filter((k) => k !== S.ultimo && !evita.includes(k) && lejos(S.barra, CORTES[k]) > CERCA * 1.25); return v[Math.floor(azar() * v.length)]; };

// --- Sonido: zumbido de los dos láseres, barridos y choques ---
let zumba = null;
function zumbido() {
  const crea = (f) => { const o = ac.createOscillator(), o2 = ac.createOscillator(), q = ac.createBiquadFilter(), g = ac.createGain(); o.type = o2.type = 'sawtooth'; o.frequency.value = f; o2.frequency.value = f * 1.012; q.type = 'lowpass'; q.frequency.value = 420; g.gain.value = 0; o.connect(q); o2.connect(q); q.connect(g).connect(ac.destination); o.start(); o2.start(); return { o, q, g, f }; };
  zumba = { rojo: crea(74), azul: crea(104) };
}
const vibra = (z, vivo, v) => { const t = ac.currentTime; z.g.gain.setTargetAtTime(vivo ? 0.022 + Math.min(0.06, v * 0.000035) : 0, t, 0.04); z.o.frequency.setTargetAtTime(z.f * (1 + Math.min(0.5, v * 0.00022)), t, 0.05); z.q.frequency.setTargetAtTime(420 + Math.min(1400, v * 0.8), t, 0.04); };
/** Su respiración dentro de la olla. La grabación sale de la receta del juego (`respira.mjs`). */
const vader = (vol) => { S.aliento = 0; suena('respira', vol); };
const barrido = () => soplo(0.26, 0.5, 900);
const chispazo = (k = 1) => { soplo(0.34, 1.1 * k, 3200); soplo(0.18, 0.9 * k, 1500); nota(1500, 0.22, 0.1 * k, 260, 'square'); nota(95, 0.28, 0.4 * k, 38, 'triangle'); };
const enciendeSable = () => { nota(60, 0.45, 0.18, 230, 'sawtooth'); soplo(0.4, 0.6, 1800); };

// --- Estado ---
function empieza() {
  S = { fase: 'entra', t: 0, vida: 5, paradas: 0, robos: 0, cortes: [], espera: 0.4, barra: { x: 560, y: 520 }, mio: { x: 560, y: 700, a: -PI / 2, l: 0 }, golpe: { x: 0, y: 0 }, suyo: { x: 690, y: 420, a: -1.1, vx: 0, vy: 0, va: 0, l: 0 }, tajo: null, cuerpo: { pose: 'guardia', vuelta: false, x: 600, y: PIES, k: 0.92, r: 0, vx: 0 }, fantasmas: [], volteo: 1, estelas: { rojo: [], azul: [] }, chispas: [], humos: [], destellos: [], retroceso: 9, dolor: 9, pulso: 0.5, ultimo: -1, grito: '', lado: 1, quema: 0, olla: null, hechos: {} };
  ritmo = 1;
}
const cambia = (fase) => { S.fase = fase; S.t = 0; S.cortes = []; S.tajo = null; S.espera = 0.45; S.hechos = {}; };
/** Hace algo una sola vez dentro de una fase. */
const unaVez = (k, f) => { if (!S.hechos[k]) { S.hechos[k] = true; f(); } };
function lanza(n) {
  const v = NIVELES[nivel];
  for (let i = 0; i < n; i++) {
    const k = elige(); S.ultimo = k; let finta = null;
    if (n === 1 && azar() < v.fintas) finta = elige([k]) ?? null;
    S.lado = -S.lado;
    S.cortes.push({ ...CORTES[k], lado: S.lado, finta: finta === null ? null : CORTES[finta], t: -i * v.doble, aviso: v.aviso + (i ? 0.1 : 0), hecho: 0 });
  }
}
function revienta(x, y, n, fuerza, colores) { for (let i = 0; i < n; i++) { const a = azar() * 2 * PI, v = fuerza * (0.3 + azar()); S.chispas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, t: 0, d: 0.25 + azar() * 0.45, c: colores[i % colores.length], w: 2 + azar() * 4 }); } }
const CHISPAS = ['#fff6d8', '#ffd27a', '#ff8a5c', '#9fd0ff'];
function corteRecibido(x, y) { S.vida--; S.dolor = 0; tiembla = 20; pausa = 0.1; revienta(x, y, 22, 520, ['#f3d9a0', '#c98b3c', '#ff6a55']); nota(240, 0.35, 0.24, 60, 'sawtooth'); soplo(0.3, 0.8, 700); if (S.vida <= 0) cambia('pierde'); }
function resuelve(c) {
  c.hecho = 0.001; const b = S.barra, u = cl((b.x - c.x) * Math.cos(c.a) + (b.y - c.y) * Math.sin(c.a), 20, LARGO - 20), p = { x: c.x + Math.cos(c.a) * u, y: c.y + Math.sin(c.a) * u };
  c.bien = lejos(b, c) < CERCA;
  if (c.bien) {
    S.paradas++; S.retroceso = 0; tiembla = 16; pausa = 0.08; ritmo = 0.22; S.golpe = { x: Math.cos(c.a + (c.lado * PI) / 2) * 46, y: Math.sin(c.a + (c.lado * PI) / 2) * 46 + 18 };
    revienta(p.x, p.y, 34, 900, CHISPAS); S.destellos.push({ ...p, t: 0, k: 1 }); chispazo(); S.grito = ['¡TOMA!', '¡CRUJIENTE!', '¡PAN!', '¡ZAS!'][S.paradas % 4];
  } else corteRecibido(b.x, b.y);
}
const hurtada = () => ({ x: 400 + Math.sin(S.t * 2.3) * 190, y: mx(S.barra.y, 420 + Math.sin(S.t * 3.7) * 70, se(S.t, 0, 0.5)) });
function pulsa() {
  if ((S.fase === 'gana' && S.t > FIN.repite) || (S.fase === 'pierde' && S.t > 1.8)) { empieza(); return; }
  if (S.fase === 'entra' && S.t > 0.5) { cambia('tanteo'); return; } // quien ya lo ha visto, se lo salta
  if (S.fase === 'roba' && S.t > 0.35) { const p = hurtada(); if (Math.hypot(raton.x - p.x, raton.y - p.y) < 130) { S.barra = { ...p }; revienta(p.x, p.y, 20, 500, ['#9fd0ff', '#fff6d8']); enciendeSable(); cambia('dobles'); } }
  if (S.fase === 'choque' && S.t > 0.7) { S.pulso += 0.055; const c = cruce(); revienta(c.x, c.y, 9, 760, CHISPAS); tiembla = 7; soplo(0.1, 0.5, 2600); golpe(); }
}
const cruce = () => ({ x: mx(440, 400, S.pulso), y: mx(455, 365, S.pulso) });
/** Juega solo: para enseñarlo y para probarlo. */
function robot(dt) {
  const c = S.cortes.find((k) => !k.hecho && k.t > 0.25), meta = S.fase === 'roba' ? hurtada() : c ? { x: c.x + Math.cos(c.a) * 150, y: c.y + Math.sin(c.a) * 150 } : { x: 560, y: 500 };
  const u = 1 - Math.exp(-dt * 11); raton.x = mx(raton.x, meta.x, u); raton.y = mx(raton.y, meta.y, u);
  S.pulsado = (S.pulsado ?? 0) + dt; if (S.pulsado > 0.15 && (S.fase === 'choque' || (S.fase === 'roba' && S.t > 1.3))) { S.pulsado = 0; pulsa(); }
}

// --- Movimiento ---
function mueve(real) {
  ritmo = mx(ritmo, S.fase === 'gana' && S.t < 0.5 ? 0.35 : 1, 1 - Math.exp(-real * 9)); const dt = real * ritmo;
  T += dt; S.t += dt; S.retroceso += dt; S.dolor += dt; S.aliento = (S.aliento ?? 0) + dt; if (S.aliento > 4 && ['tanteo', 'dobles'].includes(S.fase)) vader(0.7); if (solo) robot(dt);
  const n = NIVELES[nivel], b = S.barra, m = S.mio, s = S.suyo;
  const sig = S.cortes.find((c) => !c.hecho && c.t > 0), lucha = S.fase === 'tanteo' || S.fase === 'dobles';
  // Reglas
  for (const c of S.cortes) { c.t += dt; if (c.hecho) c.hecho += dt; else if (c.t >= c.aviso && lucha) resuelve(c); }
  S.cortes = S.cortes.filter((c) => c.hecho < 0.35);
  if (S.fase === 'entra') { if (S.t > ENTRA.respira) unaVez('aire', () => vader(1)); if (S.t > ENTRA.rojo) unaVez('rojo', enciendeSable); if (S.t > ENTRA.azul) unaVez('azul', enciendeSable); if (S.t > ENTRA.fin) cambia('tanteo'); }
  if (lucha && S.fase !== 'pierde' && !S.cortes.length && (S.espera -= dt) < 0) {
    S.espera = 0.3;
    if (S.paradas >= CHOQUE) { cambia('choque'); S.pulso = 0.5; chispazo(1.2); S.destellos.push({ ...cruce(), t: 0, k: 1.5 }); ritmo = 0.2; }
    else if ((S.robos === 0 && S.paradas >= TANTEO) || (S.robos === 1 && S.paradas >= ROBO2)) { cambia('roba'); S.robos++; nota(160, 1.2, 0.05, 420); vader(1); } else lanza(S.fase === 'dobles' ? 2 : 1);
  }
  if (S.fase === 'roba' && S.t > 3.4) { const p = hurtada(); S.barra = { ...p }; corteRecibido(p.x, p.y); if (S.vida > 0) cambia('dobles'); }
  if (S.fase === 'choque' && S.t > 0.7) {
    S.pulso -= n.empuje * dt; const c = cruce(); if (azar() < dt * 45) revienta(c.x, c.y, 2, 620, CHISPAS);
    if (S.pulso >= 1) { S.destellos.push({ ...c, t: 0, k: 2.4 }); cambia('gana'); chispazo(1.5); pausa = 0.2; tiembla = 30; ritmo = 0.15; } else if (S.pulso <= 0) { corteRecibido(c.x, c.y); if (S.vida > 0) { S.pulso = 0.5; S.t = 0; } }
  }
  if (S.fase === 'gana') {
    if (S.t > FIN.pose) unaVez('dolor', () => { nota(210, 1.1, 0.16, 90, 'sawtooth'); soplo(1, 0.5, 500); });
    if (S.t > FIN.arde) unaVez('arde', () => soplo(3.4, 0.6, 2600));
    S.quema = cl((S.t - FIN.arde) / (FIN.ceniza - FIN.arde)); ceniza(dt);
    if (S.t > FIN.sello) unaVez('sello', () => nota(220, 1.2, 0.16, 880)); if (S.t > FIN.llega) unaVez('llega', moneda);
  }
  // Tu láser: el centro sigue al ratón, y se cruza solo con el que viene
  const antesM = { x: m.x, y: m.y, a: m.a }, antesS = { x: s.x, y: s.y, a: s.a };
  if (!['roba', 'gana', 'pierde', 'choque'].includes(S.fase)) { const u = 1 - Math.exp(-dt * 26); b.x = mx(b.x, cl(raton.x, 130, 1000), u); b.y = mx(b.y, cl(raton.y, 250, 620), u); }
  S.golpe.x *= Math.exp(-real * 7); S.golpe.y *= Math.exp(-real * 7);
  let a = -PI / 2 + ((b.x - 560) / 560) * 0.55, centro = { x: b.x + S.golpe.x, y: b.y + S.golpe.y };
  if (sig && lucha) { const q = sig.finta && sig.t < sig.aviso * 0.42 ? sig.finta : sig; a = [q.a + PI / 2, q.a - PI / 2].sort((p, r) => Math.sin(p) - Math.sin(r))[0]; if (Math.abs(Math.sin(a)) < 0.35) a = b.x < 560 ? PI + 0.35 : -0.35; }
  if (S.fase === 'roba') { centro = hurtada(); a = m.a + dt * 9; }
  m.a += giro(m.a, a) * (S.fase === 'roba' ? 1 : 1 - Math.exp(-dt * 17));
  const largo = LARGO * mx(0.45, 1, S.vida / 5); m.l = mx(m.l, S.fase === 'pierde' || (S.fase === 'entra' && S.t < ENTRA.azul) || (S.fase === 'gana' && S.t > 1.3) ? 0 : largo, 1 - Math.exp(-dt * 14));
  const medio = largo * 0.45 + AGARRE; m.x = centro.x - Math.cos(m.a) * medio; m.y = centro.y - Math.sin(m.a) * medio;
  if (S.fase === 'choque') { const c = cruce(); m.a = -1.02 + Math.sin(T * 64) * 0.012; m.x = c.x - Math.cos(m.a) * 290; m.y = c.y - Math.sin(m.a) * 290; }
  if (S.fase === 'gana') { const u = se(S.t, 0, 0.3); m.a = mx(-2.3, 0.35, u); m.x = mx(480, 420, u); m.y = mx(560, 500, u) + se(S.t, 0.9, 1.6) * 420; }
  if (S.fase === 'pierde') { m.y = 560 + S.t * S.t * 500; m.a += dt * 5; }
  // El suyo: una pose entera por momento. El cuerpo viaja, la hoja barre en arco y nunca vuelve a cero.
  const q0 = S.cuerpo, dado = S.cortes.find((c) => c.hecho); let quiere = { pose: 'guardia', vuelta: false, x: 610 + Math.sin(T * 1.3) * 14, y: PIES + 12, k: 0.82, r: -0.16 + Math.sin(T * 1.1) * 0.02 }, vel = 9, hoja = null;
  if (S.fase === 'choque') { const c = cruce(); quiere = clava('lado', false, c.x + 120 + Math.sin(T * 70) * 2, c.y + 34, -2.87, 1.02); vel = 16; }
  else if (S.fase === 'roba') quiere = { pose: 'fuerza', vuelta: false, x: 800, y: PIES, k: 0.95, r: Math.sin(T * 7) * 0.008 };
  else if (S.fase === 'pierde') quiere = { pose: 'guardia', vuelta: false, x: 600, y: PIES + 60, k: 1.08, r: 0 };
  else if (S.fase === 'gana') quiere = { ...q0, x: q0.x + dt * 40 };
  else if (sig && lucha) {
    const q = sig.finta && sig.t < sig.aviso * 0.42 ? sig.finta : sig, golpe = clava(q.pose, q.vuelta, q.x, q.y, q.a, 0.9);
    if (sig.t > sig.aviso - TAJO) {
      if (S.tajo?.c !== sig) { S.tajo = { c: sig, x: q0.x, y: q0.y, k: q0.k, r: q0.r, bx: s.x, by: s.y, a: s.a, d: giro(s.a, sig.a) }; barrido(); }
      const j = S.tajo, u = cl((sig.t - sig.aviso + TAJO) / TAJO), e = u ** 1.8; posa(u > 0.3 ? sig.pose : q0.pose, u > 0.3 ? sig.vuelta : q0.vuelta); Object.assign(q0, { x: mx(j.x, golpe.x, e), y: mx(j.y, golpe.y, e), k: mx(j.k, golpe.k, e), r: mx(u > 0.3 ? golpe.r * 0.4 : j.r, golpe.r, e) }); { const o = boca(q0); hoja = { x: o.x, y: o.y, a: j.a + j.d * u ** 1.5 }; } quiere = null;
    } else { const izq = q.x < 560; quiere = { pose: 'arma', vuelta: izq, x: 560 + (q.x - 560) * 0.42, y: PIES + 18 - 14 * Math.sin(PI * cl(sig.t / sig.aviso)), k: 0.8, r: (izq ? -1 : 1) * 0.34 * se(sig.t, 0, sig.aviso * 0.8) }; vel = 11; }
  }
  // El rebote: si lo paras, sale despedido hacia atrás, cuerpo incluido; si entra, sigue de largo. Más corto si ya viene otro golpe
  if (quiere && dado && dado.hecho < (sig ? 0.13 : 0.35)) { const e = dado.lado * (dado.bien ? -0.5 * (1 - Math.exp(-dado.hecho * 28)) : 0.12); q0.r = S.girado + e * 0.4; const o = boca(q0); hoja = { x: o.x, y: o.y, a: dado.a + e }; quiere = null; } else if (!quiere) S.girado = q0.r;
  if (quiere) { if (q0.pose !== quiere.pose || q0.vuelta !== quiere.vuelta) S.estelas.rojo.length = 0; posa(quiere.pose, quiere.vuelta); const u = 1 - Math.exp(-dt * vel); for (const w of ['x', 'y', 'k', 'r']) q0[w] = mx(q0[w], quiere[w], u); }
  // La hoja va siempre con su mango; al cambiar de pose llega una pizca tarde
  if (!hoja) { const o = boca(q0); hoja = { x: o.x, y: o.y, a: o.a + cl(giro(o.a, s.a) * Math.exp(-dt * 24), -0.45, 0.45) }; }
  Object.assign(s, hoja); for (const g of S.fantasmas) g.t += dt; S.fantasmas = S.fantasmas.filter((g) => g.t < 0.14);
  const suLargo = LARGO * mx(1, 0.55, cl(S.paradas / CHOQUE)); s.l = mx(s.l, (S.fase === 'entra' && S.t < ENTRA.rojo) || (S.fase === 'gana' && S.t > 0.25) ? 0 : suLargo, 1 - Math.exp(-dt * 14));
  q0.vx = mx(q0.vx, dt ? (q0.x - (S.antesX ?? q0.x)) / dt : 0, 0.2); S.antesX = q0.x;
  const lado = Math.cos(m.a); if (lado < -0.3) S.volteo = -1; else if (lado > -0.1) S.volteo = 1;
  // Estelas, chispas y humo
  const punta = (q, r) => ({ x: q.x + Math.cos(q.a) * r, y: q.y + Math.sin(q.a) * r }), mia = bocaMia();
  for (const [e, q] of [[S.estelas.rojo, s], [S.estelas.azul, mia]]) { const p = punta(q, 30), z = punta(q, q.l); e.push({ x: p.x, y: p.y, X: z.x, Y: z.y, t: 0 }); for (const h of e) h.t += dt; while (e.length && e[0].t > 0.13) e.shift(); }
  if (ac && zumba) for (const [z, q, v] of [[zumba.rojo, s, antesS], [zumba.azul, m, antesM]]) vibra(z, q.l > 40 && !window.MANUAL, S.fase === 'roba' ? 0 : (Math.hypot(q.x - v.x, q.y - v.y) + Math.abs(giro(v.a, q.a)) * 300) / Math.max(dt, 0.004));
  if (s.l > 60 && azar() < dt * 26) { const p = punta(s, s.l); S.humos.push({ x: p.x, y: p.y, t: 0, r: 7 + azar() * 7, f: azar() * 6 }); }
  for (const p of S.chispas) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 900 * dt; p.vx *= 1 - dt * 1.5; } S.chispas = S.chispas.filter((p) => p.t < p.d);
  for (const p of S.humos) { p.t += dt; p.y -= 46 * dt; p.x += Math.sin(p.f + p.t * 4) * 16 * dt; } S.humos = S.humos.filter((p) => p.t < 1.5);
  for (const p of S.destellos) p.t += dt; S.destellos = S.destellos.filter((p) => p.t < 0.4);
  // Cámara
  const q = S.fase === 'choque' ? { x: 610, y: 345, z: 1.06 + S.pulso * 0.1 } : S.fase === 'gana' ? (S.t < FIN.sello ? { x: 630, y: 352, z: 1.05 } : { x: 640, y: 360, z: 1 }) : S.fase === 'entra' ? ((u) => ({ x: mx(560, 640, u), y: mx(190, 360, u), z: mx(1.9, 1, u) }))(se(S.t, 1.3, 3.5)) : { x: 640, y: 360, z: 1 }, v = S.fase === 'entra' ? 1 : 1 - Math.exp(-real * (S.fase === 'choque' ? 7 : 3.2));
  for (const w of ['x', 'y', 'z']) cam[w] = mx(cam[w], q[w], v);
}

/** La boca del mango en pantalla, según la pose y dónde están los pies. */
function boca(c) { const p = POSES[c.pose], e = c.vuelta ? -1 : 1, k = c.k * p.k, x = (p.boca[0] - p.pies[0]) * k * e, y = (p.boca[1] - p.pies[1]) * k, d = c.vuelta ? PI - p.dir : p.dir; return { x: c.x + x * Math.cos(c.r) - y * Math.sin(c.r), y: c.y + x * Math.sin(c.r) + y * Math.cos(c.r), a: d + c.r }; }
/** Dónde van los pies para que la boca del mango quede en un punto y apuntando a `a`. */
function clava(pose, vuelta, x, y, a, k) { const p = POSES[pose], r = cl(giro(vuelta ? PI - p.dir : p.dir, a), -0.5, 0.5), o = boca({ pose, vuelta, x: 0, y: 0, k, r }); return { pose, vuelta, x: x - o.x, y: y - o.y, k, r }; }
/** Cambia de pose dejando un rastro de la anterior, que es lo que da la sensación de movimiento. */
function posa(pose, vuelta) { const c = S.cuerpo; if (c.pose === pose && c.vuelta === vuelta) return; S.fantasmas.push({ ...c, t: 0 }); c.pose = pose; c.vuelta = vuelta; }
/** Tu láser empieza en la anilla, no en la mano. */
const bocaMia = () => { const m = S.mio; return { x: m.x + Math.cos(m.a) * AGARRE, y: m.y + Math.sin(m.a) * AGARRE, a: m.a, l: m.l }; };

// --- La ceniza: se consume desde los pies hacia la mano tendida ---
const CW = 400, CH = 439; let cenizas = null;
function preparaCeniza() {
  const l = document.createElement('canvas'); l.width = CW; l.height = CH; const x = l.getContext('2d', { willReadFrequently: true }); x.drawImage(I.cae, 0, 0, CW, CH); const o = x.getImageData(0, 0, CW, CH), d = new Float32Array(CW * CH), lista = []; let max = 0;
  const bulto = (i, j, e) => { const a = Math.floor(i / e), b = Math.floor(j / e), u = i / e - a, v = j / e - b, r = (p, q) => rnd(p * 57 + q * 131 + e); return mx(mx(r(a, b), r(a + 1, b), u), mx(r(a, b + 1), r(a + 1, b + 1), u), v); };
  for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { const n = j * CW + i; d[n] = Math.hypot((i - 365) * 0.75, j - 60) + (bulto(i, j, 26) - 0.5) * 80 + (bulto(i, j, 7) - 0.5) * 30; if (o.data[n * 4 + 3] > 60) { lista.push(n); max = Math.max(max, d[n]); } }
  lista.sort((a, b) => d[b] - d[a]); const pot = new Uint8Array(CW * CH); for (const n of lista) { const u = (n % CW) / CW, v = Math.floor(n / CW) / CH; if (u > 0.24 && u < 0.61 && v < (u < 0.32 ? 0.215 : 0.195 - (u - 0.29) * 0.28)) pot[n] = 1; }
  cenizas = { l, x, o, d, lista, max, pot, sale: x.createImageData(CW, CH) };
}
/** De un punto del dibujo de la derrota a la pantalla. */
const enEscena = (i, j) => { const k = CAIDO * 2; return { x: 560 + (i - 196) * k, y: PIES + (j - CH) * k }; };
function ceniza(dt) {
  S.polvo ??= []; const c = cenizas, hasta = Math.floor(c.lista.length * S.quema), de = S.frente ?? 0; S.frente = hasta;
  const n = Math.min(44, Math.ceil((hasta - de) / 12)); for (let i = 0; i < n; i++) { const p = c.lista[de + Math.floor(azar() * (hasta - de))]; if (p === undefined || (c.pot[p] && !S.olla)) continue; const e = enEscena(p % CW, Math.floor(p / CW)); S.polvo.push({ ...e, vx: 30 + azar() * 120, vy: -20 - azar() * 110, t: 0, d: 0.9 + azar() * 1.5, r: 1.5 + azar() * 4.5, brasa: azar() < 0.13, f: azar() * 9 }); }
  if (!S.olla && S.quema > 0.66) S.olla = { ...enEscena(168, 42), vy: -60, a: -0.18, va: 1.3, botes: 0 };
  const o = S.olla; if (o && o.botes < 4) { o.vy += 1700 * dt; o.y += o.vy * dt; o.x -= 26 * dt; o.a += o.va * dt; if (o.y > PIES - 34) { o.y = PIES - 34; o.vy *= -0.42; o.va *= -0.6; o.botes++; tiembla = 9 / o.botes; nota(620 / o.botes ** 0.2, 0.5, 0.2 / o.botes, 560, 'triangle'); nota(1480, 0.35, 0.07 / o.botes, 1400); if (o.botes === 4) o.a = 0; } }
  for (const p of S.polvo) { p.t += dt; p.x += (p.vx + Math.sin(p.f + p.t * 5) * 40) * dt; p.y += p.vy * dt; } S.polvo = S.polvo.filter((p) => p.t < p.d);
}
function pintaCeniza() {
  const c = cenizas, O = c.o.data, D = c.sale.data, n = c.lista.length, hasta = Math.floor(n * S.quema), corte = S.quema <= 0 ? 1e9 : S.quema >= 1 ? -1e9 : c.d[c.lista[hasta]];
  for (let i = 0; i < c.d.length; i++) {
    const j = i * 4, r = corte - c.d[i]; if (O[j + 3] === 0 || r < 0 || (c.pot[i] && S.olla)) { D[j + 3] = 0; continue; }
    if (c.pot[i] || r > 46) { D[j] = O[j]; D[j + 1] = O[j + 1]; D[j + 2] = O[j + 2]; } else if (r < 5) { D[j] = 255; D[j + 1] = 190; D[j + 2] = 90; } else if (r < 12) { D[j] = 255; D[j + 1] = 92; D[j + 2] = 30; } else { const g = 60 + ((O[j] + O[j + 1] + O[j + 2]) / 3) * 0.6, u = (r - 12) / 34; D[j] = mx(g, O[j], u); D[j + 1] = mx(g * 0.97, O[j + 1], u); D[j + 2] = mx(g * 0.95, O[j + 2], u); }
    D[j + 3] = O[j + 3];
  }
  c.x.putImageData(c.sale, 0, 0); const e = enEscena(0, 0), k = CAIDO * 2; X.drawImage(c.l, e.x + (S.t < FIN.arde ? Math.sin(T * 50) * 3 : 0), e.y, CW * k, CH * k);
}

// --- Dibujo ---
/** La barra de pan, de luz y afinada: `hoja`, tu mano sin ella y el cabo que se ve cuando te la quitan. */
let pan = null;
function preparaPan() {
  const lienzo = (w, h) => { const l = document.createElement('canvas'); l.width = w; l.height = h; return l; }, hoja = lienzo(184, CORTA), x = hoja.getContext('2d'); x.drawImage(I.tuya, 0, 0); const o = x.getImageData(0, 0, 184, CORTA), d = o.data;
  for (let j = 0; j < CORTA; j++) for (let i = 0; i < 184; i++) { const n = (j * 184 + i) * 4; if (!d[n + 3]) continue; const v = (d[n] * 0.3 + d[n + 1] * 0.59 + d[n + 2] * 0.11) / 255, sube = Math.min(1, (CORTA - j) / 80), lado = Math.abs(i - 92) / 42, c = v < 0.2 ? [30, 105, 225] : lado < 0.5 ? [255, 255, 255] : lado < 0.78 ? [165, 218, 255] : [63, 157, 255], u = sube * (v < 0.34 ? 0.8 : 1); for (let k = 0; k < 3; k++) d[n + k] += (c[k] - d[n + k]) * u; }
  x.putImageData(o, 0, 0); const mano = lienzo(I.tuya.width, I.tuya.height), y = mano.getContext('2d'); y.drawImage(I.tuya, 0, CORTA - 4, I.tuya.width, I.tuya.height - CORTA + 4, 0, CORTA - 4, I.tuya.width, I.tuya.height - CORTA + 4);
  const cabo = lienzo(184, 190), z = cabo.getContext('2d'); z.translate(184, 190); z.rotate(PI); z.drawImage(I.tuya, 0, 0, 184, 190, 0, 0, 184, 190); pan = { hoja, mano, cabo };
}
/** La hoja es la propia barra: fina como un sable, y se ensancha al llegar a la mano. */
function barraLaser(m, e) {
  if (m.l < 4) return; const N = 48, l = m.l + Math.sin(T * 47) * 3;
  con(() => { X.translate(m.x, m.y); X.rotate(m.a + PI / 2); const p = new Path2D(); p.moveTo(0, -AGARRE - 20); p.lineTo(0, -AGARRE - l + 12); X.globalCompositeOperation = 'lighter'; for (const [w, a] of [[84, 0.1], [60, 0.18], [44, 0.34]]) { X.globalAlpha = a + Math.sin(T * 61) * 0.02; trazo(p, w, AZUL); } X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; X.scale(e, 1);
    for (let i = 0; i < N; i++) { const v = i / N, k = MANO * mx(FINA, 1, se(v, 0.84, 1)); X.drawImage(pan.hoja, 0, v * CORTA, 184, CORTA / N + 1, -92 * k, -AGARRE - l + v * l, 184 * k, l / N + 1); } });
}
/** El porro entero, hecho luz: sale del mango dibujado, repitiendo su doblez en espiral. La punta: ceniza, brasa y papel chamuscado. */
const PORRO = { de: 62, doblez: 66, alto: 1200, k: 0.42, ancho: 0.46, abre: 1.14, punta: 92 }; let porro = null;
function preparaPorro() {
  const lienzo = (w, h) => { const l = document.createElement('canvas'); l.width = w; l.height = h; return l; }, { de, doblez, alto, punta } = PORRO, W = I.porro.width, M = W / 2, papel = lienzo(W, alto), x = papel.getContext('2d');
  for (let j = alto - doblez * 2; j > -doblez * 2; j -= doblez * 2) x.drawImage(I.porro, 0, de, W, doblez, 0, j, W, doblez * 2 + 1);
  const o = x.getImageData(0, 0, W, alto), D = o.data;
  for (let j = 0; j < alto; j++) { const u = cl((alto - j) / 30); for (let i = 0; i < W; i++) { const n = (j * W + i) * 4; if (!D[n + 3]) continue; const v = (D[n] * 0.3 + D[n + 1] * 0.59 + D[n + 2] * 0.11) / 255, lado = Math.abs(i - M) / (M * 0.8), c = v < 0.36 ? [205, 24, 24] : lado < 0.45 ? [255, 255, 255] : lado < 0.74 ? [255, 200, 188] : [255, 70, 56]; for (let q = 0; q < 3; q++) D[n + q] = mx(D[n + q], c[q], u); } }
  x.putImageData(o, 0, 0);
  const bulto = (i, j, e) => { const a = Math.floor(i / e), b = Math.floor(j / e), u = i / e - a, v = j / e - b, r = (p, q) => rnd(p * 57 + q * 131 + e); return mx(mx(r(a, b), r(a + 1, b), u), mx(r(a, b + 1), r(a + 1, b + 1), u), v); };
  const brasa = lienzo(W, punta), y = brasa.getContext('2d'), q = y.createImageData(W, punta);
  for (let j = 0; j < punta; j++) for (let i = 0; i < W; i++) { const s = (i - M) / (M * 0.86), h = j - 24 * (1 - Math.sqrt(Math.max(0, 1 - s * s))) + (bulto(i, j, 13) - 0.5) * 16 + (bulto(i, j, 5) - 0.5) * 8; if (Math.abs(s) > 1 || h < 7 || h >= 64) continue; const g = bulto(i, j, 6), c = h < 11 || (Math.abs(s) > 0.9 && h < 54) ? [30, 19, 15] : h < 30 ? (g > 0.5 ? [150, 142, 134] : [98, 92, 88]) : h < 54 ? (g > 0.55 ? [255, 226, 130] : [255, 128, 36]) : [74, 22, 16]; q.data.set([...c, 255], (j * W + i) * 4); }
  y.putImageData(q, 0, 0); porro = { papel, brasa };
}
/** Se recorta por la punta, sin encogerlo: al perder, el porro se va consumiendo. */
function porroLaser(q) {
  if (q.l < 4) return; const N = 40, { k, ancho, abre, punta } = PORRO, W = I.porro.width, l = q.l + Math.sin(T * 47) * 3, paso = l / N; mango(S.cuerpo, cl(q.l / 90));
  con(() => { X.translate(q.x, q.y); X.rotate(q.a + PI / 2); const p = new Path2D(); p.moveTo(0, 0); p.lineTo(0, 12 - l); X.globalCompositeOperation = 'lighter'; for (const [w, o] of [[84, 0.1], [60, 0.18], [44, 0.34]]) { X.globalAlpha = o + Math.sin(T * 61) * 0.02; trazo(p, w, ROJO); } X.globalAlpha = 1; X.globalCompositeOperation = 'source-over';
    for (let i = 1; i <= N; i++) { const w = W * ancho * mx(1, abre, i / N); X.drawImage(porro.papel, 0, PORRO.alto - 60 - (i * paso) / k, W, paso / k + 1, -w / 2, -i * paso, w, paso + 1); }
    if (l > 30) { const w = W * ancho * abre; X.drawImage(porro.brasa, -w / 2, -l - 12, w, punta * k); } });
  if (l > 30) con(() => { X.globalCompositeOperation = 'lighter'; luz(q.x + Math.cos(q.a) * q.l, q.y + Math.sin(q.a) * q.l, 50 + Math.sin(T * 13) * 5, '255,120,30', 0.7); });
}
/** El papel que va de la boca a los guantes, encendido también. Sigue al mango, no a la hoja. */
function mango(c, alfa) {
  const p = POSES[c.pose], o = boca(c), e = c.k * p.k, W = I.porro.width, w = W * PORRO.ancho; if (alfa <= 0) return;
  con(() => { X.translate(o.x, o.y); X.rotate(o.a + PI / 2); for (const [de, a] of p.mango) { const y = de * e, h = (a - de) * e, q = new Path2D(); q.moveTo(0, y); q.lineTo(0, y + h - 12); X.globalCompositeOperation = 'lighter'; for (const [g, b] of [[72, 0.12], [50, 0.22]]) { X.globalAlpha = b * alfa; trazo(q, g, ROJO); } X.globalAlpha = alfa; X.globalCompositeOperation = 'source-over'; X.drawImage(porro.papel, 0, PORRO.alto - h / PORRO.k, W, h / PORRO.k, -w / 2, y, w, h); } });
}
function luz(x, y, r, rgb, a) { const g = X.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); X.fillStyle = g; X.fillRect(x - r, y - r, r * 2, r * 2); }
function estela(e, rgb) { con(() => { X.globalCompositeOperation = 'lighter'; for (let i = 1; i < e.length; i++) { const p = e[i - 1], q = e[i]; if (Math.hypot(q.X - p.X, q.Y - p.Y) < 5) continue; X.fillStyle = `rgba(${rgb},${0.42 * (1 - q.t / 0.13)})`; X.beginPath(); X.moveTo(p.x, p.y); X.lineTo(p.X, p.Y); X.lineTo(q.X, q.Y); X.lineTo(q.x, q.y); X.fill(); } }); }
/** El jefe, en la pose que toque. La capa ondea a tiras; en los golpes va rígida, para no doblar el mango. */
function cuerpo(c, alfa = 1) {
  const p = POSES[c.pose], im = I[c.pose], k = c.k * p.k, w = im.width * k, h = im.height * k, N = p.ondea ? 56 : 1;
  con(() => { X.globalAlpha *= alfa; X.translate(c.x, c.y); X.rotate(c.r); X.scale(c.vuelta ? -1 : 1, 1); X.translate(-p.pies[0] * k, -p.pies[1] * k); for (let i = 0; i < N; i++) { const v = i / N, peso = p.ondea && v > 0.52 && v < 0.92 ? Math.sin((PI * (v - 0.52)) / 0.4) : 0; X.drawImage(im, 0, v * im.height, im.width, im.height / N + (N > 1 ? 1 : 0), peso * (Math.sin(T * 3.1 - v * 9) * 4 - cl(c.vx * 0.05, -14, 14) * (c.vuelta ? -1 : 1)), v * h, w, h / N + (N > 1 ? 1 : 0)); } });
}
/** Tu brazo: la mano dibujada y una manga que sale de ella hasta fuera de la pantalla. */
function miBrazo() {
  const m = S.mio, e = S.volteo, r = m.a + PI / 2, pt = (x, y) => { const u = (x - 92) * MANO * e, v = (y - 188) * MANO; return { x: m.x + u * Math.cos(r) - v * Math.sin(r), y: m.y + u * Math.sin(r) + v * Math.cos(r) }; };
  const a = pt(300, 228), b = pt(222, 340), n = pt(262, 284), dx = n.x - m.x, dy = n.y - m.y, d = Math.hypot(dx, dy), fin = { x: mx(560, n.x + (dx / d) * 300, 0.55), y: 900 }, c = { x: n.x + (dx / d) * 150, y: n.y + (dy / d) * 150 }, g = (a.x - b.x) * (fin.y - n.y) - (a.y - b.y) * (fin.x - n.x) > 0 ? 1 : -1;
  const p = new Path2D(); p.moveTo(a.x, a.y); p.quadraticCurveTo(c.x + 52 * g, c.y - 10, fin.x + 105 * g, fin.y); p.lineTo(fin.x - 105 * g, fin.y); p.quadraticCurveTo(c.x - 52 * g, c.y + 10, b.x, b.y); p.closePath(); X.fillStyle = '#c9bd9b'; X.fill(p); trazo(p, 6, K);
  for (const [u, z] of [[-0.25, '#a3967a'], [0.3, '#e6dcc0']]) { const q = new Path2D(); q.moveTo(mx(n.x, a.x, u), mx(n.y, a.y, u)); q.quadraticCurveTo(c.x + 60 * u * g, c.y, fin.x + 110 * u * g, fin.y); trazo(q, 7, z); }
  barraLaser(m, e); con(() => { X.translate(m.x, m.y); X.rotate(r); X.scale(e * MANO, MANO); X.drawImage(pan.mano, -92, -578); });
}
function linea(c) {
  if (c.hecho || c.t < 0) return; const d = c.finta && c.t < c.aviso * 0.42 ? c.finta : c, u = cl(c.t / c.aviso), bien = lejos(S.barra, d) < CERCA, rgb = bien ? '120,200,255' : '255,70,50', i = { x: d.x, y: d.y }, e = { x: d.x + Math.cos(d.a) * LARGO, y: d.y + Math.sin(d.a) * LARGO }, p = new Path2D(); p.moveTo(i.x, i.y); p.lineTo(e.x, e.y);
  con(() => { X.globalCompositeOperation = 'lighter'; trazo(p, mx(96, 30, u), `rgba(${rgb},${0.13 + 0.2 * u})`); trazo(p, mx(3, 9, u), `rgba(${rgb},.95)`); X.setLineDash([2, 34]); X.lineDashOffset = -T * 260; trazo(p, 10, '#ffffff'); X.setLineDash([]); const q = { x: d.x + Math.cos(d.a) * 150, y: d.y + Math.sin(d.a) * 150 }; X.lineWidth = 6; X.strokeStyle = `rgba(${rgb},.95)`; X.beginPath(); X.arc(q.x, q.y, mx(120, 22, u), 0, 7); X.stroke(); });
}
function destello(p) { const u = p.t / 0.4, r = 300 * p.k * (0.35 + u); con(() => { X.globalCompositeOperation = 'lighter'; luz(p.x, p.y, r, '255,240,210', 0.95 * (1 - u)); X.translate(p.x, p.y); X.rotate(0.5 + p.k); X.fillStyle = `rgba(255,255,255,${1 - u})`; for (let i = 0; i < 4; i++) { X.rotate(PI / 4); const l = (i % 2 ? 150 : 300) * p.k * (0.6 + u), g = 11 * (1 - u); X.beginPath(); X.moveTo(-l, 0); X.lineTo(0, -g); X.lineTo(l, 0); X.lineTo(0, g); X.fill(); } X.lineWidth = 9 * (1 - u); X.strokeStyle = `rgba(255,220,180,${0.8 * (1 - u)})`; X.beginPath(); X.arc(0, 0, r * 0.7, 0, 7); X.stroke(); }); }
const medioDe = (q) => ({ x: q.x + Math.cos(q.a) * (q.l / 2), y: q.y + Math.sin(q.a) * (q.l / 2) });
function escena() {
  X.drawImage(I.nave, 0, 0, 1280, 720); const gana = S.fase === 'gana', s = S.suyo, m = S.mio;
  X.fillStyle = `rgba(6,4,16,${S.fase === 'entra' ? mx(0.75, 0.3, se(S.t, 1.9, 2.5)) : S.fase === 'choque' ? 0.5 : 0.3})`; X.fillRect(-200, -200, 1700, 1200);
  // La luz de los dos sables en la sala y en el suelo pulido
  const r = medioDe(s), z = medioDe(bocaMia()); con(() => { X.globalCompositeOperation = 'lighter'; const f = 0.9 + Math.sin(T * 31) * 0.1; if (s.l > 20) { luz(r.x, r.y, 430, '255,40,30', 0.3 * f); con(() => { X.translate(r.x, 650); X.scale(1, 0.22); luz(0, 0, 330, '255,50,40', 0.4); }); } if (m.l > 20) { luz(z.x, z.y, 400, '40,120,255', 0.27 * f); con(() => { X.translate(z.x, 665); X.scale(1, 0.22); luz(0, 0, 330, '50,130,255', 0.4); }); } });
  if (gana && S.t > FIN.pose) {
    con(() => { X.globalAlpha = 0.55 * (1 - S.quema); bola(560, PIES - 4, 210, 20, '#05030a'); }); const monton = se(S.quema, 0.2, 1); con(() => { X.beginPath(); X.ellipse(540, PIES + 2, 190 * monton, 30 * monton, 0, PI, 0); X.fillStyle = '#6d6862'; X.fill(); X.beginPath(); X.ellipse(520, PIES + 2, 110 * monton, 18 * monton, 0, PI, 0); X.fillStyle = '#8d8780'; X.fill(); });
    pintaCeniza(); const o = S.olla; if (o) con(() => { X.translate(o.x, o.y); X.rotate(o.a); X.drawImage(I.olla, -112, -67, 224, 134); });
    for (const p of S.polvo) { con(() => { X.globalAlpha = cl((p.d - p.t) * 2); if (p.brasa && p.t < 0.8) { X.globalCompositeOperation = 'lighter'; bola(p.x, p.y, p.r, p.r, '#e8571c'); } else { X.translate(p.x, p.y); X.rotate(p.f + p.t * 3); X.fillStyle = p.f > 4 ? '#9a948c' : '#5f5a55'; X.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r); } }); }
  } else {
    const c = S.cuerpo, alto = cl((PIES - c.y) / 260); con(() => { X.globalAlpha = 0.55 - 0.25 * alto; bola(c.x, PIES - 2, 170 - 50 * alto, 18 - 5 * alto, '#05030a'); });
    const noche = S.fase === 'entra' ? mx(0.85, 0, se(S.t, 1.9, 2.5)) : 0; if (noche) X.filter = `brightness(${1 - noche})`; for (const g of S.fantasmas) cuerpo(g, 0.4 * (1 - g.t / 0.14)); if (S.fase !== 'roba') S.cortes.forEach(linea); cuerpo(c); X.filter = 'none';
    if (S.fase === 'roba') { const p = hurtada(), f = POSES.fuerza, k = c.k * f.k, q = { x: c.x + (f.mano[0] - f.pies[0]) * k, y: c.y + (f.mano[1] - f.pies[1]) * k }; con(() => { X.globalCompositeOperation = 'lighter'; luz(q.x, q.y, 130, '255,60,40', 0.5); for (let i = 0; i < 4; i++) { const u = (T * 1.3 + i / 4) % 1; X.lineWidth = 7 * (1 - u); X.strokeStyle = `rgba(255,90,70,${0.8 * (1 - u)})`; X.beginPath(); X.ellipse(mx(q.x, p.x, u), mx(q.y, p.y, u), 24 + u * 60, 50 + u * 60, Math.atan2(p.y - q.y, p.x - q.x), 0, 7); X.stroke(); } }); }
    estela(S.estelas.rojo, '255,60,40'); porroLaser(s);
  }
  for (const p of S.humos) con(() => { X.globalAlpha = 0.34 * (1 - p.t / 1.5); bola(p.x, p.y, p.r + p.t * 20, p.r + p.t * 16, '#cfc8d8'); });
  estela(S.estelas.azul, '70,150,255');
  if (S.fase === 'roba') { const p = hurtada(); con(() => { X.globalCompositeOperation = 'lighter'; luz(p.x, p.y, 190, '255,70,50', 0.45); X.lineWidth = 7; X.strokeStyle = `rgba(255,255,255,${0.6 + 0.4 * Math.sin(T * 12)})`; X.beginPath(); X.arc(p.x, p.y, 122 + Math.sin(T * 8) * 8, 0, 7); X.stroke(); }); }
  if (S.fase === 'roba' || S.fase === 'pierde') { con(() => { X.translate(m.x, m.y); X.rotate(m.a + PI / 2); X.drawImage(pan.cabo, -92 * MANO, -AGARRE - 6, 184 * MANO, 190 * MANO); }); barraLaser(m, 1); } else miBrazo();
  S.destellos.forEach(destello);
  con(() => { X.globalCompositeOperation = 'lighter'; for (const p of S.chispas) { const u = 1 - p.t / p.d, q = new Path2D(); q.moveTo(p.x, p.y); q.lineTo(p.x - p.vx * 0.032, p.y - p.vy * 0.032); X.globalAlpha = u; trazo(q, p.w * u, p.c); } });
}
const caja = (x, y, w, h, f) => { X.beginPath(); X.roundRect(x, y, Math.max(1, w), h, 12); X.fillStyle = f; X.fill(); X.lineWidth = 5; X.strokeStyle = K; X.stroke(); };
function pinta() {
  X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; X.fillStyle = '#05030a'; X.fillRect(0, 0, 1280, 720);
  // La cámara no enseña nunca fuera del decorado
  const z = Math.max(1, cam.z) * (1 + tiembla * 0.0016), mx0 = 640 / z, my0 = 360 / z, cx = cl(cam.x, mx0, 1280 - mx0), cy = cl(cam.y, my0, 720 - my0);
  con(() => { X.translate(640 + Math.sin(T * 91) * tiembla * 0.7, 360 + Math.cos(T * 77) * tiembla * 0.7); X.rotate(Math.sin(T * 63) * tiembla * 0.0005); X.scale(z, z); X.translate(-cx, -cy); escena(); }); tiembla *= 0.87;
  const gana = S.fase === 'gana';
  if (gana && S.t < 0.4) { con(() => { X.globalCompositeOperation = 'lighter'; const u = se(S.t, 0, 0.12), p = new Path2D(); p.moveTo(100, 620); p.lineTo(mx(100, 1060, u), mx(620, 120, u)); X.globalAlpha = 1 - se(S.t, 0.15, 0.4); trazo(p, 44, AZUL); trazo(p, 16, '#fff'); }); }
  if (S.dolor < 0.3) { X.fillStyle = `rgba(255,59,48,${0.4 * (1 - S.dolor / 0.3)})`; X.fillRect(0, 0, 1280, 720); }
  const cine = S.fase === 'entra' ? 1 - se(S.t, 3.2, 3.7) : S.fase === 'choque' ? se(S.t, 0, 0.4) : gana ? 1 - se(S.t, FIN.sello, FIN.sello + 0.5) : 0; X.fillStyle = '#05030a'; X.fillRect(0, 0, 1280, 62 * cine); X.fillRect(0, 720 - 62 * cine, 1280, 62);
  if (cine < 0.5) con(() => { X.drawImage(I.fondo, 1060, 18, 208, 78, 1060, 18, 208, 78); columna({ frags: gana && S.t > FIN.llega ? 0 : 3, bote: 3, vater: S.fase === 'pierde' && S.t > 0.9 ? 2 : 1, golpeVater: S.fase === 'pierde' && S.t > 0.9 ? S.t - 0.9 : 9, sello: gana && S.t > FIN.llega ? { cuenta: '0/5', brillo: 1 - se(S.t, FIN.llega, FIN.llega + 1.5) } : null }); });
  if (gana && S.t > FIN.sello && S.t < FIN.llega) { const u = se(S.t, FIN.sello + 0.6, FIN.llega), e = se(S.t, FIN.sello, FIN.sello + 0.5); medalla(mx(540, SELLO.x, u), mx(mx(600, 330, e), SELLO.y, u), mx(2.3 * e, 1, u), true, 1); }
  // Textos
  if (S.fase === 'entra') grito('¡DUELO A BARRAZOS!', S.t, ENTRA.titulo, 0.95, 560, 400, 78, ORO);
  if (S.fase === 'tanteo' && S.paradas < 2) letras('Pon tu láser donde brilla la línea', 560, 692, 32);
  if (S.fase === 'roba') { grito('¡TE LO QUITA!', S.t, 0, 1, 560, 610, 60, '#ff9b7a'); if (S.t > 1) letras('¡Tócalo para recuperarlo!', 560, 690, 36); }
  if (S.fase === 'choque') { letras('¡MACHACA!', 560, 606, 62 + Math.sin(T * 20) * 5, ORO); caja(260, 650, 600, 24, '#8c1f2b'); caja(260, 650, 600 * cl(S.pulso), 24, AZUL); }
  if (S.fase === 'tanteo' || S.fase === 'dobles') grito(S.grito, S.retroceso, 0.03, 0.5, cl(S.barra.x, 250, 870), Math.max(90, S.barra.y - 130), 52, ORO);
  if (gana) { grito('¡LA FUERZA ES TUYA!', S.t, FIN.llega, 90, 560, 300, 70, ORO); if (S.t > FIN.repite) letras('Toca para repetir', 560, 385, 34); }
  if (S.fase === 'pierde') { X.fillStyle = `rgba(10,4,18,${0.5 * se(S.t, 0.3, 0.9)})`; X.fillRect(0, 0, 1060, 720); if (S.t > 0.7) { letras('TE HA HECHO PAN RALLADO', 560, 330, 62, '#ff9b7a'); letras('Uno más al váter. Toca para repetir', 560, 410, 34); } }
}

// --- Control ---
const sitio = (e) => { const r = cv.getBoundingClientRect(); raton.x = ((e.clientX - r.left) * 1280) / r.width; raton.y = ((e.clientY - r.top) * 720) / r.height - (e.pointerType === 'touch' && S.fase !== 'roba' ? 60 : 0); };
let encendido = false, mudo = false, general = null;
async function enciende() { if (encendido) return; encendido = true; ac = new AudioContext(); general = ac.createGain(); general.gain.value = mudo ? 0 : 1; general.connect(ac.destination); Object.defineProperty(ac, 'destination', { value: general }); zumbido(); empieza(); await Promise.all(Object.entries(SON).map(async ([k, s]) => { V[k] = await ac.decodeAudioData(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer); })); }
cv.onpointermove = (e) => { if (!solo) sitio(e); };
cv.onpointerdown = (e) => { if (!encendido) { enciende(); return; } if (!solo) sitio(e); if (!solo || S.fase === 'gana' || S.fase === 'pierde') pulsa(); };
const nav = document.querySelector('nav');
const boton = (texto, f) => { const b = document.createElement('button'); b.textContent = texto; b.onclick = () => { if (!encendido) enciende(); f(b); }; nav.append(b); };
boton('Empezar de nuevo', () => empieza());
boton('Silenciar', (b) => { mudo = !mudo; b.textContent = mudo ? 'Con sonido' : 'Silenciar'; general.gain.value = mudo ? 0 : 1; });
boton('Dificultad: Primeras rondas', (b) => { nivel = nivel === 'normal' ? 'alta' : 'normal'; b.textContent = 'Dificultad: ' + NIVELES[nivel].nombre; empieza(); });
boton('Que juegue solo', (b) => { solo = !solo; b.textContent = solo ? 'Juego yo' : 'Que juegue solo'; empieza(); });
boton('Ver el choque', () => { empieza(); S.paradas = CHOQUE; cambia('choque'); });
boton('Ver la derrota', () => { empieza(); S.paradas = CHOQUE; cambia('gana'); });
let antes = performance.now();
function paso(ahora) {
  const dt = Math.min(0.033, (ahora - antes) / 1000); antes = ahora;
  if (encendido && !window.MANUAL) { if (pausa > 0) pausa -= dt; else mueve(dt); }
  if (!window.MANUAL) pinta(); if (!encendido) { X.setTransform(1, 0, 0, 1, 0, 0); X.fillStyle = '#10152ecc'; X.fillRect(0, 0, 1280, 720); letras('Toca para empezar, con sonido', 640, 360, 54); }
  requestAnimationFrame(paso);
}
/** Para las pruebas: partidas a tiempo simulado. */
window.prueba = { empieza: (n, s) => { encendido = true; window.MANUAL = true; nivel = n; solo = s; empieza(); }, avanza: (seg, ve) => { for (let i = 0; i < Math.round(seg * 60); i++) mueve(1 / 60); if (ve) { tiembla = Math.min(tiembla, 4); pinta(); } }, estado: () => ({ fase: S.fase, t: S.t, vida: S.vida, paradas: S.paradas, corte: S.cortes.find((c) => !c.hecho)?.t ?? null, hecho: S.cortes.find((c) => c.hecho)?.hecho ?? null }), total: () => T };
Promise.all([...Object.entries(IMG).map(([k, s]) => new Promise((ok, mal) => { const i = new Image(); i.onload = () => { I[k] = i; ok(); }; i.onerror = mal; i.src = s; })), document.fonts.load('40px R')]).then(() => { preparaCeniza(); preparaPan(); preparaPorro(); empieza(); window.LISTO = true; requestAnimationFrame(paso); });
