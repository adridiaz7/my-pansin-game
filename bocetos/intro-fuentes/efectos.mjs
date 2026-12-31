// Efectos grabados de la intro, elegidos por el autor en la mesa de efectos (2026-12-31).
// calla: sonidos sintéticos de peli.js que sustituye [plano, segundo].
// toca: capas [grabación, plano, segundo, volumen, { v: velocidad, de: desde qué segundo, du: cuánto suena, fi: solo por debajo de estos hercios }].
import { readFileSync as r, readdirSync } from 'node:fs';
const JUEGO = new URL('../../assets/audio/sfx/', import.meta.url), AQUI = new URL('sonidos/', import.meta.url);
/** Segundo en que pisa el pie k del rival cuando anda. */
const PISA = k => (.25 + k / 2) / .92;
const n = (k, f) => Array.from({ length: k }, (_, i) => f(i));
const LAB = 'El laboratorio', CAR = 'La carcajada', PAS = 'Los pasos', CRU = 'Cruza la calle', VIS = 'La visita', DUL = 'Los dulces', COM = 'Se los come', TAR = 'Demasiado tarde', CAL = 'La calma', RUG = 'El rugido', HUI = 'La huida', RIS = 'La risa', PED = 'EL PEDO', VOR = 'El vórtice', FIN = '¿Está abierto?';
export const EFECTOS = [
  { id: 'trueno', calla: [[LAB, .35], [LAB, 1.9], [LAB, 3.1], [CAR, .9], [CAR, 2.1]],
    toca: [['trueno', LAB, .35, .3, { de: .98, du: 2.2, v: .9 }], ['trueno', LAB, 1.9, .24, { de: 1, du: 1.8, v: 1.12 }], ['trueno', LAB, 3.1, .36, { de: .98, du: 3.4, v: .82 }], ['trueno', CAR, .9, .34, { de: .98, du: 2.4 }], ['trueno', CAR, 2.1, .26, { de: 1, du: 3, v: .86 }]] },
  // La risa del rival, ya masculina (risa.mjs): un trozo distinto cada vez que ríe en pantalla. La última se corta con el primer ¡CRAC!
  { id: 'risa', calla: [[CAR, 1], [RIS, 0], [VOR, 0]],
    toca: [['risa', LAB, 2.62, .5, { de: 3.2, du: 1.25 }], ['risa', CAR, 1.12, .85, { de: .02, du: 2.85 }], ['risa', HUI, 1.12, .4, { de: 7.28, du: 1.3 }], ['risa', RIS, .05, 1, { de: 10.75, du: 1.65 }],
      ['risa', PED, .1, .45, { de: 3.2, du: 2.4 }], ['risa', VOR, 0, .7, { de: 4.3, du: .92 }], ['pedo2', VOR, .5, .25, { v: .7 }], ['pedo2', VOR, 1.2, .16, { v: .85 }]] },
  // En «Los pasos» cada pie pisa cada 0,7 s; al andar entero (andando(), en peli.js), cuando la pierna pasa por delante: (0,25 + k/2) / 0,92 s
  { id: 'pasos', calla: [[PAS, 0], [CRU, 0]],
    toca: [...n(4, i => ['paso', PAS, i * .7, 5.5, { v: .72 + (i % 2) * .05 }]), ...n(4, i => ['zapato', PAS, i * .7, .4, { v: .5, fi: 500 }]), ...n(9, i => ['paso', CRU, PISA(i), 2.8, { v: .92 + (i % 2) * .09 }])] },
  { id: 'cartelas', calla: [], toca: [['pagina', 'Cartela', 6.25, .5, { v: .85 }], ['pagina', 'Cartela', 12.25, .5, { v: .95 }], ['pagina', 'Cartela', 15.35, .5, { v: .8 }]] },
  { id: 'entrada', calla: [[VIS, .1], [FIN, 3.6]],
    toca: [['campanilla', VIS, .1, .7, { du: 1.6 }], ...[1, 2, 3].map(i => ['paso', VIS, PISA(i), 2.5, { v: .8 + (i % 2) * .08 }]), ['campanilla', FIN, 3.6, .8, { du: 1.7 }]] },
  { id: 'caja', calla: [[DUL, .18], [DUL, .42], [DUL, .68], [DUL, 1.7], [DUL, 2.6]],
    toca: [['papel', DUL, .16, .35, { du: .2 }], ['papel', DUL, .4, .35, { de: .3, du: .22 }], ['papel', DUL, .68, .4, { v: .85 }], ['pagina', DUL, 1.7, .6, { v: .9 }], ['zapato', DUL, 2.6, .45, { v: 1.2 }]] },
  { id: 'comer', calla: [[COM, 1.15], [COM, 1.75], [COM, 2.3], [COM, 1.3]],
    toca: [1.15, 1.75, 2.3].flatMap((a, i) => [['madera', COM, a, .4, { v: 1.7 + i * .12, du: .5 }], ['pedo2', COM, a + .12, .18, { v: 1.9, du: .4 }]]) },
  { id: 'eructo', calla: [[COM, 3.45], [COM, 3.75]], toca: [['tripas', COM, 3.72, .65, { de: 4, du: .9, v: .9 }]] },
  { id: 'tripas', calla: [[TAR, 2.75], [TAR, 4.35], [CAL, 1.9], [CAL, 2.1]],
    toca: [['tripas', TAR, 2.75, .59, { de: .5, du: 1.1 }], ['tripas', TAR, 4.35, .78, { de: 4, du: 1.6, v: .85 }], ['tripas', CAL, 1.8, .52, { de: 2.2, du: 1 }]] },
  { id: 'boton', calla: [[CAL, 3], [CAL, 3.95]], toca: [['crujido', CAL, 3, .72, { v: 1.1, du: .95 }], ['pop', CAL, 3.95, 1.28, { v: .8 }]] },
  { id: 'hincha', calla: [[RUG, .2]],
    toca: [...[.75, 1.55, 2.5, 3.4, 4.2, 4.9, 5.5].map((a, i) => ['crujido', RUG, a, .55 + i * .07, { v: 1.25 - i * .1, du: .9 }]), ['tripas', RUG, .1, .55, { v: .8, de: .5, du: 6.2 }]] },
  { id: 'huida', calla: [[HUI, .45], [HUI, .8]], toca: [['correr', HUI, .75, 1.3, {}], ['correr', HUI, .88, 1, { v: 1.18 }], ['correr', HUI, 1, .9, { v: .87 }]] },
  { id: 'carga', calla: [[PED, 0], [PED, 2.6]],
    toca: [['tripas', PED, 0, .77, { v: .48, de: .6, du: 2.5 }], ['crujido', PED, 1.3, .56, { v: .55 }], ['crujido', PED, 2.1, .7, { v: .45, du: .9 }]] },
  { id: 'pedo', calla: [[PED, 3.35]],
    toca: [['portazo', PED, 3.35, 2, { v: .3, de: 1.2, fi: 1400 }], ['pedo2', PED, 3.35, 1.7, { v: .32 }], ['pedo1', PED, 3.4, 1.7, { v: .28 }], ['pedo2', PED, 4.6, 1.1, { v: .24 }], ['madera', PED, 3.4, 1, { v: .5 }]] },
  { id: 'vortice', calla: [[VOR, .95], [VOR, 2.9], [VOR, 4], [VOR, 7.1], [VOR, 8.3]],
    toca: [['cisterna', VOR, 2.9, .9, { v: .62 }], ['cisterna', VOR, 4.6, .54, { v: .45, fi: 1200, du: 3.9 }], ['pop', VOR, 8.35, .9, { v: .45 }]] },
  { id: 'grillos', calla: [], toca: [['grillos', VOR, 9.3, .22, { de: 1.2, du: 2.6 }]] },
  { id: 'delantal', calla: [[VOR, 11.15]], toca: [['papel', VOR, 10.95, .25, { v: .75, du: .8 }]] },
];
const ids = { campanilla: '494565', pasos: '119914', zapato: '411198', portazo: '217787', papel: '426816', pagina: '257702', madera: '391961', crujido: '590147', tripas: '695997', pop: '245645', correr: '316924', pedo1: '518699', pedo2: '555418', cisterna: '274448', grillos: '467097' };
const propios = { risa: 'risa_rival.wav', trueno: 'thunderclap.ogg', paso: 'paso_ejimas1.ogg' };
/** Las grabaciones que se usan, en base64. */
export function grabaciones() {
  const lista = readdirSync(JUEGO), usa = new Set(EFECTOS.flatMap(e => e.toca.map(t => t[0]))), o = {};
  for (const k of usa) { const u = propios[k] ? new URL(propios[k], AQUI) : new URL(lista.find(f => f.startsWith(ids[k])), JUEGO); o[k] = r(u).toString('base64'); }
  return o;
}
