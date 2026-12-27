import { MICROGAME, RUSH, TEMPO, type MicrogameZone } from '../../config';
import type { Attempt } from '../../core/shop';
import { createRng } from '../../core/rng';
import { planMicrogame, type MicrogameOrder } from '../../microgames/launch';
import type { Difficulty, MicrogameDefinition } from '../../microgames/types';
import type { MicrogameLaunch } from '../../scenes/MicrogameScene';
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

/** Cómo ha ido un paso, para el registro de la jornada. */
export interface StepReport {
  attempt: Attempt;
  /** `null`: se cortó desde fuera. */
  success: boolean | null;
  playedMs: number;
  durationMs: number;
  difficulty: Difficulty;
  speed: number;
}

/** Un nivel fijo, o la parte de los pasos (de 0 a 1) que sale en el nivel 2. */
export type StepDifficulty = Difficulty | { hardShare: number };

/** Con su propia semilla por intento: el sorteo no altera los clientes ni los pedidos. */
const levelOf = (
  difficulty: StepDifficulty,
  seed: string,
  { id, step }: Attempt,
  rush: boolean,
): Difficulty => {
  if (typeof difficulty === 'number') return difficulty;
  if (rush && RUSH.level3.includes(step)) return 3;
  return createRng(`${seed}/nivel-${id}`).next() < difficulty.hardShare ? 2 : 1;
};

export interface MicrogameLauncherOptions {
  microgames: readonly MicrogameDefinition[];
  seed: string;
  difficulty: StepDifficulty;
  speed: number;
  /** El ritmo al que va el jugador (`core/tempo.ts`); multiplica a `speed`. */
  tempo?(): number;
  /** Por defecto, la de la tienda. */
  zone?: MicrogameZone;
  /** Si es hora punta: los pasos de `RUSH.level3` salen en el nivel 3, salvo con un nivel fijo. */
  isRush?(): boolean;
  /** Abre y cierra la pantalla: se inyectan para poder probar esto sin Phaser. */
  open(launch: MicrogameLaunch): void;
  stop(): void;
  report?(step: StepReport): void;
}

/**
 * Abre el microjuego de cada paso que pide la tienda. Si no se puede abrir, el paso se da por fallado:
 * la tienda nunca se queda esperando a una pantalla que no existe.
 */
export function createMicrogameLauncher({
  microgames,
  seed,
  difficulty,
  speed,
  zone = 'normal',
  tempo = () => 1,
  isRush = () => false,
  open,
  stop,
  report,
}: MicrogameLauncherOptions): StepLauncher {
  let busy = false;
  let aborted = false;
  /** Pasos sin microjuego ya avisados, para no repetirlo en cada intento. */
  const missing = new Set<string>();

  return {
    get busy() {
      return busy;
    },
    launch({ attempt, kind, settle }) {
      const definition = microgames.find(({ id }) => id === attempt.step);
      if (!definition) {
        if (!missing.has(attempt.step)) {
          missing.add(attempt.step);
          console.error(`No hay microjuego para el paso "${attempt.step}"`);
        }
        settle(false);
        return;
      }
      const rush = isRush();
      const level = levelOf(difficulty, seed, attempt, rush);
      const order: MicrogameOrder = {
        product: attempt.product,
        difficulty: level,
        // A los de nivel 3 no se les suma nada: ya se acaban con décimas de sobra.
        speed:
          level === 3 ? speed : speed * Math.min(TEMPO.maxSpeed, tempo() * (rush ? RUSH.speed : 1)),
        zone,
        seed: `${seed}/intento-${attempt.id}`,
      };
      const failed = (error: unknown) => {
        busy = false;
        console.error(`El microjuego ${definition.id} no se ha podido abrir`, error);
        settle(false);
      };
      try {
        // Lo mismo que calculará la escena: si va a fallar, que sea aquí.
        const { durationMs } = planMicrogame(definition, order);
        busy = true;
        aborted = false;
        open({
          ...order,
          definition,
          // Un imprevisto no se espera: su instrucción se ve entera, vaya donde vaya.
          introMs: attempt.incident ? MICROGAME.introMs : INTRO_MS[kind],
          settle: (success, playedMs) => {
            report?.({
              attempt,
              success: aborted ? null : success,
              playedMs,
              durationMs,
              difficulty: order.difficulty,
              speed: order.speed,
            });
            return resultStyle(settle(success));
          },
          onClosed: () => (busy = false),
        });
      } catch (error) {
        failed(error);
      }
    },
    abort() {
      if (!busy) return;
      aborted = true;
      stop();
    },
  };
}
