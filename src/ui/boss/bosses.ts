import type { BossId } from '../../core/bosses';

/**
 * El reparto: qué dibujos usa cada jefe. Uno nuevo es otra ficha aquí y sus textos en `es.boss.cast`; las
 * vistas no saben a quién tienen delante.
 */
export interface BossArt {
  /** De cuerpo entero: esperando y con su manía (`tools/objetos/*_grande*.mjs`). */
  calm: string;
  quirk: string;
  /**
   * Lo que se mueve el dibujo de la manía, en píxeles de juego, para que el cuerpo no salte al cambiar:
   * con el brazo estirado la imagen es más ancha y su centro ya no es el del cuerpo.
   */
  quirkShift: number;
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
    world: 'jefe_alcalde',
    table: 'mesa_alcalde',
    portraits: true,
  },
  bohemio: {
    calm: 'bohemio_grande',
    quirk: 'bohemio_grande_mania',
    quirkShift: 2,
    world: 'jefe_bohemio',
    table: 'mesa_bohemio',
  },
  escritor: {
    calm: 'escritor_grande',
    quirk: 'escritor_grande_mania',
    quirkShift: -18,
    world: 'jefe_escritor',
    table: 'mesa_escritor',
  },
  gigante: {
    calm: 'gigante_grande',
    quirk: 'gigante_grande_mania',
    quirkShift: -2,
    world: 'jefe_gigante',
    table: 'mesa_gigante',
  },
  pirata: {
    calm: 'pirata_grande',
    quirk: 'pirata_grande_mania',
    quirkShift: -6,
    world: 'jefe_pirata',
    table: 'mesa_pirata',
  },
  informatico: {
    calm: 'otaku_grande',
    quirk: 'otaku_grande_mania',
    quirkShift: -21,
    world: 'jefe_otaku',
    table: 'mesa_otaku',
  },
  dormilon: {
    calm: 'dormilon_grande',
    quirk: 'dormilon_grande_mania',
    quirkShift: 18,
    world: 'jefe_dormilon',
    table: 'mesa_dormilon',
  },
};

/** Todas las texturas del reparto, para cargarlas al empezar. */
export const BOSS_SPRITES = [
  ...new Set(Object.values(BOSS_ART).flatMap(({ calm, quirk }) => [calm, quirk])),
];
export const BOSS_WORLDS = Object.values(BOSS_ART).map(({ world }) => world);
export const BOSS_TABLES = Object.values(BOSS_ART).map(({ table }) => table);

/** El lienzo de las mesas, en píxeles de juego: el mismo para todas (`tools/mesa/lienzo.mjs`). */
export const TABLE_BOX = { x: 280, y: 96, width: 704, height: 456 };
