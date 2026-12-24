import type { InputSource, PointerPosition } from '../core/input';

/**
 * El dedo que ya estaba puesto durante el cartel. Su pulsación llega antes de `start()`, cuando aún no se
 * juega; sin recordarla, habría que levantarlo y volver a tocar. Para los microjuegos de arrastrar: en los
 * de tocar o machacar, una pulsación regalada al empezar sería un toque que nadie ha dado.
 */
export interface HeldPointer {
  /** Deja de escuchar y devuelve el dedo puesto, si lo hay, donde está ahora. */
  take(): PointerPosition | undefined;
}

export function trackHeld(input: InputSource): HeldPointer {
  let held: PointerPosition | undefined;
  const offs = [
    input.on('pointerDown', (data) => (held ??= data)),
    input.on('pointerMove', (data) => {
      if (held?.pointerId === data.pointerId) held = data;
    }),
    input.on('pointerUp', ({ pointerId }) => {
      if (held?.pointerId === pointerId) held = undefined;
    }),
  ];
  return {
    take() {
      for (const off of offs.splice(0)) off();
      const taken = held;
      held = undefined;
      return taken;
    },
  };
}
