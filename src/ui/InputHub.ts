import type {
  Direction,
  InputEventName,
  InputEvents,
  PointerPosition,
  SimulatedInput,
} from '../core/input';

type Handler<K extends InputEventName> = (data: InputEvents[K]) => void;

/**
 * Reparte las acciones abstractas entre quienes escuchan. Sin navegador: tal cual es el
 * SimulatedInput de tests y bot, y el InputManager lo amplía para el jugador real.
 */
export class InputHub implements SimulatedInput {
  private readonly handlers: { [K in InputEventName]: Set<Handler<K>> } = {
    pointerDown: new Set(),
    pointerMove: new Set(),
    pointerUp: new Set(),
    steer: new Set(),
    action: new Set(),
  };

  private direction: Direction = 0;

  /** Punteros pulsados, con su última posición. */
  private readonly pressed = new Map<number, PointerPosition>();

  on<K extends InputEventName>(event: K, handler: Handler<K>): () => void {
    const set = this.handlers[event] as Set<Handler<K>>;
    set.add(handler);
    return () => void set.delete(handler);
  }

  pointerDown(position: PointerPosition): void {
    this.pressed.set(position.pointerId, position);
    this.emit('pointerDown', position);
  }

  pointerMove(position: PointerPosition): void {
    if (this.isDown(position.pointerId)) this.pressed.set(position.pointerId, position);
    this.emit('pointerMove', position);
  }

  pointerUp(position: InputEvents['pointerUp']): void {
    this.pressed.delete(position.pointerId);
    this.emit('pointerUp', position);
  }

  steer(direction: Direction): void {
    if (direction === this.direction) return;
    this.direction = direction;
    this.emit('steer', { direction });
  }

  action(): void {
    this.emit('action', undefined);
  }

  isDown(pointerId: number): boolean {
    return this.pressed.has(pointerId);
  }

  /** Suelta un puntero sin que cuente como jugada. */
  release(pointerId: number): void {
    const position = this.pressed.get(pointerId);
    if (position) this.pointerUp({ ...position, cancelled: true });
  }

  releaseAll(): void {
    for (const pointerId of [...this.pressed.keys()]) this.release(pointerId);
    this.steer(0);
  }

  private emit<K extends InputEventName>(event: K, data: InputEvents[K]): void {
    // Copia: un manejador puede cancelar suscripciones mientras se recorre.
    for (const handler of [...(this.handlers[event] as Set<Handler<K>>)]) handler(data);
  }
}
