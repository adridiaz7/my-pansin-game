import { STORY } from '../../config';
import type { StoryStep } from './storySteps';

/** Por dónde va la historia y qué hace cada toque. No pinta nada. */
export interface StoryPlayer {
  /** El paso en pantalla; `null` cuando se ha acabado. */
  readonly step: StoryStep | null;
  /** Cuántas onomatopeyas del paso se ven ya. */
  readonly visibleSounds: number;
  /** true si se ha acabado porque el jugador la ha saltado. */
  readonly skipped: boolean;
  /** Pasa tiempo de juego. */
  advance(dtMs: number): void;
  /** Un toque; `option` es la respuesta tocada, si se ha tocado alguna. */
  tap(option?: 0 | 1): void;
  /** La abuela ya está servida. */
  finishGuidedOrder(): void;
  /** La escena ha terminado, o la han saltado: sigue la historia. */
  finishCutscene(): void;
  skip(): void;
}

export function createStoryPlayer(steps: readonly StoryStep[]): StoryPlayer {
  let index = 0;
  let elapsedMs = 0;
  let allShown = false;
  let skipped = false;

  const current = () => (skipped ? null : (steps[index] ?? null));

  const soundCount = () => {
    const step = current();
    return step?.kind === 'show' ? (step.sounds?.length ?? 0) : 0;
  };

  const visibleSounds = () => {
    const total = soundCount();
    if (allShown) return total;
    return Math.min(total, 1 + Math.floor(elapsedMs / STORY.soundStaggerMs));
  };

  const next = () => {
    index++;
    elapsedMs = 0;
    allShown = false;
  };

  return {
    get step() {
      return current();
    },
    get visibleSounds() {
      return visibleSounds();
    },
    get skipped() {
      return skipped;
    },
    advance(dtMs) {
      if (Number.isFinite(dtMs) && dtMs > 0) elapsedMs += dtMs;
      const step = current();
      if (step?.kind === 'show' && step.autoMs !== undefined && elapsedMs >= step.autoMs) next();
    },
    tap(option) {
      const step = current();
      const waits = !step || step.kind === 'guidedOrder' || step.kind === 'cutscene';
      if (waits || elapsedMs < (step.guardMs ?? STORY.tapGuardMs)) return;
      // El primer toque enseña lo que falta por salir; el siguiente, avanza.
      if (visibleSounds() < soundCount()) {
        allShown = true;
        elapsedMs = 0;
        return;
      }
      if (step.kind === 'choice' && option === undefined) return;
      next();
    },
    finishGuidedOrder() {
      if (current()?.kind === 'guidedOrder') next();
    },
    finishCutscene() {
      if (current()?.kind === 'cutscene') next();
    },
    skip() {
      skipped = current() !== null;
    },
  };
}

/** La historia sale al empezar la partida por el primer día, salvo en las páginas de prueba. */
export function shouldPlayStory({
  wanted,
  intro,
  day,
  freePlay,
}: {
  /** false con `?historia=0`. */
  wanted: boolean;
  /** false con `?intro=0`. */
  intro: boolean;
  day: number;
  freePlay: boolean;
}): boolean {
  return wanted && intro && day === 1 && !freePlay;
}
