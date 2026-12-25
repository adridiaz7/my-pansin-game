/**
 * En qué momento del día está la pantalla: presentación, servicio, el jefe (su presentación y la pelea),
 * rematando (se deja ver el último resultado) y evaluación. Las reglas del día son de `core/day.ts`.
 */
export type DayScreen = 'intro' | 'service' | 'bossIntro' | 'boss' | 'wrapUp' | 'results';

export interface DayFlow {
  readonly phase: DayScreen;
  /** En la evaluación, si ya se atiende a los botones. */
  readonly canPress: boolean;
  open(): void;
  /** La tienda se ha vaciado y viene el jefe. */
  bossArrives(): void;
  /** Se acabó su presentación, o se ha saltado: cuánto dura lo dice `boss/cinematic.ts`. */
  fight(): void;
  /** Ya se ha visto la despedida del jefe: no esperar a la evaluación más de `leftMs`. */
  skipOutro(leftMs?: number): void;
  /** El día ha acabado según el core. */
  end(): void;
  /** `busy`: aún hay un microjuego en pantalla. */
  advance(dtMs: number, busy: boolean): void;
}

export function createDayFlow({
  intro,
  pressGuardMs,
  bossOutroMs,
}: {
  intro: boolean;
  /** Tiempo en la evaluación en el que no se atiende a los toques: se llega machacando. */
  pressGuardMs: number;
  /** Cuánto se ve cómo ha acabado el jefe antes de la evaluación. */
  bossOutroMs: number;
}): DayFlow {
  let phase: DayScreen = intro ? 'intro' : 'service';
  let resultsMs = 0;
  /** Lo que falta para que acabe la despedida del jefe. */
  let waitMs = 0;

  return {
    get phase() {
      return phase;
    },
    get canPress() {
      return phase === 'results' && resultsMs >= pressGuardMs;
    },
    open() {
      if (phase === 'intro') phase = 'service';
    },
    bossArrives() {
      if (phase === 'service') phase = 'bossIntro';
    },
    fight() {
      if (phase === 'bossIntro') phase = 'boss';
    },
    skipOutro(leftMs = 0) {
      if (phase === 'wrapUp') waitMs = Math.min(waitMs, leftMs);
    },
    end() {
      if (phase !== 'service' && phase !== 'boss') return;
      waitMs = phase === 'boss' ? bossOutroMs : 0;
      phase = 'wrapUp';
    },
    advance(dtMs, busy) {
      if (phase === 'results') resultsMs += dtMs;
      if (phase !== 'wrapUp' || busy) return;
      waitMs -= dtMs;
      if (waitMs <= 0) phase = 'results';
    },
  };
}
