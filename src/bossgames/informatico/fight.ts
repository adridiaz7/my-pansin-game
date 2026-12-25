/** La pelea entera del informático, sin Phaser: el ramen, el intermedio antes del final y el bis. */
import type { BossEvents } from '../../core/boss';
import type { EventBus } from '../../core/events';
import type { Rng } from '../../core/rng';
import { createShow } from '../shared/show';
import { createCascade } from './encore';
import { createRamen, type RamenEvents, type RamenTexts } from './logic';

export function createInformatico({
  bus,
  rng,
  speed,
  texts,
}: {
  bus: EventBus<BossEvents>;
  rng: Rng;
  speed: number;
  texts: RamenTexts;
}) {
  const show = createShow({ bus });
  // El bus de la pelea, con los avisos que solo entiende este juego.
  const events = show.bus as EventBus<BossEvents & RamenEvents>;
  const ramen = createRamen({ bus: events, rng, speed, texts });
  const cascade = createCascade({ rng, speed, texts: texts.popups.length });
  // El último trozo es el que abre las preguntas.
  events.on('pieceAdded', ({ pieces }) => {
    if (pieces === ramen.total) show.intermission();
  });
  return { show, events, ramen, cascade, fight: show.fight(ramen, cascade) };
}
