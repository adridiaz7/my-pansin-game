/** El guion del pedo dimensional: retortijón, nube que lo tapa todo y otra dimensión al despejarse. */
export const FART_MS = { rumble: 650, grow: 950, clear: 900 };

export interface FartFrame {
  /** Cuánta pantalla tapa la nube, de 0 a 1. */
  cover: number;
  /** Cuánto tiembla y gira la tienda, de 0 a 1. */
  shake: number;
  /** Ya se está al otro lado. */
  arrived: boolean;
  ended: boolean;
}

export function fartFrame(ms: number): FartFrame {
  const { rumble, grow, clear } = FART_MS;
  const covered = rumble + grow;
  const arrived = ms >= covered;
  if (arrived) {
    const left = Math.max(0, 1 - (ms - covered) / clear);
    return { cover: left, shake: 0, arrived, ended: left === 0 };
  }
  const growing = Math.max(0, (ms - rumble) / grow);
  return {
    cover: 1 - (1 - growing) ** 2,
    shake: Math.min(1, ms / rumble),
    arrived,
    ended: false,
  };
}
