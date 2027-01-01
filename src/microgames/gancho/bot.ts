import type { Descent, Obstacle, Shelf } from './logic';

/** Cómo juega el bot: ve lo mismo que el jugador, se pone sobre el hueco y solo baja si le va a dar tiempo. */

/** Desde cuándo mira un obstáculo, y a qué distancia ya no lo toca. */
const LOOK = 130;
const CLEAR: Readonly<Record<Obstacle['kind'], number>> = { shelf: 62, laser: 38, pigeon: 76 };
const SLIP = 10;
/** Dos palomas más juntas que esto se cruzan de una vez: entre ellas no cabe. */
const TOGETHER = 150;
const DROP_SPEED = 235;
/** Mira también un poco antes y un poco después: tarda en arrancar y nadie calcula al milímetro. */
const DOUBTS = [-0.05, 0, 0.08, 0.16];

export function nextMove(descent: Descent): { x: number; hold: boolean } {
  const { x, y, obstacles, sandwich, tempo } = descent;
  const ahead = obstacles.filter((each) => each.y > y - CLEAR[each.kind]);
  const shelf = ahead.find((each): each is Shelf => each.kind === 'shelf');
  const target = shelf ? (shelf.from + shelf.to) / 2 : sandwich.x;
  const go = { x: target, hold: true };
  const wait = { x: target, hold: false };
  const [next] = ahead;
  const centered = Math.abs(x - target) < 40;
  if (!next) return centered || y < sandwich.y - LOOK ? go : wait;

  const far = next.y - y;
  if (far > LOOK) return go;
  if (next.kind === 'shelf') return centered ? go : wait;
  // Ya está cruzando: pararse en medio sería peor. Con un poco de margen, porque al frenar resbala.
  if (far < CLEAR[next.kind] - SLIP) return go;
  if (!centered) return wait;

  let last = next;
  for (const each of ahead) {
    if (each.kind === 'pigeon' && last.kind === 'pigeon' && each.y - last.y < TOGETHER) last = each;
  }
  const crossing = ahead.filter((each) => each.y <= last.y);
  const speed = DROP_SPEED * tempo;
  for (let s = 0; s * speed < last.y + CLEAR[last.kind] - y; s += 0.03) {
    const at = { x, y: y + s * speed };
    for (const doubt of DOUBTS) {
      if (crossing.some((each) => descent.touches(each, at, Math.max(0, s + doubt)))) return wait;
    }
  }
  return go;
}
