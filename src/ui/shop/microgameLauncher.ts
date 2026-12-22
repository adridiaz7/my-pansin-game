import type * as Phaser from 'phaser';
import { MICROGAME } from '../../config';
import type { MicrogameDefinition } from '../../microgames/types';
import { openMicrogame } from '../../scenes/MicrogameScene';
import type { StepKind, StepLauncher, StepOutcome } from './orderRunner';

const INTRO_MS: Record<StepKind, number> = {
  first: MICROGAME.introMs,
  next: MICROGAME.chain.nextIntroMs,
  retry: MICROGAME.chain.retryIntroMs,
};

const resultStyle = (outcome: StepOutcome | undefined) => {
  if (outcome === 'next') return { outcomeMs: MICROGAME.chain.nextOutcomeMs, compact: true };
  if (outcome === 'retry') return { outcomeMs: MICROGAME.chain.retryOutcomeMs, compact: false };
  return { outcomeMs: MICROGAME.outcomeMs, compact: false };
};

/** Abre en `MicrogameScene` el microjuego de cada paso que pide la tienda. */
export function createMicrogameLauncher(
  game: Phaser.Game,
  microgames: readonly MicrogameDefinition[],
  seed: string,
): StepLauncher {
  let busy = false;
  return {
    get busy() {
      return busy;
    },
    launch({ attempt, kind, settle }) {
      const definition = microgames.find(({ id }) => id === attempt.step);
      if (!definition) {
        console.error(`No hay microjuego para el paso "${attempt.step}"`);
        settle(false);
        return;
      }
      busy = true;
      openMicrogame(game, {
        definition,
        product: attempt.product,
        // Fijos hasta que la jornada traiga su curva de dificultad (T1.10).
        difficulty: 1,
        speed: 1,
        rush: false,
        seed: `${seed}/intento-${attempt.id}`,
        introMs: INTRO_MS[kind],
        settle: (success) => resultStyle(settle(success)),
        onClosed: () => (busy = false),
      });
    },
    abort() {
      if (busy) game.scene.stop('microgame');
    },
  };
}
