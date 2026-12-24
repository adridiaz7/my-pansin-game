/**
 * Qué está desbloqueado cada día (GDD §8.3): la tienda se vuelve más absurda a lo largo de la semana.
 * Los días están en `UNLOCK_DAY` (config); aquí solo se consultan.
 */

type FromDay<T extends string> = Readonly<Record<T, number>>;

/** Lo que ya puede salir ese día. */
export const unlockedOn = <T extends string>(
  day: number,
  ids: readonly T[],
  fromDay: FromDay<T>,
): T[] => ids.filter((id) => fromDay[id] <= day);

/** Lo del último desbloqueo. Los días que no traen nada, lo más nuevo sigue siendo lo anterior. */
export function newestOn<T extends string>(
  day: number,
  ids: readonly T[],
  fromDay: FromDay<T>,
): T[] {
  const available = unlockedOn(day, ids, fromDay);
  const latest = Math.max(...available.map((id) => fromDay[id]));
  return available.filter((id) => fromDay[id] === latest);
}
