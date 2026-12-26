import * as Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, MAX_GAME_WIDTH } from '../../config';
import type { Ending } from '../../core/ransom';
import { es } from '../../i18n/es';
import { inkText } from '../day/panelParts';
import { balloon, comicText, drawHeart, pop } from './anocheArt';
import { CARRY, DOOR } from './anocheLayout';
import { AnocheView } from './AnocheView';
import type { EndingFrame } from './ending';
import { PANSIN_POSES } from './storySteps';

type Graphics = Phaser.GameObjects.Graphics;
type Image = Phaser.GameObjects.Image;

const LEFT = -(MAX_GAME_WIDTH - GAME_WIDTH) / 2;
/** El tinte de la noche sobre los que salen en color, y el del filo de luna de los enanos. */
const NIGHT = 0xb9c2e2;
const RIM = 0x9db2e8;
const LIT = 0xf2c75c;
const SACK = 0xc09a62;
const SACK_DARK = 0x8c6a3c;
const CARDBOARD = 0xc99a62;
const CARDBOARD_DARK = 0x9c7040;
const RIBBON = 0x6f9ccb;
/** Alto de Pansin en el umbral y ya en la calle, y por dónde pisa. */
const PANSIN = { doorHeight: 124, streetHeight: 178, doorY: 502, streetY: 527 };
const DWARF_HEIGHT = 112;
const AMADA_HEIGHT = 214;
const AMADA = { angry: 'final_amada_enfadada', happy: 'final_amada' };
const POSES = {
  calm: PANSIN_POSES.calm,
  belly: PANSIN_POSES.belly,
  happy: 'final_pansin_feliz',
};
const RAINDROPS = 170;

/** Dibuja los finales sobre la calle de «Anoche». Qué pasa y cuándo lo dice `ending.ts`. */
export class EndingView {
  private readonly root: Phaser.GameObjects.Container;
  private readonly street: AnocheView;
  private readonly door: Graphics;
  private readonly things: Graphics;
  private readonly pansin: Image;
  private readonly amada: Image;
  /** Cada enano, con sus dos copias claras por detrás para que se vea de noche. */
  private readonly dwarfs: Image[][];
  private readonly rain: Graphics;
  private readonly cramp: Phaser.GameObjects.Text;
  private readonly card: Phaser.GameObjects.Container;
  private readonly count: Phaser.GameObjects.Container;
  private readonly countText: Phaser.GameObjects.Text;
  private readonly verdict: Phaser.GameObjects.Container;
  private readonly shout: Phaser.GameObjects.Container;
  private readonly yes: Phaser.GameObjects.Container;
  private readonly fade: Graphics;

  constructor(
    scene: Phaser.Scene,
    private readonly money: { ending: Ending; pot: number; price: number },
  ) {
    const graphics = () => scene.add.graphics();
    const standing = (texture: string) => scene.add.image(0, 0, texture).setOrigin(0.5, 1);
    this.street = new AnocheView(scene);
    this.door = graphics();
    this.amada = standing(AMADA.angry).setTint(NIGHT);
    this.pansin = standing(PANSIN_POSES.calm).setTint(NIGHT);
    this.dwarfs = [0, 1, 2].map(() =>
      [RIM, RIM, null].map((rim) => {
        const image = standing('final_enano_chulo');
        return rim === null ? image : image.setTint(rim).setTintMode(Phaser.TintModes.FILL);
      }),
    );
    this.things = graphics();
    this.rain = graphics();
    this.cramp = comicText(scene, 0, 0, es.story.sounds.cramp, 28).setRotation(-0.12);
    this.card = balloon(scene, { x: 60, y: 24, width: 390, height: 62 }, es.finale.card, 27);
    this.count = balloon(scene, { x: 300, y: 30, width: 360, height: 62 }, '', 26);
    this.countText = inkText(scene, 0, 0, '', 26);
    this.count.add(this.countText);
    const verdict = es.finale[money.ending].verdict;
    this.verdict = balloon(
      scene,
      { x: 170, y: 310, width: 90 + verdict.length * 12, height: 64 },
      verdict,
      20,
      [262, 414],
    );
    this.shout = balloon(
      scene,
      { x: 400, y: 214, width: 270, height: 80 },
      es.anoche.shout,
      35,
      [388, 340],
    );
    this.yes = balloon(
      scene,
      { x: 690, y: 246, width: 214, height: 70 },
      es.anoche.yes,
      32,
      [718, 346],
    );
    this.fade = graphics()
      .fillStyle(COLORS.outline)
      .fillRect(LEFT - 4, -4, MAX_GAME_WIDTH + 8, GAME_HEIGHT + 8);
    this.root = scene.add.container(0, 0, [
      this.street.container,
      this.door,
      ...this.dwarfs.flat(),
      this.amada,
      this.pansin,
      this.things,
      this.rain,
      this.cramp,
      this.card,
      this.count,
      this.verdict,
      this.shout,
      this.yes,
      this.fade,
    ]);
  }

