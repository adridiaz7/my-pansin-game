// Boceto del arranque. Cinco momentos: la nube suelta, el primer bocata, el váter, el desatascador y el aviso de que el jefe está desbloqueado.
// Un guion por momento: cada paso dura unos segundos o espera un toque. `S` es lo que se ve, y los pasos lo van cambiando.
const SITIO = [212, 560, 760, 960], MED = 1195, CARA = { x: MED, y: 245 }, BOC = { x: 1162, y: 327 }, REL = { x: 1165, y: 541 }, BOCA = { x: MED, y: 645 };
const CABEZA = { dibujo: [132, 106, 88], medio_senor: [134, 76, 76], momia: [137, 78, 76], abuela: [132, 88, 86], bailarina: [132, 74, 72], monja: [147, 80, 68] };
let S, guion = [], paso = 0, pt = 0, hecho = {}, encendido = false, mudo = false, general = null, tiembla = 0, momento = 0;

const cliente = (quien, pide = 'barra', animo = 'tranquilo') => ({ quien, pide, animo, x: 1400, ido: 0, rabia: 0, vaho: 0 });
function limpio() {
  S = { cola: [], idos: [], nube: null, rastro: [], gas: [], genio: null, sombra: 0, quiereSombra: 0, foco: null, focoA: null, dice: null, boton: false, bocatas: 0, rel: 0, verRel: false, vater: 0, previa: null, vuela: [], gritos: [], sala: 0, brasa: 0, quiereBrasa: 0, aviso: null, avisoT: 0, lleno: 0, calla: 0, ronda: null, negro: 0, sinSombra: false, pista: '', dinero: 0 };
  tiembla = 0;
}
const grita = (s, x, y, f = 50, c = ORO, dura = 1.1) => S.gritos.push({ s, x, y, f, c, t: 0, dura });
const peo = (x, y, n, f = 260, im = 'gas') => { for (let i = 0; i < n; i++) S.gas.push({ x, y, vx: (Math.random() * 2 - 1) * f, vy: (Math.random() * 2 - 1.3) * f, r: 16 + Math.random() * 24, t: 0, d: 0.6 + Math.random() * 0.8, im, g: Math.random() * 6 }); };
/** La voz de Ventosín: un balbuceo grave, letra a letra. */
const habla = (texto) => { for (let i = 0; i < Math.min(16, texto.length / 2.4); i++) setTimeout(() => nota(105 + ((i * 37) % 60), 0.07, 0.16, 90 + ((i * 53) % 50), 'sawtooth'), i * 62); };
const foco = (x, y, w, h) => { S.quiereSombra = 0.76; S.focoA = { x, y, w, h }; if (S.sombra < 0.05 || !S.foco) S.foco = { x: x - 200, y: y - 140, w: w + 400, h: h + 280 }; };
const luzFuera = () => { S.quiereSombra = 0; S.dice = null; S.pista = ''; };
const dice = (texto, pose, en, pista = 'Toca para seguir') => { S.dice = { texto, t: 0 }; S.genio.pose = pose; if (en) S.genio.va = en; S.pista = pista; habla(texto); };
const llega = (...c) => { S.cola.push(...c); };
const sirve = () => { const c = S.cola.shift(); if (!c) return; S.idos.push({ ...c, ido: 0 }); S.dinero += 10; moneda(); grita('+10', 300, 120, 36, ORO, 0.9); };
const vuela = (im, de, a, w, alLlegar, dura = 0.9, arco = 160) => S.vuela.push({ im, de, a, w, alLlegar, dura, arco, t: 0 });

