// Boceto: ya tienes los tres desatascadores. El jefe no viene enseguida: tarda unos clientes, y con cada uno hay un aviso peor. Después, apagón e irrupción.
const SITIOS = [212, 560, 760, 960], GENTE = ['monja', 'dibujo', 'medio_senor', 'bailarina', 'abuela'], SUELO = 612, JEFE = { x: 610, k: 0.82 };
/** La entrada, en segundos. */
const E = { parpadea: 0, huyen: 0.75, negro: 1.9, respira: 2.2, pasos: [3.5, 4.1, 4.7, 5.2, 5.6], silencio: 5.95, rojo: 6.75, azul: 7.35, titulo: 7.45, juega: 8.7 };
/** Lo grande que se ve la sombra tras cada paso: la última lo tapa todo. */
const TALLA = [0.26, 0.4, 0.62, 1, 1.75, 4.2];
let S, tiembla = 0, encendido = false, mudo = false, general = null, cuantos = 0, sombra;

function empieza(entrada = false) {
  S = { fase: 'cola', t: 0, servidos: 0, faltan: cuantos || 2 + Math.floor(Math.random() * 3), aviso: 9, hechos: {}, monedas: [], n: 4, cola: GENTE.slice(0, 4).map((quien, i) => ({ quien, x: SITIOS[i], ido: 0 })), idos: [] };
  if (entrada) { S.servidos = S.faltan; irrumpe(); }
}
const irrumpe = () => { S.fase = 'entra'; S.t = 0; S.hechos = {}; };
const unaVez = (k, de, f) => { if (S.t >= de && !S.hechos[k]) { S.hechos[k] = true; f(); } };
const paso = (v) => { nota(70, 0.35, 0.3 + v * 0.5, 32, 'triangle'); soplo(0.18, 0.25 * v, 160); };
const apaga = () => { suena('luz', 0.9); nota(210, 0.9, 0.16, 38, 'sawtooth'); };

/** Cada toque atiende a uno. El aviso es peor cuanto menos falta. */
function atiende() {
  if (S.fase === 'juega') return empieza();
  if (S.fase !== 'cola' || S.aviso < 0.9) return;
  const c = S.cola.shift(); S.idos.push({ ...c, t: 0 }); S.cola.push({ quien: GENTE[S.n++ % 5], x: 1400 }); S.servidos++; S.aviso = 0; moneda();
}
const miedo = () => (S.fase === 'cola' ? S.servidos / S.faltan : 1);

function mueve(dt) {
  T += dt; S.t += dt; S.aviso += dt; tiembla *= Math.exp(-dt * 7);
  for (const c of S.idos) c.t += dt; S.idos = S.idos.filter((c) => c.t < 1.2);
  if (S.fase === 'cola') {
    S.cola.forEach((c, i) => { c.x = mx(c.x, SITIOS[i], 1 - Math.exp(-dt * 6)); });
    if (S.servidos && S.aviso > 0.55 && S.avisado !== S.servidos) { S.avisado = S.servidos; const m = miedo(); suena('luz', 0.3 + 0.5 * m); if (m > 0.4) suena('respira', 0.25 + 0.5 * m, 0.95); if (m > 0.6) { paso(0.5); tiembla = 7; } }
    if (S.servidos >= S.faltan && S.aviso > 2.1) irrumpe();
  }
  if (S.fase === 'entra') {
    unaVez('luz1', 0, () => suena('luz', 0.8)); unaVez('luz2', 0.42, () => suena('luz', 0.8)); unaVez('huyen', E.huyen, () => { suena('corren', 0.9); tiembla = 6; }); unaVez('negro', E.negro, apaga); unaVez('respira', E.respira, () => suena('respira', 1, 0.9));
    E.pasos.forEach((p, i) => unaVez('p' + i, p, () => { paso(0.4 + i * 0.15); tiembla = 6 + i * 5; }));
    unaVez('rojo', E.rojo, () => { nota(70, 0.5, 0.5, 190, 'sawtooth'); soplo(0.5, 0.9, 1400); tiembla = 26; }); unaVez('zumba', E.rojo + 0.3, () => nota(92, 2.2, 0.1, 88, 'sawtooth')); unaVez('azul', E.azul, () => { nota(160, 0.4, 0.3, 420, 'sawtooth'); tiembla = 10; });
    if (S.t > E.juega) { S.fase = 'juega'; S.t = 0; }
  }
}

