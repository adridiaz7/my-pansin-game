/** La pelea entera del pirata, sin Phaser: las señales, el intermedio antes del final y los aros del bis. */
import type { BossEvents } from '../../core/boss';
import type { EventBus } from '../../core/events';
import type { Rng } from '../../core/rng';
import { createShow } from '../shared/show';
import { createRings } from './encore';
import { createSmoke, type SmokeEvents } from './logic';

export function createPirata({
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
  const events = show.bus as EventBus<BossEvents & SmokeEvents>;
  const smoke = createSmoke({ bus: events, rng, speed });
  const rings = createRings({ rng, speed });
  events.on('finaleStarted', () => show.intermission());
  return { show, events, smoke, rings, fight: show.fight(smoke, rings) };
}