  destroy(): void {
    this.root.destroy(true);
  }

  show(frame: EndingFrame): void {
    const { ms } = frame;
    this.street.show(frame.street);
    this.things.clear();
    this.drawDoor(frame.door);
    this.drawDwarfs(frame);
    this.drawPansin(frame);
    this.drawAmada(frame);
    if (frame.sack) this.drop(drawSack, frame.sack);
    if (frame.box) this.drop(drawBoxOpen, frame.box);
    this.drawRain(frame);

    const { pot, price } = this.money;
    this.cramp
      .setVisible(frame.cramp > 0)
      .setAlpha(frame.cramp)
      .setPosition(frame.pansin ? frame.pansin.x + 110 : 896, frame.pansin ? 350 : 306);
    this.card.setVisible(frame.card > 0).setAlpha(frame.card);
    this.count.setVisible(frame.counted !== null);
    if (frame.counted !== null) {
      this.countText.setText(es.finale.counted(Math.round(pot * frame.counted), price));
    }
    pop(this.verdict, frame.verdict, 0);
    pop(this.shout, frame.shout, Math.sin(ms / 40) * 3);
    pop(this.yes, frame.yes, 0);
    this.fade.setAlpha(frame.fade);
  }

  /** La puerta abierta: el hueco con luz y su reflejo en el suelo. */
  private drawDoor(light: number): void {
    const g = this.door.clear();
    if (light <= 0) return;
    const { x, y, width, height } = DOOR;
    g.fillStyle(COLORS.ink, light).fillRect(x, y, width, height);
    g.fillStyle(LIT, light).fillRect(x + 5, y + 5, width - 10, height - 5);
    g.fillStyle(LIT, 0.22 * light).fillPoints(
      [
        new Phaser.Math.Vector2(x, y + height),
        new Phaser.Math.Vector2(x + width, y + height),
        new Phaser.Math.Vector2(x + width + 46, GAME_HEIGHT),
        new Phaser.Math.Vector2(x - 46, GAME_HEIGHT),
      ],
      true,
    );
  }

  private drawPansin({ pansin, ms }: EndingFrame): void {
    this.pansin.setVisible(pansin !== null);
    if (!pansin) return;
    const texture = POSES[pansin.pose];
    if (this.pansin.texture.key !== texture) this.pansin.setTexture(texture);
    const { doorHeight, streetHeight, doorY, streetY } = PANSIN;
    const height = Phaser.Math.Linear(doorHeight, streetHeight, pansin.depth);
    const y = Phaser.Math.Linear(doorY, streetY, pansin.depth);
    const step = pansin.moving ? Math.sin(ms / 70) : 0;
    this.pansin
      .setScale(height / this.pansin.height)
      .setPosition(pansin.x, y - Math.abs(step) * 6)
      .setRotation(step * 0.04);
    if (pansin.holding) drawSack(this.things, pansin.x - 40, y - height * 0.22, 0.85);
  }

  private drawDwarfs({ dwarfs, ms }: EndingFrame): void {
    this.dwarfs.forEach((copies, i) => {
      const dwarf = dwarfs[i];
      for (const copy of copies) copy.setVisible(dwarf !== undefined);
      if (!dwarf) return;
      const texture = dwarf.pose === 'smug' ? 'final_enano_chulo' : 'final_enano_cansado';
      // Tres iguales cantarían: cada uno, de su altura.
      const height = DWARF_HEIGHT * (1 - i * 0.07);
      const step = dwarf.moving ? Math.sin(ms / 60 + i * 2) : Math.sin(ms / 300 + i * 2) * 0.12;
      const y = CARRY.groundY - Math.abs(step) * 8;
      copies.forEach((image, copy) => {
        if (image.texture.key !== texture) image.setTexture(texture);
        const scale = height / image.height;
        // El dibujo original mira a la izquierda.
        image
          .setScale(scale * -dwarf.facing, scale)
          .setPosition(dwarf.x + [-2.5, 2.5, 0][copy]!, y - (copy < 2 ? 2 : 0))
          .setRotation(step * 0.1);
      });
      const hands = dwarf.x + dwarf.facing * 46;
      if (dwarf.holding === 'sack') drawSack(this.things, hands, y - 20, 1);
      if (dwarf.holding === 'box') drawBoxOpen(this.things, hands, y - 24, 1);
    });
  }

