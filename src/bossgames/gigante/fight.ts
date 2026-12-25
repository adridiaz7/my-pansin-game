/** La pelea entera del gigante, sin Phaser: la partida, el intermedio antes del final y la lluvia de dados. */
import type { BossEvents } from '../../core/boss';
import type { EventBus } from '../../core/events';
import type { Rng } from '../../core/rng';
import { createShow } from '../shared/show';
import { createHoard } from './encore';
import { createTable, type TableEvents } from './logic';

export function createGigante({
  bus,
  rng,
  speed,
}: {
  bus: EventBus<BossEvents>;
  rng: Rng;
  speed: number;
}) {
  const show = createShow({ bus });
  // El bus de la pelea, con los avisos que solo entiende este juego.
  const events = show.bus as EventBus<BossEvents & TableEvents>;
  const table = createTable({ bus: events, rng, speed });
  const hoard = createHoard({ rng, speed });
  events.on('finaleStarted', () => show.intermission());
  return { show, events, table, hoard, fight: show.fight(table, hoard) };
}
