/** Dibuja los tablones del título, su polvo y los carteles del menú. No decide cuándo caen. */
import * as Phaser from 'phaser';
import { COLORS, RENDER_SCALE, TITLE_DROP } from '../../config';
import { es } from '../../i18n/es';
import type { Rect } from '../coords';
import { drawBox, signText } from '../day/panelParts';
import { ART } from '../story/anocheLayout';
import { addText } from '../text';
import { PLANKS, type PlankId, type SignId } from './menuLayout';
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
/** La etiqueta de «Cerrado por obras», al pie, para que la X se vea. */
const CLOSED_TAG = { width: 156, height: 24 };
const CLOSED_TINT = 0xc4b4a4;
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
    signText(scene, 0, bottom - height / 2, es.menu.closed, 15),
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
  private readonly signs: { sign: Sign; object: Phaser.GameObjects.Container }[];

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
    this.signs = signs.map((sign) => ({
      sign,
      object:
        sign.id === 'infinite'
          ? createClosedSign(scene, sign.rect)
          : createSign(
              scene,
              sign.id === 'continue' || sign.id === 'story' ? ART.signs.plain : ART.signs.wavy,
              sign.rect,
              sign.label,
              sign.id === 'continue' || sign.id === 'story' ? 22 : 21,
            ),
    }));
    this.dust = scene.add.graphics();
    this.fart = woodText(scene, 846, 158, es.story.sounds.fart, 34)
      .setColor('#e0c060')
      .setRotation(0.14);
    this.root = scene.add.container(0, 0, [
      this.planks.pansin,
      this.planks.bakery,
      this.planks.shitty,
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
    this.signs.forEach(({ sign, object }, i) => {
      const offset = frame.signs[i] ?? null;
      object.setVisible(offset !== null);
      if (offset === null) return;
      object.setY(sign.rect.y - CHAIN + offset).setAngle(0);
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
