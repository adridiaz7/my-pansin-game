import { DAY, GAME_WIDTH, STORY } from '../../config';
import type { ClientTypeId } from '../../core/clients';
import type { Ending } from '../../core/ransom';
import type { ProductId } from '../../core/recipes';
import { es } from '../../i18n/es';
import type { Rect } from '../coords';
import { COUNTER_QUESTION, type POINTERS } from './storyLayout';

/**
 * El guion de la historia (PLAN, hito 1B) como datos: cambiar un chiste o una pose es cambiar una línea.
 * Las capas se pintan en orden, de atrás hacia delante.
 */

export type Layer =
  /** `x`, `y`: el centro de su base. Con `fromY`, llega hasta ahí despacio desde esa altura. */
  | { kind: 'sprite'; texture: string; x: number; y: number; fromY?: number }
  /** Un fondo de lado a lado; `y` es su borde superior. Con `fromY`, solo lo que queda por debajo. */
  | { kind: 'backdrop'; texture: string; y: number; fromY?: number }
  /** El libro que tiene en las manos; `x`, `y`: el centro de su borde de abajo. */
  | { kind: 'book'; x: number; y: number; fromY?: number; turnPage?: boolean }
  /** Una viñeta de cómic: una página del libro. */
  | { kind: 'panel'; texture: string; rect: Rect };

/** Una explicación sobre la tienda y el marcador de verdad: se oscurece todo menos lo que señala la mano. */
export interface Lesson {
  points: keyof typeof POINTERS;
  earned: number;
  leftMs: number;
  /** Con número, objetivo cumplido y racha en marcha. */
  streak: number | null;
}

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
      lesson?: Lesson;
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
      /** Uno de los finales. Sin él, el `id` dice cuál es. */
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
  /** Pedidos de verdad, con la tienda debajo. Una pista por cliente. */
  | {
      kind: 'guidedOrder';
      id: string;
      clients: readonly ClientTypeId[];
      product: ProductId;
      hints: readonly string[];
    };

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

/** Lo que se ve al abrir la puerta del baño, para que la entrada acabe justo en este plano. */
export const READING_LAYERS = inBathroom({ y: LETTER_Y.reading }).flatMap((layer) =>
  layer.kind === 'backdrop'
    ? [{ texture: layer.texture, x: GAME_WIDTH / 2, y: layer.y, bottom: false }]
    : layer.kind === 'sprite'
      ? [{ texture: layer.texture, x: layer.x, y: layer.y, bottom: true }]
      : [],
);

/** Leyendo, el libro alto le tapa el bigote; cuando te ve, lo apoya en el mostrador. */
const BOOK_Y = { reading: 312, lowered: 346 };

/** Con los brazos abiertos la imagen es más ancha: se corrige para que la cabeza no se mueva. */
const ARMS_OFFSET = -4;

/** Pansin en la tienda: el mostrador va delante y le tapa las piernas. */
const inShop = (pose: 'calm' | 'belly' = 'calm', x = 480): Layer[] => [
  { kind: 'backdrop', texture: STORY_WALL_TEXTURE, y: 0 },
  {
    kind: 'sprite',
    texture: PANSIN_POSES[pose],
    x: x + (pose === 'calm' ? 0 : ARMS_OFFSET),
    y: 400,
  },
  { kind: 'backdrop', texture: SHOP_COUNTER_TEXTURE, y: COUNTER_Y },
];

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

/** Donde empieza el mostrador en el dibujo de la tienda vacía. */
export const EMPTY_SHOP_COUNTER_Y = 326;
/** Dónde queda Pansin al salir del baño, y la carta, para que el portazo acabe justo en este plano. */
export const OUT_OF_BATHROOM = {
  pansin: { texture: PANSIN_POSES.drama, x: 480 + ARMS_OFFSET, y: 400 },
  letter: { texture: CRUMPLED_LETTER_TEXTURE, x: 690, y: 380 },
};

const lesson = (id: string, text: string, points: Lesson): StoryStep => ({
  kind: 'show',
  id,
  layers: [],
  text,
  lesson: points,
});

/** Sigue tras el mostrador, leyendo en el libro lo que acaba de contar. */
const withBook = (book: { y: number; fromY?: number; turnPage?: boolean }): Layer[] => [
  ...emptyShop(),
  { kind: 'sprite', texture: PANSIN_POSES.calm, x: 480, y: OUT_OF_BATHROOM.pansin.y },
  { kind: 'backdrop', texture: EMPTY_SHOP_TEXTURE, y: 0, fromY: EMPTY_SHOP_COUNTER_Y },
  { kind: 'book', x: 478, ...book },
];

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
  // A por una baguette: de la calle al baño en una sola toma.
  { kind: 'cutscene', id: 'entrada' },
  {
    kind: 'show',
    id: 'bano-mira',
    layers: inBathroom({ y: LETTER_Y.lowered, fromY: LETTER_Y.reading }),
    text: story.busy,
  },
  // Del baño al mostrador, también en una sola toma.
  { kind: 'cutscene', id: 'portazo' },
  {
    kind: 'show',
    id: 'mostrador',
    layers: [
      ...emptyShop(),
      { kind: 'sprite', ...OUT_OF_BATHROOM.pansin },
      { kind: 'backdrop', texture: EMPTY_SHOP_TEXTURE, y: 0, fromY: EMPTY_SHOP_COUNTER_Y },
      { kind: 'sprite', ...OUT_OF_BATHROOM.letter },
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
    layers: withBook({ y: BOOK_Y.reading, turnPage: true }),
    text: story.bookEnd,
  },
  {
    kind: 'choice',
    id: 'oferta',
    layers: withBook({ y: BOOK_Y.lowered, fromY: BOOK_Y.reading }),
    text: story.offer,
    options: [story.no, story.justBread],
    bubble: { rect: COUNTER_QUESTION },
  },
  { kind: 'show', id: 'a-currar', layers: withBook({ y: BOOK_Y.lowered }), text: story.toWork },
  {
    kind: 'guidedOrder',
    id: 'pedido',
    clients: ['abuela'],
    product: 'pan_rebanadas',
    hints: [story.hint],
  },
  lesson('reputacion', story.reputation, {
    points: 'reputation',
    earned: 0,
    leftMs: DAY.durationMs,
    streak: null,
  }),
  lesson('objetivo', story.goal, {
    points: 'goal',
    earned: 0,
    leftMs: DAY.durationMs,
    streak: null,
  }),
  lesson('racha', story.streak, {
    points: 'streak',
    earned: DAY.goal,
    leftMs: 45_000,
    streak: 3,
  }),
  {
    kind: 'guidedOrder',
    id: 'practica',
    clients: ['monja', 'luchador'],
    product: 'pan_rebanadas',
    hints: story.practice,
  },
  {
    kind: 'show',
    id: 'huida',
    layers: inShop('belly'),
    text: story.run,
  },
  {
    kind: 'show',
    id: 'portazo-final',
    layers: [],
    sounds: [slam],
    autoMs: STORY.slamMs,
  },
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
