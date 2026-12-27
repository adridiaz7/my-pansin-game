import { afterEach, describe, expect, it, vi } from 'vitest';
import { MICROGAME, RUSH, TEMPO } from '../../config';
import type { ProductId } from '../../core/recipes';
import type { MicrogameDefinition } from '../../microgames/types';
import type { MicrogameLaunch } from '../../scenes/MicrogameScene';
import { createMicrogameLauncher, type StepDifficulty, type StepReport } from './microgameLauncher';

const definition = (products: readonly ProductId[]): MicrogameDefinition => ({
  kind: 'step',
  sounds: [],
  id: 'amasar',
  name: 'Amasar',
  instruction: '¡AMASA!',
  usesActionButton: false,
  variants: 2,
  products,
  baseDurationMs: 4000,
  preload() {},
  create: () => {
    throw new Error('no se usa');
  },
});

const attempt = {
  id: 1,
  customerId: 1,
  product: 'barra',
  incident: false,
  step: 'amasar',
} as const;

function setup(microgames = [definition(['barra'])], difficulty: StepDifficulty = 1) {
  const opened: MicrogameLaunch[] = [];
  const reports: StepReport[] = [];
  let stopped = 0;
  const launcher = createMicrogameLauncher({
    microgames,
    seed: 's',
    difficulty,
    speed: 1,
    open: (launch) => opened.push(launch),
    stop: () => stopped++,
    report: (step) => reports.push(step),
  });
  const settle = vi.fn((): 'done' => 'done');
  const launch = () => launcher.launch({ attempt, kind: 'first', settle });
  return { launcher, launch, settle, opened, reports, stopped: () => stopped };
}

afterEach(() => vi.restoreAllMocks());

describe('el lanzador de microjuegos', () => {
  it('reparte los niveles según la parte difícil del día, siempre igual con la misma semilla', () => {
    const levels = (difficulty: StepDifficulty) => {
      const t = setup(undefined, difficulty);
      for (let id = 1; id <= 400; id++) {
        t.launcher.launch({ attempt: { ...attempt, id }, kind: 'first', settle: t.settle });
      }
      return t.opened.map((launch) => launch.difficulty);
    };
    const hard = (share: number) =>
      levels({ hardShare: share }).filter((level) => level === 2).length / 400;
    expect(hard(0)).toBe(0);
    expect(hard(0.3)).toBeCloseTo(0.3, 1);
    expect(hard(1)).toBe(1);
    expect(levels({ hardShare: 0.5 })).toEqual(levels({ hardShare: 0.5 }));
    expect(new Set(levels(3))).toEqual(new Set([3]));
  });

  it('en hora punta suben al nivel 3 solo los microjuegos elegidos, y nunca con un nivel fijo', () => {
    const launched = (step: 'amasar' | 'hornear', difficulty: StepDifficulty, rush: boolean) => {
      const opened: MicrogameLaunch[] = [];
      createMicrogameLauncher({
        microgames: [{ ...definition(['barra']), id: step }],
        seed: 's',
        difficulty,
        speed: 1,
        isRush: () => rush,
        open: (launch) => opened.push(launch),
        stop: () => {},
      }).launch({ attempt: { ...attempt, step }, kind: 'first', settle: () => 'done' });
      return opened[0]!;
    };
    const level = (...args: Parameters<typeof launched>) => launched(...args).difficulty;
    expect(level('amasar', { hardShare: 0 }, true)).toBe(3);
    expect(level('hornear', { hardShare: 0 }, true)).toBe(1);
    expect(level('amasar', { hardShare: 0 }, false)).toBe(1);
    expect(level('amasar', 1, true)).toBe(1);
    // Los demás van más deprisa; los de nivel 3, no: sería apretar dos veces.
    expect(launched('hornear', { hardShare: 0 }, true).speed).toBe(RUSH.speed);
    expect(launched('amasar', { hardShare: 0 }, true).speed).toBe(1);
    expect(launched('hornear', { hardShare: 0 }, false).speed).toBe(1);
  });

  it('sigue el ritmo del jugador, con tope, y no se lo suma a los de nivel 3', () => {
    const speedOf = (difficulty: StepDifficulty, tempo: number, rush: boolean) => {
      const opened: MicrogameLaunch[] = [];
      createMicrogameLauncher({
        microgames: [definition(['barra'])],
        seed: 's',
        difficulty,
        speed: 1,
        tempo: () => tempo,
        isRush: () => rush,
        open: (launch) => opened.push(launch),
        stop: () => {},
      }).launch({ attempt, kind: 'first', settle: () => 'done' });
      return opened[0]!.speed;
    };
    expect(speedOf(1, 1.3, false)).toBe(1.3);
    expect(speedOf(1, 1.5, true)).toBe(TEMPO.maxSpeed);
    expect(speedOf({ hardShare: 0 }, 1.5, true)).toBe(1);
  });

  it('está ocupado desde que abre hasta que la pantalla se cierra', () => {
    const t = setup();
    t.launch();
    expect(t.launcher.busy).toBe(true);
    t.opened[0]!.onClosed!();
    expect(t.launcher.busy).toBe(false);
  });

  it('si el microjuego no se puede preparar, da el paso por fallado y queda libre', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const t = setup([definition(['tarta'])]);
    t.launch();
    expect(t.opened).toEqual([]);
    expect(t.settle).toHaveBeenCalledWith(false);
    expect(t.launcher.busy).toBe(false);
  });

  it('si abrir la pantalla lanza un error, tampoco se queda ocupado', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const launcher = createMicrogameLauncher({
      microgames: [definition(['barra'])],
      seed: 's',
      difficulty: 1,
      speed: 1,
      open: () => {
        throw new Error('roto');
      },
      stop: () => {},
    });
    const settle = vi.fn();
    launcher.launch({ attempt, kind: 'first', settle });
    expect(settle).toHaveBeenCalledWith(false);
    expect(launcher.busy).toBe(false);
  });

  it('un paso sin microjuego se avisa una sola vez, por muchas veces que se pida', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const t = setup([]);
    for (let i = 0; i < 5; i++) t.launch();
    expect(error).toHaveBeenCalledTimes(1);
    expect(t.settle).toHaveBeenCalledTimes(5);
  });

  it('apunta el resultado con el tiempo jugado y el disponible', () => {
    const t = setup();
    t.launch();
    t.opened[0]!.settle!(true, 1200);
    expect(t.reports).toEqual([
      { attempt, success: true, playedMs: 1200, durationMs: 4000, difficulty: 1, speed: 1 },
    ]);
  });

  it('un imprevisto pilla por sorpresa: su instrucción se ve entera aunque vaya entre dos pasos', () => {
    const espantar: MicrogameDefinition = { ...definition([]), kind: 'incident', id: 'espantar' };
    const t = setup([definition(['barra']), espantar]);
    t.launcher.launch({ attempt, kind: 'next', settle: t.settle });
    const incident = { ...attempt, id: 2, incident: true, step: 'espantar' } as const;
    t.launcher.launch({ attempt: incident, kind: 'next', settle: t.settle });
    expect(t.opened.map(({ introMs }) => introMs)).toEqual([
      MICROGAME.chain.nextIntroMs,
      MICROGAME.introMs,
    ]);
  });

  it('un paso cortado desde fuera se apunta como cortado, no como fallo', () => {
    const t = setup();
    t.launch();
    t.launcher.abort();
    t.opened[0]!.settle!(false, 300);
    expect(t.stopped()).toBe(1);
    expect(t.reports[0]).toMatchObject({ success: null, playedMs: 300 });
  });
});
