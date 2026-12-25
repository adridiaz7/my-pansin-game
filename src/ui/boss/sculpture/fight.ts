/** La pelea entera del alcalde, sin Phaser: la estatua, el intermedio antes de la sábana y las palomas. */
import { createShow } from '../../../bossgames/shared/show';
import type { BossEvents } from '../../../core/boss';
import type { EventBus } from '../../../core/events';
import type { Rng } from '../../../core/rng';
import { createSculpture, type SculptureEvents } from '../../../core/sculpture';
import { createDoves } from './encore';

export function createMayor({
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
  const events = show.bus as EventBus<BossEvents & SculptureEvents>;
  const sculpture = createSculpture({ bus: events, rng, speed });
  const doves = createDoves({ rng, speed });
  // La última parte deja la sábana puesta: antes de tirar, el discurso.
  events.on('pieceAdded', () => {
    if (sculpture.phase === 'sheet') show.intermission();
  });
  const wrapped = show.fight(sculpture, doves);
  /** Lo que ve la tienda, más lo que hace falta mirar y tocar de la estatua. */
  const fight = {
    get phase() {
      return wrapped.phase;
    },
    get pieces() {
      return wrapped.pieces;
    },
    total: wrapped.total,
    get leftMs() {
      return wrapped.leftMs;
    },
    get result() {
      return wrapped.result;
    },
    advance: (ms: number) => wrapped.advance(ms),
    done: sculpture.done,
    // Para mirarlas desde las pruebas.
    doves,
    get order() {
      return sculpture.order;
    },
    get hits() {
      return sculpture.hits;
    },
    get marks() {
      return sculpture.marks;
    },
    get hand() {
      return sculpture.hand;
    },
    get stunned() {
      return sculpture.stunned;
    },
    get pulled() {
      return sculpture.pulled;
    },
    hit: (id: number) => sculpture.hit(id),
    slap: () => sculpture.slap(),
    pull: (px: number) => sculpture.pull(px),
  };
  return { show, events, sculpture, doves, fight };
}
