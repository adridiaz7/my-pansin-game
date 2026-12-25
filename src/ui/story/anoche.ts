/**
 * El guion de «Anoche» (GDD §2.2): qué se ve en cada instante y qué suena entre dos. Sin Phaser; los
 * tiempos están en `config.ts` y dibujarlo es cosa de `AnocheView`.
 */
import { ANOCHE, GAME_WIDTH, MAX_GAME_WIDTH } from '../../config';
import { CARRY, SHOE, TITLE } from './anocheLayout';

export type AnocheWord = 'crickets' | 'cramp' | 'fart' | 'steps' | 'flush';

export interface AnocheFrame {
  ms: number;
  /** El cartel «Anoche», de 0 a 1; como todos los textos. */
  card: number;
  bedroomLight: number;
  /** Vaivén de la ventana del baño, en píxeles. */
  windowShake: number;
  pansin: {
    pose: 'toilet' | 'drama' | 'belly';
    /** 0: sentado. 1: de pie. */
    rise: number;
    /** Cuánto se encoge por el retortijón. */
    hunch: number;
  };
  /** Cuánto ha asomado cada cabezón; se pasa de 1 al salir. */
  dwarfs: [number, number, number];
  /** Lo que hace que salieron las estrellitas, o `null`. */
  stars: number | null;
  shout: number;
  yes: number;
  no: number;
  words: { id: AnocheWord; amount: number }[];
  /** `x`: el centro de la comitiva. */
  carry: { x: number } | null;
  /** `fall`: de 0 (se le sale del pie) a 1 (en el suelo). */
  shoe: { x: number; y: number; fall: number } | null;
  title: { y: number; fall: number; bounce: number; squash: number } | null;
  /** Lo que hace que el título dio en la fachada, mientras hay polvo. */
  dustMs: number | null;
  shake: { x: number; y: number };
  dawn: number;
  /** A negro, de 0 a 1. */
  fade: number;
}

const { at } = ANOCHE;
/** Lo que tarda en salir o quitarse un texto, y en apagarse la luz. */
const POP_MS = 180;
const LIGHT_MS = 120;
const STAND_MS = 160;
const SIT_MS = 900;
const CRAMP_UNTIL = 5800;
/** Los ratos en que se encoge y tiembla su ventana: el retortijón, el rugido y el pedo final. */
const SPASMS: readonly (readonly [number, number])[] = [
  [at.cramp, CRAMP_UNTIL],
  [at.growl, at.sit + 200],
  [at.relief, at.relief + 600],
];
const DAWN_MS = at.fade - at.dawn;
const FADE_MS = 700;

/** Parte de un tramo que ha pasado, de 0 a 1. */
const part = (ms: number, from: number, lasts: number) =>
  Math.min(1, Math.max(0, (ms - from) / lasts));
