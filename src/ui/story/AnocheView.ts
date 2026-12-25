import * as Phaser from 'phaser';
import { ANOCHE, COLORS, GAME_HEIGHT, GAME_WIDTH, MAX_GAME_WIDTH } from '../../config';
import { es } from '../../i18n/es';
import type { Rect } from '../coords';
import { drawBox, inkText } from '../day/panelParts';
import { addText } from '../text';
import type { AnocheFrame, AnocheWord } from './anoche';
import { drawFacade, drawShoe, drawSky, drawStar } from './anocheArt';
import {
  ANOCHE_SILHOUETTES,
  BATHROOM,
  BEDROOM,
  CARRY,
  FACADE_TEXTURE,
  TITLE,
} from './anocheLayout';

type Graphics = Phaser.GameObjects.Graphics;
type Image = Phaser.GameObjects.Image;

const LIT = 0xf2c75c;
const LIT_HIGH = 0xfbe6a2;
const UNLIT = 0x1a2038;
const CURTAIN = 0xc9783c;
/** El filo de luna que separa las sombras de la noche. */
const RIM = 0x9db2e8;
const WARM_RIM = 0xf29a3c;

/** Alto de Pansin en la ventana, en píxeles de juego, y dónde queda su coronilla. */
const PANSIN = { height: 184, toiletHeight: 156, seatedTop: 380, standingTop: 330 };
/** Ancho de ella asomada: casi toda la ventana. */
const AMADA_WIDTH = 270;
/** Los tres cabezones del dormitorio: dónde asoman y cada cual más gordo. */
const HEADS = [
  { x: 36, radius: 21 },
  { x: 262, radius: 29 },
  { x: 196, radius: 39 },
];
/** Los que cargan con ella, respecto al centro de la comitiva. */
const PORTERS = [-112, -4, 104];
const STARS = [
  { x: 58, y: 42 },
  { x: 238, y: 30 },
  { x: 150, y: 74 },
  { x: 96, y: 108 },
  { x: 262, y: 96 },
];
/** Las copias de ella que hacen de filo, por detrás, y al final ella. */
const LAYERS: readonly (readonly [number, number])[] = [
  [-3, 0],
  [3, 0],
  [0, -3],
  [0, 3],
  [0, 0],
];

const WORD_PLACES: Record<AnocheWord, { x: number; y: number; size: number; tilt: number }> = {
  crickets: { x: 112, y: 480, size: 26, tilt: -0.08 },
  cramp: { x: 896, y: 306, size: 28, tilt: -0.14 },
  fart: { x: 904, y: 420, size: 34, tilt: 0.12 },
  steps: { x: 826, y: 512, size: 26, tilt: -0.06 },
  flush: { x: 904, y: 375, size: 24, tilt: -0.1 },
};

const WORD_TEXTS: Record<AnocheWord, string> = {
  crickets: es.anoche.crickets,
  cramp: es.story.sounds.cramp,
  fart: es.story.sounds.fart,
  steps: es.anoche.steps,
  flush: es.anoche.flush,
};

/** Dibuja «Anoche». No decide cuándo pasa nada: se lo dice el guion (`anoche.ts`). */
export class AnocheView {
  private readonly root: Phaser.GameObjects.Container;
  private readonly rooms: Graphics;
  private readonly amada: Image;
  private readonly heads: Graphics;
  private readonly pansin: Image;
  private readonly carry: Phaser.GameObjects.Container;
  private readonly porters: Graphics;
  private readonly lying: Image[];
  private readonly cheer: Graphics;
  private readonly shoe: Graphics | Image;
  private readonly stars: Graphics;
  private readonly words: Map<AnocheWord, Phaser.GameObjects.Text>;
  private readonly card: Phaser.GameObjects.Container;
  private readonly shout: Phaser.GameObjects.Container;
  private readonly yes: Phaser.GameObjects.Container;
  private readonly no: Phaser.GameObjects.Container;
  private readonly title: Phaser.GameObjects.Text;
  private readonly dust: Graphics;
  private readonly dawn: Graphics;
  private readonly fade: Graphics;

