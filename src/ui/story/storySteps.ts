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
  | { kind: 'sprite'; texture: string; x: number; y: number };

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

/** Le tapa las piernas. */
const counter = box(placeholders.counter, 120, 310, 720, 90);

const slam: Sound = { text: sounds.slam, x: 480, y: 270 };

const panel = (id: string, label: string, text: string): StoryStep => ({
  kind: 'show',
  id,
  layers: [box(label, 180, 50, 600, 320)],
  text,
});

export const STORY_STEPS: readonly StoryStep[] = [
  { kind: 'show', id: 'toca', layers: [], prompt: story.tap },
  {
    kind: 'show',
    id: 'negro',
    layers: [],
    sounds: [
      { text: sounds.steps, x: 190, y: 120 },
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
    layers: [pansin(), counter, box(placeholders.armsUp, 600, 140, 240, 70)],
    text: story.kidnapped,
  },
  panel('vineta-1', placeholders.taken, story.dwarfs),
  panel('vineta-2', placeholders.toilet, story.heard),
  panel('vineta-3', placeholders.note, story.ransom),
  {
    kind: 'show',
    id: 'vuelta',
    layers: [pansin(), counter, box(placeholders.belly, 600, 200, 240, 70)],
    sounds: [{ text: sounds.cramp, x: 230, y: 220 }],
    text: story.sevenDays,
  },
  {
    kind: 'choice',
    id: 'oferta',
    layers: [pansin(230, 400)],
    text: story.offer,
    options: [story.no, story.notAtAll],
  },
  { kind: 'show', id: 'a-currar', layers: [pansin(), counter], text: story.toWork },
  {
    kind: 'guidedOrder',
    id: 'pedido',
    client: 'abuela',
    product: 'pan_rebanadas',
    hint: story.hint,
  },
  {
    kind: 'show',
    id: 'huida',
    layers: [pansin(), box(placeholders.running, 600, 200, 260, 70)],
    text: story.run,
  },
  { kind: 'show', id: 'portazo-final', layers: [], sounds: [slam] },
];
