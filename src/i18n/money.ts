/**
 * El dinero, como se ve en la historia: en el pueblo de Pansin la inflación ha hecho estragos (PLAN, T1B.33). Por dentro el
 * juego cuenta en unidades pequeñas; solo al pintarlas se multiplican. Todo lo que se lee pasa por
 * aquí: la historia, por `money`, y el infinito, por `coins`.
 */
export const INFLATION = 10_000;

/** En otras dimensiones no hay inflación: un pedido de 8 suma 8. */
export const coins = (amount: number): string => withDots(amount);

/** 2600 → «26.000.000». */
export const money = (amount: number): string => withDots(amount * INFLATION);

/** A mano y no con `Intl`: en español, `Intl` no pone el punto en los de cuatro cifras. */
const withDots = (amount: number): string =>
  String(Math.round(amount)).replace(/\B(?=(\d{3})+$)/g, '.');
