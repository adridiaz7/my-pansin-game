// Lo que se dice en la intro, escrito por el autor (2026-12-31): quién, en qué plano y de qué segundo a cuál se lee.
// quien: rival, pansin, eloise, hamster o nadie. animo: tranquilo, alterado o enfadado. lejos: llega de lejos. sube: más volumen, donde los efectos van bajos.
export const TEXTOS = [
  { id: 'envidia', quien: 'rival', p: 'El motivo', a: 1, z: 4.5, t: 'Míralo... con su gorila y la panadería llena.' },
  // PROVISIONAL: falta que el autor elija esta frase
  { id: 'hijos', quien: 'rival', animo: 'alterado', p: 'La carcajada', a: 4.05, z: 6.4, t: '¡Mis hijos! ¡Mis pequeños y asquerosos hijos!', sube: 2 },
  { id: 'regalo', quien: 'rival', p: 'La visita', a: 2, z: 5.1, t: 'Un obsequio, para celebrar que ha vuelto de una pieza.' },
  { id: 'que', quien: 'pansin', p: 'Demasiado tarde', a: 1.45, z: 2.6, t: 'Qué buenos están...' },
  { id: 'oh', quien: 'pansin', p: 'Demasiado tarde', a: 3.2, z: 4.3, t: 'Oh... oh.' },
  { id: 'madre', quien: 'pansin', p: 'Primer plano', a: 2.1, z: 3.7, t: 'Ay... madre.' },
  { id: 'cenutrio', quien: 'rival', animo: 'alterado', p: 'El vórtice', a: 9.8, z: 11.3, t: '¡...cenutriooo!', lejos: true },
  { id: 'vuelta', quien: 'pansin', animo: 'enfadado', p: '¿Está abierto?', a: .8, z: 3.2, t: '¿Pero dónde cojones estamos?' },
  { id: 'abierto', quien: 'hamster', p: '¿Está abierto?', a: 5.4, z: 7.7, t: '¿Está abierto?' },
];
/** Cartelas de cine mudo antes de empezar: [segundos, texto]. */
export const CARTELAS = [
  [6.4, 'Después de siete días de explotación laboral indiscriminada, Pansin logró reunir el dinero para pagar el rescate de su amada Eloise.'],
  [6, 'Aunque ya sabéis: más vale pájaro en mano que chorizo Portuano. Y de anos aquí entendemos mucho.'],
  [3.2, 'Pasen y vean la continuación de esta historia.'],
];
