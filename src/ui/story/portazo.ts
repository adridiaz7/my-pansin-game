/**
 * El guion del portazo (PLAN, T1B.39): Pansin te cierra la puerta en las narices, se le oye apurado
 * detrás, sale corriendo y retrocedes con él hasta el mostrador. Sin Phaser; dibujarlo es cosa de
 * `PortazoView`.
 */
import { PORTAZO } from '../../config';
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
  written,
} from './camera';

export type PortazoWord = (typeof PORTAZO.noises)[number]['word'];

export interface PortazoFrame {
  /** Hasta el golpe aún se ve el baño, con la puerta viniéndose encima. */
  place: 'bathroom' | 'shop';
  camera: Camera;
  /** De 0, abierta del todo, a 1, cerrada. */
  door: number;
  /** El polvo del golpe, de 0 a 1; `null` si no hay. */
  dust: number | null;
  /** Pansin fuera del baño: cuánto lleva de camino, de 0 a 1, y cuánto levanta los pies. */
  pansin: {
    way: number;
    hop: number;
    tilt: number;
    arrived: boolean;
    /** Se aleja: se le ve por detrás. */
    away?: boolean;
  } | null;
  /** La carta, de su mano al mostrador, de 0 a 1. */
  letter: number;
  /** `at`: dónde se lee, si no es en su sitio junto a la puerta. */
  words: { id: PortazoWord; amount: number; at?: { x: number; y: number } }[];
}

const { at, back, stepMs, noises } = PORTAZO;
const OPEN_MS = 160;
/** Al final la puerta rebota y se queda entreabierta, como en el dibujo de la tienda. */
const SWING_BACK = { beforeMs: 550, ms: 500, to: 0.86 };
/** Las zancadas con las que sale. */
const RUN_STEP_MS = 190;

/** La sacudida del portazo y de los golpes de dentro. */
function shake(ms: number): { x: number; y: number } {
  const force = Math.max(
    0,
    ...noises.map(({ at: from, jolt }) =>
      ms < from ? 0 : jolt * (1 - part(ms, from, PORTAZO.shakeMs)) ** 2,
    ),
  );
  return { x: Math.sin(ms / 17) * 9 * force, y: Math.cos(ms / 23) * 6 * force };
}

export function portazoFrame(ms: number): PortazoFrame {
  const inShop = ms >= at.slam;
  const leaving = smooth(part(ms, back.from, back.steps * stepMs));
  const view = between(PORTAZO.camera, CENTER, inShop ? leaving : 1);
  const [step, jolt] = [sway(ms, [back], stepMs), shake(ms)];
  const way = part(ms, at.out, at.arrive - at.out);
  const arrived = ms >= at.arrive;
  const stride = (ms - at.out) / RUN_STEP_MS;
  return {
    place: inShop ? 'shop' : 'bathroom',
    camera: inside({
      x: view.x + (step.x + jolt.x) / view.zoom,
      y: view.y + (step.y + jolt.y) / view.zoom,
      zoom: view.zoom,
    }),
    // Se cierra cada vez más deprisa; al salir él, se abre de un empujón.
    door: !inShop
      ? part(ms, 0, at.slam) ** 2
      : 1 -
        smooth(part(ms, at.open, OPEN_MS)) +
        SWING_BACK.to * smooth(part(ms, at.arrive - SWING_BACK.beforeMs, SWING_BACK.ms)),
    dust: inShop && ms < at.slam + PORTAZO.dustMs ? part(ms, at.slam, PORTAZO.dustMs) : null,
    pansin:
      ms < at.open
        ? null
        : {
            way: smooth(way),
            hop: arrived || way === 0 ? 0 : Math.abs(Math.sin(stride * Math.PI)),
            tilt: arrived || way === 0 ? 0 : Math.sin(stride * Math.PI),
            arrived,
          },
    letter: part(ms, at.arrive, 300),
    words: noises.map(({ at: from, word }) => ({
      id: word,
      amount: written(ms, from, PORTAZO.wordMs),
    })),
  };
}

export const portazoSounds = cueSheet([
  ...noises,
  ...footsteps(back, stepMs),
  { at: at.open, sound: 'puertaBano' },
  { at: at.out, sound: 'pasos' },
]);
