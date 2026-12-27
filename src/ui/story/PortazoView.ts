import * as Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, PORTAZO, RENDER_SCALE } from '../../config';
import { es } from '../../i18n/es';
import type { Rect } from '../coords';
import { comicText } from './anocheArt';
import type { PortazoFrame, PortazoWord } from './portazo';
import {
  BATHROOM_TEXTURE,
  EMPTY_SHOP_COUNTER_Y,
  EMPTY_SHOP_TEXTURE,
  OUT_OF_BATHROOM,
  PANSIN_POSES,
  READING_LAYERS,
} from './storySteps';

/** El hueco de la puerta en el dibujo de la tienda, hasta el mostrador. */
const DOORWAY: Rect = { x: 763, y: 99, width: 148, height: EMPTY_SHOP_COUNTER_Y - 99 };
/** La hoja entreabierta que ya hay dibujada; su borde de arriba baja de un lado a otro. */
const LEAF = { left: 776, right: 902, topLeft: 114, topRight: 100 };
const LEAF_TEXTURE = 'historia-puerta-cerrada';
/** El dibujo del fondo sobra por los lados. */
const BLEED = 120;
const DUST = 0xe8cfa4;

/** Dónde se lee cada ruido, alrededor de la puerta. */
const WORDS: Record<PortazoWord, { x: number; y: number }> = {
  slam: { x: 837, y: 205 },
  flush: { x: 800, y: 150 },
  fart: { x: 872, y: 190 },
  crash: { x: 834, y: 232 },
  cramp: { x: 806, y: 276 },
};
/** Al asomar por la puerta: más pequeño, porque está más lejos. */
const IN_DOORWAY = { x: 837, y: 374, scale: 0.68 };

/** Un «azar» fijo por número, de 0 a 1: el polvo cae igual en cada fotograma. */
const scatter = (n: number) => {
  const value = Math.sin(n * 91.7 + 12.3) * 43758.5453;
  return value - Math.floor(value);
};

/** La hoja vista de frente, enderezada columna a columna: así cierra el hueco entero. */
function closedLeaf(scene: Phaser.Scene): string {
  if (scene.textures.exists(LEAF_TEXTURE)) return LEAF_TEXTURE;
  const image = scene.textures.get(EMPTY_SHOP_TEXTURE).getSourceImage() as HTMLImageElement;
  const [width, height] = [DOORWAY.width * RENDER_SCALE, DOORWAY.height * RENDER_SCALE];
  const texture = scene.textures.createCanvas(LEAF_TEXTURE, width, height)!;
  for (let x = 0; x < width; x++) {
    const t = x / width;
    const from = (LEAF.left + (LEAF.right - LEAF.left) * t + BLEED) * RENDER_SCALE;
    const top = (LEAF.topLeft + (LEAF.topRight - LEAF.topLeft) * t) * RENDER_SCALE;
    const bottom = EMPTY_SHOP_COUNTER_Y * RENDER_SCALE;
    texture.context.drawImage(image, from, top, 1, bottom - top, x, 0, 1, height);
  }
  texture.refresh();
  return LEAF_TEXTURE;
}

/** Dibuja el portazo: el baño, la puerta que se viene encima y la tienda, sin un corte (`portazo.ts`). */
export class PortazoView {
  private readonly bathroom: Phaser.GameObjects.Container;
  private readonly shop: Phaser.GameObjects.Container;
  /** La que se cierra sobre el baño y, ya en la tienda, la de su sitio. */
  private readonly coming: Phaser.GameObjects.Image;
  private readonly leaf: Phaser.GameObjects.Image;
  private readonly inside: Phaser.GameObjects.Image;
  private readonly pansin: Phaser.GameObjects.Image;
  private readonly letter: Phaser.GameObjects.Image;
  private readonly dust: Phaser.GameObjects.Graphics;
  private readonly words: Record<PortazoWord, Phaser.GameObjects.Text>;

  constructor(scene: Phaser.Scene) {
    const image = (texture: string, x: number, y: number) =>
      scene.add
        .image(x, y, texture)
        .setOrigin(0.5, 0)
        .setScale(1 / RENDER_SCALE);
    const { letter } = OUT_OF_BATHROOM;
    this.bathroom = scene.add.container(
      0,
      0,
      READING_LAYERS.map(({ texture, x, y, bottom }) =>
        image(texture, x, y).setOrigin(0.5, bottom ? 1 : 0),
      ),
    );

    const texture = closedLeaf(scene);
    // El baño por el hueco, encogido para que se vea entero de alto.
    const small = DOORWAY.height / GAME_HEIGHT;
    this.inside = image(BATHROOM_TEXTURE, DOORWAY.x + DOORWAY.width / 2, DOORWAY.y);
    const seen = (DOORWAY.width / small) * RENDER_SCALE;
    this.inside
      .setScale(small / RENDER_SCALE)
      .setCrop((this.inside.width - seen) / 2, 0, seen, this.inside.height);
    this.leaf = scene.add
      .image(DOORWAY.x + DOORWAY.width, DOORWAY.y, texture)
      .setOrigin(1, 0)
      .setScale(1 / RENDER_SCALE);
    this.pansin = image(PANSIN_POSES.belly, 0, 0).setOrigin(0.5, 1);
    const counter = image(EMPTY_SHOP_TEXTURE, GAME_WIDTH / 2, 0);
    const edge = EMPTY_SHOP_COUNTER_Y * RENDER_SCALE;
    counter.setCrop(0, edge, counter.width, counter.height - edge);
    this.letter = image(letter.texture, letter.x, letter.y).setOrigin(0.5, 1);
    this.dust = scene.add.graphics();
    const ids = Object.keys(WORDS) as PortazoWord[];
    this.words = Object.fromEntries(
      ids.map((id, i) => {
        const { x, y } = WORDS[id];
        const text = comicText(scene, x, y, es.story.sounds[id], id === 'slam' ? 34 : 22);
        return [id, text.setRotation(i % 2 ? 0.1 : -0.1)] as const;
      }),
    ) as Record<PortazoWord, Phaser.GameObjects.Text>;
    this.shop = scene.add.container(0, 0, [
      image(EMPTY_SHOP_TEXTURE, GAME_WIDTH / 2, 0),
      this.inside,
      this.leaf,
      this.pansin,
      counter,
      this.letter,
      this.dust,
      ...Object.values(this.words),
    ]);

    // Mismo sitio y tamaño que tendrá en la tienda al dar el golpe.
    const { camera } = PORTAZO;
    this.coming = scene.add
      .image(
        GAME_WIDTH / 2 + (DOORWAY.x - camera.x) * camera.zoom,
        GAME_HEIGHT / 2 + (DOORWAY.y - camera.y) * camera.zoom,
        texture,
      )
      .setOrigin(0, 0);
  }