  constructor(private readonly scene: Phaser.Scene) {
    const graphics = () => scene.add.graphics();
    const silhouette = (texture: string) =>
      scene.add
        .image(0, 0, texture)
        .setOrigin(0.5, 0)
        .setTint(COLORS.outline)
        .setTintMode(Phaser.TintModes.FILL);

    const sky = graphics();
    drawSky(sky);
    let facade: Graphics | Image;
    if (FACADE_TEXTURE) {
      facade = scene.add.image(GAME_WIDTH / 2, 0, FACADE_TEXTURE).setOrigin(0.5, 0);
      facade.setDisplaySize(MAX_GAME_WIDTH, GAME_HEIGHT);
    } else {
      facade = graphics();
      drawFacade(facade);
    }
    this.rooms = graphics();
    this.amada = silhouette(ANOCHE_SILHOUETTES.amada);
    this.heads = graphics();
    this.pansin = silhouette(ANOCHE_SILHOUETTES.toilet);

    this.lying = LAYERS.map(([x, y], i) => {
      const image = scene.add
        .image(x, y, ANOCHE_SILHOUETTES.amada)
        .setRotation(-Math.PI / 2)
        .setTint(i < LAYERS.length - 1 ? RIM : COLORS.outline)
        .setTintMode(Phaser.TintModes.FILL);
      return image;
    });
    this.porters = graphics();
    this.cheer = graphics();
    this.carry = scene.add.container(0, 0, [this.porters, ...this.lying, this.cheer]);

    this.shoe = ANOCHE_SILHOUETTES.shoe
      ? scene.add.image(0, 0, ANOCHE_SILHOUETTES.shoe).setOrigin(0.5, 1).setScale(0.5)
      : graphics();
    this.stars = graphics();

    this.words = new Map(
      (Object.keys(WORD_PLACES) as AnocheWord[]).map((id) => {
        const { x, y, size, tilt } = WORD_PLACES[id];
        return [id, this.comicText(x, y, WORD_TEXTS[id], size).setRotation(tilt)];
      }),
    );
    this.card = this.balloon({ x: 96, y: 24, width: 196, height: 62 }, es.anoche.card, 30);
    const shout = { x: 650, y: 186, width: 290, height: 88 };
    this.shout = this.balloon(shout, es.anoche.shout, 38, [648, 262]);
    this.yes = this.balloon(
      { x: 700, y: 236, width: 214, height: 70 },
      es.anoche.yes,
      32,
      [736, 342],
    );
    this.no = this.balloon(
      { x: 786, y: 284, width: 132, height: 46 },
      es.anoche.no,
      17,
      [778, 362],
    );

    this.title = this.comicText(TITLE.x, TITLE.y, es.anoche.title, 138)
      .setStroke('#1e130f', 24)
      .setShadow(9, 11, '#7a2a20', 0, true, true);
    this.dust = graphics();
    const cover = (color: number) =>
      graphics()
        .fillStyle(color)
        .fillRect(-(MAX_GAME_WIDTH - GAME_WIDTH) / 2 - 24, -24, MAX_GAME_WIDTH + 48, 600);
    this.dawn = cover(0xf29a5c).setBlendMode(Phaser.BlendModes.SCREEN);
    this.fade = cover(COLORS.outline);

    this.root = scene.add.container(0, 0, [
      sky,
      facade,
      this.rooms,
      this.amada,
      this.heads,
      this.pansin,
      this.shoe,
      this.carry,
      this.stars,
      ...this.words.values(),
      this.card,
      this.shout,
      this.yes,
      this.no,
      this.dawn,
      this.title,
      this.dust,
      this.fade,
    ]);
  }

  destroy(): void {
    this.root.destroy(true);
  }