// --- Los guiones: [segundos o 'toque', lo que pasa al empezar, lo que pasa en cada fotograma] ---
const tras = (de, f, k = de) => { if (pt >= de && !hecho[k]) { hecho[k] = true; f(); } };
const M1 = () => [
  [4.3, () => { S.sala = 1; }, () => { [0.5, 1.5, 2.6].forEach((a, i) => tras(a, () => { suena('pedo', 0.5 + i * 0.25, 1.25 - i * 0.2); peo(470, 520, 12 + i * 14, 240 + i * 130, i === 1 ? 'gas2' : 'gas'); tiembla = 6 + i * 8; grita(['¡PFFF!', '¡PRRRT!', '¡PRRROOOF!'][i], 600, 300 - i * 30, 46 + i * 14, '#d6f04e'); })); }],
  ['toque', () => { S.charla = { texto: '¿Un gatillazo?', x: 640, y: 262 }; S.pista = 'Toca para seguir'; }],
  ['toque', () => { S.charla = { texto: 'Es que eres tan bonita...', x: 440, y: 290 }; }],
  [1, () => { S.charla = null; S.pista = ''; S.quiereSala = 0; S.nube = { x: 470, y: 470, t: 0, modo: 'pulula' }; llega(cliente('dibujo'), cliente('medio_senor', 'cafe')); }],
  ['toque', () => { S.pista = 'La nube va a su aire. Toca para atender'; }],
  [1.1, () => { S.pista = ''; sirve(); llega(cliente('abuela', 'barra')); }],
  ['toque', () => { S.pista = 'Toca para atender a otro'; }],
  [1, () => { S.pista = ''; sirve(); llega(cliente('momia', 'bocata')); }],
  [0.2, () => pon(1)],
];
const M2 = () => [
  [0.1, () => { if (S.cola[0]?.pide !== 'bocata') { limpio(); S.cola = [cliente('momia', 'bocata'), cliente('abuela', 'barra')]; S.cola.forEach((c, i) => (c.x = SITIO[i])); S.nube = { x: 700, y: 480, t: 0, modo: 'pulula' }; } if (S.cola[0].pide !== 'bocata') S.cola.shift(); }],
  [1.1, () => {}],
  [1.3, () => { S.nube.modo = 'huele'; grita('¿?', S.nube.x, S.nube.y - 90, 60, '#d6f04e', 1.2); nota(300, 0.16, 0.14, 620); }, () => { tras(0.55, () => { soplo(0.16, 0.5, 1500); grita('¡SNIF!', S.nube.x + 90, S.nube.y - 40, 36, '#fff6d8', 0.7); }); tras(0.9, () => soplo(0.16, 0.5, 1700)); }],
  [1.7, () => { S.nube.modo = 'ronda'; S.nube.t = 0; nota(250, 0.5, 0.14, 900); }],
  [0.9, () => { peo(560, 380, 40, 420); peo(560, 380, 12, 300, 'gas2'); suena('pedo', 0.9, 0.8); S.nube = null; tiembla = 18; S.genio = { x: 560, y: 560, k: 0, pose: 'alto', va: { x: 560, y: 560, k: 1 } }; grita('¡QUIETO AHÍ, MOZALBETE!', 600, 250, 66, '#d6f04e', 1.5); }],
  ['toque', () => { foco(120, 4, 340, 158); dice('¿Eso lleva CHORIZO?', 'habla', { x: 620, y: 600, k: 1 }); }],
  ['toque', () => dice('¡YIHAAA! Eso es. ¡VAMOS, CÓGELO!', 'senala', null, 'Toca para prepararlo')],
  [1.5, () => { luzFuera(); S.genio.va = { x: 1060, y: 420, k: 0.62 }; S.genio.pose = 'calla'; S.cartel = 'Aquí se juega Pansin gancho'; }],
  [1.1, () => { S.cartel = ''; const c = S.cola[0]; sirve(); llega(cliente('bailarina', 'cafe')); S.verBoc = true; vuela('bocata', { x: c.x, y: 80 }, BOC, 60, () => { S.bocatas = 1; nota(660, 0.2, 0.18, 990); }); }],
  ['toque', () => { foco(1120, 290, 150, 76); dice('¡YAAHOW! Ese iba cargado. Con dos más como ese os puedo llevar a casa.', 'senala', { x: 960, y: 560, k: 0.9 }); }],
  ['toque', () => dice('Confiad en mí, no os queda otra. ¡JE!', 'calla')],
  ['toque', () => dice('Por cierto, me llamo Ventosín. Seré vuestro pedo guía en esta aventura.', 'habla')],
  [1.2, () => { luzFuera(); S.genio.va = { x: CARA.x, y: CARA.y + 50, k: 0.3 }; nota(700, 0.5, 0.12, 200); }, () => tras(0.6, () => { S.genio = null; S.boton = true; peo(CARA.x, CARA.y, 10, 160); nota(220, 0.2, 0.2, 440, 'triangle'); })],
  ['toque', () => { foco(1120, 176, 150, 190); S.pista = 'Y ahí se queda, hasta que esté cargado. Toca para seguir'; }],
  [1, () => { luzFuera(); pon(2); }],
];
const conBoton = () => { limpio(); Object.assign(S, { boton: true, verBoc: true, bocatas: 1, cola: [cliente('monja', 'barra', 'enfadado'), cliente('abuela', 'cafe', 'alterado'), cliente('bailarina')] }); S.cola.forEach((c, i) => (c.x = SITIO[i])); };
const sale = (x, y, k = 0.9) => { S.boton = false; S.genio = { x: CARA.x, y: CARA.y + 50, k: 0.3, pose: 'calla', va: { x, y, k } }; peo(CARA.x, CARA.y, 8, 150); nota(200, 0.3, 0.16, 600); };
const vuelve = () => { luzFuera(); S.genio.va = { x: CARA.x, y: CARA.y + 50, k: 0.3 }; setTimeout(() => { S.genio = null; S.boton = true; }, 550); };
const M3 = () => [
  [1.3, conBoton],
  [1, () => { S.cola[0].rabia = 1; nota(90, 0.9, 0.2, 260, 'sawtooth'); grita('¡ME HE HARTADO!', 330, 210, 44, '#ff9b7a'); }],
  // Todo se oscurece menos el que va por el aire: el foco lo sigue hasta el váter
  [1.9, () => { const c = S.cola.shift(); S.quiereSombra = 0.76; S.foco = S.focoA = { x: c.x - 80, y: 10, w: 160, h: 130 }; suena('pedo', 0.6, 1.4); peo(c.x, 80, 14, 200, 'gas2'); vuela('zurullo', { x: c.x, y: 80 }, BOCA, 66, () => { S.vater = 1; suena('plof', 1); tiembla = 8; grita('¡PLOF!', 1060, 600, 48); foco(1120, 572, 150, 146); }, 1.5, 120); }, () => { const v = S.vuela[0]; if (v) { const p = donde(v); S.foco = { x: p.x - 75, y: p.y - 70, w: 150, h: 140 }; S.focoA = { ...S.foco }; } }],
  [0.7, () => sale(950, 640)],
  ['toque', () => dice('Vaya, chaval, parece que lo has hecho tan mal que se ha convertido en mierda.', 'senala')],
  // No lo cuenta: lo enseña, con la cara del váter
  [3.6, () => { S.pista = ''; dice('Y si entran cinco...', 'senala', null, ''); S.previa = 1; foco(1120, 540, 150, 178); }, () => { [0.9, 1.4, 1.9, 2.4].forEach((a, i) => tras(a, () => { S.previa = i + 2; nota(150 - i * 14, 0.16, 0.25, 70, 'triangle'); tiembla = 3 + i * 4; })); }],
  ['toque', () => { dice('...rebosa. Y os vais a la mierda. Literalmente.', 'alto'); tiembla = 16; suena('cisterna', 0.5); }],
  [1.2, () => { S.previa = null; vuelve(); }],
  [1, () => { S.pista = 'Después, unos clientes sin explicaciones'; }],
  ['toque', () => { S.pista = 'Toca para ver el desatascador'; }],
  [0.1, () => pon(3)],
];
const M4 = () => [
  [1.4, () => { conBoton(); S.vater = 1; S.bocatas = 2; S.cola = [{ ...cliente('soldado', 'reliquia'), x: SITIO[0] }, { ...cliente('bailarina'), x: SITIO[1] }]; }],
  [1.4, () => { S.cartel = 'Aquí se juega ¡Devuélvelos!'; }],
  [1.3, () => { S.cartel = ''; sirve(); S.verRel = true; vuela('reliquia', { x: 212, y: 90 }, REL, 70, () => { S.rel = 1; nota(880, 0.4, 0.2, 1760); nota(1320, 0.5, 0.12, 1320); }, 1.1); }],
  [0.7, () => { foco(1120, 500, 150, 82); sale(950, 600); }],
  ['toque', () => dice('¡ALBRICIAS! ¡Un desatascador cósmico! Hay tres repartidos por aquí. Y tienen dueño, chaval.', 'alto')],
  ['toque', () => dice('Consigue los tres y verás qué pasa.', 'senala')],
  [1.2, vuelve],
  // La segunda idea, aparte y cuando hace falta
  [1.6, () => { S.cartel = 'Más tarde, con el váter a medias...'; S.vater = 3; tiembla = 6; }],
  [0.7, () => { S.cartel = ''; foco(1120, 500, 150, 218); sale(950, 640); }],
  ['toque', () => dice('¿Mucha mierda? Úsalo. Toca el váter.', 'senala', null, 'Toca el váter')],
  [2, () => { S.dice = null; S.pista = ''; S.rel = 0; S.vater = 0; suena('cisterna', 1); tiembla = 20; grita('¡CLONC!', 1060, 560, 56); }],
  ['toque', () => dice('Bien limpito. Pero has perdido uno. Te sugiero que te quedes y encuentres otro.', 'calla')],
  [1.3, vuelve],
  ['toque', () => { S.pista = 'Toca para ver los avisos del jefe'; }],
  [0.1, () => pon(4)],
];
/** Los avisos. Ninguno para la partida ni lo explica nadie. */
const AVISOS = {
  a: ['A. Una brasa en el cielo', () => { S.quiereBrasa = 0.45; suena('respira', 0.35, 0.9); }],
  b: ['B. Se empañan las peceras', () => { S.calla = 1; }],
  c: ['C. Ventosín se pone blanco', () => { S.aviso = 'c'; S.avisoT = 0; }],
};
let elegido = 'abc';
/** Las tres juntas: silencio y vaho, la brasa se enciende en el cielo, baja, y es la de su porro. Desde ahí ronda la cola hasta el apagón. */
const MERODEA = { lejos: { h: 400, top: 26, v: 95 }, medio: { h: 470, top: 4, v: 130 }, cerca: { h: 560, top: -26, v: 185 } };
const M5abc = () => {
  const sirveOtro = (como, fuerza) => [2.6, () => { S.pista = ''; sirve(); llega(cliente(['dibujo', 'medio_senor', 'monja'][S.vez++ % 3], ['barra', 'cafe'][S.vez % 2])); S.ronda.como = como; suena('respira', fuerza, 0.9); }, () => tras(0.8, () => { nota(62, 0.5, 0.5 * fuerza + 0.15, 32, 'triangle'); tiembla = 4 + fuerza * 7; })];
  return [
    [1.5, () => { M5()[0][1](); S.vez = 0; }], [1.5, M5()[1][1]],
    // El momento: se para todo, se empañan y a Ventosín se le va el color
    [3.4, () => { S.calla = 1; S.aviso = 'c'; S.avisoT = 0; S.sinSombra = true; }, () => { tras(0.5, () => suena('respira', 0.8, 0.85)); tras(0.9, () => S.cola.forEach((c) => (c.vaho = 1))); tras(2.2, () => { S.quiereBrasa = 0.55; nota(1200, 0.25, 0.05, 300); }); tras(2.8, () => (S.calla = 0)); }],
    // La brasa baja del cielo y alrededor se le forma la sombra
    [2.4, () => { S.ronda = { x: 668, va: 860, como: 'lejos', h: 400, top: 26, sale: 0, para: 0, mira: 1, paso: 0 }; }],
    ['toque', () => { S.pista = 'Ronda la cola. Toca para atender'; }], sirveOtro('medio', 0.35),
    ['toque', () => { S.pista = 'Toca para atender a otro'; }], sirveOtro('cerca', 0.6),
    ['toque', () => { S.pista = 'Toca para atender al último'; }],
    [1.9, () => { S.pista = ''; sirve(); llega(cliente('dibujo')); S.ronda.caza = true; }],
    // Se planta detrás del primero, le da una calada y se apaga todo
    [1.5, () => { suena('respira', 0.95, 0.85); S.cola.forEach((c) => { c.susto = 2; c.vaho = 0.7; }); S.ronda.calada = 0; }],
    [2.6, () => { S.negro = 1; nota(210, 0.9, 0.18, 38, 'sawtooth'); S.cartel = ''; }, () => tras(1, () => grita('Y aquí entra él', 640, 360, 56, ORO, 1.6))],
    ['toque', () => { S.pista = 'Toca para repetir'; }], [0.1, () => pon(4, true)],
  ];
};
const M5 = () => [
  [1.5, () => { conBoton(); S.vater = 1; S.bocatas = 2; S.verRel = true; S.rel = 2; S.cola = [{ ...cliente('soldado', 'reliquia'), x: SITIO[0] }, { ...cliente('bailarina'), x: SITIO[1] }, { ...cliente('abuela', 'cafe'), x: SITIO[2] }, { ...cliente('momia'), x: SITIO[3] }]; }],
  [1.5, () => { sirve(); vuela('reliquia', { x: 212, y: 90 }, REL, 70, () => { S.rel = 3; nota(880, 0.4, 0.2, 1760); }, 1); }],
  [4.6, () => { S.avisoT = 0; if (elegido.includes('b')) AVISOS.b[1](); if (elegido.includes('c')) AVISOS.c[1](); if (elegido === 'a') AVISOS.a[1](); }, () => { if (elegido.includes('b')) { tras(0.5, () => suena('respira', 0.8, 0.85)); tras(0.9, () => S.cola.forEach((c) => (c.vaho = 1))); tras(3, () => { S.calla = 0; }); } if (elegido === 'ba') tras(2.6, () => { S.quiereBrasa = 0.45; }); if (elegido.includes('c')) tras(3.6, () => { S.aviso = null; }); }],
  ['toque', () => { S.pista = 'Toca para servir a otro y ver cómo sigue'; }],
  [2.4, () => { S.pista = ''; sirve(); llega(cliente('dibujo')); if (elegido.includes('a')) { S.quiereBrasa = 0.75; suena('respira', 0.45, 0.9); } if (elegido.includes('b')) { S.cola.forEach((c) => (c.vaho = 0.5)); } }],
  ['toque', () => { S.pista = 'Toca para servir a otro'; }],
  [2.4, () => { S.pista = ''; sirve(); llega(cliente('medio_senor', 'cafe')); if (elegido.includes('a')) { S.quiereBrasa = 1.25; suena('respira', 0.6, 0.9); } tiembla = 6; nota(70, 0.4, 0.5, 34, 'triangle'); }],
  ['toque', () => { S.pista = 'Y aquí llega el apagón del jefe. Toca para repetir'; }],
  [0.1, () => pon(4)],
];
const MOMENTOS = [['1. La nube suelta', M1], ['2. El primer bocata', M2], ['3. El váter', M3], ['4. El desatascador', M4], ['5. El aviso del jefe', () => (elegido === 'abc' ? M5abc() : M5())]];
/** Salta a un momento. Del primero al segundo sigue la misma escena. */
function pon(n, deCero = false) { momento = n; if (n === 0 || deCero) limpio(); guion = MOMENTOS[n][1](); paso = -1; avanza(); }
function avanza() { paso++; pt = 0; hecho = {}; const p = guion[paso]; if (p) p[1](); }

