/**
 * El guion de los tres finales (GDD §2.1): la calle de «Anoche», siete noches después, y su viñeta. Qué
 * se ve en cada instante y qué suena entre dos. Sin Phaser; los tiempos están en `config.ts` y dibujarlo
 * es cosa de `EndingView`.
 */
import { ANOCHE, ENDING, GAME_WIDTH, MAX_GAME_WIDTH, STORY } from '../../config';
import type { Ending } from '../../core/ransom';
import { es } from '../../i18n/es';
import type { AnocheFrame } from './anoche';
import { CARRY, DOOR } from './anocheLayout';
import { PANEL_RECT, type StoryStep } from './storySteps';

/** Dónde deja el saco, y luego dónde aparece la caja. */
export const SACK_X = 440;

/** Lo que cruza la calle va por aquí; `depth`: 0 en el umbral de la puerta, 1 en primer plano. */
interface Walker {
  x: number;
  depth: number;
  moving: boolean;
}

export interface EndingFrame {
  ms: number;
  /** Las ventanas y, en el completo, la comitiva que la trae. */
  street: AnocheFrame;
  /** El cartel, de 0 a 1; como todos los textos. */
  card: number;
  pansin: (Walker & { pose: 'calm' | 'belly' | 'happy' | 'crying'; holding: boolean }) | null;
  /** `fall`: 1 cuando ya está en el suelo. */
  sack: { x: number; fall: number } | null;
  box: { x: number; fall: number } | null;
  dwarfs: {
    x: number;
    moving: boolean;
    /** Hacia dónde mira: 1, a la derecha. */
    facing: 1 | -1;
    pose: 'smug' | 'tired';
    holding: 'sack' | 'box' | null;
  }[];
  /** Qué parte del dinero llevan contada, o `null` si no se cuenta. */
  counted: number | null;
  verdict: number;
  /** Espera enfadada, y se le pasa en cuanto él contesta. */
  amada: { x: number; fall: number; mood: 'angry' | 'happy' } | null;
  shout: number;
  yes: number;
  cramp: number;
  rain: number;
  /** El negro del final. */
  fade: number;
}

const { at } = ENDING;
const POP_MS = 180;
const LIGHT_MS = 120;
const FALL_MS = 260;
const OUT_LEFT = -(MAX_GAME_WIDTH - GAME_WIDTH) / 2;
const DOOR_X = DOOR.x + DOOR.width / 2;
/** Dónde se paran los tres a contar, y lo que recorren para entrar o irse. */
const DWARFS = [345, 245, 150];
const DWARF_RUN = 620;
/** Dónde la sueltan, y dónde caen rendidos. */
const AMADA_X = 345;
const TIRED = [60, 140, 225];
/** Hasta dónde sale Pansin al final. */
const PANSIN_END: Record<Ending, number> = { full: 470, partial: SACK_X + 80, failed: 480 };
const WALK_MS = 1000;

const part = (ms: number, from: number, lasts: number) =>
  Math.min(1, Math.max(0, (ms - from) / lasts));
const smooth = (t: number) => t * t * (3 - 2 * t);
const shown = (ms: number, from: number, to: number) =>
  part(ms, from, POP_MS) * (1 - part(ms, to - POP_MS, POP_MS));

export const endingEndMs = (ending: Ending): number => ENDING[ending].end;

function pansin(ending: Ending, ms: number): EndingFrame['pansin'] {
  const { out } = ENDING[ending];
  const walk = (toX: number, from: number, lasts: number, back = false) => {
    const t = smooth(part(ms, from, lasts));
    const depth = back ? 1 - t : t;
    return { x: DOOR_X + (toX - DOOR_X) * depth, depth, moving: ms < from + lasts };
  };
  if (ms >= out) {
    // Sin ella y sin nada: anda entero y se derrumba al pararse.
    const alone = ending === 'failed' && ms >= out + WALK_MS;
    const pose = ending === 'full' ? 'happy' : alone ? 'crying' : 'calm';
    return { ...walk(PANSIN_END[ending], out, WALK_MS), pose, holding: false };
  }
  if (ms < at.out || ms >= at.toilet - 200) return null;
  const spot = SACK_X + 75;
  if (ms >= at.run) {
    return { ...walk(spot, at.run, at.toilet - 200 - at.run, true), pose: 'belly', holding: false };
  }
  return {
    ...walk(spot, at.out, at.drop - at.out - 200),
    pose: ms >= at.cramp ? 'belly' : 'calm',
    holding: ms < at.drop,
  };
}