const smooth = (t: number) => t * t * (3 - 2 * t);
/** Se pasa un poco y vuelve. */
const overshoot = (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
const shown = (ms: number, from: number, to: number) =>
  part(ms, from, POP_MS) * (1 - part(ms, to - POP_MS, POP_MS));

const WORDS: [AnocheWord, number, number][] = [
  ['crickets', 500, at.cramp],
  ['cramp', at.cramp, 5400],
  ['fart', at.fart, 6000],
  ['cramp', at.growl, at.no],
  ['fart', at.relief, at.carry],
  ['steps', at.carry + 200, at.gone],
  ['flush', at.flush, at.title + 500],
];

function pansin(ms: number): AnocheFrame['pansin'] {
  const hunch = Math.max(
    ...SPASMS.map(([from, to]) => part(ms, from, 300) * (1 - part(ms, to - 300, 300))),
  );
  if (ms < at.standUp) return { pose: 'toilet', rise: 0, hunch };
  if (ms < at.sit) {
    const rise = ms < at.doubt ? overshoot(part(ms, at.standUp, STAND_MS)) : 1;
    return { pose: ms < at.doubt ? 'drama' : 'belly', rise, hunch };
  }
  const rise = 1 - smooth(part(ms, at.sit, SIT_MS));
  return { pose: rise > 0 ? 'belly' : 'toilet', rise, hunch };
}

/** De fuera por la derecha a fuera por la izquierda, frenando mientras pasan por delante de casa. */
function carryX(ms: number): number {
  const side = (MAX_GAME_WIDTH - GAME_WIDTH) / 2 + CARRY.halfLength;
  const path = [
    [at.carry, GAME_WIDTH + side],
    [at.slow, 580],
    [at.leave, 300],
    [at.gone, -side],
  ] as const;
  const next = path.findIndex(([time]) => ms < time);
  const [fromMs, fromX] = path[next - 1]!;
  const [toMs, toX] = path[next]!;
  return fromX + (toX - fromX) * part(ms, fromMs, toMs - fromMs);
}

function title(ms: number): Pick<AnocheFrame, 'title' | 'dustMs' | 'shake'> {
  const { titleFallMs, titleBounceMs, titleBouncePx, shakeMs, shakePx, dustMs } = ANOCHE;
  const since = ms - at.title - titleFallMs;
  // Cae como un peso: cada vez más deprisa.
  const fall = part(ms, at.title, titleFallMs) ** 2;
  const bouncing = since >= 0 && since < titleBounceMs;
  const bounce = bouncing ? Math.sin((since / titleBounceMs) * Math.PI) * titleBouncePx : 0;
  const squash = since >= 0 ? 1 - part(since, 0, 140) : 0;
  const left = since >= 0 && since < shakeMs ? (1 - since / shakeMs) * shakePx : 0;
  return {
    title:
      ms < at.title
        ? null
        : { y: TITLE.fromY + (TITLE.y - TITLE.fromY) * fall, fall, bounce, squash },
    dustMs: since >= 0 && since < dustMs ? since : null,
    shake:
      left > 0
        ? { x: Math.sin(since / 13 + 2) * left * 0.6, y: Math.sin(since / 17 + 1) * left }
        : { x: 0, y: 0 },
  };
}

export function anocheFrame(ms: number): AnocheFrame {
  const cramping = SPASMS.some(([from, to]) => ms >= from && ms < to);
  const fall = part(ms, at.shoe, ANOCHE.shoeFallMs);
  // Se han ido abajo a cargar con ella: la ventana queda vacía.
  const upstairs = ms < at.standUp;
  const dwarf = (from: number) => (upstairs && ms > from ? overshoot(part(ms, from, 260)) : 0);
  const [first, second, third] = at.dwarfs;
  return {
    ms,
    card: 1 - part(ms, at.cramp - 400, 400),
    bedroomLight: 1 - part(ms, at.lightsOut, LIGHT_MS),
    windowShake: cramping ? Math.sin(ms / 22) * 3.5 : 0,
    pansin: pansin(ms),
    dwarfs: [dwarf(first!), dwarf(second!), dwarf(third!)],
    stars: ms >= at.lightsOut + 150 && ms < at.standUp ? ms - at.lightsOut - 150 : null,
    shout: shown(ms, at.shout, at.standUp + POP_MS),
    yes: shown(ms, at.standUp, at.doubt),
    no: shown(ms, at.no, at.carry),
    words: WORDS.map(([id, from, to]) => ({ id, amount: shown(ms, from, to) })).filter(
      ({ amount }) => amount > 0,
    ),
    carry: ms >= at.carry && ms < at.gone ? { x: carryX(ms) } : null,
    shoe:
      ms < at.shoe
        ? null
        : {
            x: SHOE.x,
            // Cae y da un bote.
            y:
              SHOE.fromY +
              (SHOE.y - SHOE.fromY) * fall ** 2 -
              Math.sin(part(ms, at.shoe + ANOCHE.shoeFallMs, 260) * Math.PI) * 14,
            fall,
          },
    ...title(ms),
    dawn: part(ms, at.dawn, DAWN_MS),
    fade: part(ms, at.fade, FADE_MS),
  };
}

/** Los ruidos de la escena, en orden. Grillos no hay: van solo escritos. */
const CUES: readonly { at: number; sound: string }[] = [
  { at: at.cramp, sound: 'tripas' },
  { at: at.fart, sound: 'pedoSismico' },
  ...at.dwarfs.map((ms) => ({ at: ms, sound: 'pasos' })),
  { at: at.lightsOut, sound: 'apagon' },
  // Las estrellitas: no pueden con ella.
  { at: at.lightsOut + 350, sound: 'derrumbe' },
  { at: at.standUp, sound: 'saltar' },
  { at: at.growl, sound: 'tripas' },
  { at: at.no, sound: 'suspiro' },
  { at: at.relief, sound: 'pedoSismico' },
  ...Array.from({ length: Math.ceil((at.gone - at.carry) / ANOCHE.stepMs) }, (_, i) => ({
    at: at.carry + i * ANOCHE.stepMs,
    sound: 'pasos',
  })),
  { at: at.shoe + ANOCHE.shoeFallMs, sound: 'plop' },
  // La cisterna: la cascada de la intro.
  { at: at.flush, sound: 'banoPansin' },
  { at: at.title + ANOCHE.titleFallMs, sound: 'portazo' },
].sort((a, b) => a.at - b.at);

/** Lo que suena después de `fromMs` y hasta `toMs`, incluido. */
export function anocheSounds(fromMs: number, toMs: number): string[] {
  return CUES.filter(({ at: time }) => time > fromMs && time <= toMs).map(({ sound }) => sound);
}