function mueve(dt) {
  T += dt; pt += dt; const aqui = guion[paso], n = paso, m = momento; if (aqui && aqui[2]) aqui[2](); if (aqui && guion[paso] === aqui && m === momento && n === paso && aqui[0] !== 'toque' && pt > aqui[0]) avanza();
  const sigue = (v) => 1 - Math.exp(-dt * v); tiembla *= Math.exp(-dt * 6); S.sombra = mx(S.sombra, S.quiereSombra, sigue(7)); if (S.foco && S.focoA) for (const k of 'xywh') S.foco[k] = mx(S.foco[k], S.focoA[k], sigue(9));
  if (S.quiereSala === 0) S.sala = Math.max(0, S.sala - dt * 1.6); S.brasa = mx(S.brasa, S.quiereBrasa, sigue(1.2)); S.avisoT += dt;
  S.cola.forEach((c, i) => { c.x = mx(c.x, SITIO[i], sigue(5)); c.vaho = Math.max(0, c.vaho - dt * 0.3); c.verVaho = mx(c.verVaho || 0, c.vaho, sigue(4)); }); for (const c of S.idos) c.ido += dt; S.idos = S.idos.filter((c) => c.ido < 1.1);
  for (const g of S.gritos) g.t += dt; S.gritos = S.gritos.filter((g) => g.t < g.dura); for (const g of S.gas) { g.t += dt; g.x += g.vx * dt; g.y += g.vy * dt; g.vx *= 1 - dt * 2.2; g.vy *= 1 - dt * 2.2; } S.gas = S.gas.filter((g) => g.t < g.d);
  for (const v of S.vuela) { v.t += dt; if (v.t >= v.dura) { v.fin = true; v.alLlegar(); } } S.vuela = S.vuela.filter((v) => !v.fin); if (S.dice) S.dice.t += dt;
  if (S.ronda) {
    const R = S.ronda, C = MERODEA[R.como]; R.sale = Math.min(1, R.sale + dt / 1.8); R.h = mx(R.h, C.h, sigue(1.6)); R.top = mx(R.top, C.top, sigue(1.6)); if (R.calada !== undefined) R.calada += dt;
    // Anda, se para detrás de alguien, mira y cambia de idea
    if (R.caza) R.va = 250; if (R.para > 0 && !R.caza) R.para -= dt; else { const d = R.va - R.x, v = C.v * (R.caza ? 2.1 : 1), m = Math.min(Math.abs(d), v * dt * R.sale); R.x += Math.sign(d) * m; if (m > 0.2) { R.mira = Math.sign(d); R.paso += dt; } if (Math.abs(d) < 2 && !R.caza) { R.para = 0.7 + Math.random() * 0.9; const libres = [230, 420, 660, 860, 980].filter((x) => Math.abs(x - R.x) > 150); R.va = libres[Math.floor(Math.random() * libres.length)]; } }
    // Por donde pasa, se empañan
    S.cola.forEach((c) => { const cerca = cl(1 - Math.abs(c.x - R.x) / 130) * R.sale; c.vaho = Math.max(c.vaho, cerca * 0.5); if (cerca > 0.5) c.susto = 1.4; c.susto = Math.max(0, (c.susto || 0) - dt); });
  }
  if (S.genio) { const g = S.genio, k = sigue(6); g.x = mx(g.x, g.va.x, k); g.y = mx(g.y, g.va.y, k); g.k = mx(g.k, g.va.k, k); }
  if (S.nube) {
    const N = S.nube; N.t += dt; const ax = N.x, ay = N.y;
    if (N.modo === 'pulula') { // Da vueltas por todo el mostrador, con rizos, y a ratos se para a curiosear
      const q = T * 0.55, x = 580 + Math.sin(q) * 430 + Math.sin(q * 3.1) * 70, y = 430 + Math.sin(q * 1.7 + 1) * 170 + Math.cos(q * 3.1) * 55; N.x = mx(N.x, x, sigue(2.6)); N.y = mx(N.y, y, sigue(2.6));
    } else if (N.modo === 'ronda') { const q = N.t, r = 130 - q * 20; N.x = mx(N.x, 385 + Math.cos(q * 9) * r * 1.3, sigue(9)); N.y = mx(N.y, 110 + Math.sin(q * 9) * r * 0.75, sigue(9)); if (q > 1.25) { N.x = mx(N.x, 560, sigue(14)); N.y = mx(N.y, 380, sigue(14)); } }
    N.vx = (N.x - ax) / dt; N.vy = (N.y - ay) / dt; if (Math.hypot(N.vx, N.vy) > 90 && Math.random() < dt * 14) S.rastro.push({ x: ax, y: ay, t: 0, g: Math.random() * 6 });
  }
  for (const r of S.rastro) { r.t += dt; r.y -= dt * 16; } S.rastro = S.rastro.filter((r) => r.t < 1.1);
}
const donde = (v) => { const u = cl(v.t / v.dura), e = u * u * (3 - 2 * u); return { x: mx(v.de.x, v.a.x, e), y: mx(v.de.y, v.a.y, e) - Math.sin(u * PI) * v.arco, u }; };

