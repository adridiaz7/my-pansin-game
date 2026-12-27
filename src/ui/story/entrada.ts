/**
 * El guion de la entrada a la tienda (PLAN, T1B.39): lo que ve quien entra a por una baguette. Sin
 * Phaser; los tiempos están en `config.ts` y dibujarlo es cosa de `EntradaView`.
 */
import { ENTRADA } from '../../config';
import {
  between,
  type Camera,
  CENTER,
  cueSheet,
  footsteps,
  inside,
  part,
  smooth,
  sway,
  type Walk,
  written,
} from './camera';

export type EntradaWord = 'bell' | 'cramp' | 'fart' | 'plop';

export interface EntradaFrame {
  ms: number;
  place: 'street' | 'shop' | 'bathroom';
  camera: Camera;
  /** Cuánta luz sale por la puerta de la calle. */
  door: number;
  /** La luz que llena la pantalla al cruzar una puerta. */
  flash: number;
  /** Cuánto aprieta Pansin. */
  strain: number;
  words: { id: EntradaWord; amount: number }[];
}

const { at, walks, noises, stepMs } = ENTRADA;
const WORD_MS = 900;

const { street, shop } = ENTRADA.cameras;

/** Se avanza a pasos: cada uno arranca y frena, sin llegar a pararse del todo. */
function walked(ms: number, { from, steps }: Walk): number {
  const done = part(ms, from, steps * stepMs) * steps;
  const t = done % 1;
  return (Math.floor(done) + t * 0.45 + smooth(t) * 0.55) / steps;
}

function path(ms: number): Camera {
  if (ms < at.enter) {
    const near = between(CENTER, street.door, walked(ms, walks.toShop));
    return between(near, street.through, part(ms, at.door, at.enter - at.door) ** 2);
  }
  if (ms < at.bathroom) {
    const { lookMs } = ENTRADA;
    let view = between(CENTER, shop.middle, walked(ms, walks.inside));
    view = between(view, shop.left, smooth(part(ms, at.lookLeft, lookMs)));
    view = between(view, shop.right, smooth(part(ms, at.lookRight, lookMs * 1.4)));
    view = between(view, shop.door, walked(ms, walks.toBathroom));
    return between(view, shop.through, part(ms, at.open, at.bathroom - at.open) ** 2);
  }
  const back = 1 - (1 - part(ms, at.bathroom, ENTRADA.settleMs)) ** 3;
  return between(ENTRADA.cameras.bathroom, CENTER, back);
}

export function entradaFrame(ms: number): EntradaFrame {
  const camera = path(ms);
  const { x, y } = sway(ms, Object.values(walks), stepMs);
  // Se cruza la puerta con todo lleno de luz, y dentro se va aclarando.
  const crossing = (when: number) =>
    ms < when ? part(ms, when - 260, 250) ** 2 : (1 - part(ms, when, 600)) ** 2;
  const straining = noises.filter(({ sound }) => sound === 'fart' || sound === 'cramp');
  return {
    ms,
    place: ms < at.enter ? 'street' : ms < at.bathroom ? 'shop' : 'bathroom',
    camera: inside({ ...camera, x: camera.x + x / camera.zoom, y: camera.y + y / camera.zoom }),
    door: part(ms, at.door, 260),
    flash: Math.max(crossing(at.enter), crossing(at.bathroom)),
    strain: Math.max(
      0,
      ...straining.map(({ at: from }) => part(ms, from, 120) * (1 - part(ms, from + 500, 250))),
    ),
    words: noises.map(({ at: from, sound }) => ({
      id: sound,
      amount: written(ms, from, WORD_MS),
    })),
  };
}

/** Cada ruido escrito, con sus voces: se turnan para que no parezca siempre el mismo. */
const SOUNDS: Record<EntradaWord, readonly string[]> = {
  bell: ['intro.campanilla'],
  cramp: ['intro.tripas', 'tripas'],
  fart: ['intro.pedo', 'intro.shitty', 'pedoSismico'],
  plop: ['intro.plof', 'plop'],
};

const noiseCues = noises.map(({ at: when, sound }, i) => {
  const voices = SOUNDS[sound];
  const before = noises.slice(0, i).filter((noise) => noise.sound === sound).length;
  return { at: when, sound: voices[before % voices.length]! };
});

export const entradaSounds = cueSheet([
  ...Object.values(walks).flatMap((walk) => footsteps(walk, stepMs)),
  ...noiseCues,
  { at: at.door, sound: 'puertaBano' },
  { at: at.open, sound: 'puertaBano' },
]);
