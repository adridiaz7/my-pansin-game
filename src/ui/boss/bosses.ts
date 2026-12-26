import type { BossId } from '../../core/bosses';

/**
 * El reparto: qué dibujos usa cada jefe. Uno nuevo es otra ficha aquí y sus textos en `es.boss.cast`; las
 * vistas no saben a quién tienen delante.
 */
export interface BossDrawing {
  texture: string;
  shift: number;
}

export type BossPose = 'calm' | 'quirk' | 'speech' | 'angry' | 'happy';

export interface BossArt {
  /** De cuerpo entero: esperando y con su manía (`tools/objetos/*_grande*.mjs`). */
  calm: string;
  quirk: string;
  /**
   * Lo que se mueve el dibujo de la manía, en píxeles de juego, para que el cuerpo no salte al cambiar:
   * con el brazo estirado la imagen es más ancha y su centro ya no es el del cuerpo.
   */
  quirkShift: number;
  /**
   * Poses propias, con su desplazamiento (como `quirkShift`): soltando un discurso, indignado y contento
   * con su pedido. Sin discurso o sin enfado se usa el dibujo de la manía; sin alegría, el tranquilo.
   */
  speech?: BossDrawing;
  angry?: BossDrawing;
  happy?: BossDrawing;
  /** Su mundo (`tools/fondos/jefe_*.mjs`) y sobre qué se juega en él (`tools/mesas/`). */
  world: string;
  table: string;
  /** Sus retratos colgados en la pared, dibujados por código sobre el mundo (PROMPTS §12.8). */
  portraits?: boolean;
}

export const BOSS_ART: Record<BossId, BossArt> = {
  alcalde: {
    calm: 'alcalde_grande',
    quirk: 'alcalde_grande_comiendo',
    quirkShift: 0,
    speech: { texture: 'alcalde_grande_discurso', shift: 9 },
    angry: { texture: 'alcalde_grande_indignado', shift: 2 },
    world: 'jefe_alcalde',
    table: 'mesa_alcalde',
    portraits: true,
  },
  bohemio: {
    calm: 'bohemio_grande',
    quirk: 'bohemio_grande_mania',
    angry: { texture: 'bohemio_grande_pierde', shift: -18 },
    happy: { texture: 'bohemio_grande_gana', shift: 0 },
    quirkShift: 2,
    world: 'jefe_bohemio',
    table: 'mesa_bohemio',
  },
  escritor: {
    calm: 'escritor_grande',
    quirk: 'escritor_grande_mania',
    angry: { texture: 'escritor_grande_pierde', shift: -1 },
    happy: { texture: 'escritor_grande_gana', shift: 17 },
    quirkShift: -18,
    world: 'jefe_escritor',
    table: 'mesa_escritor',
  },
  gigante: {
    calm: 'gigante_grande',
    quirk: 'gigante_grande_mania',
    angry: { texture: 'gigante_grande_pierde', shift: 0 },
    happy: { texture: 'gigante_grande_gana', shift: 13 },
    quirkShift: -2,
    world: 'jefe_gigante',
    table: 'mesa_gigante',
  },
  pirata: {
    calm: 'pirata_grande',
    quirk: 'pirata_grande_mania',
    angry: { texture: 'pirata_grande_pierde', shift: -1 },
    happy: { texture: 'pirata_grande_gana', shift: -10 },
    quirkShift: -6,
    world: 'jefe_pirata',
    table: 'mesa_pirata',
  },
  informatico: {
    calm: 'otaku_grande',
    quirk: 'otaku_grande_mania',
    angry: { texture: 'otaku_grande_pierde', shift: 0 },
    happy: { texture: 'otaku_grande_gana', shift: -9 },
    quirkShift: -21,
    world: 'jefe_otaku',
    table: 'mesa_otaku',
  },
  dormilon: {
    calm: 'dormilon_grande',
    quirk: 'dormilon_grande_mania',
    angry: { texture: 'dormilon_grande_pierde', shift: 0 },
    happy: { texture: 'dormilon_grande_gana', shift: -8 },
    quirkShift: 18,
    world: 'jefe_dormilon',
    table: 'mesa_dormilon',
  },
};

/** El dibujo de una pose y lo que hay que moverlo para que el cuerpo no salte. */
export function drawingFor(art: BossArt, pose: BossPose): BossDrawing {
  const own = pose === 'calm' || pose === 'quirk' ? undefined : art[pose];
  if (own) return own;
  return pose === 'calm' || pose === 'happy'
    ? { texture: art.calm, shift: 0 }
    : { texture: art.quirk, shift: art.quirkShift };
}

/** Todas las texturas del reparto, para cargarlas al empezar. */
export const BOSS_SPRITES = [
  ...new Set(
    Object.values(BOSS_ART).flatMap((art) =>
      (['calm', 'quirk', 'speech', 'angry', 'happy'] as const).map(
        (pose) => drawingFor(art, pose).texture,
      ),
    ),
  ),
];
export const BOSS_WORLDS = Object.values(BOSS_ART).map(({ world }) => world);
export const BOSS_TABLES = Object.values(BOSS_ART).map(({ table }) => table);

/** El lienzo de las mesas, en píxeles de juego: el mismo para todas (`tools/mesa/lienzo.mjs`). */
export const TABLE_BOX = { x: 280, y: 96, width: 704, height: 456 };
