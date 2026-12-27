/**
 * El guion de «Anoche» (GDD §2.2): qué se ve en cada instante y qué suena entre dos. Sin Phaser; los
 * tiempos están en `config.ts` y dibujarlo es cosa de `AnocheView`.
 */
import { ANOCHE, GAME_WIDTH, MAX_GAME_WIDTH } from '../../config';
import { BEDROOM, CARRY, DOOR, HEADS, SHOE } from './anocheLayout';

export type AnocheWord = 'crickets' | 'cramp' | 'fart' | 'steps' | 'flush';

/** Un enano entrando: corre por la calle, trepa y se deja caer dentro. `y`: por dónde pisa. */
export interface Climber {
  x: number;
  y: number;
  stage: 'run' | 'climb' | 'in';
}

export interface AnocheFrame {
  ms: number;
  /** El cartel «Anoche», de 0 a 1; como todos los textos. */
  card: number;
  bedroomLight: number;
  /** Sin él, encendida: en «Anoche» no se apaga. */
  bathroomLight?: number;
  /** Vaivén de la ventana del baño, en píxeles. */
  windowShake: number;
  pansin: {
    pose: 'toilet' | 'drama' | 'belly';
    /** 0: sentado. 1: de pie. */
    rise: number;
    /** Cuánto se encoge por el retortijón. */
    hunch: number;
  };
  /** Cada enano mientras entra, o `null`. */
  climbers: (Climber | null)[];
  /** Cuánta luz sale por la puerta. */
  door: number;
  /** Cuánto ha asomado cada cabezón; se pasa de 1 al salir. */
  dwarfs: [number, number, number];
  /** Lo que hace que salieron las estrellitas, o `null`. */
  stars: number | null;
  shout: number;
  yes: number;
  no: number;
  words: { id: AnocheWord; amount: number }[];
  /** `x`: el centro de la comitiva. `depth`: 0 en el umbral, 1 ya en la calle. */
  carry: { x: number; depth: number } | null;
  /** `fall`: de 0 (se le sale del pie) a 1 (en el suelo). */
  shoe: { x: number; y: number; fall: number } | null;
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

const OUT_LEFT = -(MAX_GAME_WIDTH - GAME_WIDTH) / 2;
/** Los agarres de la subida: a tirones, no como un ascensor. */
const HOLDS = 5;

function climber(ms: number, i: number): Climber | null {
  const { runMs, upMs, inMs } = ANOCHE.climb;
  const inside = at.dwarfs[i]! - inMs;
  const up = inside - upMs;
  const start = up - runMs;
  if (ms < start || ms >= at.dwarfs[i]!) return null;
  const x = BEDROOM.x + HEADS[i]!.x;
  const sill = BEDROOM.y + BEDROOM.height;
  if (ms < up) {
    const from = OUT_LEFT - 60;
    return { x: from + (x - from) * part(ms, start, runMs), y: CARRY.groundY, stage: 'run' };
  }
  if (ms < inside) {
    const holds = part(ms, up, upMs) * HOLDS;
    const height = (Math.floor(holds) + smooth(holds % 1)) / HOLDS;
    return { x, y: CARRY.groundY + (sill - CARRY.groundY) * height, stage: 'climb' };
  }
  return { x, y: sill + CARRY.climberHeight * part(ms, inside, inMs) ** 2, stage: 'in' };
}

/** De la puerta a fuera por la izquierda, sin prisa al principio: pesa. */
function carryX(ms: number): number {
  const path = [
    [at.carry, DOOR.x + DOOR.width / 2],
    [at.slow, 440],
    [at.leave, 300],
    [at.gone, OUT_LEFT - CARRY.halfLength],
  ] as const;
  const next = path.findIndex(([time]) => ms < time);
  const [fromMs, fromX] = path[next - 1]!;
  const [toMs, toX] = path[next]!;
  return fromX + (toX - fromX) * part(ms, fromMs, toMs - fromMs);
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
    climbers: HEADS.map((_, i) => climber(ms, i)),
    door: part(ms, at.carry - LIGHT_MS, LIGHT_MS) * (1 - part(ms, at.slow + 200, LIGHT_MS)),
    dwarfs: [dwarf(first!), dwarf(second!), dwarf(third!)],
    stars: ms >= at.lightsOut + 150 && ms < at.standUp ? ms - at.lightsOut - 150 : null,
    shout: shown(ms, at.shout, at.standUp + POP_MS),
    yes: shown(ms, at.standUp, at.doubt),
    no: shown(ms, at.no, at.carry),
    words: WORDS.map(([id, from, to]) => ({ id, amount: shown(ms, from, to) })).filter(
      ({ amount }) => amount > 0,
    ),
    carry:
      ms >= at.carry && ms < at.gone
        ? { x: carryX(ms), depth: smooth(part(ms, at.carry, at.slow - at.carry)) }
        : null,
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
  };
}

/** Los ruidos de la escena, en orden. */
const CUES: readonly { at: number; sound: string }[] = [
  // Los grillos, toda la escena.
  { at: 1, sound: 'intro.noche' },
  { at: at.cramp, sound: 'intro.tripas' },
  { at: at.fart, sound: 'intro.pedo' },
  ...at.dwarfs.flatMap((ms) => [
    { at: ms - ANOCHE.climb.inMs - ANOCHE.climb.upMs - ANOCHE.climb.runMs, sound: 'pasos' },
    { at: ms, sound: 'intro.asoman' },
  ]),
  { at: at.lightsOut, sound: 'intro.luz' },
  // La refriega, sin parar hasta que él se levanta: no pueden con ella.
  { at: at.lightsOut + 150, sound: 'intro.pelea' },
  { at: at.shout, sound: 'intro.pansiiin' },
  { at: at.standUp, sound: 'intro.yavoy' },
  { at: at.growl, sound: 'intro.tripas' },
  { at: at.sit, sound: 'intro.suspiro' },
  { at: at.no, sound: 'intro.novoy' },
  { at: at.relief, sound: 'intro.pedo' },
  { at: at.carry, sound: 'intro.portazo' },
  { at: at.carry, sound: 'pasos' },
  // El camino es más largo que una carrera: otra.
  { at: at.carry + ANOCHE.runSoundMs, sound: 'pasos' },
  { at: at.shoe + ANOCHE.shoeFallMs, sound: 'intro.zapato' },
].sort((a, b) => a.at - b.at);

/** Lo que suena después de `fromMs` y hasta `toMs`, incluido. */
export function anocheSounds(fromMs: number, toMs: number): string[] {
  return CUES.filter(({ at: time }) => time > fromMs && time <= toMs).map(({ sound }) => sound);
}
