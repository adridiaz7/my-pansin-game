import type { WindUp } from '../cazar/logic';
import type { Point } from '../pointerGame';

/**
 * Por aquí el juego cuenta cómo va la pelea: `scene.events.emit(COMMANDER_FIGHT, estado)`. El microjuego no
 * puede dibujar fuera de su zona, así que los puños y la cara del comandante los mueve quien escuche.
 */
export const COMMANDER_FIGHT = 'commander-fight';

export interface CommanderFight {
  windUp: WindUp | undefined;
  thrown: number;
  slams: number;
  mistakes: number;
  caught: number;
  /** Bollos que hay que cazar: con todos, cae. */
  total: number;
  /** El último toque, en la pantalla: de ahí sale el bollo que se le devuelve. */
  touch: Point;
}