// --- Dibujo ---
function luzR(x, y, r, rgb, a) { con(() => { X.globalCompositeOperation = 'lighter'; const g = X.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); X.fillStyle = g; X.fillRect(x - r, y - r, r * 2, r * 2); }); }
function cliente(quien, x, y, susto, giro = 0, mira = 1) {
  const im = I[`${quien}_${susto ? 'alterado' : 'tranquilo'}`];
  con(() => { X.translate(x, y); X.rotate(giro); X.scale(mira, 1); X.drawImage(im, -88, -144, 176, 144); X.scale(mira, 1); bola(0, -2, 70, 14, '#e0664a', 4); for (const d of [-44, 0, 44]) bola(d, -2, 9, 10, '#fff1dc'); });
}
function tienda() {
  X.drawImage(I.tienda, 0, 0, 1280, 720);
  // La columna ya lleva los tres desatascadores
  X.drawImage(I.tienda, 1010, 515, 116, 56, 1140, 515, 116, 56); X.drawImage(I.reliquia, 1146, 516, 38, (38 * I.reliquia.height) / I.reliquia.width); letras('3/3', 1221, 543, 36, ORO);
  const huye = S.fase === 'entra' ? S.t - E.huyen : -1, tope = new Path2D(); tope.rect(0, 0, 1050, 161);
  con(() => {
    X.clip(tope); const m = miedo();
    // Algo enorme pasa por detrás de la cola
    if (S.fase === 'cola' && S.servidos && m > 0.6) { const u = cl((S.aviso - 0.5) / 1.5); if (u > 0 && u < 1) con(() => { X.globalAlpha = 0.85 * Math.sin(u * PI); X.drawImage(sombra, mx(-260, 1000, u), -40, 380, 606); }); }
    S.cola.forEach((c, i) => {
      const flota = Math.sin(T * 1.6 + i * 1.7) * 4;
      if (huye < 0) return cliente(c.quien, c.x, 140 + flota, m >= 0.5 || S.fase === 'entra', S.fase === 'entra' ? Math.sin(T * 50 + i) * 0.03 : 0);
      const q = Math.max(0, huye - i * 0.07), lado = i < 2 ? -1 : 1; cliente(c.quien, c.x + lado * (q * 300 + q * q * 1500), 140 + flota - Math.abs(Math.sin(q * 16)) * 14, true, lado * 0.22 * cl(q * 6), lado);
    });
    for (const c of S.idos) cliente(c.quien, c.x - c.t * c.t * 420, 140 - c.t * 50, false);
  });
  for (const c of S.idos) con(() => { X.globalAlpha = cl(1.2 - c.t); letras('+10', 300, 120 - c.t * 50, 38, ORO); });
}
const negro = (a) => { X.fillStyle = `rgba(3,2,10,${a})`; X.fillRect(0, 0, 1280, 720); };
/** Lo que hay de oscuridad por los parpadeos. */
function parpadeo() {
  if (S.fase === 'entra') { const t = S.t; if (t > E.negro) return 1; const a = [[0, 0.16], [0.24, 0.3], [0.42, 0.7]].some(([x, y]) => t >= x && t < y); return a ? 0.82 : mx(0.42, 0.62, cl(t / E.negro)); }
  const m = miedo(), q = S.aviso - 0.55; const base = 0.38 * m; if (!S.servidos || q < 0) return Math.max(0, 0.38 * ((S.servidos - 1) / S.faltan));
  const cortes = m > 0.6 ? [[0, 0.1], [0.18, 0.5], [0.6, 0.7]] : [[0, 0.1], [0.2, 0.28]]; return cortes.some(([x, y]) => q >= x && q < y) ? 0.45 + 0.35 * m : base;
}
function seAcerca() {
  const t = S.t, n = E.pasos.filter((p) => t >= p).length; if (t < E.respira || t > E.rojo) return;
  const ult = n ? E.pasos[n - 1] : E.respira, k = n ? mx(TALLA[n - 1], TALLA[n], se(t, ult, ult + 0.22)) : TALLA[0], ver = se(t, E.respira + 0.2, E.respira + 1.1) * (1 - se(t, E.pasos[4], E.pasos[4] + 0.2));
  // Un resplandor rojo detrás: solo se le ve la forma
  const late = 0.85 + 0.15 * Math.sin(T * 3); luzR(640, 330, 300 + 420 * Math.min(k, 1.6), '190,22,18', 0.55 * ver * late);
  const pie = mx(470, 660, cl((k - 0.26) / 0.8)) + Math.max(0, k - 1) * 420; con(() => { X.globalAlpha = se(t, E.respira + 0.2, E.respira + 1.1); X.translate(640, pie + Math.sin(T * 2.2) * 2); X.scale(k, k); X.drawImage(sombra, -200, -600); });
}
function hoja(x, y, ang, largo, rgb, color) { if (largo < 3) return; const q = new Path2D(`M${x} ${y} L${x + Math.cos(ang) * largo} ${y + Math.sin(ang) * largo}`); con(() => { X.globalCompositeOperation = 'lighter'; for (const [w, a] of [[84, 0.1], [60, 0.18], [44, 0.34]]) trazo(q, w, `rgba(${rgb},${a})`); }); trazo(q, 27, color); trazo(q, 13, '#fff'); }
function nave() {
  const t = S.t - E.rojo, sale = 1 - Math.exp(-t * 14); X.drawImage(I.nave, 0, 0, 1280, 720); negro(mx(0.75, 0.3, se(t, 0, 0.6)));
  const k = JEFE.k, bx = JEFE.x + (48 - 190) * k, by = SUELO + (66 - 590) * k; bola(JEFE.x, SUELO, 170, 20, 'rgba(3,2,10,.5)'); X.drawImage(I.jefe, JEFE.x - 190 * k, SUELO - 590 * k, I.jefe.width * k, I.jefe.height * k);
  con(() => { X.globalCompositeOperation = 'multiply'; X.fillStyle = `rgba(200,60,60,${0.7 * (1 - se(t, 0, 0.7))})`; X.fillRect(0, 0, 1280, 720); });
  luzR(bx, by - 120, 460, '255,50,40', 0.42); hoja(bx, by, -1.83, 330 * sale + Math.sin(T * 47) * 3, '255,50,40', ROJO);
  const z = S.t - E.azul; if (z > 0) { const s = 1 - Math.exp(-z * 14); luzR(900, 560, 360, '60,140,255', 0.35); hoja(905, 730, -1.75, 330 * s, '60,140,255', '#3f9dff'); }
  // El fogonazo al encenderse
  X.fillStyle = `rgba(255,214,200,${0.9 * Math.exp(-t * 9)})`; X.fillRect(0, 0, 1280, 720); grito('¡DUELO A BARRAZOS!', S.t, E.titulo, 1.2, 640, 104, 86, ORO);
}
function pinta() {
  X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; X.fillStyle = '#03020a'; X.fillRect(0, 0, 1280, 720);
  con(() => {
    X.translate(Math.sin(T * 91) * tiembla * 0.5, Math.cos(T * 77) * tiembla * 0.5);
    if (S.fase === 'juega') { X.drawImage(I.duelo, 0, 0, 1280, 720); return; }
    if (S.fase === 'entra' && S.t >= E.rojo) return nave();
    if (S.fase === 'cola' || S.t < E.negro) { tienda(); negro(parpadeo()); } else seAcerca();
  });
  if (S.fase === 'entra') grito('¡CORRED!', S.t, E.huyen, 1, 560, 250, 84, '#ff9b7a');
  if (S.fase === 'cola' && S.aviso > 1) letras(S.servidos ? 'Sigue atendiendo...' : 'Ya tienes los tres. Toca para atender a un cliente', 560, 400, 36);
  if (S.fase === 'juega') { negro(0.35 * se(S.t, 0.3, 0.8)); if (S.t > 0.6) { letras('Y aquí ya estás jugando', 600, 330, 64, ORO); letras('Toca para volver a empezar', 600, 396, 32); } }
}

