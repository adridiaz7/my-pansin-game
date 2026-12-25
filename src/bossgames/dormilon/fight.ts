/** La pelea entera del dormilón, sin Phaser: los sueños, el intermedio antes de los despertadores y las ovejas. */
import type { BossEvents } from '../../core/boss';
import type { EventBus } from '../../core/events';
import type { Rng } from '../../core/rng';
import { createShow } from '../shared/show';
import { createSheep } from './encore';
import { createSleeper, type SleeperEvents } from './logic';

export function createNight({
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
  const events = show.bus as EventBus<BossEvents & SleeperEvents>;
  const sleeper = createSleeper({ bus: events, rng, speed });
  const sheep = createSheep({ rng, speed });
  events.on('finaleStarted', () => show.intermission());
  return { show, events, sleeper, sheep, fight: show.fight(sleeper, sheep) };
}