  show(frame: AnocheFrame): void {
    this.root.setPosition(frame.shake.x, frame.shake.y);
    this.drawRooms(frame);
    this.drawBedroom(frame);
    this.drawPansin(frame);
    this.drawCarry(frame);
    this.drawShoe(frame);
    this.drawStars(frame);

    for (const [id, text] of this.words) {
      const amount = frame.words.find((word) => word.id === id)?.amount ?? 0;
      text
        .setVisible(amount > 0)
        .setAlpha(amount)
        .setScale(0.6 + 0.4 * amount);
    }
    this.card.setVisible(frame.card > 0).setAlpha(frame.card);
    pop(this.shout, frame.shout, Math.sin(frame.ms / 40) * 3);
    pop(this.yes, frame.yes, 0);
    pop(this.no, frame.no, 0);

    this.drawTitle(frame);
    this.dawn.setAlpha(frame.dawn * 0.75);
    this.fade.setAlpha(frame.fade);
  }

  /** El interior de las dos ventanas: la luz. */
  private drawRooms({ bedroomLight, windowShake }: AnocheFrame): void {
    const g = this.rooms.clear();
    drawRoom(g, BEDROOM, bedroomLight, 0);
    drawRoom(g, BATHROOM, 1, windowShake);
  }

  /** Ella llenando la ventana, los cabezones que asoman y, a oscuras, solo sus ojos. */
  private drawBedroom({ ms, bedroomLight, dwarfs, shout }: AnocheFrame): void {
    this.amada
      .setScale(AMADA_WIDTH / this.amada.width)
      .setPosition(
        BEDROOM.x + BEDROOM.width / 2 - 8,
        BEDROOM.y + 7 + Math.sin(ms / 420) * 2 - shout * 5,
      );
    cropTo(this.amada, BEDROOM);
    this.amada.setVisible(bedroomLight > 0).setAlpha(bedroomLight);

    const g = this.heads.clear();
    const bottom = BEDROOM.y + BEDROOM.height;
    const dark = bedroomLight < 0.5;
    HEADS.forEach(({ x, radius }, i) => {
      const amount = dwarfs[i]!;
      if (amount <= 0) return;
      const r = radius * amount;
      // A oscuras forcejean: los ojos suben y bajan.
      const heave = dark ? Math.sin(ms / 90 + i * 2) * 7 : 0;
      const cx = BEDROOM.x + x + (dark ? Math.sin(ms / 130 + i) * 5 : 0);
      const cy = bottom - r - 8 * amount + heave;
      if (!dark) {
        g.fillStyle(WARM_RIM).fillCircle(cx, cy, r + 4);
        g.fillStyle(COLORS.outline)
          .fillRect(cx - r * 0.7, cy, r * 1.4, bottom - cy)
          .fillCircle(cx, cy, r);
        // El remolino, para que sean cabezas y no bolas.
        g.fillTriangle(cx - 6, cy - r + 3, cx + 2, cy - r - 9, cx + 7, cy - r + 3);
      }
      drawEyes(g, cx, cy - r * 0.08, r * 0.3, dark ? 0 : -1);
    });
  }

  private drawPansin({ pansin, ms, windowShake }: AnocheFrame): void {
    const { pose, rise, hunch } = pansin;
    const texture = ANOCHE_SILHOUETTES[pose];
    if (this.pansin.texture.key !== texture) this.pansin.setTexture(texture);
    const height = pose === 'toilet' ? PANSIN.toiletHeight : PANSIN.height;
    const scale = height / this.pansin.height;
    const top =
      pose === 'toilet'
        ? PANSIN.seatedTop
        : Phaser.Math.Linear(PANSIN.seatedTop, PANSIN.standingTop, rise);
    // Encogido: más ancho, más bajo y tiritando.
    this.pansin
      .setScale(scale * (1 + 0.1 * hunch), scale * (1 - 0.16 * hunch))
      .setPosition(
        BATHROOM.x + BATHROOM.width / 2 + windowShake + Math.sin(ms / 31) * 2 * hunch,
        top + 20 * hunch,
      );
    cropTo(this.pansin, BATHROOM);
  }

  private drawCarry({ carry, ms }: AnocheFrame): void {
    this.carry.setVisible(carry !== null);
    if (!carry) return;
    this.carry.setX(carry.x);
    const step = ms / ANOCHE.stepMs;
    const bounce = Math.abs(Math.sin(step * Math.PI)) * 9;
    const scale = CARRY.length / this.lying[0]!.height;
    const y = CARRY.groundY - 176 - bounce;
    this.lying.forEach((image, i) => {
      const [dx, dy] = LAYERS[i]!;
      image.setScale(scale).setPosition(dx, y + dy);
    });
    this.drawPorters(step, bounce);
    this.drawCheer(ms, y, scale);
  }