  show(frame: PortazoFrame): void {
    const { place, camera, door, pansin, letter, words } = frame;
    const view = place === 'shop' ? this.shop : this.bathroom;
    this.shop.setVisible(place === 'shop');
    this.bathroom.setVisible(place === 'bathroom');
    view
      .setScale(camera.zoom)
      .setPosition(
        GAME_WIDTH / 2 - camera.x * camera.zoom,
        GAME_HEIGHT / 2 - camera.y * camera.zoom,
      );

    const near = PORTAZO.camera.zoom / RENDER_SCALE;
    this.coming
      .setVisible(place === 'bathroom' && door > 0)
      .setScale(near * door, near * (1.25 - 0.25 * door));
    // Al final vuelve a quedar entreabierta, que es como está dibujada.
    this.inside.setVisible(pansin !== null && !pansin.arrived);
    this.leaf
      .setVisible(pansin === null || !pansin.arrived)
      .setScale(Math.max(0.12, door) / RENDER_SCALE, 1 / RENDER_SCALE);

    this.showPansin(pansin);
    this.letter.setVisible(letter > 0);
    if (letter > 0) {
      const { x, y } = OUT_OF_BATHROOM.letter;
      this.letter
        .setPosition(
          x - 130 * (1 - letter),
          y - 190 * (1 - letter) - Math.sin(letter * Math.PI) * 40,
        )
        .setAngle(-200 * (1 - letter));
    }
    this.drawDust(frame.dust);
    for (const [id, text] of Object.entries(this.words)) {
      const same = words.filter((word) => word.id === id);
      const amount = Math.max(0, ...same.map((word) => word.amount));
      const { x, y } = same.find((word) => word.amount === amount)?.at ?? WORDS[id as PortazoWord];
      text
        .setPosition(x, y)
        .setVisible(amount > 0)
        .setAlpha(amount)
        .setScale(0.6 + 0.4 * amount);
    }
  }

  destroy(): void {
    this.shop.destroy(true);
    this.bathroom.destroy(true);
    this.coming.destroy();
  }

  private showPansin(pansin: PortazoFrame['pansin']): void {
    this.pansin.setVisible(pansin !== null);
    if (!pansin) return;
    const { way, hop, tilt, arrived, away } = pansin;
    const to = OUT_OF_BATHROOM.pansin;
    const from = IN_DOORWAY;
    this.pansin
      .setTexture(arrived ? to.texture : away ? PANSIN_POSES.running : PANSIN_POSES.belly)
      .setOrigin(0.5, 1)
      .setPosition(from.x + (to.x - from.x) * way, from.y + (to.y - from.y) * way - hop * 9)
      .setScale((from.scale + (1 - from.scale) * way) / RENDER_SCALE)
      .setAngle(tilt * 4);
  }

  /** Nubecillas que salen por el marco al dar el golpe y se deshacen. */
  private drawDust(progress: number | null): void {
    this.dust.clear();
    if (progress === null) return;
    const { x, y, width, height } = DOORWAY;
    const spread = 1 - (1 - progress) ** 3;
    const middle = x + width / 2;
    // Montoncitos de tres bolas que se solapan, cada uno a su aire: sin orden, parecen humo.
    for (let i = 0; i < 16; i++) {
      const side = i % 2 ? 1 : -1;
      const [far, tall, size] = [scatter(i), scatter(i + 40), scatter(i + 80)];
      const px = middle + side * (width / 2 - 4 + spread * (8 + far * 34));
      const py = y + 8 + tall * (height - 20) - spread * (4 + size * 16);
      const radius = (3 + size * 6) * (0.5 + spread);
      this.dust.fillStyle(DUST, (0.35 + far * 0.3) * (1 - progress));
      this.dust.fillCircle(px, py, radius);
      this.dust.fillCircle(px + side * radius * 0.9, py - radius * 0.5, radius * 0.75);
      this.dust.fillCircle(px - side * radius * 0.4, py - radius * 0.9, radius * 0.6);
    }
  }
}
