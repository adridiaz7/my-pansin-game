import { randomInt, type Rng } from '../../core/rng';
import type { Point } from '../pointerGame';
import type { Difficulty, MicrogameResult } from '../types';

/**
 * Reglas de "¡Conecta!": girar los tramos de tubería a toques para que lo del váter llegue a la alcantarilla y
 * no a la tarta. Lo marrón ya viene bajando: si llega a un tramo mal puesto, se sale. Sin Phaser ni navegador.
 */

export const BASE_DURATION_MS = 7000;

export const VARIANTS = [
  /** Las tuberías se quedan como se las deja. */
  { loose: false },
  /** Una se afloja y se vuelve a girar sola, una vez. */
  { loose: true },
] as const;

/** `drops`: cuántas veces cambia de fila; cada una añade un tramo. `taps`: máximo que pide un codo. */
export const LEVELS = {
  1: { cols: 3, drops: 1, taps: 2 },
  2: { cols: 4, drops: 1, taps: 2 },
  3: { cols: 4, drops: 2, taps: 3 },
};

export const CELL = 124;
export const ROWS = 2;

/** Lados de un tramo, en el sentido del reloj: girar a la derecha es sumar uno. */
export const SIDE = { east: 0, south: 1, west: 2, north: 3 } as const;
export type PipeKind = 'straight' | 'elbow';
/** Lados abiertos de cada tipo sin girar. */
const OPEN: Record<PipeKind, readonly [number, number]> = {
  straight: [SIDE.east, SIDE.west],
  elbow: [SIDE.east, SIDE.south],
};

/** Fracciones de la duración: cuándo entra lo marrón en el primer tramo y cuándo saldría del último. */
const FLOW = { from: 0.42, to: 0.95 };
/** Lo que aguanta en su sitio la tubería floja, y el margen que deja para volver a ponerla. */
const LOOSE = { afterMs: 450, spare: 0.14 };

export interface Pipe {
  col: number;
  row: number;
  kind: PipeKind;
  /** Cuartos de vuelta, de 0 a 3. */
  turns: number;
  /** Los dos lados que tiene que unir. */
  joins: readonly [number, number];
}

export interface PlumbingOptions {
  difficulty: Difficulty;
  variant: number;
  durationMs: number;
  rng: Rng;
  width: number;
  height: number;
}

export function createPlumbing(options: PlumbingOptions) {
  const { difficulty, variant, durationMs, rng, width, height } = options;
  const level = LEVELS[difficulty];
  const { cols } = level;
  const startRow = randomInt(rng, 0, ROWS - 1);
  const pipes = layPipes();
  const endRow = pipes.at(-1)!.row;
  const flowFrom = durationMs * FLOW.from;
  const stepMs = (durationMs * (FLOW.to - FLOW.from)) / pipes.length;
  /** La que se afloja: ni la primera, que ya apremia, ni la última. */
  const looseId = VARIANTS[variant]!.loose ? randomInt(rng, 1, pipes.length - 2) : undefined;
  let looseMs = 0;
  let slipped = false;
  let elapsedMs = 0;
  let turnsMade = 0;
  let spilled: number | undefined;
  let result: MicrogameResult | undefined;

  function layPipes(): Pipe[] {
    // En qué columnas se cambia de fila.
    const drops = new Set<number>();
    while (drops.size < level.drops) drops.add(randomInt(rng, 0, cols - 1));
    const list: Pipe[] = [];
    let row = startRow;
    const add = (col: number, joins: readonly [number, number]) => {
      const kind = (joins[0] + 2) % 4 === joins[1] ? 'straight' : 'elbow';
      const pipe: Pipe = { col, row, kind, turns: 0, joins };
      while (!fits(pipe)) pipe.turns++;
      const taps = kind === 'straight' ? 1 : randomInt(rng, 1, level.taps);
      pipe.turns = (pipe.turns - taps + 4) % 4;
      list.push(pipe);
    };
    for (let col = 0; col < cols; col++) {
      if (!drops.has(col)) {
        add(col, [SIDE.west, SIDE.east]);
        continue;
      }
      const toward = row === 0 ? SIDE.south : SIDE.north;
      add(col, [SIDE.west, toward]);
      row = 1 - row;
      add(col, [(toward + 2) % 4, SIDE.east]);
    }
    return list;
  }

  const origin: Point = { x: (width - cols * CELL) / 2, y: (height - ROWS * CELL) / 2 };
  const centerOf = ({ col, row }: { col: number; row: number }): Point => ({
    x: origin.x + (col + 0.5) * CELL,
    y: origin.y + (row + 0.5) * CELL,
  });
  /** Tramos por los que ya ha entrado lo marrón, con decimales: 1,5 es a mitad del segundo. */
  const flow = () => Math.max(0, (elapsedMs - flowFrom) / stepMs);
  const isLocked = (index: number) => flow() > index;

  const checkWin = () => {
    if (result || !pipes.every(fits)) return;
    const timeLeftMs = durationMs - elapsedMs;
    const score = Math.round(60 + (40 * timeLeftMs) / durationMs);
    result = { success: true, score, timeLeftMs };
  };

  return {
    pipes: pipes as readonly Readonly<Pipe>[],
    cols,
    origin,
    startRow,
    endRow,
    centerOf,
    looseId,
    get flow() {
      return Math.min(pipes.length, flow());
    },
    get turnsMade() {
      return turnsMade;
    },
    /** Si la floja ya se ha girado sola. */
    get slipped() {
      return slipped;
    },
    /** Tramo por el que se ha salido. */
    get spilled() {
      return spilled;
    },
    get result() {
      return result;
    },
    press({ x, y }: Point) {
      if (result) return;
      const col = Math.floor((x - origin.x) / CELL);
      const row = Math.floor((y - origin.y) / CELL);
      const index = pipes.findIndex((pipe) => pipe.col === col && pipe.row === row);
      if (index < 0 || isLocked(index)) return;
      const pipe = pipes[index]!;
      pipe.turns = (pipe.turns + 1) % 4;
      turnsMade++;
      checkWin();
    },
    drag() {},
    release() {},
    update(dtMs: number) {
      if (result) return;
      elapsedMs = Math.min(elapsedMs + dtMs, durationMs);
      if (looseId !== undefined && !slipped) {
        const pipe = pipes[looseId]!;
        looseMs = fits(pipe) ? looseMs + dtMs : 0;
        const arrivesMs = flowFrom + looseId * stepMs - elapsedMs;
        if (looseMs >= LOOSE.afterMs && arrivesMs >= durationMs * LOOSE.spare) {
          pipe.turns = (pipe.turns + 3) % 4;
          slipped = true;
        }
      }
      const wrong = pipes.findIndex((pipe, index) => isLocked(index) && !fits(pipe));
      if (wrong < 0) return;
      spilled = wrong;
      result = { success: false, score: 0, timeLeftMs: durationMs - elapsedMs };
    },
  };
}

/** Lados que une un tramo tal como está girado. */
export const openSides = ({ kind, turns }: Pick<Pipe, 'kind' | 'turns'>) =>
  OPEN[kind].map((side) => (side + turns) % 4);

export const fits = (pipe: Readonly<Pipe>): boolean => {
  const open = openSides(pipe);
  return pipe.joins.every((side) => open.includes(side));
};

export type Plumbing = ReturnType<typeof createPlumbing>;
