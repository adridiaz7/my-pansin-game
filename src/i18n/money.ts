/**
 * El dinero, como se ve: en el pueblo de Pansin la inflación ha hecho estragos (PLAN, T1B.33). Por dentro el
 * juego cuenta en unidades pequeñas; solo al pintarlas se multiplican. Todo lo que se lee pasa por aquí.
 */
export const INFLATION = 10_000;

/** 2600 → «26.000.000». A mano y no con `Intl`: en español, `Intl` no pone el punto en los de cuatro cifras. */
export const money = (amount: number): string =>
  String(Math.round(amount * INFLATION)).replace(/\B(?=(\d{3})+$)/g, '.');
