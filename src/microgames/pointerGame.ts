import type { PointerPosition, SimulatedInput } from '../core/input';
import { trackHeld } from './heldPointer';
import type { MicrogameContext, MicrogameInstance, MicrogameResult } from './types';

/**
 * Une la lógica y la vista de un microjuego que se juega con un solo dedo. Todos hacían lo mismo a mano:
 * quedarse con el primer dedo, pasar a medidas de la zona, avisar de los cambios y resolver una sola vez.
 */

export interface Point {
  x: number;
  y: number;
}

/** Las reglas. Las posiciones le llegan en píxeles de la zona. */
export interface PointerLogic {
  readonly result: MicrogameResult | undefined;
  update(dtMs: number): void;
  press(at: Point): void;
  drag(at: Point): void;
  release(): void;
}

/** La mano del bot, también en píxeles de la zona. */
export interface BotHand {
  /** Dónde tiene el dedo; sin valor, levantado. */
  readonly at: Point | undefined;
  down(at: Point): void;
  move(at: Point): void;
  up(): void;
  tap(at: Point): void;
}

export interface PointerGameOptions {
  context: MicrogameContext;
  logic: PointerLogic;
  view: { draw(timeMs: number): void; destroy(): void };
  /** Tras cada cambio: para hacer sonar lo que haya pasado. */
  listen(): void;
  /** El dedo que ya estaba puesto al empezar cuenta. Solo en los de arrastrar: ver `heldPointer.ts`. */
  dragging: boolean;
  /** Una vez por fotograma: mira la lógica, como el jugador, y mueve la mano. */
  bot(hand: BotHand): void;
}

export function runPointerGame(options: PointerGameOptions): MicrogameInstance {
  const { context, logic, view, listen, dragging, bot } = options;
  const { input, area } = context;
  let resolve!: (result: MicrogameResult) => void;
  const result = new Promise<MicrogameResult>((done) => (resolve = done));
  let timeMs = 0;
  let started = false;
  let ended = false;
  let finger: number | undefined;
  let botAt: Point | undefined;

  const local = ({ x, y }: Point): Point => ({ x: x - area.x, y: y - area.y });
  const refresh = () => {
    if (ended) return;
    listen();
    ended = logic.result !== undefined;
    view.draw(timeMs);
    if (logic.result) resolve(logic.result);
  };
  const onDown = (data: PointerPosition) => {
    if (!started || ended || finger !== undefined) return;
    finger = data.pointerId;
    logic.press(local(data));
    refresh();
  };

  view.draw(0);
  const held = dragging ? trackHeld(input) : undefined;
  const offs = [
    input.on('pointerDown', onDown),
    input.on('pointerMove', (data) => {
      if (ended || finger !== data.pointerId) return;
      logic.drag(local(data));
      refresh();
    }),
    input.on('pointerUp', ({ pointerId }) => {
      if (finger !== pointerId) return;
      finger = undefined;
      if (ended) return;
      logic.release();
      refresh();
    }),
  ];

  const hand = (simulated: SimulatedInput): BotHand => {
    // Un píxel dentro de la zona: en el borde mismo, la pulsación sería de la tienda.
    const inside = (value: number, size: number) => Math.min(size - 1, Math.max(1, value));
    const screen = ({ x, y }: Point) => ({
      x: area.x + inside(x, area.width),
      y: area.y + inside(y, area.height),
      pointerId: 1,
    });
    return {
      get at() {
        return botAt;
      },
      down(at) {
        botAt = at;
        simulated.pointerDown(screen(at));
      },
      move(at) {
        botAt = at;
        simulated.pointerMove(screen(at));
      },
      up() {
        const at = botAt!;
        botAt = undefined;
        simulated.pointerUp(screen(at));
      },
      tap(at) {
        simulated.pointerDown(screen(at));
        simulated.pointerUp(screen(at));
      },
    };
  };

  return {
    start() {
      started = true;
      const already = held?.take();
      if (already) onDown(already);
    },
    update(dtMs) {
      if (ended) return;
      timeMs += dtMs;
      logic.update(dtMs);
      refresh();
    },
    result,
    destroy() {
      held?.take();
      for (const off of offs) off();
      view.destroy();
    },
    testHooks: {
      playToWin(simulated) {
        if (!logic.result) bot(hand(simulated));
      },
    },
  };
}

/** Un punto que avanza hacia otro sin pasarse. */
export function towards(from: Point, to: Point, step: number): Point {
  const left = Math.hypot(to.x - from.x, to.y - from.y);
  const share = left <= step ? 1 : step / left;
  return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
}
