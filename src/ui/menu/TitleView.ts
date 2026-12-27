/** Dibuja los tablones del título, su polvo y los carteles del menú. No decide cuándo caen. */
import * as Phaser from 'phaser';
import { COLORS, RENDER_SCALE, TITLE_DROP } from '../../config';
import { es } from '../../i18n/es';
import type { Rect } from '../coords';
import { drawBox, signText } from '../day/panelParts';
import { ART } from '../story/anocheLayout';
import { addText } from '../text';
import { BOARD_HEIGHT, PLANKS, type PlankId, POST, type SignId } from './menuLayout';
import type { TitleDropFrame } from './titleDrop';
import { SHOUT } from '../fonts';

/** Las letras de cada tablón; en SHITTY, más abajo, que arriba está el clavo. */
const LETTERS: Record<PlankId, { size: number; y: number }> = {
  pansin: { size: 68, y: 0 },
  bakery: { size: 68, y: 0 },
  shitty: { size: 72, y: 6 },
};
/** El margen del contorno de cada imagen, en píxeles de juego. */
const ART_MARGIN = 4;
/** Cuánto suben las cadenas sobre el cartel: por ahí se cuelga para menearse. */
const CHAIN = 44;
/** Lo torcidos que están clavados, en grados. */
const TILTS = [-2.5, 2];
const POST_TEXTURE = 'menu-poste';
/** La parte de la madera del título que hace de poste: sin los herrajes de las puntas. */
const POST_WOOD = { x: 150, y: 20, width: 620, height: 150 };
/** La etiqueta de «Cerrado por obras», al pie, para que la X se vea. */
const CLOSED_TAG = { width: 138, height: 20 };
const CLOSED_TINT = 0xc4b4a4;
/** Hasta dónde llegan las cadenas en los dibujos de los carteles, de 0 a 1 de su alto. */
const CHAINS_END = 0.37;
/** Las nubes de cada golpe: dónde (en anchos de tablón, desde el centro), su tamaño y cuánto suben. */
const CLOUDS = [
  { at: -0.5, size: 17, lift: 26 },
  { at: -0.36, size: 10, lift: -6 },
  { at: -0.08, size: 7, lift: -14 },
  { at: 0.3, size: 11, lift: -10 },
  { at: 0.5, size: 15, lift: 34 },
];

export interface Sign {
  id: SignId;
  label: string;
  rect: Rect;
}

/** Un cartel de madera con sus cadenas. `rect` es su tabla; el contenedor cuelga de arriba. */
export function createSign(
  scene: Phaser.Scene,
  texture: string,
  { x, y, width, height }: Rect,
  label: string,
  size = 24,
): Phaser.GameObjects.Container {
  const image = scene.add.image(0, CHAIN + height + ART_MARGIN, texture).setOrigin(0.5, 1);
  image.setScale((width + ART_MARGIN * 2) / image.width);
  const text = woodText(scene, 0, CHAIN + height / 2, label, size);
  return scene.add.container(x + width / 2, y - CHAIN, [image, text]);
}

/** Un cartel clavado al poste: la misma tabla, sin cadenas. El contenedor gira sobre su centro. */
function createNailedSign(
  scene: Phaser.Scene,
  texture: string,
  { x, y, width, height }: Rect,
  label: string,
  size: number,
): Phaser.GameObjects.Container {
  const source = scene.textures.get(texture);
  if (!source.has('tabla')) {
    const { width: w, height: h } = source.getSourceImage();
    const top = Math.round(h * CHAINS_END);
    source.add('tabla', 0, 0, top, w, h - top);
  }
  const board = scene.add
    .image(0, 0, texture, 'tabla')
    .setDisplaySize(width + ART_MARGIN * 2, BOARD_HEIGHT + ART_MARGIN * 2);
  return scene.add.container(x + width / 2, y + height / 2, [
    board,
    woodText(scene, 0, 0, label, size),
  ]);
}

