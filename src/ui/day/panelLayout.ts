import type { Rect } from '../coords';

/** Dónde van los botones del día, sin Phaser: así los tests saben dónde tocar. */

/** Botón de "Empezar de nuevo", al acabar la semana. */
export const RESTART_BUTTON: Rect = { x: 300, y: 436, width: 260, height: 80 };
/** Su confirmación, en el mismo panel. */
export const RESTART_CONFIRM: { erase: Rect; cancel: Rect } = {
  erase: { x: 230, y: 436, width: 190, height: 80 },
  cancel: { x: 440, y: 436, width: 190, height: 80 },
};

/** Bajo el papel; a su derecha está Pansin. */
const BUTTONS = { x: 124, y: 448, width: 516, height: 80, gap: 12 };

/** Los botones de la evaluación: con o sin "Copiar resumen". */
export function resultButtons(withCopy: boolean): { repeat: Rect; next: Rect; copy?: Rect } {
  const count = withCopy ? 3 : 2;
  const { x, y, height, gap } = BUTTONS;
  const width = (BUTTONS.width - (count - 1) * gap) / count;
  const at = (index: number): Rect => ({ x: x + index * (width + gap), y, width, height });
  return withCopy ? { repeat: at(0), copy: at(1), next: at(2) } : { repeat: at(0), next: at(1) };
}