  /** Los tres enanos, aplastados: cabeza ancha, piernas abiertas y los ojos fuera. */
  private drawPorters(step: number, bounce: number): void {
    const g = this.porters.clear();
    const ground = CARRY.groundY;
    PORTERS.forEach((x, i) => {
      const sag = Math.abs(Math.sin(step * Math.PI + i * 1.3)) * 9;
      const shiver = Math.sin(step * 19 + i * 2) * 1.6;
      const head = { x: x + shiver, y: ground - 62 + sag };
      const stride = Math.sin(step * Math.PI + i * 2) * 12;
      const hands = ground - 112 - bounce;
      for (const [color, extra] of [
        [RIM, 6],
        [COLORS.outline, 0],
      ] as const) {
        const limb = (x1: number, y1: number, x2: number, y2: number, width: number) => {
          g.lineStyle(width + extra, color).lineBetween(x1, y1, x2, y2);
          g.fillStyle(color).fillCircle(x2, y2, (width + extra) / 2);
        };
        for (const side of [-1, 1]) {
          const knee = { x: x + side * 34, y: ground - 22 + sag * 0.6 };
          limb(x + side * 10, ground - 34 + sag, knee.x, knee.y, 14);
          limb(knee.x, knee.y, x + side * 24 + stride * side, ground - 2, 13);
          const elbow = { x: x + side * 52, y: head.y - 6 };
          limb(x + side * 14, ground - 42 + sag, elbow.x, elbow.y, 11);
          limb(elbow.x, elbow.y, x + side * 40 + shiver, hands, 10);
        }
        g.fillStyle(color).fillEllipse(x, ground - 36 + sag, 46 + extra, 34 + extra);
        g.fillStyle(color).fillEllipse(head.x, head.y, 72 + extra, 52 + extra - sag);
      }
      drawEyes(g, head.x, head.y - 4, 10, 1);
      drawGrit(g, head.x, head.y + 11);
      // Sudor a chorros.
      const drip = (step * 0.9 + i * 0.37) % 1;
      for (const side of [-1, 1]) {
        drawDrop(g, head.x + side * (40 + drip * 14), head.y - 16 + drip * 30);
      }
    });
  }

  /** Ella, encantada: saluda, sonríe con su hueco entre los dientes y le salen corazones. */
  private drawCheer(ms: number, y: number, scale: number): void {
    const g = this.cheer.clear();
    const { width, height } = this.lying[0]!;
    // Un punto de la imagen de pie, ya tumbada: lo de arriba queda a la izquierda.
    const at = (px: number, py: number) =>
      new Phaser.Math.Vector2((py - height / 2) * scale, y - (px - width / 2) * scale);
    const wave = Math.sin(ms / 90) * 16;
    const shoulder = at(440, 300);
    const elbow = { x: shoulder.x + 26, y: shoulder.y - 34 };
    const hand = { x: elbow.x + wave, y: elbow.y - 50 };
    for (const [color, extra] of [
      [RIM, 6],
      [COLORS.outline, 0],
    ] as const) {
      g.lineStyle(30 + extra, color).lineBetween(shoulder.x, shoulder.y, elbow.x, elbow.y);
      g.lineStyle(22 + extra, color).lineBetween(elbow.x, elbow.y, hand.x, hand.y);
      g.fillStyle(color).fillCircle(elbow.x, elbow.y, 13 + extra / 2);
      g.fillCircle(hand.x, hand.y, 17 + extra / 2);
      for (let finger = 0; finger < 4; finger++) {
        const angle = -2.2 + finger * 0.45 + wave / 60;
        const tip = { x: hand.x + Math.cos(angle) * 30, y: hand.y + Math.sin(angle) * 30 };
        g.lineStyle(8 + extra, color).lineBetween(hand.x, hand.y, tip.x, tip.y);
        g.fillStyle(color).fillCircle(tip.x, tip.y, 4 + extra / 2);
      }
    }
    const mouth = [at(184, 170), at(206, 198), at(234, 208), at(262, 196), at(282, 168)];
    g.fillStyle(COLORS.bubble).fillPoints(mouth, true);
    const [from, to] = [at(234, 208), at(234, 186)];
    g.lineStyle(5, COLORS.outline).lineBetween(from.x, from.y, to.x, to.y);
    // Los ojos cerrados de gusto.
    g.lineStyle(4, COLORS.bubble);
    for (const [px, py] of [
      [202, 118],
      [276, 114],
    ] as const) {
      g.strokePoints([at(px - 16, py + 8), at(px, py - 6), at(px + 16, py + 8)]);
    }
    const head = at(120, -10);
    for (let i = 0; i < 3; i++) {
      const t = (ms / 900 + i / 3) % 1;
      const x = head.x - 16 + i * 26 + Math.sin(t * 7) * 8;
      drawHeart(g, x, head.y - 10 - t * 60, 11 * (1 - t * 0.4), 1 - t);
    }
  }

