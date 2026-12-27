import { pick, randomInt, type Rng } from '../../core/rng';
import type { Point } from '../pointerGame';
import type { Difficulty, MicrogameResult } from '../types';

/**
 * Reglas de "¡Ordena!": los calzoncillos de Pansin están tendidos y hay que arrastrarlos hasta dejarlos del más
 * limpio al peor, de izquierda a derecha. Sin Phaser ni navegador.
 */

export const BASE_DURATION_MS = 8000;

export const VARIANTS = [
  /** Se quedan como están. */
  { worsens: false },
  /** Uno se mancha más mientras se ordenan, y pasa a ser el peor. */
  { worsens: true },
] as const;

/** `moves`: cuántos hay que mover como poco. */
export const LEVELS = {
  1: { count: 4, moves: 1 },
  2: { count: 4, moves: 2 },
  3: { count: 5, moves: 2 },
};

/** Cuándo se mancha, en parte de la duración, y cuánto se le ve venir. */
const WORSENS_AT = 0.3;
const WARNING_MS = 600;

export interface Underwear {
  readonly id: number;
  /** 0: impoluto. */
  dirt: number;
}

export interface LaundryOptions {
  difficulty: Difficulty;
  variant: number;
  durationMs: number;
  rng: Rng;
  width: number;
}

export function createLaundry({ difficulty, variant, durationMs, rng, width }: LaundryOptions) {
  const { count, moves } = LEVELS[difficulty];
  const line: Underwear[] = shuffled();
  const spacing = width / count;
  const worsens = VARIANTS[variant]!.worsens;
  let victim: Underwear | undefined;
  let worsened = false;
  let elapsedMs = 0;
  let held: { item: Underwear; x: number; grab: number } | undefined;
  let drops = 0;
  let result: MicrogameResult | undefined;

  function shuffled(): Underwear[] {
    const list = Array.from({ length: count }, (_, id): Underwear => ({ id, dirt: id }));
    do {
      for (let i = count - 1; i > 0; i--) {
        const j = randomInt(rng, 0, i);
        [list[i], list[j]] = [list[j]!, list[i]!];
      }
    } while (movesLeft(list) !== moves);
    return list;
  }

  const slotX = (slot: number) => (slot + 0.5) * spacing;
  const slotAt = (x: number) => Math.min(count - 1, Math.max(0, Math.floor(x / spacing)));
  const checkWin = () => {
    if (result || held || movesLeft(line) > 0) return;
    const timeLeftMs = durationMs - elapsedMs;
    result = {
      success: true,
      score: Math.round(60 + (40 * timeLeftMs) / durationMs),
      timeLeftMs,
    };
  };

  return {
    /** De izquierda a derecha. */
    line: line as readonly Readonly<Underwear>[],
    slotX,
    get held() {
      return held && { id: held.item.id, x: held.x };
    },
    get drops() {
      return drops;
    },
    /** El que se está manchando o se acaba de manchar. */
    get victim() {
      return victim?.id;
    },
    get worsened() {
      return worsened;
    },
    get result() {
      return result;
    },
    press({ x }: Point) {
      if (result) return;
      const slot = slotAt(x);
      held = { item: line[slot]!, x: slotX(slot), grab: x - slotX(slot) };
    },
    /** Los demás le hacen hueco sobre la marcha. */
    drag({ x }: Point) {
      if (result || !held) return;
      held.x = Math.min(slotX(count - 1), Math.max(slotX(0), x - held.grab));
      const from = line.indexOf(held.item);
      const to = slotAt(held.x);
      if (from !== to) line.splice(to, 0, line.splice(from, 1)[0]!);
    },
    release() {
      if (!held) return;
      held = undefined;
      drops++;
      checkWin();
    },
    update(dtMs: number) {
      if (result) return;
      elapsedMs = Math.min(elapsedMs + dtMs, durationMs);
      const worsensAtMs = durationMs * WORSENS_AT;
      if (worsens && !victim && elapsedMs >= worsensAtMs - WARNING_MS) {
        // El peor no puede ir a más, y mancharse no puede dejarlos en orden: nadie gana sin tocar nada.
        const settles = (item: Underwear) =>
          movesLeft(line.map((other) => (other === item ? { ...item, dirt: count } : other))) === 0;
        const candidates = line.filter((item) => item.dirt < count - 1 && !settles(item));
        if (candidates.length > 0) victim = pick(rng, candidates);
      }
      if (victim && !worsened && elapsedMs >= worsensAtMs) {
        victim.dirt = count;
        worsened = true;
        checkWin();
      }
      if (!result && elapsedMs === durationMs) {
        result = { success: false, score: 0, timeLeftMs: 0 };
      }
    },
  };
}

/** Los que hay que mover como poco: todos menos la fila más larga que ya va en orden. */
export function movesLeft(line: readonly Readonly<Underwear>[]): number {
  const best = line.map(() => 1);
  line.forEach(({ dirt }, i) => {
    for (let j = 0; j < i; j++) {
      if (line[j]!.dirt < dirt) best[i] = Math.max(best[i]!, best[j]! + 1);
    }
  });
  return line.length - Math.max(...best);
}

export type Laundry = ReturnType<typeof createLaundry>;
