import { DAY, STORY } from '../../config';
import type { ClientTypeId } from '../../core/clients';
import type { Ending } from '../../core/ransom';
import type { ProductId } from '../../core/recipes';
import { es } from '../../i18n/es';
import type { Rect } from '../coords';
import { BATHROOM_QUESTION } from './storyLayout';

/**
 * El guion de la historia (PLAN, hito 1B) como datos: cambiar un chiste o una pose es cambiar una línea.
 * Las capas se pintan en orden, de atrás hacia delante.
 */

export type Layer =
  /** `x`, `y`: el centro de su base. Con `fromY`, llega hasta ahí despacio desde esa altura. */
  | { kind: 'sprite'; texture: string; x: number; y: number; fromY?: number }
  /** Un fondo de lado a lado; `y` es su borde superior. `approach`: te acercas poco a poco. */
  | { kind: 'backdrop'; texture: string; y: number; approach?: boolean }
  /** El rollo de la reputación, en grande y gastándose. */
  | { kind: 'reputationRoll'; x: number; y: number; scale: number }
  /** El marcador del día, en grande. Con `streak`, objetivo cumplido y racha en marcha. */
  | { kind: 'board'; x: number; y: number; earned: number; leftMs: number; streak: number | null }
  /** El libro que tiene en las manos; `x`, `y`: el centro de su borde de abajo. */
  | { kind: 'book'; x: number; y: number; fromY?: number; turnPage?: boolean }
  /** Una viñeta de cómic: una página del libro. */
  | { kind: 'panel'; texture: string; rect: Rect };

export interface Sound {
  /** La onomatopeya. */
  text: string;
  /** Su centro. */
  x: number;
  y: number;
}

/** Cómo se comporta un paso, además de lo que enseña. */
interface Pacing {
  /** Cuánto se ignoran los toques; por defecto, `STORY.tapGuardMs`. */
  guardMs?: number;
}

/** Un bocadillo fuera del sitio de siempre; `tail`: hacia dónde señala quien habla. */
export interface Bubble {
  rect: Rect;
  tail?: { x: number; y: number };
}

export type StoryStep =
  | (Pacing & {
      kind: 'show';
      id: string;
      layers: Layer[];
      text?: string;
      sounds?: Sound[];
      prompt?: string;
      /** La viñeta que encoge hasta el libro al empezar: el plano se aleja. */
      zoomOut?: string;
      bubble?: Bubble;
      /** Avanza solo pasado este tiempo. */
      autoMs?: number;
      /** Sale del negro, o acaba en él. */
      fadeInMs?: number;
      fadeOutMs?: number;
    })
  /** Una escena que corre sola, por tiempo: un toque no la pasa. */
  | {
      kind: 'cutscene';
      id: string;
      /** Uno de los finales; sin él, es «Anoche». */
      ending?: { ending: Ending; pot: number; price: number };
    }
  | {
      kind: 'choice';
      guardMs?: number;
      id: string;
      layers: Layer[];
      text: string;
      options: [string, string];
      /** Dónde va la pregunta, si no es en el sitio de siempre. */
      bubble?: Bubble;
    }
  | { kind: 'guidedOrder'; id: string; client: ClientTypeId; product: ProductId; hint: string };

/** Pansin de cuerpo entero. Las tres de pie miden lo mismo, para que no dé saltos al cambiar. */
export const PANSIN_POSES = {
  calm: 'pansin_historia',
  drama: 'historia_pansin_drama',
  belly: 'historia_pansin_barriga',
  toilet: 'historia_pansin_bano',
};
export const LETTER_TEXTURE = 'historia_carta';
export const CRUMPLED_LETTER_TEXTURE = 'historia_carta_arrugada';
export const EMPTY_SHOP_TEXTURE = 'historia_tienda';
export const BATHROOM_TEXTURE = 'historia_bano';
/** La pared de la tienda con más alto, y el mostrador de siempre. */
export const STORY_WALL_TEXTURE = 'historia-pared';
export const SHOP_COUNTER_TEXTURE = 'shop-counter';
/** Las tres viñetas del secuestro, en orden. */
export const STORY_PANEL_TEXTURES = [
  'historia_vineta_1',
  'historia_vineta_2',
  'historia_vineta_3',
] as const;
/** Más abajo que en el juego: así Pansin habla de medio cuerpo. */
const COUNTER_Y = 310;

