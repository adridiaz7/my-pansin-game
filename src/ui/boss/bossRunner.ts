import type { Boss } from '../../core/boss';
import type { StepKind, StepLauncher, StepOutcome } from '../shop/orderRunner';

/**
 * Como el camarero (`orderRunner`), pero para el jefe: lanza un microjuego tras otro sin que nadie toque
 * nada, hasta completar su objeto o agotar el tiempo. No conoce Phaser.
 */
export interface BossRunner {
  /** Pasa tiempo de pelea. */
  tick(dtMs: number): void;
}

/** El jefe no está en la cola: sus pasos no son de ningún cliente. */
const NO_CUSTOMER = 0;

export function createBossRunner({
  boss,
  launcher,
}: {
  boss: Boss;
  launcher: StepLauncher;
}): BossRunner {
  let failed = false;

  const settle = (id: number, success: boolean): StepOutcome | undefined => {
    if (!boss.resolveStep(id, success)) return undefined;
    failed = !success;
    if (boss.result) return 'done';
    return success ? 'next' : 'retry';
  };

  const launchNext = () => {
    const attempt = boss.startStep();
    if (!attempt) return;
    const kind: StepKind = failed ? 'retry' : boss.stepIndex === 0 ? 'first' : 'next';
    launcher.launch({
      attempt: { ...attempt, customerId: NO_CUSTOMER, incident: false },
      kind,
      settle: (success) => settle(attempt.id, success),
    });
  };

  return {
    tick(dtMs) {
      if (boss.result) return;
      const playing = boss.attempt !== null;
      boss.advance(dtMs);
      // `advance` puede acabar la pelea con un microjuego en pantalla.
      if (boss.result as Boss['result']) {
        if (playing) launcher.abort();
      } else if (!playing && !launcher.busy) launchNext();
    },
  };
}
