/**
 * Guarda el registro de la jornada en `registros/`, sin tener que copiarlo. Lo escribe el servidor de
 * desarrollo (`vite.config.ts`); en la versión final no existe. Las pruebas automáticas no dejan rastro.
 */
export function saveReport(report: string): void {
  if (!import.meta.env.DEV || navigator.webdriver) return;
  fetch('/__registro', { method: 'POST', headers: { 'x-pansin': 'registro' }, body: report }).catch(
    (error: unknown) => console.warn('No se ha podido guardar el registro del día', error),
  );
}
