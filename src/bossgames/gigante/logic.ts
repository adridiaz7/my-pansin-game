/**
 * «Partida de rol», el juego del gigante verde (GDD §6.3): se lanza un dado de 20 y el número decide la
 * prueba. No sabe de píxeles ni de Phaser: la vista dice qué gesto se ha hecho, no dónde.
 */
import type { BossEvents, BossFight, BossResult } from '../../core/boss';
import type { EventBus } from '../../core/events';
import { pick, randomInt, type Rng } from '../../core/rng';

export type ProofKind = 'attack' | 'open' | 'spell' | 'crit' | 'fumble';

/** Todos los números del juego. Los tiempos se dividen entre la velocidad del día. */
export const ROLE = {
  durationMs: 45_000,
  /** Trozos (seis cuadernillos y el dado), cuántos se ganan en la fase 1 y monedas por todo. */
  total: 7,
  learnPieces: 3,
  reward: 80,
  /** Lo que rueda el dado y lo que se ve el número antes de que se pueda jugar. */
  rollMs: 600,
  showMs: 400,
  /** La fiesta del 20: el trozo llega solo. */
  critMs: 900,
  /** Lo que se ve cómo ha quedado antes de volver a lanzar: poco si ha ido bien. */
  goodRestMs: 350,
  restMs: 400,
  /** Tiempo para cada prueba. La pifia es igual en las dos fases. */
  learn: { attack: 3_600, open: 3_500, spell: 4_000, fumble: 3_000 },
  twist: { attack: 2_600, open: 2_500, spell: 2_900, fumble: 2_600 },
  attackHits: 5,
  bolts: 2,
  runes: 4,
  fumbleHits: 6,
  /** La fase 1 enseña las tres pruebas; en la 2 entran el 20 y la pifia. */
  learnMix: ['attack', 'open', 'spell'],
  twistMix: ['attack', 'attack', 'open', 'open', 'spell', 'spell', 'crit', 'fumble'],
  /** La primera paloma, desde que empieza la fase 2, y las siguientes, desde que se va la anterior. */
  pigeonFirstMs: 800,
  pigeonEveryMs: 4_500,
  pigeonWarnMs: 800,
  pigeonFlyMs: 2_400,
  /** Lo que se alarga la prueba en la que sale una paloma. */
  pigeonBonusMs: 800,
  /**
   * El final: `rollMs` rodando despacio, `stopMs` a punto de pararse (ahí se empuja) y `pushMs` rodando
   * tras cada empujón. `pushes`: el número que va a salir antes de cada empujón; tras el último, el 20.
   */
  finale: { rollMs: 1_600, stopMs: 1_300, pushMs: 550 },
  pushes: [1, 7, 12, 16],
} as const satisfies Record<string, unknown>;

type ProofTimes = Record<'attack' | 'open' | 'spell' | 'fumble', number>;

export type TableRules = {
  [K in keyof typeof ROLE]: (typeof ROLE)[K] extends number
    ? number
    : K extends 'learn' | 'twist'
      ? ProofTimes
      : K extends 'finale'
        ? { rollMs: number; stopMs: number; pushMs: number }
        : K extends 'pushes'
          ? readonly number[]
          : readonly ProofKind[];
};

/** El número decide la prueba. */
export function kindOf(face: number): ProofKind {
  if (face === 1) return 'fumble';
  if (face === 20) return 'crit';
  return face <= 7 ? 'attack' : face <= 13 ? 'open' : 'spell';
}

const FACES: Record<ProofKind, [number, number]> = {
  fumble: [1, 1],
  attack: [2, 7],
  open: [8, 13],
  spell: [14, 19],
  crit: [20, 20],
};

export interface Proof {
  readonly id: number;
  readonly kind: ProofKind;
  /** Golpes, cerrojos o runas que se llevan, y los que hacen falta. */
  readonly progress: number;
  readonly needed: number;
  /** En qué hueco va cada runa, de la primera a la última. */
  readonly slots: readonly number[];
  readonly elapsedMs: number;
  readonly leftMs: number;
  readonly limitMs: number;
}

export interface Pigeon {
  readonly id: number;
  /** Lo que lleva del aviso, de 0 a 1. */
  readonly warn: number;
  /** Lo que lleva volado, de 0 a 1; `null` mientras avisa. */
  readonly flight: number | null;
  readonly held: boolean;
}

