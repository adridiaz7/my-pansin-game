/** QUÉ EFECTO suena en cada momento del juego. Con qué variante, en `seleccion.ts`. */
import { AUDIO } from '../config';
import type { DayEvents } from '../core/day';
import type { DayEventKind } from '../core/dayEvents';
import type { EventBus } from '../core/events';
import type { ShopEvents } from '../core/shop';
import { es } from '../i18n/es';
import type { GameAudio } from './gameAudio';

export const MOMENTS = {
  button: 'tocarBoton',
  takeOrder: 'tocarBoton',
  chooseCustomer: 'apartar',
  refuse: 'error',
  throwPaper: 'aire',
  success: 'acierto',
  failure: 'fallo',
  customerArrives: 'campanilla',
  customerHappy: 'clienteContento',
  customerAngry: 'clienteEnfadado',
  coins: 'moneda',
  /** No tiene efecto propio en el catálogo: comparte la fanfarria del día superado. */
  goalReached: 'finDiaSuperado',
  streak: 'racha',
  doorsClose: 'portazo',
  dayPassed: 'finDiaSuperado',
  dayFailed: 'finDiaNoSuperado',
  pansinComesOut: 'puertaBano',
  bossArrives: 'campanilla',
  rush: 'campanilla',
  blackout: 'apagon',
  quake: 'pedoSismico',
  paper: 'banoPansin',
} as const;

/** Los enanos no suenan al anunciarse: ya lo hace la campanilla al llegar. */
const EVENT_SOUNDS: Partial<Record<DayEventKind, string>> = {
  rush: MOMENTS.rush,
  blackout: MOMENTS.blackout,
  quake: MOMENTS.quake,
  paper: MOMENTS.paper,
};

/** Las onomatopeyas escritas de la historia. */
const STORY_SOUNDS: Record<keyof typeof es.story.sounds, string> = {
  steps: 'intro.pasos',
  bell: 'intro.campanilla',
  cramp: 'intro.tripas',
  fart: 'intro.pedo',
  waterfall: 'intro.plof',
  plop: 'intro.plof',
  slam: 'intro.portazo',
  flush: 'intro.cisterna',
  crash: 'intro.chichon',
};

/** Lo que suena al empezar un paso de la historia, sin estar escrito. */
export const STORY_STEP_SOUNDS: Readonly<Record<string, string>> = {
  'bano-mira': 'intro.carta',
  'vineta-1': 'intro.pagina',
  'vineta-2': 'intro.pagina',
  'vineta-3': 'intro.pagina',
  'fin-libro': 'intro.pagina',
  'final-full-1': 'intro.pagina',
  'final-partial-1': 'intro.pagina',
  'final-failed-1': 'intro.pagina',
  'final-full-3': 'intro.tripas',
  oferta: 'intro.libro',
  huida: 'pasos',
};

export function storySound(text: string): string | undefined {
  const entry = Object.entries(es.story.sounds).find(([, written]) => written === text);
  return entry && STORY_SOUNDS[entry[0] as keyof typeof STORY_SOUNDS];
}

/**
 * Pone sonido a lo que avisa la tienda. Vale para un día y para el pedido guiado, que solo tiene
 * los avisos de la tienda. El bus muere con el día, así que no hay que desuscribirse.
 */
export function connectShopSounds(
  bus: EventBus<ShopEvents & DayEvents>,
  audio: Pick<GameAudio, 'play'>,
): void {
  const { customer, coins, goal, streak } = AUDIO.delayMs;
  bus.on('customerArrived', () => audio.play(MOMENTS.customerArrives));
  bus.on('customerServed', () => audio.play(MOMENTS.customerHappy, customer));
  bus.on('customerLost', () => audio.play(MOMENTS.customerAngry, customer));
  bus.on('moneyEarned', () => audio.play(MOMENTS.coins, coins));
  bus.on('goalReached', () => audio.play(MOMENTS.goalReached, goal));
  bus.on('streakChanged', ({ from, to }) => {
    if (to > from) audio.play(MOMENTS.streak, streak);
  });
  bus.on('doorsClosed', () => audio.play(MOMENTS.doorsClose));
  bus.on('eventStarted', ({ kind }) => {
    const sound = EVENT_SOUNDS[kind];
    if (sound) audio.play(sound);
  });
  bus.on('paperEnded', ({ delivered }) =>
    audio.play(delivered ? MOMENTS.success : MOMENTS.failure),
  );
  bus.on('dwarfsLeft', ({ clue, stolen }) => {
    if (clue) audio.play(MOMENTS.success);
    else if (stolen > 0) audio.play(MOMENTS.failure);
  });
}
