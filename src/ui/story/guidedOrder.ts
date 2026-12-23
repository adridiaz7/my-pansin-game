import { SHOP } from '../../config';
import type { EventBus } from '../../core/events';
import type { Shop, ShopEvents } from '../../core/shop';
import type { OrderRunnerDeps } from '../shop/orderRunner';

/**
 * El pedido guiado de la historia: una tienda normal a la que se le quitan las dos presiones, sin tocar
 * sus reglas. La paciencia solo baja al pasar el tiempo o al fallar, así que ni se le pasa el tiempo ni
 * se le cuentan los fallos: el intento sigue abierto y se vuelve a lanzar.
 */
export function createGuidedOrder(
  shop: Shop,
  bus: EventBus<ShopEvents>,
): Pick<OrderRunnerDeps, 'shop' | 'advance' | 'resolveStep'> {
  // Llega la clienta, y ahí se para el tiempo de la tienda.
  shop.advance(SHOP.firstArrivalMs);

  return {
    shop: {
      get customers() {
        return shop.customers;
      },
      // Tras un fallo sigue abierto el mismo intento: la tienda no daría otro.
      startStep: () => shop.attempt ?? shop.startStep(),
      choose: () => false,
    },
    advance() {},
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
