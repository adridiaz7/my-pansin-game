import type { Rng } from '../../core/rng';
import type { Difficulty, MicrogameResult } from '../types';

/**
 * Reglas de "¡Esquiva!": un payaso tira tartas a tu cara, que se mueve de lado siguiendo el puntero.
 * La última pasa, da la vuelta y regresa; si la esquivas, se la come él. Sin Phaser. Coordenadas: las
 * de la zona, con (0, 0) arriba a la izquierda.
 */

export const BASE_DURATION_MS = 5500;

/** La cara: velocidad máxima (px/s), para que tocar lejos no te teletransporte, y margen a los bordes. */
export const FACE = { speed: 700, margin: 80 } as const;

/**
 * Por dificultad: tartas (la última es la de vuelta), aviso, vuelo, giro y regreso de la de vuelta,
 * lo que dura la marca fija antes del golpe (el tiempo para apartarse) y distancia entre centros a la
 * que te da. Mientras la marca no se fija, la tarta te sigue.
 */
export const LEVELS = {
  1: { pies: 2, warnMs: 550, flightMs: 900, loopMs: 420, backMs: 650, lockMs: 500, hit: 95 },
  2: { pies: 3, warnMs: 450, flightMs: 770, loopMs: 360, backMs: 580, lockMs: 460, hit: 105 },
  3: { pies: 3, warnMs: 380, flightMs: 660, loopMs: 300, backMs: 520, lockMs: 430, hit: 115 },
} as const;

/** El amago (variante 1) y lo que tarda la tarta esquivada en llegar a la cara del payaso. */
export const FEINT_MS = 300;
export const REVENGE_MS = 220;
const START_MS = 100;

/**
 * Mareo: cada píxel recorrido suma, y se va pasando con el tiempo. Cruzar la zona una vez no llega;
 * ir y venir sin parar, sí, y entonces la cara casi no responde.
 */
export const DIZZY = { drain: 230, limit: 560, ms: 1100, speed: 0.12 } as const;

/** Comportamiento de cada variante; `ctx.variant` es la posición en la lista. */
export const VARIANTS = [
  /** Tartas seguidas y la de vuelta. */
  { feint: false },
  /** Igual, pero antes de una hace como que la tira y no la tira. */
  { feint: true },
] as const;

/** Medidas a tamaño normal; en hora punta se escalan. */
export const SIZES = { height: 388, faceFromBottom: 138 } as const;

/** Paso fijo de la simulación: sale igual a 30 que a 60 fotogramas por segundo. */
const STEP_MS = 5;
const SCORE = { min: 50, max: 100, clear: 100 };

export type Phase = 'wait' | 'feint' | 'warn' | 'flight' | 'loop' | 'back' | 'revenge' | 'done';

export interface DodgeOptions {
  difficulty: Difficulty;
  variant: number;
  durationMs: number;
  rng: Rng;
  width: number;
  height: number;
}

