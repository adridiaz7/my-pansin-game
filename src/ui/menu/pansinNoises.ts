/** Los ruidos que suelta Pansin en el menú, de vez en cuando. Sin Phaser, con su propio RNG. */
import { MENU } from '../../config';
import { pick, randomInt, type Rng } from '../../core/rng';
import type { AnocheWord } from '../story/anoche';

export interface NoiseFrame {
  /** Cuánto se encoge, de 0 a 1. */
  hunch: number;
  /** Vaivén de su ventana, en píxeles. */
  shake: number;
  words: { id: AnocheWord; amount: number }[];
}

export interface PansinNoises {
  /** Pasa tiempo de juego; devuelve el sonido que toca, si toca alguno. */
  advance(dtMs: number): string | null;
  frame(): NoiseFrame;
}

const NOISES = [
  { sound: 'intro.tripas', word: 'cramp' },
  { sound: 'intro.pedo', word: 'fart' },
] as const;
const RAMP_MS = 200;

export function createPansinNoises(rng: Rng): PansinNoises {
  const { firstMs, gapMs, lastsMs } = MENU.noise;
  const wait = ([min, max]: readonly [number, number]) => randomInt(rng, min, max);
  let leftMs = wait(firstMs);
  let noise: (typeof NOISES)[number] | null = null;
  let sinceMs = 0;

  return {
    advance(dtMs) {
      sinceMs += dtMs;
      leftMs -= dtMs;
      if (leftMs > 0) return null;
      // Se suma, para que los huecos no dependan de los fotogramas.
      leftMs += wait(gapMs);
      noise = pick(rng, NOISES);
      sinceMs = 0;
      return noise.sound;
    },
    frame() {
      if (!noise || sinceMs >= lastsMs) return { hunch: 0, shake: 0, words: [] };
      const amount = Math.min(1, sinceMs / RAMP_MS, (lastsMs - sinceMs) / RAMP_MS);
      return {
        hunch: amount,
        shake: Math.sin(sinceMs / 22) * 3.5 * amount,
        words: amount > 0 ? [{ id: noise.word, amount }] : [],
      };
    },
  };
}