  private drawShoe({ shoe }: AnocheFrame): void {
    this.shoe.setVisible(shoe !== null);
    if (!shoe) return;
    const tilt = (1 - shoe.fall) * 2.4;
    if (this.shoe instanceof Phaser.GameObjects.Graphics) {
      drawShoe(this.shoe, shoe.x, shoe.y, tilt);
    } else this.shoe.setPosition(shoe.x, shoe.y).setRotation(tilt);
  }

  private drawStars({ stars }: AnocheFrame): void {
    const g = this.stars.clear();
    if (stars === null) return;
    STARS.forEach(({ x, y }, i) => {
      // Cada una aparece a su tiempo, late y vuelve.
      const t = ((stars - i * 130) % 750) / 620;
      if (t < 0 || t > 1) return;
      drawStar(g, BEDROOM.x + x, BEDROOM.y + y, 8 + Math.sin(t * Math.PI) * 14, t * 1.6);
    });
  }

  private drawTitle({ title, dustMs }: AnocheFrame): void {
    this.title.setVisible(title !== null);
    if (title) {
      const { y, bounce, squash } = title;
      this.title.setPosition(TITLE.x, y - bounce).setScale(1 + 0.12 * squash, 1 - 0.2 * squash);
    }
    const g = this.dust.clear();
    if (dustMs === null) return;
    const t = dustMs / ANOCHE.dustMs;
    for (let i = 0; i < 18; i++) {
      const spread = Math.abs(Math.sin(i * 12.9));
      const x = TITLE.x + (i / 17 - 0.5) * (560 + 180 * t);
      const y = TITLE.y + 72 + t * (spread * 40 - 10);
      const radius = 10 + spread * 14 + t * 14;
      g.fillStyle(COLORS.flour, 0.9 * (1 - t)).fillCircle(x, y, radius);
      g.lineStyle(3, COLORS.ink, 0.7 * (1 - t)).strokeCircle(x, y, radius);
    }
  }

  /** Letra de cómic: amarilla con borde de tinta. */
  private comicText(x: number, y: number, content: string, size: number): Phaser.GameObjects.Text {
    return addText(this.scene, x, y, content, {
      fontFamily: 'monospace',
      fontStyle: 'bold',
      fontSize: `${size}px`,
      color: '#e0c060',
      stroke: '#1e130f',
      strokeThickness: Math.round(size / 5),
      padding: { x: 14, y: 6 },
    }).setOrigin(0.5);
  }

  /** Un bocadillo (o cartel, sin rabito) que sale desde su centro. */
  private balloon(
    { x, y, width, height }: Rect,
    content: string,
    size: number,
    tail?: [number, number],
  ): Phaser.GameObjects.Container {
    const [cx, cy] = [x + width / 2, y + height / 2];
    const g = this.scene.add.graphics();
    const local = { x: -width / 2, y: -height / 2, width, height };
    if (tail) {
      const [tx, ty] = [tail[0] - cx, tail[1] - cy];
      const baseX = -width / 2 + 22;
      g.fillStyle(COLORS.ink).fillTriangle(baseX - 16, 0, baseX + 26, 4, tx - 3, ty + 3);
      drawBox(g, local, COLORS.bubble, 20);
      g.fillStyle(COLORS.bubble).fillTriangle(baseX - 8, 2, baseX + 18, 4, tx + 3, ty - 3);
    } else drawBox(g, local, COLORS.bubble, 10);
    return this.scene.add.container(cx, cy, [g, inkText(this.scene, 0, 0, content, size)]);
  }
}