function dwarfs(ending: Ending, ms: number): EndingFrame['dwarfs'] {
  const { flee } = ENDING[ending];
  if (ms >= at.dwarfs && ms < flee) {
    const left = 1 - smooth(part(ms, at.dwarfs, at.arrived - at.dwarfs));
    return DWARFS.map((x) => ({
      x: x - DWARF_RUN * left,
      moving: ms < at.arrived,
      facing: 1,
      pose: 'smug',
      holding: null,
    }));
  }
  if (ms >= flee && ms < flee + ENDING.fleeMs) {
    return DWARFS.map((x, i) => ({
      x: x - DWARF_RUN * part(ms, flee, ENDING.fleeMs) ** 1.4,
      moving: true,
      facing: -1,
      pose: 'smug',
      holding: i === 0 ? 'sack' : null,
    }));
  }
  if (ending === 'full' && ms >= ENDING.full.dropped) {
    return TIRED.map((x) => ({ x, moving: false, facing: 1, pose: 'tired', holding: null }));
  }
  if (ending === 'partial') {
    const { back, box } = ENDING.partial;
    const stop = SACK_X - 70;
    const base = { moving: true, pose: 'smug' } as const;
    if (ms >= back && ms < box) {
      const x = stop - DWARF_RUN * (1 - smooth(part(ms, back, box - back)));
      return [{ ...base, x, facing: 1, holding: 'box' }];
    }
    if (ms >= box && ms < box + ENDING.fleeMs) {
      const x = stop - DWARF_RUN * part(ms, box, ENDING.fleeMs) ** 1.4;
      return [{ ...base, x, facing: -1, holding: null }];
    }
  }
  return [];
}

/** Las ventanas de «Anoche»: arriba no hay nadie, y abajo solo cuando él está en el baño. */
function street(ending: Ending, ms: number, cramping: boolean): AnocheFrame {
  const opened = (from: number, to: number) =>
    part(ms, from - LIGHT_MS, LIGHT_MS) * (1 - part(ms, to, LIGHT_MS));
  const { out } = ENDING[ending];
  const { carry, dropped, yes } = ENDING.full;
  const answering = ending === 'full' && ms >= yes;
  const start = OUT_LEFT - CARRY.halfLength - 20;
  return {
    ms,
    card: 0,
    bedroomLight: 0,
    bathroomLight: part(ms, at.toilet, LIGHT_MS) * (1 - part(ms, out - LIGHT_MS, LIGHT_MS)),
    windowShake: cramping ? Math.sin(ms / 22) * 3.5 : 0,
    pansin: {
      pose: answering ? 'drama' : 'toilet',
      rise: answering ? smooth(part(ms, yes, 160)) : 0,
      hunch: cramping ? 1 : 0,
    },
    climbers: [],
    door: Math.max(opened(at.out, at.toilet - 200), part(ms, out - LIGHT_MS, LIGHT_MS)),
    dwarfs: [0, 0, 0],
    stars: null,
    shout: 0,
    yes: 0,
    no: 0,
    words: [],
    carry:
      ending === 'full' && ms >= carry && ms < dropped
        ? {
            x: start + (AMADA_X - start) * smooth(part(ms, carry, dropped - carry - 300)),
            depth: 1,
          }
        : null,
    shoe: null,
  };
}

export function endingFrame(ending: Ending, ms: number): EndingFrame {
  const { flee, out, end } = ENDING[ending];
  const { dropped, shout, yes } = ENDING.full;
  const { box } = ENDING.partial;
  const full = ending === 'full';
  const cramping = ms >= at.toilet + 300 && ms < at.toilet + 1300;
  return {
    ms,
    street: street(ending, ms, cramping),
    card: shown(ms, 200, at.out + 800),
    pansin: pansin(ending, ms),
    sack: ms >= at.drop && ms < flee ? { x: SACK_X, fall: part(ms, at.drop, FALL_MS) } : null,
    box: ending === 'partial' && ms >= box ? { x: SACK_X, fall: part(ms, box, FALL_MS) } : null,
    dwarfs: dwarfs(ending, ms),
    counted: ms >= at.count && ms < flee ? part(ms, at.count, at.verdict - at.count) : null,
    verdict: shown(ms, at.verdict + 100, flee),
    amada:
      full && ms >= dropped
        ? {
            x: AMADA_X,
            fall: part(ms, dropped, FALL_MS),
            mood: ms < yes ? 'angry' : 'happy',
          }
        : null,
    shout: full ? shown(ms, shout, yes) : 0,
    yes: full ? shown(ms, yes, out) : 0,
    cramp: Math.max(shown(ms, at.cramp, at.run + 200), shown(ms, at.toilet + 300, at.arrived)),
    rain: ending === 'failed' ? part(ms, ENDING.failed.rain, 900) : 0,
    fade: part(ms, end - ENDING.fadeMs, ENDING.fadeMs),
  };
}

