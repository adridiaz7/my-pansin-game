/**
 * Bus de eventos tipado (ESPECIFICACIONES §4.3): el core avisa de lo que pasa sin conocer a quién.
 * `E` es el mapa de eventos: nombre → datos (`undefined` si no lleva).
 */
export interface EventBus<E extends object> {
  /** Se suscribe a un evento y devuelve la función que cancela la suscripción. */
  on<K extends keyof E>(event: K, handler: (data: E[K]) => void): () => void;
  /**
   * Avisa en el acto a los suscriptores que había al empezar. Si alguno lanza un error, se
   * ejecutan los demás y después se relanza (varios errores, en un `AggregateError`).
   */
  emit<K extends keyof E>(event: K, data: E[K]): void;
}

interface Subscription<T> {
  handler: (data: T) => void;
  active: boolean;
}

export function createEventBus<E extends object>(): EventBus<E> {
  const subscriptions: { [K in keyof E]?: Set<Subscription<E[K]>> } = {};

  return {
    on<K extends keyof E>(event: K, handler: (data: E[K]) => void) {
      const set = (subscriptions[event] ??= new Set<Subscription<E[K]>>());
      const subscription = { handler, active: true };
      set.add(subscription);
      return () => {
        subscription.active = false;
        set.delete(subscription);
      };
    },
    emit<K extends keyof E>(event: K, data: E[K]) {
      const errors: unknown[] = [];
      // Copia: las suscripciones nuevas no entran en esta emisión.
      for (const subscription of [...(subscriptions[event] ?? [])]) {
        if (!subscription.active) continue;
        try {
          subscription.handler(data);
        } catch (error) {
          errors.push(error);
        }
      }
      if (errors.length === 1) throw errors[0];
      if (errors.length > 1) {
        throw new AggregateError(errors, `Fallaron varios manejadores de "${String(event)}"`);
      }
    },
  };
}
