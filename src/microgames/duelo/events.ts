/** Cómo va el duelo, para quien lo mire desde fuera. Sale por los eventos de la escena del microjuego. */
export const DUEL_FIGHT = 'duelo/pelea';

export interface DuelFight {
  /** Lo que lleva perdido el jefe, de 0 a 1. */
  damage: number;
  /** Lo fuerte que debe sonar su tema; `null`, todavía nada. */
  music: number | null;
}
