import { PRACTICE, SHOP } from '../../config';
import type { EventBus } from '../../core/events';
import type { Shop, ShopEvents } from '../../core/shop';
import type { OrderRunnerDeps } from '../shop/orderRunner';

/** De cuánto en cuánto se mira si alguien está a punto de hartarse. */
const SLICE_MS = 50;

/**
 * Los pedidos guiados de la historia: una tienda normal a la que se le quitan las presiones, sin tocar sus
 * reglas. Con un cliente, la paciencia no corre. Con dos (la práctica) sí, y deprisa, para verles la cara;
 * pero se para antes de que se vayan. Los fallos nunca cuentan: el intento sigue abierto y se repite.
 */
export function createGuidedOrder(
  shop: Shop,
  bus: EventBus<ShopEvents>,
  customers = 1,
): Pick<OrderRunnerDeps, 'shop' | 'advance' | 'resolveStep'> {
  // Llegan los que tienen que llegar, y nadie más.
  shop.advance(SHOP.firstArrivalMs);
  while (shop.customers.length < customers) {
    shop.startRush();
    shop.advance(1);
  }
  shop.closeDoors();

  return {
    shop: {
      get customers() {
        return shop.customers;
      },
      // Tras un fallo sigue abierto el mismo intento: la tienda no daría otro.
      startStep: () => shop.attempt ?? shop.startStep(),
      choose: () => false,
    },
    advance(dtMs) {
      if (customers === 1) return;
      const { patienceSpeed, patienceFloor } = PRACTICE;
      for (let leftMs = dtMs * patienceSpeed; leftMs > 0; leftMs -= SLICE_MS) {
        const patience = shop.customers.map(({ patienceRatio }) => patienceRatio);
        if (Math.min(1, ...patience) <= patienceFloor) return;
        shop.advance(Math.min(leftMs, SLICE_MS));
      }
    },
    resolveStep(attemptId, success) {
      if (success) return shop.resolveStep(attemptId, true);
      const attempt = shop.attempt;
      const customer = shop.customers[0];
      if (!customer || attempt?.id !== attemptId || attempt.incident) return false;
      // El aviso que daría la tienda: con él, el camarero sabe que toca un reintento.
      bus.emit('stepFailed', { customer, step: attempt.step });
      return true;
    },
  };
}
