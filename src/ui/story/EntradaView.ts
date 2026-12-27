import * as Phaser from 'phaser';
import { ANOCHE, GAME_HEIGHT, GAME_WIDTH, MAX_GAME_WIDTH, MENU, RENDER_SCALE } from '../../config';
import { es } from '../../i18n/es';
import { anocheFrame } from './anoche';
import { comicText } from './anocheArt';
import { AnocheView } from './AnocheView';
import type { EntradaFrame, EntradaWord } from './entrada';
import { EMPTY_SHOP_TEXTURE, READING_LAYERS, PANSIN_POSES } from './storySteps';

/** Lo que deslumbra al cruzar una puerta. */
const GLARE = 0xfff3d6;

type Place = EntradaFrame['place'];

/** Dónde se lee cada ruido: en la tienda, junto a la puerta del baño; en el baño, alrededor de él. */
const WORDS: Record<'shop' | 'bathroom', Record<EntradaWord, { x: number; y: number }>> = {
  shop: {
    bell: { x: 480, y: 120 },
    cramp: { x: 838, y: 160 },
    fart: { x: 842, y: 226 },
    plop: { x: 832, y: 286 },
  },
  bathroom: {
    bell: { x: 480, y: 120 },
    cramp: { x: 250, y: 200 },
    fart: { x: 706, y: 300 },
    plop: { x: 700, y: 390 },
  },
};

/** Dibuja la entrada: tres decorados y una cámara que se pasea por ellos (`entrada.ts`). */
export class EntradaView {
  private readonly street: AnocheView;
  private readonly places: Record<Place, Phaser.GameObjects.Container>;
  private readonly pansin: Phaser.GameObjects.Image;
  private readonly words: Record<'shop' | 'bathroom', Record<EntradaWord, Phaser.GameObjects.Text>>;
  private readonly flash: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene) {
    const cover = (color: number) =>
      scene.add
        .graphics()
        .fillStyle(color)
        .fillRect(-(MAX_GAME_WIDTH - GAME_WIDTH) / 2, 0, MAX_GAME_WIDTH, GAME_HEIGHT);
    // La misma calle del título, ya amanecida: así el menú y la historia son un solo plano.
    this.street = new AnocheView(scene);
    const dawn = cover(MENU.dawnColor)
      .setBlendMode(Phaser.BlendModes.SCREEN)
      .setAlpha(MENU.dawnAlpha);

    const layers = (list: typeof READING_LAYERS) =>
      list.map(({ texture, x, y, bottom }) =>
        scene.add
          .image(x, y, texture)
          .setOrigin(0.5, bottom ? 1 : 0)
          .setScale(1 / RENDER_SCALE),
      );
    const bathroom = layers(READING_LAYERS);
    this.pansin = bathroom[READING_LAYERS.findIndex((l) => l.texture === PANSIN_POSES.toilet)]!;

    const written = (place: 'shop' | 'bathroom', size: number) => {
      const entries = (Object.keys(WORDS[place]) as EntradaWord[]).map((id, i) => {
        const { x, y } = WORDS[place][id];
        const text = comicText(scene, x, y, es.story.sounds[id], size);
        return [id, text.setRotation(i % 2 ? -0.1 : 0.1)] as const;
      });
      return Object.fromEntries(entries) as Record<EntradaWord, Phaser.GameObjects.Text>;
    };
    this.words = { shop: written('shop', 26), bathroom: written('bathroom', 46) };

    this.places = {
      street: scene.add.container(0, 0, [this.street.container, dawn]),
      shop: scene.add.container(0, 0, [
        ...layers([{ texture: EMPTY_SHOP_TEXTURE, x: GAME_WIDTH / 2, y: 0, bottom: false }]),
        ...Object.values(this.words.shop),
      ]),
      bathroom: scene.add.container(0, 0, [...bathroom, ...Object.values(this.words.bathroom)]),
    };
    this.flash = cover(GLARE);
  }

  show(frame: EntradaFrame): void {
    const { ms, place, camera, door, flash, strain } = frame;
    for (const [id, container] of Object.entries(this.places)) container.setVisible(id === place);
    this.places[place]
      .setScale(camera.zoom)
      .setPosition(
        GAME_WIDTH / 2 - camera.x * camera.zoom,
        GAME_HEIGHT / 2 - camera.y * camera.zoom,
      );
    if (place === 'street') this.street.show({ ...anocheFrame(ANOCHE.at.end), ms, door });
    else {
      for (const { id, text } of this.texts(place)) {
        // El mismo ruido se repite: vale el que se esté oyendo ahora.
        const amount = Math.max(
          0,
          ...frame.words.filter((word) => word.id === id).map((word) => word.amount),
        );
        text
          .setVisible(amount > 0)
          .setAlpha(amount)
          .setScale(0.6 + 0.4 * amount);
      }
    }
    // Apretando: más ancho, más bajo y tiritando.
    this.pansin
      .setScale((1 + 0.04 * strain) / RENDER_SCALE, (1 - 0.05 * strain) / RENDER_SCALE)
      .setX(GAME_WIDTH / 2 + Math.sin(ms / 28) * 2 * strain);
    this.flash.setVisible(flash > 0).setAlpha(flash);
  }

  destroy(): void {
    for (const container of Object.values(this.places)) container.destroy(true);
    this.flash.destroy();
  }

  private texts(place: 'shop' | 'bathroom') {
    return (Object.keys(WORDS[place]) as EntradaWord[]).map((id) => ({
      id,
      text: this.words[place][id],
    }));
  }
}