const { story } = es;
const { sounds } = story;

/** Leyendo, la carta le tapa hasta la nariz; cuando te ve, la baja y se le ve la cara. */
const LETTER_Y = { reading: 366, lowered: 418 };

const inBathroom = (letter: { y: number; fromY?: number }): Layer[] => [
  { kind: 'backdrop', texture: BATHROOM_TEXTURE, y: 0 },
  { kind: 'sprite', texture: PANSIN_POSES.toilet, x: 480, y: 508 },
  { kind: 'sprite', texture: LETTER_TEXTURE, x: 474, ...letter },
];

/** Leyendo, el libro alto le tapa el bigote; cuando te ve, lo baja. */
const BOOK_Y = { reading: 376, lowered: 404 };

/** En el baño, con la puerta abierta, leyendo en el libro lo que acaba de contar. */
const withBook = (book: { y: number; fromY?: number }): Layer[] => [
  { kind: 'backdrop', texture: BATHROOM_TEXTURE, y: 0 },
  { kind: 'sprite', texture: PANSIN_POSES.toilet, x: 480, y: 508 },
  { kind: 'book', x: 476, ...book },
];

/** Con los brazos abiertos la imagen es más ancha: se corrige para que la cabeza no se mueva. */
const ARMS_OFFSET = -4;

/** Pansin en la tienda: el mostrador va delante y le tapa las piernas. */
const inShop = (pose: 'calm' | 'drama' | 'belly' = 'calm', x = 480): Layer[] => [
  { kind: 'backdrop', texture: STORY_WALL_TEXTURE, y: 0 },
  {
    kind: 'sprite',
    texture: PANSIN_POSES[pose],
    x: x + (pose === 'calm' ? 0 : ARMS_OFFSET),
    y: 400,
  },
  { kind: 'backdrop', texture: SHOP_COUNTER_TEXTURE, y: COUNTER_Y },
];

/** Centro del marcador en grande: donde antes estaba el rollo. */
const BOARD = { x: 215, y: 150 };

/** La puerta del fondo en la tienda vacía, y el bocadillo que sale de ella. */
const BACK_DOOR: Bubble = {
  rect: { x: 350, y: 140, width: 380, height: 140 },
  tail: { x: 784, y: 236 },
};

/** La tienda vacía, quieta: a él no se le ve. */
const emptyShop = (): Layer[] => [{ kind: 'backdrop', texture: EMPTY_SHOP_TEXTURE, y: 0 }];

const behindTheDoor = (number: 1 | 2 | 3, text: string): StoryStep => ({
  kind: 'show',
  id: `tras-la-puerta-${number}`,
  layers: emptyShop(),
  text,
  bubble: BACK_DOOR,
});

const slam: Sound = { text: sounds.slam, x: 480, y: 270 };

/** Dónde se ve cada viñeta. */
export const PANEL_RECT: Rect = { x: 160, y: 26, width: 640, height: 360 };

const panel = (index: 0 | 1 | 2, text: string): StoryStep => ({
  kind: 'show',
  id: `vineta-${index + 1}`,
  layers: [
    {
      kind: 'panel',
      texture: STORY_PANEL_TEXTURES[index],
      rect: PANEL_RECT,
    },
  ],
  text,
});