/** El poste, de la misma madera que el título, puesta de pie. */
function createPost(scene: Phaser.Scene, top: number): Phaser.GameObjects.Container {
  const [width, height] = [POST.width, POST.bottom - top];
  if (scene.textures.exists(POST_TEXTURE)) scene.textures.remove(POST_TEXTURE);
  const canvas = scene.textures.createCanvas(
    POST_TEXTURE,
    width * RENDER_SCALE,
    height * RENDER_SCALE,
  )!;
  const g = canvas.context;
  const wood = scene.textures.get(ART.planks.pansin).getSourceImage() as HTMLImageElement;
  g.scale(RENDER_SCALE, RENDER_SCALE);
  g.beginPath();
  g.roundRect(0, 0, width, height, [9, 9, 2, 2]);
  g.clip();
  g.translate(width, 0);
  g.rotate(Math.PI / 2);
  const { x, y, width: w, height: h } = POST_WOOD;
  g.drawImage(wood, x, y, w, h, 0, 0, height, width);
  canvas.refresh();
  const ground = scene.add.graphics();
  ground.fillStyle(COLORS.ink, 0.45).fillEllipse(0, 0, width * 2.6, 13);
  const edge = scene.add.graphics().lineStyle(4, COLORS.ink);
  edge.strokeRoundedRect(-width / 2, -height, width, height, { tl: 9, tr: 9, bl: 2, br: 2 });
  const post = scene.add
    .image(0, 0, POST_TEXTURE)
    .setOrigin(0.5, 1)
    .setScale(1 / RENDER_SCALE);
  return scene.add.container(POST.x, POST.bottom, [ground, post, edge]);
}

/** Infinito: tapiado, con su nombre por encima de las tablas y la etiqueta debajo. */
function createClosedSign(scene: Phaser.Scene, rect: Rect): Phaser.GameObjects.Container {
  const sign = createSign(scene, ART.signs.boarded, rect, '');
  (sign.first as Phaser.GameObjects.Image).setTint(CLOSED_TINT);
  const { width, height } = CLOSED_TAG;
  const bottom = CHAIN + rect.height - 6;
  const tag = scene.add.graphics();
  drawBox(tag, { x: -width / 2, y: bottom - height, width, height }, COLORS.timer, 8);
  sign.add([
    woodText(scene, 0, CHAIN + rect.height / 2 - 14, es.menu.infinite, 26),
    tag,
    signText(scene, 0, bottom - height / 2, es.menu.closed, 13),
  ]);
  return sign;
}

/** Letra clara con borde de tinta, para leerse sobre la madera. */
function woodText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  content: string,
  size: number,
): Phaser.GameObjects.Text {
  return addText(scene, x, y, content, {
    ...SHOUT,
    fontSize: `${size}px`,
    color: '#f7dcc0',
    stroke: '#1e130f',
    strokeThickness: Math.max(4, Math.round(size / 6)),
    padding: { x: 8, y: 4 },
  }).setOrigin(0.5);
}

export class TitleView {
  private readonly root: Phaser.GameObjects.Container;
  private readonly planks: Record<PlankId, Phaser.GameObjects.Container>;
  private readonly dust: Phaser.GameObjects.Graphics;
  private readonly fart: Phaser.GameObjects.Text;
  private readonly post: Phaser.GameObjects.Container;
  /** `y` y `tilt`: cómo queda cada uno en reposo. */
  private readonly signs: {
    sign: Sign;
    object: Phaser.GameObjects.Container;
    y: number;
    tilt: number;
  }[];

