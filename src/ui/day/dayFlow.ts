/**
 * En qué momento del día está la pantalla: presentación, servicio, rematando (se deja ver el último
 * resultado) y evaluación. Las reglas del día son de `core/day.ts`.
 */
export type DayScreen = 'intro' | 'service' | 'wrapUp' | 'results';

export interface DayFlow {
  readonly phase: DayScreen;
  /** En la evaluación, si ya se atiende a los botones. */
  readonly canPress: boolean;
  open(): void;
  /** El día ha acabado según el core. */
  end(): void;
  /** `busy`: aún hay un microjuego en pantalla. */
  advance(dtMs: number, busy: boolean): void;
}

export function createDayFlow({
  intro,
  pressGuardMs,
}: {
  intro: boolean;
  /** Tiempo en la evaluación en el que no se atiende a los toques: se llega machacando. */
  pressGuardMs: number;
}): DayFlow {
  let phase: DayScreen = intro ? 'intro' : 'service';
  let resultsMs = 0;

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
    end() {
      if (phase === 'service') phase = 'wrapUp';
    },
    advance(dtMs, busy) {
      if (phase === 'results') resultsMs += dtMs;
      else if (phase === 'wrapUp' && !busy) phase = 'results';
    },
  };
}
