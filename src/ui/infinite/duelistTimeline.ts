/** Cómo llega el jefe del infinito hasta el duelo. Solo números: el dibujo está en `DuelistView.ts`. */

/** La cola huye → cae sobre el mostrador → enciende el sable → espera a que lo toquen → ya es ceniza. */
export type DuelistStage = 'flee' | 'enter' | 'lean' | 'ready' | 'fall';

export const DUELIST_MS: Readonly<Record<DuelistStage, number>> = {
  flee: 900,
  enter: 1_300,
  lean: 700,
  /** Aquí manda el jugador. */
  ready: 0,
  /** Solo vuelve a subir el mostrador: su final ya se ha visto en el duelo. */
  fall: 700,
};

export interface DuelistFrame {
  /** Cuánto le falta para tocar el mostrador: 1, fuera de la pantalla; 0, de pie. */
  height: number;
  /** El aplastón al caer, de 0 a 1. */
  squash: number;
  /** Cuánto ha salido la hoja, de 0 a 1. */
  blade: number;
  /** Cuánto ha bajado el mostrador, de 0 a 1. */
  lowered: number;
}

/** En qué parte de la entrada toca el suelo. */
export const LANDING = 0.45;

export function duelistFrame(stage: DuelistStage, ms: number): DuelistFrame {
  const t = DUELIST_MS[stage] === 0 ? 1 : Math.min(1, ms / DUELIST_MS[stage]);
  const standing = { height: 0, squash: 0, blade: 0, lowered: 1 };
  switch (stage) {
    case 'flee':
      return { ...standing, height: 1, lowered: t };
    case 'enter': {
      const fall = Math.min(1, t / LANDING);
      const after = Math.max(0, (t - LANDING) / (1 - LANDING));
      const squash = fall < 1 ? 0 : Math.sin(Math.min(1, after * 2.5) * Math.PI);
      return { ...standing, height: 1 - fall ** 2, squash };
    }
    case 'lean':
      return { ...standing, blade: 1 - (1 - t) ** 3 };
    case 'ready':
      return { ...standing, blade: 1 };
    case 'fall':
      return { ...standing, height: 1, lowered: 1 - t };
  }
}