  private drawAmada({ amada, ms }: EndingFrame): void {
    this.amada.setVisible(amada !== null);
    if (!amada) return;
    const texture = AMADA[amada.mood];
    if (this.amada.texture.key !== texture) this.amada.setTexture(texture);
    // Cae de golpe y se aplasta un poco.
    const squash = Math.sin(amada.fall * Math.PI) * 0.12;
    const scale = AMADA_HEIGHT / this.amada.height;
    this.amada
      .setScale(scale * (1 + squash), scale * (1 - squash))
      .setPosition(amada.x, CARRY.groundY - (1 - amada.fall) * 60);
    if (amada.fall < 1 || amada.mood === 'angry') return;
    for (let i = 0; i < 3; i++) {
      const t = (ms / 1100 + i / 3) % 1;
      const x = amada.x - 40 + i * 40 + Math.sin(t * 7) * 8;
      drawHeart(this.things, x, 300 - t * 60, 11 * (1 - t * 0.4), 1 - t);
    }
  }

  /** Cae al suelo desde las manos. */
  private drop(draw: typeof drawSack, { x, fall }: { x: number; fall: number }): void {
    draw(this.things, x, CARRY.groundY - 2 - (1 - fall ** 2) * 36, 1);
  }

  private drawRain({ rain, ms }: EndingFrame): void {
    const g = this.rain.clear();
    if (rain <= 0) return;
    g.fillStyle(0x14203c, 0.28 * rain).fillRect(LEFT - 4, -4, MAX_GAME_WIDTH + 8, GAME_HEIGHT + 8);
    g.lineStyle(2, RIM, 0.55);
    for (let i = 0; i < RAINDROPS * rain; i++) {
      // Repartidas sin azar: cada gota, un paso fijo de la anterior.
      const x = LEFT + ((i * 0.618) % 1) * (MAX_GAME_WIDTH + 80);
      const t = (ms / 620 + i * 0.377) % 1;
      const y = -40 + t * (GAME_HEIGHT + 60);
      g.lineBetween(x - t * 50, y, x - t * 50 - 4, y + 24);
    }
  }
}

/** El saco del dinero; (x, y): el centro de su base. */
function drawSack(g: Graphics, x: number, y: number, size: number): void {
  const at = (dx: number, dy: number) => new Phaser.Math.Vector2(x + dx * size, y + dy * size);
  const oval = (dx: number, dy: number, w: number, h: number) =>
    g.fillEllipse(x + dx * size, y + dy * size, w * size, h * size);
  g.fillStyle(COLORS.ink);
  oval(0, -24, 72, 56);
  g.fillPoints([at(-15, -44), at(-19, -70), at(19, -70), at(15, -44)], true);
  g.fillStyle(SACK_DARK);
  oval(0, -24, 65, 49);
  g.fillStyle(SACK);
  oval(-4, -27, 53, 40);
  g.fillPoints([at(-10, -46), at(-14, -66), at(14, -66), at(10, -46)], true);
  g.lineStyle(5 * size, COLORS.ink).lineBetween(
    x - 13 * size,
    y - 50 * size,
    x + 13 * size,
    y - 50 * size,
  );
  g.fillStyle(COLORS.ink).fillCircle(x, y - 24 * size, 13 * size);
  g.fillStyle(COLORS.coin).fillCircle(x, y - 24 * size, 10 * size);
}

/** La caja con su lazo; (x, y): el centro de su base. */
function drawBoxOpen(g: Graphics, x: number, y: number, size: number): void {
  const [w, h] = [70 * size, 44 * size];
  g.fillStyle(COLORS.ink).fillRect(x - w / 2 - 3, y - h - 3, w + 6, h + 6);
  g.fillStyle(CARDBOARD).fillRect(x - w / 2, y - h, w, h);
  g.fillStyle(CARDBOARD_DARK).fillRect(x + w * 0.2, y - h, w * 0.3, h);
  g.fillStyle(RIBBON).fillRect(x - 6 * size, y - h, 12 * size, h);
  for (const side of [-1, 1]) {
    const bow = (reach: number) =>
      g.fillTriangle(x, y - h, x + side * reach, y - h - reach * 0.8, x + side * reach, y - h + 4);
    g.fillStyle(COLORS.ink);
    bow(25 * size);
    g.fillStyle(RIBBON);
    bow(20 * size);
  }
  g.fillStyle(COLORS.ink).fillCircle(x, y - h, 7 * size);
  g.fillStyle(RIBBON).fillCircle(x, y - h, 4.5 * size);
}