// --- Dibujo ---
const pon1 = (im, x, y, w, giro = 0, kx = 1, ky = 1) => con(() => { X.translate(x, y); X.rotate(giro); X.scale(kx, ky); const h = (w * im.height) / im.width; X.drawImage(im, -w / 2, -h / 2, w, h); });
const luzR = (x, y, r, rgb, a) => con(() => { X.globalCompositeOperation = 'lighter'; const g = X.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); X.fillStyle = g; X.fillRect(x - r, y - r, r * 2, r * 2); });
function globo(x, y, w, h, color, verde) { con(() => { const p = new Path2D(); if (verde) { for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2; p.ellipse(x + w / 2 + Math.cos(a) * w * 0.34, y + h / 2 + Math.sin(a) * h * 0.32, w * 0.21, h * 0.24, 0, 0, 7); p.closePath(); } } else p.roundRect(x, y, w, h, 44); p.moveTo(x + 20, y + h * 0.84); p.lineTo(x - 28, y + h * 0.78); p.lineTo(x + 14, y + h * 0.62); p.closePath(); trazo(p, 9, K); X.fillStyle = color; X.fill(p); if (verde) { X.beginPath(); X.ellipse(x + w / 2, y + h / 2, w * 0.4, h * 0.38, 0, 0, 7); X.fill(); } }); }
function gente(c, i, quieto) {
  const y = 161 + Math.sin(T * 2.4 + i * 2) * 3 - 3, tem = c.rabia ? Math.sin(T * 60) * 5 : c.susto > 0 ? Math.sin(T * 52 + i) * 1.8 : 0, x = c.x + tem - (c.ido ? c.ido * c.ido * 420 : 0); if (c.quien === 'soldado') { const h = 158; X.drawImage(I.soldado, x - (h * I.soldado.width) / I.soldado.height / 2, y - h, (h * I.soldado.width) / I.soldado.height, h); } else {
    X.drawImage(I[`${c.quien}_${c.animo}`], x - 88, y - 144, 176, 144); const [cx, cy, r] = CABEZA[c.quien], k = (r / 125) * (2 / 3), px = x - 88 + (cx * 2) / 3, py = y - 144 + (cy * 2) / 3; X.drawImage(I.pecera, px - 145 * k, py - 168 * k, 290 * k, 339 * k);
    if (c.verVaho > 0.02) con(() => { X.beginPath(); X.arc(px, py, 118 * k, 0, 7); X.clip(); const g = X.createRadialGradient(px, py + 22, 6, px, py, 118 * k); g.addColorStop(0, `rgba(226,240,248,${0.95 * c.verVaho})`); g.addColorStop(0.7, `rgba(214,232,244,${0.8 * c.verVaho})`); g.addColorStop(1, `rgba(200,222,238,${0.35 * c.verVaho})`); X.fillStyle = g; X.fillRect(px - 90, py - 90, 180, 180); });
  }
  if (i === 0 && !c.ido && Math.abs(c.x - SITIO[0]) < 30 && !c.rabia) { globo(302, 26, 144, 122, c.pide === 'bocata' ? '#b6e04a' : c.pide === 'reliquia' ? '#8fd0f5' : '#f7dcc0', c.pide === 'bocata'); const im = I[c.pide], w = Math.min(94, (78 * im.width) / im.height); pon1(im, 374, 86, w); }
}
/** Él, en sombra, detrás de la cola. Lo único con luz es la brasa. */
function merodea() {
  const R = S.ronda, k = R.h / I.jefe.height, e = se(R.sale, 0, 1), vaiven = Math.sin(R.paso * 5.2) * 4, x = R.x, mano = { x: x + (48 - 190) * k * R.mira, y: R.top + 66 * k + vaiven }, cal = R.calada === undefined ? 0 : Math.sin(cl(R.calada / 1.3) * PI), b = { x: mx(668, mano.x, e), y: mx(64, mano.y, e) };
  luzR(b.x, b.y + 30, 190 + cal * 160, '255,50,30', (0.4 + 0.5 * cal) * (0.85 + 0.15 * Math.sin(T * 2)));
  con(() => { X.globalAlpha = 0.94 * se(R.sale, 0.45, 1); X.translate(x, R.top + vaiven); X.rotate(Math.sin(R.paso * 2.6) * 0.02); X.scale(R.mira, 1); X.filter = 'brightness(0)'; X.drawImage(I.jefe, -190 * k, 0, I.jefe.width * k, R.h); });
  const r = 6 + cal * 5 + Math.sin(T * 1.7); luzR(b.x, b.y, 46 + cal * 50, '255,110,50', 0.9); bola(b.x, b.y, r, r, '#ff6a3a'); bola(b.x, b.y, r * 0.5, r * 0.5, '#fff0d0'); con(() => { X.globalAlpha = 0.34; for (let i = 0; i < 5; i++) { const q = (T * 0.3 + i / 5) % 1; bola(b.x + Math.sin(q * 6 + i) * 9 - R.mira * q * 20, b.y - q * 56, 5 + q * 15, 4 + q * 11, `rgba(190,180,200,${1 - q})`); } });
}
function columna() {
  if (S.boton) { const blanco = S.aviso === 'c' ? se(S.avisoT, 0.2, 0.7) * (S.ronda ? 0.75 : 1) : 0, im = I[S.bocatas > 2 ? 'v_lleno' : 'v_carga'], tb = blanco * Math.sin(T * 55) * 3; if (blanco) { con(() => { X.filter = `saturate(${1 - blanco * 0.85}) brightness(${1 + blanco * 0.45})`; pon1(im, CARA.x + tb, CARA.y + blanco * 12, 107, 0, 1, 1 - blanco * 0.12); }); const q = (T * 1.3) % 1; bola(CARA.x + 50, CARA.y - 10 + q * 50, 5, 8, `rgba(160,215,255,${1 - q})`, 0); } else pon1(im, CARA.x, CARA.y + Math.sin(T * 2) * 2, 107); }
  if (S.verBoc) { con(() => { X.globalAlpha = S.bocatas ? 1 : 0.5; pon1(I.bocata, BOC.x, BOC.y, 53); }); letras(`${S.bocatas}/3`, 1221, BOC.y, 34, S.bocatas > 2 ? ORO : '#f7dcc0'); }
  if (S.verRel) { const tir = S.aviso === 'c' ? Math.sin(T * 48) * (S.ronda ? 0.05 : 0.16) : 0; con(() => { X.globalAlpha = S.rel ? 1 : 0.4; pon1(I.reliquia, REL.x, REL.y, 40, tir); }); letras(`${S.rel}/3`, 1221, REL.y + 2, 34, S.rel > 2 ? ORO : '#f7dcc0'); }
  // El váter: se llena y le cambia la cara
  const n = S.previa ?? S.vater, im = I[n >= 4 ? 'panico' : n >= 2 ? 'agobiado' : 'chulo'], tv = n >= 4 ? Math.sin(T * 50) * 2.5 : 0; pon1(im, MED + tv, 651, 92); for (let i = 0; i < n; i++) con(() => { X.globalAlpha = S.previa && i >= S.vater ? 0.72 : 1; pon1(I.zurullo, MED - 17 + (i % 3) * 17 + tv, 688 - Math.floor(i / 3) * 13, 22); });
  if (S.previa) for (let i = 0; i < 5; i++) bola(MED - 52 + i * 26, 566, 9, 9, i < S.previa ? '#ff5a48' : '#3a3550', 4);
}
function bocadillo() {
  const g = S.genio, d = S.dice; if (!g || !d) return; X.font = '32px R'; const pal = d.texto.split(' '), lin = ['']; for (const p of pal) { const l = lin[lin.length - 1]; if (X.measureText(l + ' ' + p).width > 400 && l) lin.push(p); else lin[lin.length - 1] = l ? l + ' ' + p : p; }
  const w = Math.max(...lin.map((l) => X.measureText(l).width)) + 74, h = lin.length * 38 + 44, x = cl(g.x - w - 120 * g.k, 40, 900), y = cl(g.y - 290 * g.k - h * 0.2, 176, 600 - h * 0.3), k = 1 + 0.25 * Math.exp(-d.t * 12) * Math.cos(d.t * 16);
  con(() => { X.translate(x + w, y + h / 2); X.scale(k, k); X.translate(-x - w, -y - h / 2); const p = new Path2D(); p.roundRect(x, y, w, h, 34); p.moveTo(x + w - 8, y + h * 0.4); p.lineTo(x + w + 52, y + h * 0.62); p.lineTo(x + w - 8, y + h * 0.72); p.closePath(); trazo(p, 10, K); X.fillStyle = '#f7dcc0'; X.fill(p); X.fillStyle = K; X.font = '32px R'; X.textAlign = 'center'; X.textBaseline = 'middle'; lin.forEach((l, i) => X.fillText(l, x + w / 2, y + 22 + 19 + i * 38)); });
}
function pinta() {
  X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; X.filter = 'none';
  con(() => {
    X.translate(Math.sin(T * 91) * tiembla * 0.5, Math.cos(T * 77) * tiembla * 0.5); X.drawImage(I.fondo, 0, 0, 1280, 720); X.fillStyle = '#f7dcc0'; X.fillRect(1120, 28, 110, 30); X.font = '30px R'; X.fillStyle = K; X.textAlign = 'center'; X.textBaseline = 'middle'; X.fillText(S.dinero, 1174, 43);
    const tope = new Path2D(); tope.rect(-20, -20, 1070, 181);
    con(() => { X.clip(tope);
      if (S.brasa > 0.01 && !S.ronda) { // La brasa del jefe, al fondo del cielo: crece con cada cliente
        const b = S.brasa, late = 0.75 + 0.25 * Math.sin(T * 1.7), x = 668, y = 64; luzR(x, y, 130 * b + 30, '255,60,30', 0.75 * b * late); bola(x, y, 7 * b + 2, 7 * b + 2, '#ff6a3a'); bola(x, y, 3.5 * b + 1, 3.5 * b + 1, '#fff0d0'); con(() => { X.globalAlpha = 0.3 * b; for (let i = 0; i < 4; i++) { const q = (T * 0.25 + i / 4) % 1; bola(x + 14 + Math.sin(q * 5 + i) * 8 + q * 26, y - q * 52, 5 + q * 15 * b, 4 + q * 11 * b, `rgba(190,180,200,${1 - q})`); } }); }
      if (S.ronda) merodea();
      if (S.aviso === 'c' && !S.sinSombra) { const u = cl((S.avisoT - 0.6) / 2.6); if (u > 0 && u < 1) con(() => { X.globalAlpha = 0.9 * Math.sin(u * PI); X.filter = 'brightness(0)'; X.drawImage(I.jefe, mx(-260, 1000, u), -30, 330, 526); }); }
      S.idos.forEach((c) => gente(c, 9)); S.cola.forEach(gente); });
    for (const r of S.rastro) con(() => { X.globalAlpha = 0.5 * (1 - r.t / 1.1); pon1(I.voluta, r.x, r.y, 34 + r.t * 30, r.g); }); columna();
    if (S.nube) { const N = S.nube, v = Math.hypot(N.vx || 0, N.vy || 0), est = cl(v / 900, 0, 0.4), a = Math.atan2(N.vy || 0, N.vx || 1), olf = N.modo === 'huele' ? Math.abs(Math.sin(T * 16)) * 0.16 : 0; con(() => { X.globalAlpha = 0.25; bola(N.x + 12, N.y + 46, 36, 11, '#0c1030'); }); con(() => { X.translate(N.x, N.y); X.rotate(a); X.scale(1 + est + olf, 1 - est * 0.6 - olf); X.rotate(-a); pon1(I.gas2, 5, 9, 70, Math.sin(T * 2) * 0.2); pon1(I.gas, 0, 0, 78, Math.sin(T * 3) * 0.14); }); }
    if (S.sala > 0) con(() => { X.globalAlpha = cl(S.sala * 1.5); const q = new Path2D(); q.roundRect(24, 184, 1084, 512, 20); con(() => { X.clip(q); X.drawImage(I.sala, 24, 696 - 1084 * 0.45 * 1.16, 1084 * 1.16, 1084 * 0.45 * 1.16); X.fillStyle = 'rgba(30,24,70,.38)'; X.fillRect(0, 160, 1200, 560); }); trazo(q, 7, K); const ap = [0.5, 1.5, 2.6].reduce((m, a) => m + Math.exp(-Math.max(0, pt - a) * 5) * (pt > a ? 1 : 0), 0) * (S.sala === 1 ? 1 : 0), h = 390, he = 430; X.drawImage(I.eloise, 500, 690 - he, (he * I.eloise.width) / I.eloise.height, he); const w = (h * I.barriga.width) / I.barriga.height; X.save(); X.translate(470, 690); X.scale(1 - ap * 0.13, 1 + ap * 0.06); X.drawImage(I.barriga, -w / 2, -h, w, h); X.restore(); });
    if (S.charla) { const { texto, x, y } = S.charla; X.font = '34px R'; const w = X.measureText(texto).width + 70, p = new Path2D(); p.roundRect(x - w / 2, y - 66, w, 74, 34); p.moveTo(x - 14, y); p.lineTo(x, y + 34); p.lineTo(x + 18, y); p.closePath(); trazo(p, 10, K); X.fillStyle = '#f7dcc0'; X.fill(p, 'nonzero'); X.fillRect(x - 12, y - 6, 26, 12); X.fillStyle = K; X.textAlign = 'center'; X.textBaseline = 'middle'; X.fillText(texto, x, y - 28); }
    for (const v of S.vuela) if (v.im !== 'zurullo') { const p = donde(v); pon1(I[v.im], p.x, p.y, v.w, p.u * 6.3); }
    if (S.sombra > 0.01 && S.foco) { const f = S.foco, q = new Path2D(); q.rect(-40, -40, 1360, 800); q.roundRect(f.x, f.y, Math.max(1, f.w), Math.max(1, f.h), 22); X.fillStyle = `rgba(20,12,10,${S.sombra})`; X.fill(q, 'evenodd'); const br = new Path2D(); br.roundRect(f.x, f.y, Math.max(1, f.w), Math.max(1, f.h), 22); con(() => { X.globalAlpha = S.sombra * (0.75 + 0.25 * Math.sin(T * 5)); trazo(br, 5, ORO); }); }
    for (const v of S.vuela) if (v.im === 'zurullo') { const p = donde(v); pon1(I.zurullo, p.x, p.y, v.w, p.u * 9); }
    for (const g of S.gas) con(() => { X.globalAlpha = 0.9 * (1 - g.t / g.d); pon1(I[g.im], g.x, g.y, g.r * (2.2 + g.t * 3), g.g); });
    if (S.genio) { const g = S.genio, im = I['v_' + (g.pose === 'calla' ? 'calla' : g.pose)], h = 330 * g.k, w = (h * im.width) / im.height; X.drawImage(im, g.x - w / 2, g.y - h + Math.sin(T * 3) * 6, w, h); }
    bocadillo(); for (const g of S.gritos) grito(g.s, g.t, 0, g.dura, g.x, g.y - g.t * 14, g.f, g.c);
  });
  if (S.negro) { X.fillStyle = '#03020a'; X.fillRect(0, 0, 1280, 720); columna(); for (const g of S.gritos) grito(g.s, g.t, 0, g.dura, g.x, g.y, g.f, g.c); }
  if (S.calla) { X.fillStyle = 'rgba(10,16,46,.28)'; X.fillRect(0, 0, 1280, 720); }
  if (S.cartel) { X.fillStyle = 'rgba(20,12,10,.8)'; X.fillRect(24, 184, 1084, 512); letras(S.cartel, 566, 440, 50, ORO); } if (S.pista) letras(S.pista, 560, 694, 28);
}