// --- Control ---
async function enciende() { if (encendido) return; encendido = true; ac = new AudioContext(); general = ac.createGain(); general.gain.value = mudo ? 0 : 1; general.connect(ac.destination); Object.defineProperty(ac, 'destination', { value: general }); for (const [k, s] of Object.entries(SON)) V[k] = await ac.decodeAudioData(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer); }
cv.onpointerdown = () => { if (!encendido) enciende(); else atiende(); };
const nav = document.querySelector('nav'), boton = (texto, f) => { const b = document.createElement('button'); b.textContent = texto; b.onclick = () => { if (!encendido) enciende(); f(b); }; nav.append(b); };
boton('Desde el tercer desatascador', () => empieza()); boton('Ver solo la entrada', () => empieza(true));
boton('Tarda: de 2 a 4 clientes', (b) => { cuantos = { 0: 2, 2: 3, 3: 4, 4: 0 }[cuantos]; b.textContent = 'Tarda: ' + (cuantos ? cuantos + ' clientes' : 'de 2 a 4 clientes'); empieza(); });
boton('Silenciar', (b) => { mudo = !mudo; b.textContent = mudo ? 'Con sonido' : 'Silenciar'; if (general) general.gain.value = mudo ? 0 : 1; });
let antes = performance.now();
function bucle(ahora) { const dt = Math.min(0.033, (ahora - antes) / 1000); antes = ahora; if (!window.MANUAL) { if (encendido) mueve(dt); pinta(); if (!encendido) { negro(0.75); letras('Toca para empezar', 640, 360, 60, ORO); } } requestAnimationFrame(bucle); }
window.prueba = { entrada: () => { encendido = true; window.MANUAL = true; empieza(true); }, cola: () => { encendido = true; window.MANUAL = true; cuantos = 3; empieza(); }, toca: atiende, avanza: (s) => { for (let i = 0; i < Math.round(s * 60); i++) mueve(1 / 60); pinta(); }, estado: () => S.fase };
Promise.all([...Object.entries(IMG).map(([k, s]) => new Promise((ok, mal) => { const i = new Image(); i.onload = () => { I[k] = i; ok(); }; i.onerror = () => mal(Error(k)); i.src = s; })), document.fonts.load('40px R')]).then(() => {
  sombra = document.createElement('canvas'); sombra.width = 400; sombra.height = 640; const c = sombra.getContext('2d'); c.filter = 'brightness(0) blur(2px)'; c.drawImage(I.jefe, 10, 10); empieza(); requestAnimationFrame(bucle); });