  constructor(scene: Phaser.Scene, signs: readonly Sign[]) {
    const plank = (id: PlankId) => {
      const { height } = PLANKS[id];
      const image = scene.add
        .image(0, height / 2 + ART_MARGIN, ART.planks[id])
        .setOrigin(0.5, 1)
        .setScale(1 / RENDER_SCALE);
      const { size, y } = LETTERS[id];
      return scene.add.container(0, 0, [
        image,
        woodText(scene, 0, y, es.menu.title[id], size).setShadow(4, 5, '#7a2a20', 0, true, true),
      ]);
    };
    // SHITTY, por delante de los que aplasta.
    this.planks = { pansin: plank('pansin'), bakery: plank('bakery'), shitty: plank('shitty') };
    this.post = createPost(scene, signs[0]!.rect.y - POST.above);
    this.signs = signs.map((sign, i) => {
      const main = sign.id === 'continue' || sign.id === 'story';
      const texture = main ? ART.signs.plain : ART.signs.wavy;
      const closed = sign.id === 'infinite';
      const object = closed
        ? createClosedSign(scene, sign.rect)
        : createNailedSign(scene, texture, sign.rect, sign.label, main ? 22 : 20);
      return { sign, object, y: object.y, tilt: closed ? 0 : TILTS[i % TILTS.length]! };
    });
    this.dust = scene.add.graphics();
    this.fart = woodText(scene, 846, 158, es.story.sounds.fart, 34)
      .setColor('#e0c060')
      .setRotation(0.14);
    this.root = scene.add.container(0, 0, [
      this.planks.pansin,
      this.planks.bakery,
      this.planks.shitty,
      this.post,
      // Del último al primero: las cadenas de cada uno quedan detrás del que tiene encima.
      ...this.signs.map(({ object }) => object).reverse(),
      this.dust,
      this.fart,
    ]);
  }

  /** `wobble`: lo que hace que tocaron «Infinito», y cuánto dura el meneo. */
  show(frame: TitleDropFrame | null, wobble: { ms: number; lasts: number } | null): void {
    this.root.setVisible(frame !== null);
    if (!frame) return;
    this.root.setPosition(frame.shake.x, frame.shake.y);
    for (const id of Object.keys(this.planks) as PlankId[]) {
      const pose = frame.planks[id];
      this.planks[id].setVisible(pose !== null);
      if (pose) {
        this.planks[id]
          .setPosition(pose.x, pose.y)
          .setAngle(pose.angle)
          .setScale(pose.scaleX, pose.scaleY);
      }
    }
    // El poste llega con el primero.
    const first = frame.signs[0] ?? null;
    this.post.setVisible(first !== null).setY(POST.bottom + (first ?? 0));
    this.signs.forEach(({ sign, object, y, tilt }, i) => {
      const offset = frame.signs[i] ?? null;
      object.setVisible(offset !== null);
      if (offset === null) return;
      object.setY(y + offset).setAngle(tilt);
      if (sign.id !== 'infinite' || !wobble) return;
      object.setAngle(Math.sin(wobble.ms / 40) * 7 * (1 - wobble.ms / wobble.lasts));
    });
    this.fart
      .setVisible(frame.fart > 0)
      .setAlpha(frame.fart)
      .setScale(0.6 + 0.4 * frame.fart);
    this.drawDust(frame);
  }

  /** Lo sube entero, tras `show`. */
  lift(px: number): void {
    this.root.y -= px;
  }

  /** Nubes de cómic por debajo de cada tablón que acaba de dar: salen hacia fuera y se encogen. */
  private drawDust({ dust, planks }: TitleDropFrame): void {
    const g = this.dust.clear();
    for (const { plank, ms } of dust) {
      const pose = planks[plank];
      if (!pose) continue;
      const t = ms / TITLE_DROP.dustMs;
      const { width, height } = PLANKS[plank];
      for (const { at, size, lift } of CLOUDS) {
        const x = pose.x + at * (width + 180 * Math.sqrt(t));
        const y = pose.y + height / 2 - lift * t;
        const radius = size * (1 - t * t);
        const balls = [
          [0, 0, radius],
          [-radius, radius * 0.25, radius * 0.7],
          [radius, radius * 0.3, radius * 0.6],
        ] as const;
        // Primero toda la tinta y luego la harina: así cada nube tiene un solo contorno.
        for (const [color, border] of [
          [COLORS.ink, 3],
          [COLORS.flour, 0],
        ] as const) {
          g.fillStyle(color);
          for (const [dx, dy, r] of balls) g.fillCircle(x + dx, y + dy, r + border);
        }
      }
    }
  }
}
