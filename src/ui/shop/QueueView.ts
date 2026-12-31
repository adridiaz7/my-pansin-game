import * as Phaser from 'phaser';
import { COUNTER_TOP } from '../../config';
import type { ClientTypeId, DrawnClientId } from '../../core/clients';
import type { ClientArt } from '../client/clientArt';
import { ClientView } from '../client/ClientView';
import type { Actor } from './queueModel';

/** Pinta a los clientes que dice el modelo: crea y destruye sus vistas según entran y salen. */
export class QueueView {
  private readonly views = new Map<number, ClientView>();

  constructor(
    private readonly scene: Phaser.Scene,
    /** Los que no tienen dibujos propios se los tiene que dar quien los use. */
    private readonly art: Readonly<Record<DrawnClientId, ClientArt>> &
      Partial<Record<ClientTypeId, ClientArt>>,
    private readonly depth: number,
  ) {}

  /** Textura que se está viendo de un cliente, para los tests. */
  texture(id: number): string | undefined {
    return this.views.get(id)?.texture;
  }

  update(actors: readonly Actor[], timeMs: number): void {
    const present = new Set(actors.map(({ id }) => id));
    for (const [id, view] of this.views) {
      if (present.has(id)) continue;
      view.destroy();
      this.views.delete(id);
    }
    for (const { id, type, mood, x, drop, swayX, leaving } of actors) {
      let view = this.views.get(id);
      if (!view) {
        view = new ClientView(this.scene, this.art[type]!, x, COUNTER_TOP.normal);
        this.views.set(id, view.setDepth(this.depth));
      }
      // Quien se hunde queda detrás del que ocupa su sitio.
      if (leaving === 'lost') view.setDepth(this.depth - 1);
      // El desfase evita que todos respiren a la vez.
      view.update({
        mood,
        served: leaving === 'served',
        drop,
        swayX,
        centerX: x,
        timeMs: timeMs + id * 370,
      });
    }
  }
}
