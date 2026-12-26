/**
 * El intermedio y el bis de un juego de jefe, sin saber de cuál ni de Phaser. Envuelve su pelea: para el
 * reloj en el intermedio y, si se gana con tiempo de sobra, retiene el `bossEnded` hasta que acaba el bis.
 * La tienda no se entera: ve una pelea que dura más y paga más.
 */
import type { BossEvents, BossFight, BossResult } from '../../core/boss';
import { createEventBus, type EventBus } from '../../core/events';

/**
 * `guardMs`: hasta aquí no se salta. `calmMs`: el toque que salta ha de llevar este rato sin otro antes,
 * para que quien viene machacando no se lo pierda.
 */
interface SkipRules {
  guardMs: number;
  calmMs: number;
}

export interface ShowRules {
  intermission: { enabled: boolean; durationMs: number } & SkipRules;
  /** `introMs`: lo que se anuncia, con el reloj parado. `minLeftMs`: con menos, no hay bis. */
  encore: { enabled: boolean; introMs: number; minLeftMs: number; maxCoins: number } & SkipRules;
}

/** Para quitar cualquiera de los dos, su `enabled` a `false`. */
export const SHOW: ShowRules = {
  intermission: { enabled: true, durationMs: 6_000, guardMs: 600, calmMs: 300 },
  encore: {
    enabled: true,
    introMs: 5_000,
    guardMs: 1_200,
    calmMs: 300,
    minLeftMs: 5_000,
    maxCoins: 40,
  },
};

/** `fight`: el juego del jefe. `announce`: el «¡Otra!». `encore`: el bis. */
export type ShowStage = 'fight' | 'intermission' | 'announce' | 'encore' | 'done';

export type Fight = BossFight & { readonly phase: string };

export interface Show {
  /** El bus para la pelea envuelta: los trozos pasan a la tienda y el final se queda aquí. */
  readonly bus: EventBus<BossEvents>;
  readonly stage: ShowStage;
  /** Lo que lleva la etapa en curso (no cuenta en `fight`). */
  readonly stageMs: number;
  /** Si un toque ya puede saltar el intermedio o el anuncio del bis (salvo que se venga machacando). */
  readonly skippable: boolean;
  /** Monedas ganadas en el bis. */
  readonly extra: number;
  readonly rules: ShowRules;
  /** El juego llega a su final: se llama una vez, justo antes. */
  intermission(): void;
  /** Un toque del jugador. `true` si era del espectáculo y el juego no debe hacerle caso. */
  tap(): boolean;
  /** Algo atrapado en el bis. */
  earn(coins: number): void;
  /** La pelea que ve la tienda. `bis`: lo que se mueve mientras dura. */
  fight(inner: Fight, bis: { advance(ms: number): void }): Fight;
}

/** La pelea se le da en trozos así: que un salto grande no la lleve más allá del intermedio. */
const SLICE_MS = 20;
const EPSILON = 1e-6;

export function createShow({
  bus: shop,
  rules = SHOW,
}: {
  bus: EventBus<BossEvents>;
  rules?: ShowRules;
}): Show {
  const bus = createEventBus<BossEvents>();
  let stage: ShowStage = 'fight';
  let stageMs = 0;
  let nowMs = 0;
  let tappedAt = -Infinity;
  let extra = 0;
  let encoreLeftMs = 0;
  /** Cómo quedó la pelea, y lo que por fin se le dice a la tienda. */
  let won: BossResult | null = null;
  let result: BossResult | null = null;

  const go = (next: ShowStage) => {
    stage = next;
    stageMs = 0;
  };
  const finish = (final: BossResult) => {
    result = final;
    go('done');
    shop.emit('bossEnded', final);
  };

  bus.on('pieceAdded', (data) => shop.emit('pieceAdded', data));
  bus.on('pieceEaten', (data) => shop.emit('pieceEaten', data));
  bus.on('bossEnded', (data) => {
    const { enabled, minLeftMs } = rules.encore;
    if (!enabled || !data.completed || data.leftMs < minLeftMs) return finish(data);
    won = data;
    encoreLeftMs = data.leftMs;
    go('announce');
  });

  /** Lo que se puede saltar, y a dónde lleva. */
  const pause = () => {
    if (stage === 'intermission') return { ...rules.intermission, next: 'fight' } as const;
    if (stage === 'announce') return { ...rules.encore, next: 'encore' } as const;
    return undefined;
  };
  const skippable = () => {
    const now = pause();
    return !!now && stageMs >= now.guardMs;
  };

  return {
    bus,
    rules,
    get stage() {
      return stage;
    },
    get stageMs() {
      return stageMs;
    },
    get skippable() {
      return skippable();
    },
    get extra() {
      return extra;
    },
    intermission() {
      if (stage === 'fight' && rules.intermission.enabled) go('intermission');
    },
    tap() {
      const sinceTapMs = nowMs - tappedAt;
      tappedAt = nowMs;
      if (stage === 'fight') return false;
      const now = pause();
      if (now && skippable() && sinceTapMs >= now.calmMs) go(now.next);
      return true;
    },
    earn(coins) {
      if (stage === 'encore') extra = Math.min(rules.encore.maxCoins, extra + coins);
    },
    fight(inner, bis) {
      /** Gasta como mucho `restMs` en la etapa en curso y devuelve lo gastado. */
      const step = (restMs: number) => {
        if (stage === 'fight') {
          const ms = Math.min(restMs, SLICE_MS);
          inner.advance(ms);
          return ms;
        }
        if (stage === 'encore') {
          const ms = Math.min(restMs, encoreLeftMs);
          encoreLeftMs -= ms;
          stageMs += ms;
          bis.advance(ms);
          if (encoreLeftMs <= EPSILON) {
            encoreLeftMs = 0;
            finish({ ...won!, coins: won!.coins + extra, leftMs: 0 });
          }
          return ms;
        }
        const length =
          stage === 'intermission' ? rules.intermission.durationMs : rules.encore.introMs;
        const ms = Math.min(restMs, length - stageMs);
        stageMs += ms;
        if (stageMs >= length - EPSILON) go(stage === 'intermission' ? 'fight' : 'encore');
        return ms;
      };

      return {
        get pieces() {
          return inner.pieces;
        },
        total: inner.total,
        get phase() {
          return stage === 'fight' || stage === 'done' ? inner.phase : stage;
        },
        get leftMs() {
          // `won` solo lo hay si ha habido bis: entonces manda su reloj.
          return won ? encoreLeftMs : inner.leftMs;
        },
        get result() {
          return result;
        },
        advance(dtMs) {
          if (!Number.isFinite(dtMs) || dtMs <= 0) return;
          for (let restMs = dtMs; restMs > EPSILON && stage !== 'done';) {
            const ms = step(restMs);
            restMs -= ms;
            nowMs += ms;
          }
        },
      };
    },
  };
}
