/**
 * Avisa con cada gesto del usuario. Los navegadores solo dejan sonar tras uno; con el dedo, el que
 * cuenta es el de levantarlo. En fase de captura: llega antes que a la entrada del juego.
 */
export function watchUserGestures(onGesture: () => void): () => void {
  const abort = new AbortController();
  for (const type of ['pointerdown', 'pointerup', 'touchend', 'keydown']) {
    window.addEventListener(type, onGesture, { capture: true, signal: abort.signal });
  }
  return () => abort.abort();
}
