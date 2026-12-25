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
  /** Su mundo: la imagen de `tools/fondos/jefe_*.mjs` o, mientras no la haya, dibujado por código. */
  world: { texture: string } | { color: number } | 'hall';
}

export const BOSS_ART: Record<BossId, BossArt> = {
  alcalde: {
    calm: 'alcalde_grande',
    quirk: 'alcalde_grande_comiendo',
    quirkShift: 0,
    world: 'hall',
  },
  bohemio: {
    calm: 'bohemio_grande',
    quirk: 'bohemio_grande_mania',
    quirkShift: 2,
    world: { texture: 'jefe_bohemio' },
  },
  escritor: {
    calm: 'escritor_grande',
    quirk: 'escritor_grande_mania',
    quirkShift: -18,
    world: { texture: 'jefe_escritor' },
  },
  gigante: {
    calm: 'gigante_grande',
    quirk: 'gigante_grande_mania',
    quirkShift: -2,
    world: { texture: 'jefe_gigante' },
  },
  pirata: {
    calm: 'pirata_grande',
    quirk: 'pirata_grande_mania',
    quirkShift: -6,
    world: { texture: 'jefe_pirata' },
  },
  informatico: {
    calm: 'otaku_grande',
    quirk: 'otaku_grande_mania',
    quirkShift: -21,
    world: { color: 0x3c2f56 },
  },
  dormilon: {
    calm: 'dormilon_grande',
    quirk: 'dormilon_grande_mania',
    quirkShift: 18,
    world: { color: 0x34406e },
  },
};

/** Todas las texturas del reparto, para cargarlas al empezar. */
export const BOSS_SPRITES = [
  ...new Set(Object.values(BOSS_ART).flatMap(({ calm, quirk }) => [calm, quirk])),
];
export const BOSS_WORLDS = Object.values(BOSS_ART).flatMap(({ world }) =>
  typeof world === 'object' && 'texture' in world ? [world.texture] : [],
);
