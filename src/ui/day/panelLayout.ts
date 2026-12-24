import { GAME_WIDTH } from '../../config';
import type { Rect } from '../coords';

/** Dónde van los botones del día, sin Phaser: así los tests saben dónde tocar. */

/** Botón de "Empezar de nuevo", al acabar la semana. */
export const RESTART_BUTTON: Rect = { x: 410, y: 320, width: 260, height: 80 };
/** Su confirmación, en el mismo panel. */
export const RESTART_CONFIRM: { erase: Rect; cancel: Rect } = {
  erase: { x: 355, y: 320, width: 185, height: 80 },
  cancel: { x: 555, y: 320, width: 185, height: 80 },
};

const BUTTON = { y: 396, width: 190, height: 80, gap: 15 };

/** Los botones de la evaluación, centrados: con o sin "Copiar resumen". */
export function resultButtons(withCopy: boolean): { repeat: Rect; next: Rect; copy?: Rect } {
  const count = withCopy ? 3 : 2;
  const total = count * BUTTON.width + (count - 1) * BUTTON.gap;
  const at = (index: number): Rect => ({
    x: (GAME_WIDTH - total) / 2 + index * (BUTTON.width + BUTTON.gap),
    y: BUTTON.y,
    width: BUTTON.width,
    height: BUTTON.height,
  });
  return withCopy ? { repeat: at(0), copy: at(1), next: at(2) } : { repeat: at(0), next: at(1) };
}
