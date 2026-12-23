import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import type { Difficulty } from '../types';
import { createAutopilot, createTower, VARIANTS, type Item, type Tower } from './logic';

const AREA = { width: 928, height: 388 };
const RUSH_AREA = { width: 928, height: 348 };
const DURATIONS = { 1: 6000, 2: 5100, 3: 4200 } as const;
const DIFFICULTIES: readonly Difficulty[] = [1, 2, 3];
const [CLASSIC, SOCK] = [0, 1];
const STEP = 10;

interface Options {
  difficulty?: Difficulty;
  variant?: number;
  seed?: string;
  area?: typeof AREA;
  durationMs?: number;
}

const tower = (options: Options = {}) => {
  const difficulty = options.difficulty ?? 1;
  return createTower({
    difficulty,
    variant: options.variant ?? CLASSIC,
    durationMs: options.durationMs ?? DURATIONS[difficulty],
    rng: createRng(options.seed ?? 'a'),
    ...(options.area ?? AREA),
  });
};

/** Juega con el piloto automático, con fotogramas de `dt` ms. */
function autoplay(game: Tower, dt = STEP, onFrame?: () => void) {
  const pilot = createAutopilot(game);
  let x = 400;
  game.press(1, x);
  for (let t = 0; !game.result && t < 20000; t += dt) {
    x += pilot.move(dt);
    game.drag(1, x);
    game.update(dt);
    onFrame?.();
  }
  return game;
}

/** Coloca la cima bajo `x` de golpe y sin cimbreo: deja que la bandeja llegue despacio. */
function slideTo(game: Tower, x: number, ms: number) {
  const from = game.trayTarget;
  const goal = from + x - game.topX;
  const steps = Math.max(1, Math.round(ms / STEP));
  for (let i = 1; i <= steps; i++) {
    game.drag(1, from + ((goal - from) * i) / steps);
    game.update(STEP);
  }
}

const puffs = (game: Tower) => game.items.filter((item) => item.kind === 'puff');
const pending = (game: Tower) =>
  game.items.find((item) => item.state === 'waiting' || item.state === 'falling');

/** Deja que llegue la siguiente pieza con la cima a `off` px de ella (la posición se calcula al vuelo). */
function land(game: Tower, off = 0): Item {
  const item = pending(game)!;
  if (game.activePointer === undefined) game.press(1, game.trayTarget);
  while (!game.result && (item.state === 'waiting' || item.state === 'falling')) {
    // Con la bandeja, no con la cima: perseguir el cimbreo lo empeora.
    const diff = item.x - off - (game.stack.at(-1) ?? 0) - game.trayTarget;
    game.drag(1, game.trayTarget + Math.max(-6, Math.min(6, diff)));
    game.update(STEP);
  }
  return item;
}