export const STORY_STEPS: readonly StoryStep[] = [
  { kind: 'show', id: 'toca', layers: [], prompt: story.tap },
  // Tras el toque, que es cuando ya puede sonar: el secuestro visto desde la calle (GDD §2.2).
  { kind: 'cutscene', id: 'anoche' },
  {
    kind: 'show',
    id: 'negro',
    layers: [],
    sounds: [
      { text: sounds.steps, x: 240, y: 120 },
      { text: sounds.bell, x: 660, y: 150 },
      { text: sounds.cramp, x: 300, y: 270 },
      { text: sounds.fart, x: 640, y: 330 },
      { text: sounds.waterfall, x: 400, y: 440 },
    ],
  },
  {
    kind: 'show',
    id: 'tienda',
    layers: [{ kind: 'backdrop', texture: EMPTY_SHOP_TEXTURE, y: 0, approach: true }],
    sounds: [
      { text: sounds.fart, x: 620, y: 170 },
      { text: sounds.plop, x: 680, y: 300 },
    ],
  },
  {
    kind: 'show',
    id: 'bano-carta',
    layers: inBathroom({ y: LETTER_Y.reading }),
  },
  {
    kind: 'show',
    id: 'bano-mira',
    layers: inBathroom({ y: LETTER_Y.lowered, fromY: LETTER_Y.reading }),
    text: story.busy,
  },
  { kind: 'show', id: 'portazo', layers: [], sounds: [slam] },
  {
    kind: 'show',
    id: 'mostrador',
    layers: [
      ...inShop('drama'),
      { kind: 'sprite', texture: CRUMPLED_LETTER_TEXTURE, x: 690, y: 380 },
    ],
    text: story.kidnapped,
  },
  panel(0, story.dwarfs),
  panel(1, story.heard),
  panel(2, story.ransom),
  {
    kind: 'show',
    id: 'vuelta',
    layers: withBook({ y: BOOK_Y.reading }),
    sounds: [{ text: sounds.cramp, x: 230, y: 220 }],
    text: story.sevenDays,
    zoomOut: STORY_PANEL_TEXTURES[2],
    guardMs: STORY.zoomOutMs + STORY.tapGuardMs,
  },
  {
    kind: 'show',
    id: 'fin-libro',
    layers: [
      ...withBook({ y: BOOK_Y.reading }).slice(0, 2),
      { kind: 'book', x: 476, y: BOOK_Y.reading, turnPage: true },
    ],
    text: story.bookEnd,
  },
  {
    kind: 'choice',
    id: 'oferta',
    layers: withBook({ y: BOOK_Y.lowered, fromY: BOOK_Y.reading }),
    text: story.offer,
    options: [story.no, story.notAtAll],
    bubble: { rect: BATHROOM_QUESTION },
  },
  { kind: 'show', id: 'a-currar', layers: withBook({ y: BOOK_Y.lowered }), text: story.toWork },
  {
    kind: 'guidedOrder',
    id: 'pedido',
    client: 'abuela',
    product: 'pan_rebanadas',
    hint: story.hint,
  },
  {
    kind: 'show',
    id: 'reputacion',
    layers: [...inShop(), { kind: 'reputationRoll', x: 250, y: 150, scale: 2.4 }],
    text: story.reputation,
  },
  {
    kind: 'show',
    id: 'objetivo',
    layers: [
      ...inShop(),
      { kind: 'board', ...BOARD, earned: 0, leftMs: DAY.durationMs, streak: null },
    ],
    text: story.goal,
  },
  {
    kind: 'show',
    id: 'racha',
    layers: [...inShop(), { kind: 'board', ...BOARD, earned: DAY.goal, leftMs: 45_000, streak: 3 }],
    text: story.streak,
  },
  {
    kind: 'show',
    id: 'huida',
    layers: inShop('belly'),
    text: story.run,
  },
  { kind: 'show', id: 'portazo-final', layers: [], sounds: [slam] },
  {
    kind: 'show',
    id: 'calma',
    layers: emptyShop(),
    autoMs: STORY.calm.silenceMs,
    guardMs: STORY.calm.guardMs,
    fadeInMs: STORY.calm.fadeMs,
  },
  behindTheDoor(1, story.stillThere),
  behindTheDoor(2, story.coffee),
  behindTheDoor(3, story.bringBack),
  {
    kind: 'show',
    id: 'campanilla',
    layers: emptyShop(),
    sounds: [{ text: sounds.bell, x: 250, y: 170 }],
    autoMs: STORY.calm.bellMs,
    fadeOutMs: STORY.calm.fadeMs,
  },
];
