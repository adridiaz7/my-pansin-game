import type { ClientTypeId } from '../../core/clients';
import type { ProductId } from '../../core/recipes';
import { es } from '../../i18n/es';
import type { Rect } from '../coords';

/**
 * El guion de la historia (PLAN, hito 1B) como datos: cambiar un chiste es cambiar una línea, y meter
 * el dibujo definitivo, cambiar un recuadro por un sprite. Las capas se pintan en orden, de atrás
 * hacia delante.
 */

export type Layer =
  /** Un recuadro provisional con su rótulo. */
  | { kind: 'placeholder'; label: string; rect: Rect }
  /** `x`, `y`: el centro de su base. */
  | { kind: 'sprite'; texture: string; x: number; y: number }
  /** Un fondo de lado a lado; `y` es su borde superior. */
  | { kind: 'backdrop'; texture: string; y: number }
  /** El rollo de la reputación, en grande y gastándose. */
  | { kind: 'reputationRoll'; x: number; y: number; scale: number }
  /** Una viñeta de cómic, con su marco de papel alrededor. */
  | { kind: 'panel'; texture: string; rect: Rect };

export interface Sound {
  /** La onomatopeya. */
  text: string;
  /** Su centro. */
  x: number;
  y: number;
}

export type StoryStep =
  | { kind: 'show'; id: string; layers: Layer[]; text?: string; sounds?: Sound[]; prompt?: string }
  | { kind: 'choice'; id: string; layers: Layer[]; text: string; options: [string, string] }
  | { kind: 'guidedOrder'; id: string; client: ClientTypeId; product: ProductId; hint: string };

export const PANSIN_STORY_TEXTURE = 'pansin_historia';
/** La pared de la tienda con más alto, y el mostrador de siempre. */
export const STORY_WALL_TEXTURE = 'historia-pared';
export const SHOP_COUNTER_TEXTURE = 'shop-counter';
/** Las tres viñetas del secuestro, en orden. */
export const STORY_PANEL_TEXTURES = [
  'historia_vineta_1',
  'historia_vineta_2',
  'historia_vineta_3',
] as const;
/** Más abajo que en el juego: así Pansín habla de medio cuerpo. */
const COUNTER_Y = 310;

const { story } = es;
const { sounds, placeholders } = story;

const pansin = (x = 480, y = 400): Layer => ({
  kind: 'sprite',
  texture: PANSIN_STORY_TEXTURE,
  x,
  y,
});

const box = (label: string, x: number, y: number, width: number, height: number): Layer => ({
  kind: 'placeholder',
  label,
  rect: { x, y, width, height },
});

/** El decorado de un sitio: deja libres el botón de saltar y el texto. */
const backdrop = (label: string): Layer => box(label, 40, 20, 800, 380);

/** Pansín en la tienda: el mostrador va delante y le tapa las piernas. */
const inShop = (x?: number): Layer[] => [
  { kind: 'backdrop', texture: STORY_WALL_TEXTURE, y: 0 },
  pansin(x),
  { kind: 'backdrop', texture: SHOP_COUNTER_TEXTURE, y: COUNTER_Y },
];

const slam: Sound = { text: sounds.slam, x: 480, y: 270 };

const panel = (index: 0 | 1 | 2, text: string): StoryStep => ({
  kind: 'show',
  id: `vineta-${index + 1}`,
  layers: [
    {
      kind: 'panel',
      texture: STORY_PANEL_TEXTURES[index],
      rect: { x: 160, y: 26, width: 640, height: 360 },
    },
  ],
  text,
});

export const STORY_STEPS: readonly StoryStep[] = [
  { kind: 'show', id: 'toca', layers: [], prompt: story.tap },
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
    layers: [backdrop(placeholders.emptyShop)],
    sounds: [
      { text: sounds.fart, x: 620, y: 170 },
      { text: sounds.plop, x: 680, y: 300 },
    ],
  },
  {
    kind: 'show',
    id: 'bano-carta',
    layers: [
      backdrop(placeholders.bathroom),
      pansin(),
      box(placeholders.reading, 340, 110, 280, 170),
    ],
  },
  {
    kind: 'show',
    id: 'bano-mira',
    layers: [
      backdrop(placeholders.bathroom),
      pansin(),
      box(placeholders.letter, 340, 260, 280, 120),
    ],
    text: story.busy,
  },
  { kind: 'show', id: 'portazo', layers: [], sounds: [slam] },
  {
    kind: 'show',
    id: 'mostrador',
    layers: [...inShop(), box(placeholders.armsUp, 600, 140, 240, 70)],
    text: story.kidnapped,
  },
  panel(0, story.dwarfs),
  panel(1, story.heard),
  panel(2, story.ransom),
  {
    kind: 'show',
    id: 'vuelta',
    layers: [...inShop(), box(placeholders.belly, 600, 200, 240, 70)],
    sounds: [{ text: sounds.cramp, x: 230, y: 220 }],
    text: story.sevenDays,
  },
  {
    kind: 'choice',
    id: 'oferta',
    layers: inShop(230),
    text: story.offer,
    options: [story.no, story.notAtAll],
  },
  { kind: 'show', id: 'a-currar', layers: inShop(), text: story.toWork },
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
    id: 'huida',
    layers: [...inShop(), box(placeholders.running, 600, 200, 260, 70)],
    text: story.run,
  },
  { kind: 'show', id: 'portazo-final', layers: [], sounds: [slam] },
];