describe('¡Equilibra!', () => {
  it('atrapar las necesarias y aguantar es un acierto', () => {
    for (const difficulty of DIFFICULTIES) {
      const game = tower({ difficulty });
      autoplay(game);
      expect(game.result).toMatchObject({ success: true });
      expect(game.stack).toHaveLength(game.needed);
      expect(game.result!.score).toBeGreaterThanOrEqual(40);
      expect(game.result!.timeLeftMs).toBeGreaterThan(0);
    }
  });

  it('no se gana hasta que la torre aguanta un momento', () => {
    const game = tower();
    for (let i = 0; i < game.needed; i++) land(game);
    expect(game.stack).toHaveLength(game.needed);
    expect(game.result).toBeUndefined();
    game.update(400);
    expect(game.result).toMatchObject({ success: true });
  });

  it('sin tocar se pierde, con cualquier semilla: nada cae sobre el centro', () => {
    for (let i = 0; i < 100; i++) {
      for (const difficulty of DIFFICULTIES) {
        for (const variant of [CLASSIC, SOCK]) {
          const game = tower({ difficulty, variant, seed: `s${i}` });
          for (const item of puffs(game)) {
            expect(Math.abs(item.x - AREA.width / 2)).toBeGreaterThan(game.margin);
          }
          while (!game.result) game.update(STEP);
          expect(game.result).toMatchObject({ success: false, score: 0 });
          expect(game.stack).toHaveLength(0);
        }
      }
    }
  });

  it('atrapar fuera del margen es un fallo', () => {
    const game = tower();
    land(game, game.margin + 8);
    expect(game.missed).toBe(1);
    expect(game.stack).toHaveLength(0);
  });

  it('en dificultad 1 y 2 se perdona un profiterol; en la 3, ninguno', () => {
    for (const difficulty of [1, 2] as const) {
      const game = tower({ difficulty });
      land(game, 200);
      expect(game.result).toBeUndefined();
      for (let i = 0; i < game.needed; i++) land(game);
      game.update(400);
      expect(game.result).toMatchObject({ success: true });
      expect(game.result!.score).toBeLessThan(100);
      const twice = tower({ difficulty });
      land(twice, 200);
      land(twice, 200);
      expect(twice.result).toMatchObject({ success: false });
    }
    const hard = tower({ difficulty: 3 });
    land(hard, 200);
    expect(hard.result).toMatchObject({ success: false });
  });

  it('un tirón derrumba la torre y un movimiento suave no', () => {
    const jerk = tower();
    land(jerk);
    land(jerk);
    const side = jerk.trayX > AREA.width / 2 ? -1 : 1;
    jerk.drag(1, jerk.trayTarget + side * 300);
    for (let i = 0; i < 40; i++) jerk.update(STEP);
    expect(jerk.collapsed).toBeDefined();
    expect(jerk.result).toMatchObject({ success: false });

    const smooth = tower();
    land(smooth);
    land(smooth);
    slideTo(smooth, smooth.topX + (smooth.trayX > AREA.width / 2 ? -200 : 200), 600);
    expect(smooth.collapsed).toBeUndefined();
  });

  it('cuanto más alta, más se retrasa la cima', () => {
    const lag = (pieces: number) => {
      const game = tower({ difficulty: 2 });
      for (let i = 0; i < pieces; i++) land(game);
      for (let i = 0; i < 20; i++) game.update(STEP);
      const side = game.trayX > AREA.width / 2 ? -1 : 1;
      let worst = 0;
      for (let i = 0; i < 60; i++) {
        game.drag(1, game.trayTarget + side * (i < 30 ? 4 : 0));
        game.update(STEP);
        worst = Math.max(worst, Math.abs(game.sway));
      }
      return worst;
    };
    expect(lag(0)).toBe(0);
    expect(lag(2)).toBeGreaterThan(lag(1));
    expect(lag(3)).toBeGreaterThan(lag(2));
  });

  it('lo descentrado se queda torcido y se acumula', () => {
    const game = tower();
    land(game, 30);
    const first = game.stack[0]!;
    expect(Math.abs(first)).toBeGreaterThan(10);
    land(game, 30);
    expect(Math.abs(game.stack[1]!)).toBeGreaterThan(Math.abs(first));
  });

  it('el calcetín cae sobre el sitio del siguiente profiterol, justo antes que él', () => {
    for (let i = 0; i < 50; i++) {
      for (const difficulty of DIFFICULTIES) {
        const { items } = tower({ variant: SOCK, difficulty, seed: `s${i}` });
        const at = items.findIndex((item) => item.kind === 'sock');
        const [sock, next] = [items[at]!, items[at + 1]!];
        expect(next.kind).toBe('puff');
        expect(sock.x).toBe(next.x);
        const wait = next.landAt - sock.landAt;
        expect(wait).toBeGreaterThanOrEqual(300);
        expect(wait).toBeLessThanOrEqual(450);
      }
    }
  });

  it('ir derecho al profiterol se come el calcetín; esperar al lado y entrar después, no', () => {
    for (const difficulty of DIFFICULTIES) {
      const hasty = tower({ variant: SOCK, difficulty });
      while (pending(hasty)!.kind === 'puff') land(hasty);
      const sock = land(hasty);
      expect(sock.state).toBe('hit');
      expect(hasty.collapsed).toBeDefined();
      expect(hasty.result).toMatchObject({ success: false });

      const patient = autoplay(tower({ variant: SOCK, difficulty }));
      expect(patient.items.find((item) => item.kind === 'sock')!.state).toBe('dodged');
      expect(patient.missed).toBe(0);
      expect(patient.result).toMatchObject({ success: true });
    }
  });

  it('solo la variante 1 tiene calcetín, nunca el primero ni el último que hace falta', () => {
    for (let i = 0; i < 50; i++) {
      for (const difficulty of DIFFICULTIES) {
        const game = tower({ variant: SOCK, difficulty, seed: `s${i}` });
        const at = game.items.findIndex((item) => item.kind === 'sock');
        expect(at).toBeGreaterThan(0);
        expect(at).toBeLessThan(game.needed);
        expect(tower({ difficulty, seed: `s${i}` }).items.some((x) => x.kind === 'sock')).toBe(
          false,
        );
      }
    }
    expect(VARIANTS).toHaveLength(2);
  });

  it('el arrastre es relativo: se mueve lo que se mueve el dedo, pulse donde pulse', () => {
    const game = tower();
    const start = game.trayTarget;
    game.press(1, 20);
    expect(game.trayTarget).toBe(start);
    game.drag(1, 80);
    expect(game.trayTarget).toBe(start + 60);
    game.release(1);
    game.drag(1, 500);
    expect(game.trayTarget).toBe(start + 60);
  });

  it('al topar con un borde, volver atrás responde enseguida', () => {
    const game = tower();
    game.press(1, 0);
    game.drag(1, 2000);
    const edge = game.trayTarget;
    expect(edge).toBeLessThan(AREA.width);
    game.drag(1, 1990);
    expect(game.trayTarget).toBe(edge - 10);
  });

  it('se ignora un segundo dedo y soltar no penaliza', () => {
    const game = tower();
    const start = game.trayTarget;
    game.press(1, 100);
    game.press(2, 300);
    game.drag(2, 600);
    game.release(2);
    expect(game.trayTarget).toBe(start);
    expect(game.activePointer).toBe(1);
    game.release(1);
    expect(game.activePointer).toBeUndefined();
    expect(game.missed).toBe(0);
  });

  it('da el mismo resultado a 30 y a 100 fotogramas por segundo', () => {
    const run = (dt: number) => {
      const game = tower({ difficulty: 2 });
      game.press(1, 0);
      game.drag(1, 150);
      for (let t = 0; t < 600; t += dt) game.update(dt);
      return [game.trayX, game.sway, game.missed, game.stack.length];
    };
    expect(run(30)).toEqual(run(10));
  });

  it('a más dificultad, menos margen y menos cimbreo permitido', () => {
    const games = DIFFICULTIES.map((difficulty) => tower({ difficulty }));
    expect(games.map((game) => game.needed)).toEqual([3, 4, 4]);
    expect(games[1]!.margin).toBeLessThan(games[0]!.margin);
    expect(games[2]!.margin).toBeLessThan(games[1]!.margin);
    expect(games[1]!.limit).toBeLessThan(games[0]!.limit);
    expect(games[2]!.limit).toBeLessThan(games[1]!.limit);
  });

  it('se puede ganar siempre: semillas, variantes, hora punta, velocidad alta y 30 fps', () => {
    for (const area of [AREA, RUSH_AREA]) {
      for (const difficulty of DIFFICULTIES) {
        for (const variant of [CLASSIC, SOCK]) {
          for (const speed of [1, 1.3, 1.6]) {
            for (let i = 0; i < 60; i++) {
              for (const dt of [16, 33]) {
                const durationMs = DURATIONS[difficulty] / speed;
                const game = tower({ area, difficulty, variant, durationMs, seed: `s${i}` });
                autoplay(game, dt);
                expect(
                  game.result?.success,
                  `${area.height} d${difficulty} v${variant} x${speed} s${i} ${dt}ms`,
                ).toBe(true);
              }
            }
          }
        }
      }
    }
  });

  it('todo cae dentro de la zona, también en hora punta', () => {
    for (const area of [AREA, RUSH_AREA]) {
      const game = tower({ area, difficulty: 3 });
      for (const item of puffs(game)) {
        expect(item.x).toBeGreaterThan(100);
        expect(item.x).toBeLessThan(area.width - 100);
      }
      expect(game.slotY(game.needed - 1)).toBeGreaterThan(100);
      expect(game.slotY(0)).toBeLessThan(area.height - 40);
    }
  });

  it('el reparto cambia con la semilla, y con la misma se repite', () => {
    const xs = (seed: string) => tower({ seed }).items.map((item) => item.x);
    expect(xs('a')).toEqual(xs('a'));
    expect(new Set(['a', 'b', 'c', 'd'].map((s) => JSON.stringify(xs(s)))).size).toBe(4);
  });

  it('una vez resuelto, nada cambia el resultado', () => {
    const game = autoplay(tower());
    const { result, trayX } = game;
    game.drag(1, 0);
    game.update(DURATIONS[1]);
    expect(game.result).toBe(result);
    expect(game.trayX).toBe(trayX);
  });
});