/** La luz de una habitación; con `dx`, la ventana tiembla con su marco. */
function drawRoom(g: Graphics, rect: Rect, light: number, dx: number): void {
  const { x, y, width, height } = rect;
  const left = x + dx;
  if (dx !== 0) g.fillStyle(COLORS.ink).fillRect(left - 9, y - 9, width + 18, height + 18);
  g.fillStyle(UNLIT).fillRect(left, y, width, height);
  if (light <= 0) return;
  g.fillStyle(LIT, 0.16 * light).fillRect(left - 20, y - 20, width + 40, height + 40);
  g.fillStyle(LIT, light).fillRect(left, y, width, height);
  g.fillStyle(LIT_HIGH, light).fillEllipse(
    left + width / 2,
    y + height * 0.45,
    width * 0.8,
    height * 0.85,
  );
  g.fillStyle(CURTAIN, light);
  g.fillTriangle(left, y, left + 24, y, left, y + height * 0.8);
  const right = left + width;
  g.fillTriangle(right, y, right - 24, y, right, y + height * 0.8);
}

function pop(object: Phaser.GameObjects.Container, amount: number, tilt: number): void {
  object
    .setVisible(amount > 0)
    .setAlpha(amount)
    .setScale(0.6 + 0.4 * Phaser.Math.Easing.Back.Out(amount, 2))
    .setAngle(tilt);
}

/** Dos ojos como platos, mirando a un lado (`look`: -1, 0 o 1). */
function drawEyes(g: Graphics, x: number, y: number, size: number, look: number): void {
  for (const side of [-1, 1]) {
    const ex = x + side * size * 1.25;
    g.fillStyle(COLORS.bubble).fillCircle(ex, y, size);
    g.fillStyle(COLORS.ink).fillCircle(ex + look * size * 0.3, y, size * 0.34);
  }
}

/** Dientes apretados. */
function drawGrit(g: Graphics, x: number, y: number): void {
  g.fillStyle(COLORS.bubble).fillRect(x - 14, y, 28, 7);
  g.lineStyle(1.5, COLORS.ink);
  for (const tooth of [-7, 0, 7]) g.lineBetween(x + tooth, y, x + tooth, y + 7);
}

function drawDrop(g: Graphics, x: number, y: number): void {
  g.fillStyle(COLORS.ink).fillCircle(x, y, 6);
  g.fillStyle(COLORS.sweat)
    .fillCircle(x, y, 4)
    .fillTriangle(x - 3, y - 2, x + 3, y - 2, x, y - 10);
}

function drawHeart(g: Graphics, x: number, y: number, size: number, alpha: number): void {
  g.fillStyle(0xe2674f, alpha)
    .fillCircle(x - size * 0.5, y, size * 0.6)
    .fillCircle(x + size * 0.5, y, size * 0.6)
    .fillTriangle(
      x - size * 1.08,
      y + size * 0.2,
      x + size * 1.08,
      y + size * 0.2,
      x,
      y + size * 1.3,
    );
}

/** Deja ver solo lo que cae dentro de `rect`; la imagen va sin girar y con origen arriba en el centro. */
function cropTo(image: Image, rect: Rect): void {
  const { width, height, scaleX, scaleY } = image;
  const left = image.x - (width * scaleX) / 2;
  const x = Math.max(0, (rect.x - left) / scaleX);
  const y = Math.max(0, (rect.y - image.y) / scaleY);
  const right = Math.min(width, (rect.x + rect.width - left) / scaleX);
  const bottom = Math.min(height, (rect.y + rect.height - image.y) / scaleY);
  image.setCrop(x, y, Math.max(0, right - x), Math.max(0, bottom - y));
}
