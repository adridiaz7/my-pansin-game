/** Dónde está el miniboss en cada momento. Solo números: el dibujo está en `CommanderView.ts`. */

/** La cola huye → entra entero → se asoma → espera a que lo toquen (o se juega) → sale volando. */
export type CommanderStage = 'flee' | 'enter' | 'lean' | 'ready' | 'fall';

export const STAGE_MS: Readonly<Record<CommanderStage, number>> = {
  flee: 900,
  enter: 1_500,
  lean: 550,
  /** Aquí manda el jugador. */
  ready: 0,
  fall: 1_700,
};

export interface CommanderFrame {
  /** Borde de arriba, en píxeles de juego. */
  y: number;
  scale: number;
  rotation: number;
  /** Por detrás del mostrador. */
  behind: boolean;
  /** Cuánto han bajado los puños, de 0 a 1. */
  fists: number;
  /** Cuánto ha bajado el mostrador, de 0 a 1. */
  lowered: number;
}

const HIDDEN_Y = -540;
const STANDING_Y = 32;
/** Asomado: la cara llena la cola y el casco se sale por arriba. */
const LEANING = { y: -74, scale: 1.45 };

const easeOut = (t: number) => 1 - (1 - t) ** 3;
const mix = (from: number, to: number, t: number) => from + (to - from) * t;

export function commanderFrame(stage: CommanderStage, ms: number): CommanderFrame {
  const t = STAGE_MS[stage] === 0 ? 1 : Math.min(1, ms / STAGE_MS[stage]);
  const base = { rotation: 0, behind: false, fists: 0, lowered: 1 };
  switch (stage) {
    case 'flee':
      return { ...base, y: HIDDEN_Y, scale: 1, lowered: t };
    case 'enter':
      // Baja flotando y se planta un momento, para que se le vea entero.
      return { ...base, y: mix(HIDDEN_Y, STANDING_Y, easeOut(Math.min(1, t / 0.6))), scale: 1 };
    case 'lean': {
      const p = easeOut(t);
      return {
        ...base,
        y: mix(STANDING_Y, LEANING.y, p),
        scale: mix(1, LEANING.scale, p),
        behind: t > 0.25,
        fists: Math.min(1, Math.max(0, (t - 0.55) / 0.4)),
      };
    }
    case 'ready':
      return { ...base, ...LEANING, behind: true, fists: 1 };
    case 'fall': {
      // Se encoge hasta verse entero otra vez y sale dando vueltas.
      const back = easeOut(Math.min(1, t / 0.3));
      const away = Math.max(0, (t - 0.3) / 0.7) ** 2;
      return {
        y: mix(mix(LEANING.y, STANDING_Y, back), -900, away),
        scale: mix(LEANING.scale, 0.95, back),
        rotation: away * 7,
        behind: t < 0.1,
        fists: Math.max(0, 1 - t / 0.15),
        lowered: 1 - easeOut(Math.max(0, (t - 0.5) / 0.5)),
      };
    }
  }
}