export interface Dodge {
  readonly width: number;
  readonly height: number;
  readonly scale: number;
  /** Altura fija de la cara. */
  readonly faceY: number;
  readonly pies: number;
  /** Tartas ya lanzadas. */
  readonly thrown: number;
  /** Tartas esquivadas del todo (la de vuelta cuenta al fallar su regreso). */
  readonly dodged: number;
  readonly phase: Phase;
  /** De 0 a 1 dentro de la fase. */
  readonly progress: number;
  readonly faceX: number;
  /** Adónde apunta la marca. */
  readonly markX: number;
  /** Adónde va la tarta en vuelo: hasta que se fija, adonde estás. */
  readonly aimX: number;
  /** La marca ya no se mueve: es el momento de apartarse. */
  readonly locked: boolean;
  readonly dizzy: boolean;
  /** Te ha dado. */
  readonly splatted: boolean;
  /** Con qué mano tira: -1 izquierda, 1 derecha. */
  readonly hand: -1 | 1;
  readonly activePointer: number | undefined;
  readonly elapsedMs: number;
  readonly result: MicrogameResult | undefined;
  update(dtMs: number): void;
  /** El puntero está en `x`: un ratón sin pulsar o el dedo que manda. */
  point(pointerId: number, x: number): void;
  press(pointerId: number, x: number): void;
  release(pointerId: number): void;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

interface Step {
  phase: Phase;
  ms: number;
}

export function createDodge(options: DodgeOptions): Dodge {
  const { difficulty, variant, durationMs, rng, width, height } = options;
  const level = LEVELS[difficulty];
  const scale = Math.min(1, height / SIZES.height);
  const [left, right] = [FACE.margin, width - FACE.margin];
  const hand: -1 | 1 = rng.next() < 0.5 ? -1 : 1;
  const feintBefore = VARIANTS[variant]!.feint ? Math.floor(rng.next() * level.pies) : -1;

  const script: Step[] = [{ phase: 'wait', ms: START_MS }];
  for (let i = 0; i < level.pies; i++) {
    if (i === feintBefore) script.push({ phase: 'feint', ms: FEINT_MS });
    script.push({ phase: 'warn', ms: level.warnMs }, { phase: 'flight', ms: level.flightMs });
  }
  script.push(
    { phase: 'loop', ms: level.loopMs },
    { phase: 'back', ms: level.backMs },
    { phase: 'revenge', ms: REVENGE_MS },
  );
  // Con menos tiempo (o `speed` alto), todo se encoge en la misma proporción, menos el rato con la
  // marca fija: lo que se tarda en reaccionar no cambia.
  const total = script.reduce((sum, { ms }) => sum + ms, 0);
  const squeeze = Math.min(1, (durationMs - 2 * STEP_MS) / total);
  for (const step of script) step.ms *= squeeze;

  let index = 0;
  let phaseMs = 0;
  let elapsedMs = 0;
  let pendingMs = 0;
  let faceX = width / 2;
  let target = faceX;
  let finger: number | undefined;
  let meter = 0;
  let dizzyMs = 0;
  let thrown = 0;
  let dodged = 0;
  let aimX = faceX;
  let markX = faceX;
  let clearance = Infinity;
  let splatted = false;
  let done = false;
  let result: MicrogameResult | undefined;

  const phase = (): Phase => (done ? 'done' : script[index]!.phase);

  function move(dtMs: number): void {
    const speed = FACE.speed * (dizzyMs > 0 ? DIZZY.speed : 1);
    const reach = (speed * dtMs) / 1000;
    const delta = clamp(target - faceX, -reach, reach);
    faceX += delta;
    if (dizzyMs > 0) {
      dizzyMs = Math.max(0, dizzyMs - dtMs);
      return;
    }
    meter = Math.max(0, meter + Math.abs(delta) - (DIZZY.drain * dtMs) / 1000);
    if (meter > DIZZY.limit) {
      meter = 0;
      dizzyMs = DIZZY.ms;
    }
  }

  function hitBy(x: number): boolean {
    const off = Math.abs(faceX - x);
    if (off < level.hit) return true;
    dodged++;
    clearance = Math.min(clearance, off - level.hit);
    return false;
  }

  function splat(): void {
    splatted = true;
    done = true;
    result = { success: false, score: 0, timeLeftMs: Math.max(0, durationMs - elapsedMs) };
  }

  function win(): void {
    done = true;
    const spare = Math.min(1, clearance / SCORE.clear);
    result = {
      success: true,
      score: Math.round(SCORE.min + (SCORE.max - SCORE.min) * spare),
      timeLeftMs: Math.max(0, durationMs - elapsedMs),
    };
  }

  /** La marca se fija al final del vuelo (o del regreso de la última). */
  const locked = () => {
    const { phase: name, ms } = script[index]!;
    if (name !== 'flight' && name !== 'back') return false;
    return ms - phaseMs <= level.lockMs + 1e-6;
  };

  /** Lo que pasa al acabar cada fase. */
  function leave(finished: Phase): void {
    if (finished === 'warn') {
      thrown++;
      aimX = markX;
    } else if (finished === 'flight') {
      if (hitBy(aimX)) return splat();
      // La última aún no está esquivada: le queda volver.
      if (script[index + 1]?.phase === 'loop') dodged--;
    } else if (finished === 'back') {
      if (hitBy(aimX)) return splat();
    } else if (finished === 'revenge') {
      return win();
    }
    // Lo que sobra del paso cuenta para la fase siguiente: si no, el guion se alarga.
    phaseMs -= script[index]!.ms;
    index++;
  }

  function step(): void {
    elapsedMs += STEP_MS;
    phaseMs += STEP_MS;
    move(STEP_MS);
    const current = script[index]!;
    const name = current.phase;
    if (name === 'warn' || name === 'feint' || name === 'loop') markX = faceX;
    else if ((name === 'flight' || name === 'back') && !locked()) aimX = markX = faceX;
    if (phaseMs >= current.ms - 1e-6) leave(name);
  }

  return {
    width,
    height,
    scale,
    faceY: height - SIZES.faceFromBottom * scale,
    pies: level.pies,
    hand,
    get thrown() {
      return thrown;
    },
    get dodged() {
      return dodged;
    },
    get phase() {
      return phase();
    },
    get progress() {
      return done ? 1 : Math.min(1, (phaseMs + pendingMs) / script[index]!.ms);
    },
    get faceX() {
      return faceX;
    },
    get markX() {
      return markX;
    },
    get aimX() {
      return aimX;
    },
    get locked() {
      return !done && locked();
    },
    get dizzy() {
      return dizzyMs > 0;
    },
    get splatted() {
      return splatted;
    },
    get activePointer() {
      return finger;
    },
    get elapsedMs() {
      return elapsedMs;
    },
    get result() {
      return result;
    },
    update(dtMs) {
      if (result) return;
      pendingMs += dtMs;
      while (!result && pendingMs >= STEP_MS - 1e-6) {
        pendingMs -= STEP_MS;
        step();
        if (!result && elapsedMs >= durationMs) splat();
      }
    },
    point(pointerId, x) {
      if (result || (finger !== undefined && finger !== pointerId)) return;
      target = clamp(x, left, right);
    },
    press(pointerId, x) {
      if (result || finger !== undefined) return;
      finger = pointerId;
      target = clamp(x, left, right);
    },
    release(pointerId) {
      if (finger === pointerId) finger = undefined;
    },
  };
}

/** Lo que se aparta el piloto: de sobra para la tarta más ancha. */
const DODGE = 230;

/**
 * Juega solo: en cuanto una tarta se fija, se va al lado con más sitio. Lo usan el bot y los tests.
 * Devuelve adónde llevar el puntero en este fotograma, o nada si no hay que moverse: quien lo llama
 * lo mueve, así el bot pasa por la misma entrada que el jugador.
 */
export function createPilot(dodge: Dodge, { reactionFrames = 0 } = {}): () => number | undefined {
  let handled = '';
  let seen = 0;
  return () => {
    if (!dodge.locked) {
      seen = 0;
      return undefined;
    }
    const key = `${dodge.thrown}/${dodge.phase}`;
    if (seen++ < reactionFrames || key === handled) return undefined;
    handled = key;
    const { aimX, faceX, width } = dodge;
    // Se aleja por el lado en el que ya está; si ahí no cabe, por el otro.
    let side = faceX === aimX ? (aimX > width / 2 ? -1 : 1) : Math.sign(faceX - aimX);
    const room = side < 0 ? aimX - FACE.margin : width - FACE.margin - aimX;
    if (room < DODGE) side = -side;
    return aimX + side * DODGE;
  };
}
