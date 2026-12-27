/**
 * El guion de la huida: Pansin sale disparado del mostrador al baño, a pedo por zancada, y se encierra. Es el
 * camino contrario al del portazo (`portazo.ts`) y lo dibuja la misma vista.
 */
import { CARRERA, PORTAZO } from '../../config';
import { between, CENTER, cueSheet, inside, part, smooth, written } from './camera';
import type { PortazoFrame } from './portazo';

const { at, farts, last, camera } = CARRERA;
/** Lo entreabierta que está en el dibujo de la tienda. */
const START_DOOR = 0.86;
const OPEN_MS = 160;
/** La puerta se cierra de golpe: tarda poco. */
const CLOSE_MS = 180;
const RUN_STEP_MS = 170;
/** Lo que dura escrito cada pedo: salen tan seguidos que casi se pisan. */
const FART_WORD_MS = 300;
/** Los pedos se quedan detrás de él: de dónde sale, hasta dónde llega y a qué altura. */
const TRAIL = { from: 365, to: 735, y: 285 };
/** El de dentro, por encima del portazo. */
const BEHIND_DOOR = { x: 850, y: 150 };

export function carreraFrame(ms: number): PortazoFrame {
  const way = part(ms, at.run, at.inside - at.run);
  const running = way > 0 && way < 1;
  const stride = (ms - at.run) / RUN_STEP_MS;
  const slammed = ms >= at.slam;
  const jolt = slammed ? (1 - part(ms, at.slam, PORTAZO.shakeMs)) ** 2 : 0;
  // Aprieta antes de salir.
  const squeeze = ms < at.run ? Math.sin(ms / 25) * 0.4 : 0;
  const view = between(CENTER, camera, smooth(part(ms, at.run, at.slam - at.run)));
  return {
    place: 'shop',
    camera: inside({
      x: view.x + (Math.sin(ms / 17) * 9 * jolt) / view.zoom,
      y: view.y + (Math.cos(ms / 23) * 6 * jolt) / view.zoom,
      zoom: view.zoom,
    }),
    // Entreabierta, como está dibujada; la abre de un empujón y la cierra tras él.
    door: slammed
      ? 1
      : Math.max(
          START_DOOR * (1 - smooth(part(ms, at.open, OPEN_MS))),
          part(ms, at.slam - CLOSE_MS, CLOSE_MS) ** 2,
        ),
    dust: slammed && ms < at.slam + PORTAZO.dustMs ? part(ms, at.slam, PORTAZO.dustMs) : null,
    pansin: slammed
      ? null
      : {
          // Arranca despacio y acaba lanzado.
          way: 1 - way ** 1.3,
          hop: running ? Math.abs(Math.sin(stride * Math.PI)) : 0,
          tilt: running ? Math.sin(stride * Math.PI) : squeeze,
          arrived: false,
          away: ms >= at.run,
        },
    letter: 0,
    words: [
      { id: 'slam', amount: written(ms, at.slam, PORTAZO.wordMs) },
      ...farts.map((from, i) => ({
        id: 'fart' as const,
        amount: written(ms, from, FART_WORD_MS),
        at: {
          x: TRAIL.from + (TRAIL.to - TRAIL.from) * part(from, at.run, at.inside - at.run) ** 1.3,
          y: TRAIL.y + (i % 2 ? -26 : 0),
        },
      })),
      { id: 'fart', amount: written(ms, last, PORTAZO.wordMs), at: BEHIND_DOOR },
    ],
  };
}

export const carreraSounds = cueSheet([
  ...farts.map((from) => ({ at: from, sound: 'intro.pedito' })),
  { at: at.run, sound: 'pasos' },
  { at: at.open, sound: 'puertaBano' },
  { at: at.slam, sound: 'intro.portazo' },
  { at: last, sound: 'intro.pedo' },
]);