// --- Control ---
async function enciende() { if (encendido) return; encendido = true; ac = new AudioContext(); general = ac.createGain(); general.gain.value = mudo ? 0 : 1; general.connect(ac.destination); Object.defineProperty(ac, 'destination', { value: general }); for (const [k, s] of Object.entries(SON)) V[k] = await ac.decodeAudioData(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer); }
const toca = () => { const p = guion[paso]; if (p && p[0] === 'toque' && pt > 0.25) avanza(); };
cv.onpointerdown = () => { if (!encendido) { enciende(); pon(0); } else toca(); };
const nav = document.querySelector('nav'), boton = (texto, f, c = '') => { const b = document.createElement('button'); b.textContent = texto; b.className = c; b.onclick = () => { if (!encendido) enciende(); f(b); }; nav.append(b); };
MOMENTOS.forEach(([n], i) => boton(n, () => pon(i, true))); for (const [k, n] of [['abc', 'Aviso: las tres juntas'], ['a', AVISOS.a[0]], ['b', AVISOS.b[0]], ['c', AVISOS.c[0]]]) boton(n, () => { elegido = k; pon(4, true); }, 'b');
boton('Silenciar', (b) => { mudo = !mudo; b.textContent = mudo ? 'Con sonido' : 'Silenciar'; if (general) general.gain.value = mudo ? 0 : 1; });
let antes = performance.now();
function bucle(ahora) { const dt = Math.max(0.001, Math.min(0.033, (ahora - antes) / 1000)); antes = ahora; if (!window.MANUAL) { if (encendido) mueve(dt); pinta(); if (!encendido) { X.fillStyle = 'rgba(3,2,10,.75)'; X.fillRect(0, 0, 1280, 720); letras('Toca para empezar', 640, 360, 60, ORO); } } requestAnimationFrame(bucle); }
window.prueba = { pon: (n, e) => { encendido = true; window.MANUAL = true; if (e) elegido = e; pon(n, true); }, avanza: (s) => { for (let i = 0; i < Math.round(s * 60); i++) mueve(1 / 60); pinta(); }, hasta: (texto) => { for (let i = 0; i < 9000; i++) { mueve(1 / 60); const p = guion[paso]; if (S.dice && S.dice.texto.startsWith(texto) && S.dice.t > 0.5) break; if (p && p[0] === 'toque' && pt > 0.6) avanza(); } pinta(); } };
Promise.all([...Object.entries(IMG).map(([k, s]) => new Promise((ok, mal) => { const i = new Image(); i.onload = () => { I[k] = i; ok(); }; i.onerror = () => mal(Error(k)); i.src = s; })), document.fonts.load('40px R')]).then(() => { limpio(); requestAnimationFrame(bucle); window.listo = true; });
