import { ACTION_BUTTON } from '../config';
import type { Direction } from '../core/input';
import {
  canvasView,
  clampToSafeZone,
  clientToGame,
  isInside,
  type Point,
  type Rect,
} from './coords';
import { InputHub } from './InputHub';

/** Teclas que dan una dirección. Por posición en el teclado, no por letra. */
const STEER_KEYS: Readonly<Record<string, Direction>> = {
  ArrowLeft: -1,
  KeyA: -1,
  ArrowRight: 1,
  KeyD: 1,
};

/** Entrada real: traduce los eventos del navegador a acciones abstractas (ESPECIFICACIONES §3.1). */
export class InputManager extends InputHub {
  private blocked = false;
  private touch = window.matchMedia('(pointer: coarse)').matches;
  private buttonDeclared = false;
  /** Teclas de dirección pulsadas, por orden: manda la última. */
  private steering: string[] = [];
  private abort: AbortController | undefined;
  private tapZones = new Set<{ rect: Rect; onTap(): void }>();

  /** Un botón por encima del juego: sus toques no llegan a nadie más. Devuelve cómo quitarlo. */
  addTapZone(rect: Rect, onTap: () => void): () => void {
    const zone = { rect, onTap };
    this.tapZones.add(zone);
    return () => void this.tapZones.delete(zone);
  }

  /** El botón táctil se ve si el dispositivo es táctil y el microjuego lo declara. */
  get actionButtonVisible(): boolean {
    return this.touch && this.buttonDeclared;
  }

  /** Si se juega con el dedo: entonces no se puede apuntar sin tocar. */
  get isTouch(): boolean {
    return this.touch;
  }

  setActionButtonDeclared(declared: boolean): void {
    this.buttonDeclared = declared;
  }

  /** Mientras está bloqueada (aviso de girar), la entrada se ignora. */
  setBlocked(blocked: boolean): void {
    if (blocked) this.releaseAll();
    this.blocked = blocked;
  }

  attach(canvas: HTMLCanvasElement): void {
    this.detach();
    this.abort = new AbortController();
    const { signal } = this.abort;

    canvas.addEventListener('pointerdown', (event) => this.onDown(canvas, event), { signal });
    canvas.addEventListener(
      'pointermove',
      (event) => {
        if (this.blocked) return;
        const point = this.toGame(canvas, event);
        // El ratón sin pulsar fuera de la zona segura no interesa.
        if (!this.isDown(event.pointerId) && !this.inSafeZone(point)) return;
        this.pointerMove({ ...clampToSafeZone(point), pointerId: event.pointerId });
      },
      { signal },
    );
    canvas.addEventListener(
      'pointerup',
      (event) => {
        if (!this.isDown(event.pointerId)) return;
        const point = clampToSafeZone(this.toGame(canvas, event));
        this.pointerUp({ ...point, pointerId: event.pointerId });
      },
      { signal },
    );
    canvas.addEventListener('pointercancel', (event) => this.release(event.pointerId), { signal });
    // La pulsación larga en táctil no debe abrir el menú del navegador.
    canvas.addEventListener('contextmenu', (event) => event.preventDefault(), { signal });

    window.addEventListener(
      'keydown',
      (event) => {
        // Ctrl+A y compañía son del navegador.
        if (event.code in STEER_KEYS && !event.ctrlKey && !event.metaKey && !event.altKey) {
          event.preventDefault();
          if (!event.repeat && !this.blocked) this.holdKey(event.code);
          return;
        }
        if (event.code !== 'Space') return;
        event.preventDefault();
        // Mantener la tecla no machaca: una pulsación, una acción.
        if (!event.repeat && !this.blocked) this.action();
      },
      { signal },
    );
    window.addEventListener('keyup', (event) => this.dropKey(event.code), { signal });
    window.addEventListener('blur', () => this.releaseAll(), { signal });
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) this.releaseAll();
      },
      { signal },
    );
  }

  detach(): void {
    this.abort?.abort();
  }

  override releaseAll(): void {
    this.steering = [];
    super.releaseAll();
  }

  private holdKey(code: string): void {
    this.steering.push(code);
    this.steer(STEER_KEYS[code]!);
  }

  private dropKey(code: string): void {
    if (!this.steering.includes(code)) return;
    this.steering = this.steering.filter((held) => held !== code);
    this.steer(STEER_KEYS[this.steering.at(-1) ?? ''] ?? 0);
  }

  private onDown(canvas: HTMLCanvasElement, event: PointerEvent): void {
    if (this.blocked || event.button !== 0) return;
    const point = this.toGame(canvas, event);
    const onButton = this.actionButtonVisible && isInside(point, ACTION_BUTTON);
    // En equipos híbridos, el botón aparece a partir del primer toque.
    if (event.pointerType === 'touch') this.touch = true;

    const zone = [...this.tapZones].find(({ rect }) => isInside(point, rect));

    if (onButton) {
      this.action();
    } else if (zone) {
      zone.onTap();
    } else if (this.inSafeZone(point)) {
      // Así la suelta llega al lienzo aunque el puntero salga de él.
      capture(canvas, event.pointerId);
      this.pointerDown({ ...point, pointerId: event.pointerId });
    }
  }

  private toGame(canvas: HTMLCanvasElement, event: PointerEvent): Point {
    const view = canvasView(canvas.width, canvas.height);
    return clientToGame(event.clientX, event.clientY, canvas.getBoundingClientRect(), view);
  }

  private inSafeZone(point: Point): boolean {
    const clamped = clampToSafeZone(point);
    return clamped.x === point.x && clamped.y === point.y;
  }
}

function capture(canvas: HTMLCanvasElement, pointerId: number): void {
  try {
    canvas.setPointerCapture(pointerId);
  } catch {
    // El puntero ya no está activo (o es un evento sintético): se sigue sin captura.
  }
}