export interface TableEvents {
  rolled: { face: number; kind: ProofKind };
  proofStarted: { kind: ProofKind };
  /** Un golpe, un cerrojo o una runa que cuentan; `false`: una runa fuera de orden. */
  struck: { kind: ProofKind; good: boolean };
  proofDone: { kind: ProofKind; success: boolean };
  pigeonWarned: undefined;
  pigeonThrown: undefined;
  pigeonReturned: undefined;
  pigeonArrived: undefined;
  finaleStarted: undefined;
  pushed: { face: number };
  /** El dado del final se ha parado antes del 20. */
  stopped: { face: number };
}

export interface Table extends BossFight {
  readonly phase: 'learn' | 'twist' | 'finale' | 'ended';
  /** `ready`: el dado espera a que lo lancen. */
  readonly step: 'ready' | 'rolling' | 'shown' | 'proof' | 'rest' | 'finale';
  /** Lo que marca el dado. */
  readonly face: number;
  /** Lo que lleva rodando, de 0 a 1. */
  readonly rolling: number;
  /** La prueba que ha salido; `null` mientras no se sabe o ya se ha resuelto. */
  readonly proof: Proof | null;
  /** Cómo acabó la última, mientras se ve. */
  readonly lastSuccess: boolean | null;
  readonly pigeon: Pigeon | null;
  /** `left`: lo que queda de ese momento, de 1 a 0. */
  readonly finale: {
    readonly state: 'rolling' | 'teeter' | 'push';
    readonly left: number;
    readonly pushes: number;
  } | null;
  roll(): boolean;
  /** Un golpe al bicho o un toque en la pifia. */
  hit(): boolean;
  /** Cuánto se ha corrido el cerrojo, de 0 a 1. `true` si se ha abierto. */
  pull(amount: number): boolean;
  /** Toca la runa número `rune`, desde 0. `true` si era la que tocaba. */
  touchRune(rune: number): boolean;
  grabPigeon(): boolean;
  /** Suelta la paloma cazada. `returned`: se ha soltado hacia el gigante. */
  dropPigeon(returned: boolean): boolean;
  /** El toque de la compañera al dado cuando va a pararse. */
  push(): boolean;
}

