/**
 * Los parámetros de la dirección que cambian la partida: con cualquiera de ellos no se lee ni se
 * escribe la partida guardada, para que una prueba no estropee una real. `historia=0` e `intro=0` no
 * están: solo se saltan presentaciones. Un parámetro de desarrollo nuevo que cambie la partida se
 * añade aquí.
 */
const DEV_PARAMS = [
  // Los de dev/dayParams.ts.
  'duracion',
  'objetivo',
  'dificultad',
  'velocidad',
  'dia',
  'bote',
  'imprevistos',
  'jefe',
  'punta',
  'apagon',
  'suceso',
  'anoche',
  'final',
  // Microjuego suelto, clientes cambiados y sustitutos.
  'microgame',
  'client',
  'relleno',
  'infinito',
];

/** `dev`: en la versión final los de desarrollo se ignoran, pero `seed` sigue funcionando. */
export const isTestRun = (params: URLSearchParams, dev: boolean): boolean =>
  params.has('seed') || (dev && DEV_PARAMS.some((name) => params.has(name)));