interface Cue {
  at: number;
  sound: string;
}

/** Mientras cuentan, una moneda cada tanto. */
const COINS: Cue[] = Array.from({ length: 6 }, (_, i) => ({
  at: at.count + (i * (at.verdict - at.count)) / 6,
  sound: 'moneda',
}));

/** Una pisada por vaivén de `EndingView`, que da uno cada 220 ms. */
const STEP_MS = 220;
const steps = (from: number, lasts: number): Cue[] =>
  Array.from({ length: Math.floor(lasts / STEP_MS) }, (_, i) => ({
    at: from + i * STEP_MS,
    sound: 'paso',
  }));

const COMMON: Cue[] = [
  { at: 1, sound: 'intro.noche' },
  ...steps(at.out, at.drop - at.out - 200),
  { at: at.run, sound: 'pasos' },
  { at: at.drop + FALL_MS, sound: 'intro.zapato' },
  { at: at.cramp, sound: 'intro.tripas' },
  { at: at.toilet + 400, sound: 'intro.pedo' },
  { at: at.dwarfs, sound: 'pasos' },
  ...COINS,
];

const OWN: Record<Ending, Cue[]> = {
  full: [
    { at: ENDING.full.carry, sound: 'pasos' },
    { at: ENDING.full.carry + ANOCHE.runSoundMs, sound: 'pasos' },
    { at: ENDING.full.dropped + 60, sound: 'intro.chichon' },
    { at: ENDING.full.shout, sound: 'intro.pansiiin' },
    { at: ENDING.full.yes, sound: 'intro.yavoy' },
    ...steps(ENDING.full.out, WALK_MS),
  ],
  partial: [
    { at: ENDING.partial.back, sound: 'intro.asoman' },
    { at: ENDING.partial.box + FALL_MS, sound: 'intro.zapato' },
    ...steps(ENDING.partial.out, WALK_MS),
  ],
  failed: [
    { at: ENDING.failed.rain, sound: 'final.lluvia' },
    ...steps(ENDING.failed.out, WALK_MS),
    { at: ENDING.failed.out + 1700, sound: 'intro.suspiro' },
  ],
};

/** Lo que suena después de `fromMs` y hasta `toMs`, incluido. */
export function endingSounds(ending: Ending, fromMs: number, toMs: number): string[] {
  const flee: Cue = { at: ENDING[ending].flee, sound: 'pasos' };
  const verdict: Cue = { at: at.verdict + 100, sound: `final.enanos.${ending}` };
  return [...COMMON, verdict, flee, ...OWN[ending]]
    .sort((a, b) => a.at - b.at)
    .filter((cue) => cue.at > fromMs && cue.at <= toMs)
    .map(({ sound }) => sound);
}

export const ENDING_PANELS: Record<Ending, string> = {
  full: 'final_completo',
  partial: 'final_parcial',
  failed: 'final_fallido',
};

/** El final entero, para el reproductor de la historia: la calle y su viñeta, frase a frase. */
export function endingSteps(ending: Ending, pot: number, price: number): StoryStep[] {
  return [
    { kind: 'cutscene', id: `final-${ending}`, ending: { ending, pot, price } },
    ...es.finale[ending].lines.map((text, i): StoryStep => ({
      kind: 'show',
      id: `final-${ending}-${i + 1}`,
      layers: [{ kind: 'panel', texture: ENDING_PANELS[ending], rect: PANEL_RECT }],
      text,
      // Quien venga tocando no se come la primera frase.
      ...(i === 0 && { fadeInMs: STORY.calm.fadeMs, guardMs: STORY.calm.guardMs }),
    })),
  ];
}