export function createTable({
  bus,
  rng,
  rules = ROLE,
  speed = 1,
}: {
  bus: EventBus<BossEvents & TableEvents>;
  rng: Rng;
  rules?: TableRules;
  speed?: number;
}): Table {
  const { total } = rules;
  let phase: Table['phase'] = 'learn';
  let step: Table['step'] = 'ready';
  /** Lo que queda del momento en curso y lo que duraba. Sin fin mientras se espera el lanzamiento. */
  let remainingMs = Infinity;
  let spanMs = 1;
  let face: number = 20;
  let proof: {
    id: number;
    kind: ProofKind;
    progress: number;
    needed: number;
    slots: number[];
    limitMs: number;
  } | null = null;
  let lastSuccess: boolean | null = null;
  let finaleState: 'rolling' | 'teeter' | 'push' = 'rolling';
  let pushes = 0;
  let pieces = 0;
  let eaten = 0;
  let leftMs = rules.durationMs;
  let nextId = 1;
  let result: BossResult | null = null;

  let pigeon: { id: number; flying: boolean; remainingMs: number; held: boolean } | null = null;
  /** Lo que falta para la siguiente paloma; solo corre en la fase 2 y sin ninguna en el aire. */
  let pigeonInMs = rules.pigeonFirstMs / speed;

  // Una bolsa que además no deja salir la misma prueba tres veces seguidas.
  let bag: ProofKind[] = [];
  let bagPhase: Table['phase'] = phase;
  const history: ProofKind[] = [];
  const nextKind = (): ProofKind => {
    const mix = phase === 'learn' ? rules.learnMix : rules.twistMix;
    const [a, b] = history.slice(-2);
    const banned = a === b ? a : undefined;
    if (bagPhase !== phase || !bag.some((kind) => kind !== banned)) bag = [...mix];
    bagPhase = phase;
    const kind = pick(
      rng,
      bag.filter((item) => item !== banned),
    );
    bag.splice(bag.indexOf(kind), 1);
    history.push(kind);
    return kind;
  };

  const wait = (next: Table['step'], ms: number) => {
    step = next;
    remainingMs = spanMs = ms;
  };

  const shuffled = (count: number) => {
    const free = [...Array(count).keys()];
    return Array.from({ length: count }, () => {
      const slot = pick(rng, free);
      free.splice(free.indexOf(slot), 1);
      return slot;
    });
  };

  const needed: Record<ProofKind, number> = {
    attack: rules.attackHits,
    open: rules.bolts,
    spell: rules.runes,
    fumble: rules.fumbleHits,
    crit: 1,
  };

  const prepare = () => {
    const kind = nextKind();
    face = randomInt(rng, ...FACES[kind]);
    const times = phase === 'learn' ? rules.learn : rules.twist;
    const limitMs = (kind === 'crit' ? rules.critMs : times[kind]) / speed;
    proof = {
      id: nextId++,
      kind,
      progress: 0,
      needed: needed[kind],
      slots: kind === 'spell' ? shuffled(rules.runes) : [],
      limitMs,
    };
  };

  const lose = (reason: 'hunger' | 'failure') => {
    if (pieces === 0) return;
    pieces--;
    eaten++;
    bus.emit('pieceEaten', { pieces, reason });
  };

  const end = () => {
    phase = 'ended';
    proof = null;
    pigeon = null;
    const coins = Math.round((rules.reward * pieces) / total);
    result = { completed: pieces === total, pieces, total, eaten, coins, leftMs };
    bus.emit('bossEnded', result);
  };

  const settle = (success: boolean) => {
    const { kind } = proof!;
    proof = null;
    lastSuccess = success;
    wait('rest', (success ? rules.goodRestMs : rules.restMs) / speed);
    bus.emit('proofDone', { kind, success });
    if (!success) {
      lose('failure');
      return;
    }
    pieces++;
    if (pieces >= rules.learnPieces && phase === 'learn') phase = 'twist';
    if (pieces === total) {
      phase = 'finale';
      pigeon = null;
    }
    bus.emit('pieceAdded', { pieces });
  };

  const startFinale = () => {
    finaleState = 'rolling';
    face = rules.pushes[0]!;
    wait('finale', rules.finale.rollMs / speed);
    bus.emit('finaleStarted', undefined);
  };

  /** Se ha agotado el momento en curso. */
  const next = () => {
    if (step === 'rolling') {
      wait('shown', rules.showMs / speed);
      bus.emit('rolled', { face, kind: proof!.kind });
    } else if (step === 'shown') {
      // La paloma que ya estaba en el aire también da tiempo de más.
      if (pigeon && proof!.kind !== 'crit') proof!.limitMs += rules.pigeonBonusMs / speed;
      wait('proof', proof!.limitMs);
      bus.emit('proofStarted', { kind: proof!.kind });
    } else if (step === 'proof') {
      // El 20 no se juega: al acabar la fiesta, el trozo es suyo.
      settle(proof!.kind === 'crit');
    } else if (step === 'rest') {
      if (phase === 'finale') startFinale();
      else {
        lastSuccess = null;
        wait('ready', Infinity);
      }
    } else if (finaleState === 'teeter') {
      bus.emit('stopped', { face });
      lose('failure');
      end();
    } else {
      finaleState = 'teeter';
      wait('finale', rules.finale.stopMs / speed);
    }
  };

  const pigeonDue = () => {
    if (!pigeon) {
      pigeon = {
        id: nextId++,
        flying: false,
        remainingMs: rules.pigeonWarnMs / speed,
        held: false,
      };
      if (step === 'proof' && proof!.kind !== 'crit') {
        const bonus = rules.pigeonBonusMs / speed;
        proof!.limitMs += bonus;
        remainingMs += bonus;
        spanMs += bonus;
      }
      bus.emit('pigeonWarned', undefined);
    } else if (!pigeon.flying) {
      pigeon.flying = true;
      pigeon.remainingMs = rules.pigeonFlyMs / speed;
      bus.emit('pigeonThrown', undefined);
    } else {
      pigeonGone();
      bus.emit('pigeonArrived', undefined);
      lose('hunger');
    }
  };

  const pigeonGone = () => {
    pigeon = null;
    pigeonInMs = rules.pigeonEveryMs / speed;
  };

  /** Solo se juega la prueba de su clase. */
  const playing = (...kinds: ProofKind[]) => step === 'proof' && kinds.includes(proof!.kind);

  const advanceProof = () => {
    proof!.progress++;
    bus.emit('struck', { kind: proof!.kind, good: true });
    if (proof!.progress >= proof!.needed) settle(true);
  };

  return {
    get phase() {
      return phase;
    },
    get step() {
      return step;
    },
    get pieces() {
      return pieces;
    },
    total,
    get leftMs() {
      return leftMs;
    },
    get result() {
      return result;
    },
    get face() {
      return face;
    },
    get rolling() {
      return step === 'rolling' ? 1 - remainingMs / spanMs : 0;
    },
    get proof() {
      if (!proof || step === 'rolling') return null;
      const left = step === 'proof' ? remainingMs : proof.limitMs;
      return { ...proof, leftMs: left, elapsedMs: proof.limitMs - left };
    },
    get lastSuccess() {
      return lastSuccess;
    },
    get pigeon() {
      if (!pigeon) return null;
      const span = (pigeon.flying ? rules.pigeonFlyMs : rules.pigeonWarnMs) / speed;
      const done = 1 - pigeon.remainingMs / span;
      return {
        id: pigeon.id,
        warn: pigeon.flying ? 1 : done,
        flight: pigeon.flying ? done : null,
        held: pigeon.held,
      };
    },
    get finale() {
      if (step !== 'finale' || phase !== 'finale') return null;
      return { state: finaleState, left: remainingMs / spanMs, pushes };
    },
    advance(dtMs) {
      if (!Number.isFinite(dtMs) || dtMs <= 0) return;
      // De suceso en suceso: un salto grande da lo mismo que muchos fotogramas.
      for (let restMs = dtMs; restMs > 0 && phase !== 'ended';) {
        const clocked = phase !== 'finale';
        const twist = phase === 'twist';
        // La paloma cogida se queda quieta, y la que no está solo cuenta en la fase 2.
        const pigeonMs = !twist
          ? Infinity
          : !pigeon
            ? pigeonInMs
            : pigeon.held
              ? Infinity
              : pigeon.remainingMs;
        const ms = Math.min(restMs, remainingMs, pigeonMs, clocked ? leftMs : Infinity);
        restMs -= ms;
        remainingMs -= ms;
        if (clocked) leftMs -= ms;
        if (twist) {
          if (!pigeon) pigeonInMs -= ms;
          else if (!pigeon.held) pigeon.remainingMs -= ms;
        }
        // En un empate manda el reloj, y después lo que está haciendo el jugador.
        if (clocked && leftMs <= 0) end();
        else if (remainingMs <= 0) next();
        else if (twist && pigeonMs - ms <= 0) pigeonDue();
      }
    },
    roll() {
      if (step !== 'ready' || phase === 'ended') return false;
      prepare();
      wait('rolling', rules.rollMs / speed);
      return true;
    },
    hit() {
      if (phase === 'ended' || !playing('attack', 'fumble')) return false;
      advanceProof();
      return true;
    },
    pull(amount) {
      if (phase === 'ended' || !playing('open') || amount < 1) return false;
      advanceProof();
      return true;
    },
    touchRune(rune) {
      if (phase === 'ended' || !playing('spell') || rune < proof!.progress) return false;
      if (rune > proof!.progress) {
        proof!.progress = 0;
        bus.emit('struck', { kind: 'spell', good: false });
        return false;
      }
      advanceProof();
      return true;
    },
    grabPigeon() {
      if (!pigeon?.flying || pigeon.held) return false;
      pigeon.held = true;
      return true;
    },
    dropPigeon(returned) {
      if (!pigeon?.held) return false;
      if (returned) {
        pigeonGone();
        bus.emit('pigeonReturned', undefined);
      } else pigeon.held = false;
      return true;
    },
    push() {
      if (phase !== 'finale' || step !== 'finale' || finaleState !== 'teeter') return false;
      pushes++;
      const done = pushes === rules.pushes.length;
      face = done ? 20 : rules.pushes[pushes]!;
      finaleState = 'push';
      wait('finale', rules.finale.pushMs / speed);
      bus.emit('pushed', { face });
      if (done) end();
      return true;
    },
  };
}
