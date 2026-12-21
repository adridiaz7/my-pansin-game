/**
 * Avisa de si la pestaña está oculta, ahora y cada vez que cambie.
 * Devuelve la función que retira el listener.
 */
export function watchVisibility(onChange: (hidden: boolean) => void): () => void {
  const notify = () => onChange(document.hidden);
  document.addEventListener('visibilitychange', notify);
  notify();
  return () => document.removeEventListener('visibilitychange', notify);
}
