/** La pelea entera del bohemio, sin Phaser: el cubo, el intermedio antes del final y la bandada del bis. */
import type { BossEvents } from '../../core/boss';
import type { EventBus } from '../../core/events';
import type { Rng } from '../../core/rng';
import { createShow } from '../shared/show';
import { createFlock } from './encore';
import { createChicken, type ChickenEvents } from './logic';

export function createBohemio({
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
  const events = show.bus as EventBus<BossEvents & ChickenEvents>;
  const chicken = createChicken({ bus: events, rng, speed });
  const birds = createFlock({ rng, speed });
  events.on('finaleStarted', () => show.intermission());
  return { show, events, chicken, birds, fight: show.fight(chicken, birds) };
}
