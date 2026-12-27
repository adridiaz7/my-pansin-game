import * as Phaser from 'phaser';
import { ANOCHE, COLORS, GAME_HEIGHT, GAME_WIDTH, RENDER_SCALE } from '../../config';
import { es } from '../../i18n/es';
import type { Rect } from '../coords';
import type { AnocheFrame, AnocheWord } from './anoche';
import { balloon, comicText, drawDoor, drawHeart, drawStar, LIT, pop } from './anocheArt';
import { ANOCHE_SILHOUETTES, ART, BATHROOM, BEDROOM, CARRY, HEADS } from './anocheLayout';

type Graphics = Phaser.GameObjects.Graphics;
type Image = Phaser.GameObjects.Image;

/** El filo de luna que separa las sombras de la noche. */
const RIM = 0x9db2e8;
/** La madera de los marcos de la fachada. */
const FRAME = 0x6e4a2e;
/** La penumbra sobre la refriega. */
const GLOOM = 0x93a0cc;

/** Alto de Pansin en la ventana y dónde queda su coronilla, desde el borde de arriba del hueco. */
const PANSIN = { height: 162, toiletHeight: 138, seatedTop: 30, standingTop: -3 };
/** Ancho de ella asomada: casi toda la ventana. */
const AMADA_WIDTH = 214;
/** La nube de la refriega: más ancha que la cama y con prisa por cambiar de dibujo. */
const FIGHT = { width: 196, frameMs: 120, growMs: 180 };
/** Los que cargan con ella, respecto al centro de la comitiva. */
const PORTERS = [-112, -4, 104];
const STARS = [
  { x: 46, y: 32 },
  { x: 189, y: 23 },
  { x: 119, y: 57 },
  { x: 76, y: 83 },
  { x: 208, y: 74 },
];
/** Las copias que hacen de filo de luna, por detrás, y al final el dibujo. */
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
  steps: { x: 700, y: 512, size: 26, tilt: -0.06 },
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
  private readonly glow: Graphics;
  private readonly rooms: Record<'bedroom' | 'bathroom', { lit: Image; dark: Image }>;
  private readonly amada: Image;
  private readonly door: Graphics;
  private readonly heads: Image[];
  /** Los que trepan por la fachada, con sus copias de filo. */
  private readonly climbers: Image[][];
  private readonly fight: Image;
  private readonly pansin: Image;
  private readonly carry: Phaser.GameObjects.Container;
  /** Cada enano, con sus copias de filo. */
  private readonly porters: Image[][];
  private readonly lying: Image[];
  private readonly cheer: Graphics;
  private readonly shoe: Image;
  private readonly stars: Graphics;
  private readonly words: Map<AnocheWord, Phaser.GameObjects.Text>;
  private readonly card: Phaser.GameObjects.Container;
  private readonly shout: Phaser.GameObjects.Container;
  private readonly yes: Phaser.GameObjects.Container;
  private readonly no: Phaser.GameObjects.Container;

  constructor(scene: Phaser.Scene) {
    const graphics = () => scene.add.graphics();
    const silhouette = (texture: string) =>
      scene.add
        .image(0, 0, texture)
        .setOrigin(0.5, 0)
        .setTint(COLORS.outline)
        .setTintMode(Phaser.TintModes.FILL);

    const facade = scene.add
      .image(GAME_WIDTH / 2, GAME_HEIGHT / 2, ART.facade)
      .setScale(1 / RENDER_SCALE);
    this.glow = graphics();
    const room = ({ lit, dark }: { lit: string; dark: string }, { width, height }: Rect) => {
      const picture = (key: string) =>
        scene.add.image(0, 0, key).setOrigin(0).setDisplaySize(width, height);
      return { dark: picture(dark), lit: picture(lit) };
    };
    this.rooms = {
      bedroom: room(ART.bedroom, BEDROOM),
      bathroom: room(ART.bathroom, BATHROOM),
    };
    this.amada = silhouette(ANOCHE_SILHOUETTES.amada);
    this.heads = HEADS.map(() => scene.add.image(0, 0, ART.dwarf.peek).setOrigin(0.5, 0));
    this.fight = scene.add.image(0, 0, ART.fight[0]!).setTint(GLOOM);
    this.pansin = silhouette(ANOCHE_SILHOUETTES.toilet);

    // Todas menos la última, de un solo color: por detrás, son el filo.
    const outlined = (texture: string) =>
      LAYERS.map((_, i) => {
        const image = scene.add.image(0, 0, texture);
        if (i < LAYERS.length - 1) image.setTint(RIM).setTintMode(Phaser.TintModes.FILL);
        return image;
      });
    this.lying = outlined(ART.carried);
    this.porters = PORTERS.map(() => outlined(ART.dwarf.steps[0]!));
    this.climbers = HEADS.map(() => outlined(ART.dwarf.steps[0]!));
    this.door = graphics();
    this.cheer = graphics();
    this.carry = scene.add.container(0, 0, [...this.lying, ...this.porters.flat(), this.cheer]);

    this.shoe = scene.add
      .image(0, 0, ART.shoe)
      .setOrigin(0.5, 1)
      .setScale(1 / RENDER_SCALE);
    this.stars = graphics();

    this.words = new Map(
      (Object.keys(WORD_PLACES) as AnocheWord[]).map((id) => {
        const { x, y, size, tilt } = WORD_PLACES[id];
        return [id, comicText(scene, x, y, WORD_TEXTS[id], size).setRotation(tilt)];
      }),
    );
    this.card = balloon(scene, { x: 96, y: 24, width: 196, height: 62 }, es.anoche.card, 30);
    const shout = { x: 610, y: 190, width: 290, height: 88 };
    this.shout = balloon(scene, shout, es.anoche.shout, 38, [582, 272]);
    this.yes = balloon(
      scene,
      { x: 690, y: 246, width: 214, height: 70 },
      es.anoche.yes,
      32,
      [718, 346],
    );
    this.no = balloon(
      scene,
      { x: 822, y: 288, width: 126, height: 46 },
      es.anoche.no,
      17,
      [802, 364],
    );

    this.root = scene.add.container(0, 0, [
      facade,
      this.glow,
      this.rooms.bedroom.dark,
      this.rooms.bedroom.lit,
      this.rooms.bathroom.dark,
      this.rooms.bathroom.lit,
      this.amada,
      ...this.heads,
      this.fight,
      this.pansin,
      this.door,
      ...this.climbers.flat(),
      this.shoe,
      this.carry,
      this.stars,
      ...this.words.values(),
      this.card,
      this.shout,
      this.yes,
      this.no,
    ]);
  }

  /** Para que quien la usa la ponga en su capa o la sacuda. */
  get container(): Phaser.GameObjects.Container {
    return this.root;
  }

  destroy(): void {
    this.root.destroy(true);
  }

  show(frame: AnocheFrame): void {
    this.drawRooms(frame);
    this.drawBedroom(frame);
    this.drawPansin(frame);
    this.drawClimbers(frame);
    drawDoor(this.door.clear(), frame.door);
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
  }

  /** El interior de las dos ventanas: la luz va por encima de la oscuridad. */
  private drawRooms({ bedroomLight, bathroomLight = 1, windowShake }: AnocheFrame): void {
    const g = this.glow.clear();
    const { bedroom, bathroom } = this.rooms;
    for (const [{ lit, dark }, rect, light, dx] of [
      [bedroom, BEDROOM, bedroomLight, 0],
      [bathroom, BATHROOM, bathroomLight, windowShake],
    ] as const) {
      drawWindow(g, rect, light, dx);
      dark.setPosition(rect.x + dx, rect.y);
      lit.setPosition(rect.x + dx, rect.y).setAlpha(light);
    }
  }

  /** Ella llenando la ventana, los cabezones que asoman y, a oscuras, la refriega. */
  private drawBedroom({ ms, bedroomLight, dwarfs, stars, shout }: AnocheFrame): void {
    this.amada
      .setScale(AMADA_WIDTH / this.amada.width)
      .setPosition(
        BEDROOM.x + BEDROOM.width / 2 - 8,
        BEDROOM.y + 7 + Math.sin(ms / 420) * 2 - shout * 5,
      );
    cropTo(this.amada, BEDROOM);
    this.amada.setVisible(bedroomLight > 0).setAlpha(bedroomLight);

    const bottom = BEDROOM.y + BEDROOM.height;
    HEADS.forEach(({ x, width }, i) => {
      const amount = dwarfs[i]!;
      const head = this.heads[i]!.setVisible(amount > 0 && stars === null);
      if (!head.visible) return;
      const scale = width / head.width;
      // Suben desde abajo; si se pasan, se estiran, para no despegarse del marco.
      const stretch = Math.max(1, amount);
      const height = head.height * scale * stretch;
      head
        .setScale(scale, scale * stretch)
        .setPosition(BEDROOM.x + x, bottom - height * Math.min(1, amount));
      cropTo(head, BEDROOM);
    });

    this.fight.setVisible(stars !== null);
    if (stars === null) return;
    const grown = Phaser.Math.Easing.Back.Out(Math.min(1, stars / FIGHT.growMs), 2);
    const picture = ART.fight[Math.floor(stars / FIGHT.frameMs) % ART.fight.length]!;
    if (this.fight.texture.key !== picture) this.fight.setTexture(picture);
    this.fight
      .setScale((FIGHT.width / this.fight.width) * grown * (1 + Math.sin(ms / 70) * 0.05))
      .setPosition(
        BEDROOM.x + BEDROOM.width / 2 + Math.sin(ms / 53) * 9,
        BEDROOM.y + BEDROOM.height / 2 + Math.sin(ms / 37) * 5,
      )
      .setAngle(Math.sin(ms / 61) * 7);
  }

  /** Corren con los brazos en alto y trepan de espaldas, así que sin cara; dentro, solo asoman por el hueco. */
  private drawClimbers({ climbers, ms }: AnocheFrame): void {
    this.climbers.forEach((copies, i) => {
      const climber = climbers[i];
      for (const copy of copies) copy.setVisible(!!climber);
      if (!climber) return;
      const { x, y, stage } = climber;
      const step = Math.floor(ms / (stage === 'run' ? 110 : 150)) % ART.dwarf.steps.length;
      const picture = ART.dwarf.steps[step]!;
      const wiggle = stage === 'climb' ? Math.sin(ms / 60) * 3 : 0;
      copies.forEach((image, copy) => {
        const [dx, dy] = LAYERS[copy]!;
        const front = copy === LAYERS.length - 1;
        if (image.texture.key !== picture) image.setTexture(picture);
        const scale = CARRY.climberHeight / image.height;
        // El dibujo mira a la izquierda, y al entrar corren a la derecha.
        image
          .setOrigin(0.5, 0)
          .setFlipX(stage === 'run' || step === 1)
          .setScale(scale)
          .setPosition(x + dx + wiggle, y - CARRY.climberHeight + dy)
          .setCrop();
        if (front && stage === 'climb') {
          image.setTint(COLORS.outline).setTintMode(Phaser.TintModes.FILL);
        } else if (front) image.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
        if (stage !== 'in') return;
        image.setVisible(front);
        cropTo(image, BEDROOM);
      });
    });
  }

  private drawPansin({ pansin, ms, windowShake, bathroomLight = 1 }: AnocheFrame): void {
    this.pansin.setVisible(bathroomLight > 0).setAlpha(bathroomLight);
    const { pose, rise, hunch } = pansin;
    const texture = ANOCHE_SILHOUETTES[pose];
    if (this.pansin.texture.key !== texture) this.pansin.setTexture(texture);
    const height = pose === 'toilet' ? PANSIN.toiletHeight : PANSIN.height;
    const scale = height / this.pansin.height;
    const offset =
      pose === 'toilet'
        ? PANSIN.seatedTop
        : Phaser.Math.Linear(PANSIN.seatedTop, PANSIN.standingTop, rise);
    const top = BATHROOM.y + offset;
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
    // En la puerta caben de milagro; al salir crecen, porque se acercan.
    const size = Phaser.Math.Linear(CARRY.door.scale, 1, carry.depth);
    const ground = Phaser.Math.Linear(CARRY.door.groundY, CARRY.groundY, carry.depth);
    this.carry.setScale(size).setPosition(carry.x, ground - CARRY.groundY * size);
    const step = ms / ANOCHE.stepMs;
    const bounce = Math.abs(Math.sin(step * Math.PI)) * 9;
    const scale = CARRY.length / this.lying[0]!.width;
    const tilt = Math.sin(step * Math.PI) * 0.025;
    // Su espalda, sobre las manos de los enanos.
    const y =
      CARRY.groundY - CARRY.dwarfHeight * 0.8 - (this.lying[0]!.height * scale) / 2 - bounce;
    this.lying.forEach((image, i) => {
      const [dx, dy] = LAYERS[i]!;
      image
        .setScale(scale)
        .setPosition(dx, y + dy)
        .setRotation(tilt);
    });
    this.drawPorters(step);
    this.drawHearts(ms, y - this.lying[0]!.height * scale * 0.34);
  }

  /** Los tres enanos: dos dibujos que se turnan, cada uno a su paso, y sudando a chorros. */
  private drawPorters(step: number): void {
    const g = this.cheer.clear();
    this.porters.forEach((copies, i) => {
      const x = PORTERS[i]!;
      const picture = ART.dwarf.steps[Math.floor(step + i) % ART.dwarf.steps.length]!;
      const sag = Math.abs(Math.sin((step + i * 0.4) * Math.PI)) * 0.06;
      copies.forEach((image, copy) => {
        if (image.texture.key !== picture) image.setTexture(picture);
        const [dx, dy] = LAYERS[copy]!;
        const scale = CARRY.dwarfHeight / image.height;
        image
          .setOrigin(0.5, 1)
          .setScale(scale * (1 + sag), scale * (1 - sag))
          .setPosition(x + dx, CARRY.groundY + dy);
      });
      const drip = (step * 0.9 + i * 0.37) % 1;
      for (const side of [-1, 1]) {
        drawDrop(g, x + side * (30 + drip * 14), CARRY.groundY - 104 + drip * 30);
      }
    });
  }

  /** Ella va encantada: le salen corazones de la cabeza, que va delante. */
  private drawHearts(ms: number, y: number): void {
    for (let i = 0; i < 3; i++) {
      const t = (ms / 900 + i / 3) % 1;
      const x = -CARRY.length * 0.36 - 26 + i * 26 + Math.sin(t * 7) * 8;
      drawHeart(this.cheer, x, y - 10 - t * 60, 11 * (1 - t * 0.4), 1 - t);
    }
  }

  private drawShoe({ shoe }: AnocheFrame): void {
    this.shoe.setVisible(shoe !== null);
    if (!shoe) return;
    const tilt = (1 - shoe.fall) * 2.4;
    this.shoe.setPosition(shoe.x, shoe.y).setRotation(tilt);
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
}

/** El resplandor de una ventana y, si tiembla, su marco, que tapa el que está pintado. */
function drawWindow(g: Graphics, { x, y, width, height }: Rect, light: number, dx: number): void {
  const left = x + dx;
  if (dx !== 0) {
    g.fillStyle(COLORS.ink).fillRect(left - 9, y - 9, width + 18, height + 18);
    g.fillStyle(FRAME).fillRect(left - 6, y - 6, width + 12, height + 12);
    g.fillStyle(COLORS.ink).fillRect(left - 2, y - 2, width + 4, height + 4);
  }
  if (light > 0)
    g.fillStyle(LIT, 0.16 * light).fillRect(left - 20, y - 20, width + 40, height + 40);
}

function drawDrop(g: Graphics, x: number, y: number): void {
  g.fillStyle(COLORS.ink).fillCircle(x, y, 6);
  g.fillStyle(COLORS.sweat)
    .fillCircle(x, y, 4)
    .fillTriangle(x - 3, y - 2, x + 3, y - 2, x, y - 10);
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
