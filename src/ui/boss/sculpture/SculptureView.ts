import * as Phaser from 'phaser';
import { COLORS, RENDER_SCALE } from '../../../config';
import { createRng } from '../../../core/rng';
import { STATUE_PARTS, type Sculpture, type StatuePart } from '../../../core/sculpture';
import { es } from '../../../i18n/es';
import type { Point } from '../../coords';
import { drawBox, inkText } from '../../day/panelParts';
import { addText } from '../../text';
import type { Dove } from './encore';
import { BANDS, BIS_STATUE, FIST, handAt, markAt, STATUE, STATUE_IMAGE } from './layout';

const TEXTURE = 'alcalde_estatua';
const CHOCOLATE = { dark: 0x4a2819, mid: 0x6b3a22, light: 0x9e6038, shine: 0xc98d5c };
const ORDER = { x: 322, y: 12, width: 306, height: 96 };
/** Su boca, hacia donde apunta el bocadillo. */
const MOUTH = { x: 206, y: 158 };
const MARK_RADIUS = 21;
/**
 * El tenedor, en píxeles del archivo: `head` es donde nacen las púas, que es lo que persigue el dedo. El
 * mango sale de su puño, así que se recorta por detrás. `hot`: el tinte del manotazo.
 */
const FORK = { retreatMs: 260, texture: 'alcalde_tenedor', head: 790, scale: 0.5, hot: 0xff9a86 };
/** La tela que tapa la estatua. */
const SHEET = { top: 158, width: 262, height: 364 };
const POP_MS = 280;
const SHOUT_MS = 800;
const REVEAL_MS = 350;
/** Lo que tarda en irse una paloma espantada. */
const SHOO_MS = 500;
/** Las imágenes de la paloma, al doble de su tamaño. `feet`: dónde pisa la posada, en tanto de su alto. */
const DOVE = {
  perched: { texture: 'alcalde_paloma_posada', feet: 0.63 },
  /** Los tres dibujos del aleteo; `body`: dónde queda el cuerpo en cada archivo, para que no dé saltos. */
  flying: [
    { texture: 'alcalde_paloma_vuelo_1', body: 82 },
    { texture: 'alcalde_paloma_vuelo_2', body: 71 },
    { texture: 'alcalde_paloma_vuelo_3', body: 29 },
  ],
  feathers: 0xa8a6ac,
};

interface Chip extends Point {
  vx: number;
  vy: number;
  size: number;
  ageMs: number;
  /** De chocolate si no se dice otra cosa. */
  color?: number;
}

interface PartView {
  lump: Phaser.GameObjects.Container;
  carved: Phaser.GameObjects.Image;
  popMs: number;
}

/** Dibuja la estatua, las marcas, el tenedor y las órdenes. No decide nada: pinta lo que dice `Sculpture`. */
export class SculptureView {
  private readonly parts = {} as Record<StatuePart, PartView>;
  private readonly cracks: Phaser.GameObjects.Graphics;
  private readonly marks: Phaser.GameObjects.Graphics;
  private readonly dust: Phaser.GameObjects.Graphics;
  private readonly sheet: Phaser.GameObjects.Image;
  private readonly rays: Phaser.GameObjects.Graphics;
  private readonly fork: Phaser.GameObjects.Image;
  private readonly bubble: Phaser.GameObjects.Graphics;
  private readonly orderText: Phaser.GameObjects.Text;
  private readonly notText: Phaser.GameObjects.Text;
  private readonly shoutText: Phaser.GameObjects.Text;
  private readonly statue: Phaser.GameObjects.Container;
  private readonly blotArt: Phaser.GameObjects.Graphics;
  /** Lo que grita él en el bis. */
  private outrage = '';
  private bis = false;
  private readonly flock: Phaser.GameObjects.Container;
  /** Las imágenes se reutilizan: en cada fotograma se colocan las que hagan falta. */
  private readonly birds: Phaser.GameObjects.Image[] = [];
  private used = 0;
  private gone: { at: Point; dir: number; ms: number; gain: Phaser.GameObjects.Text }[] = [];
  private readonly root: Phaser.GameObjects.Container;
  private readonly front: Phaser.GameObjects.Container;
  /** Solo adorna: su azar no cambia la partida. */
  private readonly rng = createRng('virutas');
  private chips: Chip[] = [];
  private timeMs = 0;
  private shoutMs = 0;
  private retreat: { at: Point; ms: number } | undefined;
  private revealMs = 0;
  private stunShakeMs = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    depth: number,
    private readonly game: Sculpture,
  ) {
    const flour = scene.add.graphics().fillStyle(COLORS.flour, 0.2);
    for (const [w, h] of [
      [470, 400],
      [400, 370],
      [320, 350],
    ] as const)
      flour.fillEllipse(STATUE.x, 336, w, h);
    this.rays = scene.add.graphics();
    for (const [i, part] of STATUE_PARTS.entries()) {
      const { y, bottom, half } = BANDS[part];
      const lump = addLump(scene, half + 26, (bottom - y) / 2 + 5, i);
      lump.setPosition(STATUE.x, (y + bottom) / 2);
      const carved =
        part === 'pedestal' ? addPedestal(scene) : cropStatue(scene, y - STATUE.top, bottom - y);
      this.parts[part] = { lump, carved, popMs: 0 };
    }
    this.cracks = scene.add.graphics();
    this.marks = scene.add.graphics();
    this.sheet = scene.add
      .image(STATUE.x, SHEET.top, 'alcalde_tela')
      .setOrigin(0.5, 0)
      .setDisplaySize(SHEET.width, SHEET.height);
    const views = STATUE_PARTS.map((part) => this.parts[part]);
    // Aparte, para poder verla entera algo más pequeña en el bis.
    this.statue = scene.add.container(
      0,
      0,
      views.map(({ carved }) => carved),
    );
    this.root = scene.add
      .container(0, 0, [
        flour,
        this.rays,
        // Los bloques detrás: lo ya esculpido no se tapa.
        ...views.map(({ lump }) => lump),
        this.statue,
        this.cracks,
        this.marks,
        this.sheet,
      ])
      .setDepth(depth);

    this.fork = scene.add
      .image(0, 0, FORK.texture)
      .setOrigin(0)
      .setScale(FORK.scale)
      .setVisible(false);
    this.dust = scene.add.graphics();
    this.bubble = scene.add.graphics();
    const { x, y, width } = ORDER;
    this.bubble
      .fillStyle(COLORS.ink)
      .fillTriangle(x + 2, y + 34, x + 2, y + 78, MOUTH.x + 30, MOUTH.y - 34);
    drawBox(this.bubble, ORDER, COLORS.bubble, 18);
    this.bubble
      .fillStyle(COLORS.bubble)
      .fillTriangle(x + 6, y + 41, x + 6, y + 70, MOUTH.x + 42, MOUTH.y - 40);
    this.orderText = inkText(scene, x + width / 2, 0, '', 21, width - 24);
    this.notText = inkText(scene, x + width / 2, 0, '', 21, width - 24).setColor('#b0321f');
    this.shoutText = addText(scene, STATUE.x, 220, '', {
      fontFamily: 'monospace',
      fontStyle: 'bold',
      fontSize: '44px',
      color: '#e0c060',
      stroke: '#1e130f',
      strokeThickness: 10,
    }).setOrigin(0.5);
    this.blotArt = scene.add.graphics();
    this.flock = scene.add.container(0, 0);
    this.front = scene.add
      .container(0, 0, [
        this.blotArt,
        this.flock,
        this.fork,
        this.dust,
        this.bubble,
        this.orderText,
        this.notText,
        this.shoutText,
      ])
      // Por delante del alcalde, que también está en la mesa.
      .setDepth(depth + 4);
    this.setVisible(false);
  }

  setVisible(visible: boolean): void {
    this.root.setVisible(visible);
    this.front.setVisible(visible);
  }

  /** Saltan virutas de chocolate de ese punto. */
  chip({ x, y }: Point, count = 7): void {
    for (let i = 0; i < count; i++) {
      this.chips.push({
        x,
        y,
        vx: (this.rng.next() - 0.5) * 0.5,
        vy: -0.1 - this.rng.next() * 0.3,
        size: 4 + this.rng.next() * 7,
        ageMs: 0,
      });
    }
  }

  pop(part: StatuePart): void {
    this.parts[part].popMs = POP_MS;
  }

  shout(text: string, at: Point): void {
    this.shoutText.setText(text).setPosition(at.x, at.y);
    this.shoutMs = SHOUT_MS;
  }

  slapped(at: Point): void {
    this.retreat = { at, ms: FORK.retreatMs };
  }

  /** Él, indignado, desde su bocadillo. */
  complain(text: string): void {
    this.outrage = text;
  }

  /** Una paloma espantada: se va volando hacia arriba y deja lo que vale. */
  shooed(at: Point, dir: number, gain: string): void {
    const label = addText(this.scene, at.x, at.y, gain, {
      fontFamily: 'monospace',
      fontStyle: 'bold',
      fontSize: '28px',
      color: '#e0c060',
      stroke: '#1e130f',
      strokeThickness: 7,
    }).setOrigin(0.5);
    this.front.add(label);
    this.gone.push({ at, dir, ms: 0, gain: label });
    for (let i = 0; i < 4; i++) {
      this.chips.push({
        x: at.x,
        y: at.y,
        vx: (this.rng.next() - 0.5) * 0.4,
        vy: -this.rng.next() * 0.2,
        size: 4 + this.rng.next() * 4,
        ageMs: 0,
        color: DOVE.feathers,
      });
    }
  }

  /** Las palomas del bis (o `null` si no las hay) y los recuerdos que han dejado, que se quedan. */
  drawBirds(doves: readonly Dove[] | null, blots: readonly Point[], dtMs: number): void {
    this.used = 0;
    if (doves) {
      this.bis = true;
      for (const { x, y, dir, perched, ageMs } of doves) this.dove(x, y, dir, ageMs, perched);
      this.drawBlots(blots);
    }
    // La estatua entera, igual de ancho que de alto, con los pies donde estaban.
    const scale = this.bis ? BIS_STATUE.scale : 1;
    this.statue.setScale(scale).setPosition(STATUE.x * (1 - scale), BIS_STATUE.base * (1 - scale));
    for (const bird of this.gone) {
      bird.ms += dtMs;
      const t = bird.ms / SHOO_MS;
      bird.gain.setY(bird.at.y - 34 * t).setAlpha(Math.min(1, (1 - t) * 3));
      if (t >= 1) bird.gain.destroy();
      else this.dove(bird.at.x - bird.dir * 120 * t, bird.at.y - 60 * t, -bird.dir, bird.ms, false);
    }
    for (const art of this.birds.slice(this.used)) art.setVisible(false);
    this.gone = this.gone.filter(({ ms }) => ms < SHOO_MS);
  }

  /** Una paloma con su centro en (x, y). La imagen mira a la izquierda. */
  private dove(x: number, y: number, dir: number, ageMs: number, perched: boolean): void {
    let art = this.birds[this.used];
    if (!art) {
      art = this.scene.add.image(0, 0, DOVE.perched.texture);
      this.birds.push(art);
      this.flock.add(art);
    }
    this.used++;
    if (perched) art.setTexture(DOVE.perched.texture).setOrigin(0.5, DOVE.perched.feet);
    else {
      // Arriba, a medias, abajo, a medias.
      const frame = [0, 1, 2, 1][Math.floor(ageMs / 70) % 4]!;
      const { texture, body } = DOVE.flying[frame]!;
      art.setTexture(texture).setOrigin(0.5, body / art.height);
    }
    art
      .setPosition(x, y)
      .setFlipX(dir > 0)
      .setScale(1 / RENDER_SCALE)
      .setVisible(true);
  }

  private drawBlots(blots: readonly Point[]): void {
    const g = this.blotArt.clear();
    for (const { x, y } of blots) {
      const drops = [
        [0, 0, 10],
        [-9, 2, 6],
        [9, 1, 7],
        [-3, 12, 4],
        [6, 15, 3],
      ] as const;
      g.fillStyle(COLORS.ink);
      for (const [dx, dy, r] of drops) g.fillCircle(x + dx, y + dy, r + 2.5);
      g.fillStyle(0xfbfbf4);
      for (const [dx, dy, r] of drops) g.fillCircle(x + dx, y + dy, r);
      g.fillRect(x - 5, y, 4, 13).fillRect(x + 3, y, 4, 16);
      g.fillStyle(0x8a8f6a).fillCircle(x + 2, y - 1, 3);
    }
  }

  shake(): void {
    this.stunShakeMs = 300;
  }

  update(dtMs: number, playing: boolean): void {
    const { game } = this;
    this.timeMs += dtMs;
    this.stunShakeMs = Math.max(0, this.stunShakeMs - dtMs);
    this.root.setX(this.stunShakeMs > 0 ? Math.sin(this.timeMs / 14) * 5 : 0);
    for (const part of STATUE_PARTS) this.drawPart(part, dtMs);
    this.dust.clear();
    this.drawSparkles();
    this.drawMarks(playing);
    this.drawSheet(dtMs);
    this.drawFork(dtMs);
    this.drawOrder(playing);
    this.drawChips(dtMs);
    this.shoutMs = Math.max(0, this.shoutMs - dtMs);
    const shown = 1 - this.shoutMs / SHOUT_MS;
    this.shoutText
      .setVisible(this.shoutMs > 0)
      .setScale(shown < 0.15 ? 1.7 - shown * 4.6 : 1)
      .setAlpha(Math.min(1, (this.shoutMs / SHOUT_MS) * 4))
      .setRotation(-0.07);
    this.rays.setVisible(!this.bis);
    if (game.phase === 'ended' && game.result!.completed && !this.bis) this.drawRays();
  }

  private drawPart(part: StatuePart, dtMs: number): void {
    const { game } = this;
    const view = this.parts[part];
    const done = game.done[part];
    view.popMs = Math.max(0, view.popMs - dtMs);
    const bounce = 1 + 0.16 * Math.sin((view.popMs / POP_MS) * Math.PI);
    // Solo el pedrusco bota: la estatua no cambia de forma nunca.
    view.lump.setVisible(!done).setScale(bounce);
    view.carved.setVisible(done);
  }

  /** Al tallar un trozo, destellos a sus lados. */
  private drawSparkles(): void {
    for (const part of STATUE_PARTS) {
      const { popMs } = this.parts[part];
      if (popMs <= 0 || !this.game.done[part]) continue;
      const { y, bottom, half } = BANDS[part];
      const size = 16 * Math.sin((popMs / POP_MS) * Math.PI);
      for (const side of [-1, 1]) {
        const x = STATUE.x + side * (half + 20);
        const cy = (y + bottom) / 2 + side * 8;
        for (const [color, extra] of [
          [COLORS.ink, 3],
          [COLORS.coin, 0],
        ] as const) {
          const long = size + extra;
          const thin = size / 4 + extra;
          this.dust
            .fillStyle(color)
            .fillTriangle(x - long, cy, x, cy - thin, x, cy + thin)
            .fillTriangle(x + long, cy, x, cy - thin, x, cy + thin)
            .fillTriangle(x, cy - long, x - thin, cy, x + thin, cy)
            .fillTriangle(x, cy + long, x - thin, cy, x + thin, cy);
        }
      }
    }
  }

  private drawMarks(playing: boolean): void {
    const { order, hits, marks, stunned } = this.game;
    this.cracks.clear();
    this.marks.clear();
    if (!order || !playing) return;
    const { y, bottom, half } = BANDS[order.part];
    this.cracks.lineStyle(4, COLORS.ink, 0.85);
    for (let i = 0; i < hits; i++) {
      const x = STATUE.x + (i - 1) * half * 0.6;
      const zigzag = [0, 9, -6, 7].map(
        (dx, step) => new Phaser.Math.Vector2(x + dx, y + ((bottom - y) * step) / 3),
      );
      this.cracks.strokePoints(zigzag);
    }
    const radius = MARK_RADIUS + Math.sin(this.timeMs / 110) * 3;
    for (const mark of marks) {
      // Las dos iguales: para distinguirlas hay que hacerle caso a él.
      const at = markAt(mark);
      this.marks.setAlpha(stunned ? 0.35 : 1);
      this.marks.lineStyle(11, COLORS.ink).strokeCircle(at.x, at.y, radius);
      this.marks.lineStyle(5, COLORS.coin).strokeCircle(at.x, at.y, radius);
      this.marks.fillStyle(COLORS.ink).fillCircle(at.x, at.y, 8);
      this.marks.fillStyle(COLORS.bubble).fillCircle(at.x, at.y, 5);
    }
  }

  private drawSheet(dtMs: number): void {
    const { phase, pulled, result } = this.game;
    const over = phase === 'ended' && result!.completed;
    if (over) this.revealMs = Math.min(REVEAL_MS, this.revealMs + dtMs);
    const fall = this.revealMs / REVEAL_MS;
    this.sheet
      .setVisible(phase === 'sheet' || (over && fall < 1))
      .setY(SHEET.top + pulled * 70 + fall * 420)
      .setAlpha(1 - fall * 0.6)
      .setRotation(phase === 'sheet' ? Math.sin(this.timeMs / 160) * 0.012 : 0);
  }

  /** Sale de su puño: con un brazo de más tendría tres manos. */
  private drawFork(dtMs: number): void {
    const { hand } = this.game;
    if (this.retreat) this.retreat.ms -= dtMs;
    if (this.retreat && this.retreat.ms <= 0) this.retreat = undefined;
    this.fork.setVisible(!!hand || !!this.retreat);
    if (!hand && !this.retreat) return;

    let at: Point;
    if (hand) {
      at = handAt(hand);
      // Cuanto más cerca, más le tiembla de gula.
      at.y += Math.sin(this.timeMs / 40) * 4 * hand.reach;
    } else {
      const left = this.retreat!.ms / FORK.retreatMs;
      at = {
        x: FIST.x + (this.retreat!.at.x - FIST.x) * left,
        y: FIST.y + (this.retreat!.at.y - FIST.y) * left,
      };
    }
    const angle = Math.atan2(at.y - FIST.y, at.x - FIST.x);
    const reach = Math.hypot(at.x - FIST.x, at.y - FIST.y);
    // Lo que queda por detrás del puño no se ve.
    const hidden = Math.max(0, FORK.head - reach / FORK.scale);
    const { width, height } = this.fork.frame;
    this.fork
      .setOrigin(FORK.head / width, 0.5)
      .setPosition(at.x, at.y)
      .setRotation(angle)
      .setCrop(hidden, 0, width - hidden, height);
    if (hand) this.fork.clearTint();
    else this.fork.setTint(FORK.hot);
  }

  private drawOrder(playing: boolean): void {
    const { order, phase } = this.game;
    const sheet = phase === 'sheet';
    const visible = playing && (sheet || order !== null || this.outrage !== '');
    for (const item of [this.bubble, this.orderText]) item.setVisible(visible);
    this.notText.setVisible(visible && !!order?.not);
    if (!visible) return;
    const middle = ORDER.y + ORDER.height / 2;
    this.orderText.setText(
      this.outrage || (sheet ? es.boss.sculpture.sheet : es.boss.sculpture.orders[order!.part]),
    );
    if (!order?.not) {
      this.orderText.setY(middle);
      return;
    }
    this.notText.setText(es.boss.sculpture.not[order.not]);
    this.orderText.setY(middle + (order.notFirst ? 22 : -22));
    this.notText.setY(middle + (order.notFirst ? -22 : 22));
  }

  private drawChips(dtMs: number): void {
    for (const chip of this.chips) {
      chip.ageMs += dtMs;
      chip.vy += 0.0012 * dtMs;
      chip.x += chip.vx * dtMs;
      chip.y += chip.vy * dtMs;
      const { x, y, size } = chip;
      this.dust
        .fillStyle(COLORS.ink)
        .fillRect(x - size / 2 - 1.5, y - size / 2 - 1.5, size + 3, size + 3);
      this.dust
        .fillStyle(chip.color ?? CHOCOLATE.light)
        .fillRect(x - size / 2, y - size / 2, size, size);
    }
    this.chips = this.chips.filter(({ ageMs, y }) => ageMs < 900 && y < 520);
  }

  /** Rayos de gloria tras la estatua inaugurada. */
  private drawRays(): void {
    const g = this.rays.clear().fillStyle(COLORS.coin, 0.5);
    const center = { x: STATUE.x, y: 320 };
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2 + this.timeMs / 2600;
      const at = (offset: number) => ({
        x: center.x + Math.cos(angle + offset) * 188,
        y: center.y + Math.sin(angle + offset) * 188,
      });
      const [a, b] = [at(-0.11), at(0.11)];
      g.fillTriangle(center.x, center.y, a.x, a.y, b.x, b.y);
    }
  }
}

/** Un trozo de la imagen a la altura que le toca. Bota desde su centro. */
function cropStatue(scene: Phaser.Scene, from: number, height: number) {
  const { scale, x, top } = STATUE;
  return scene.add
    .image(x, top, TEXTURE)
    .setOrigin(0.5, 0)
    .setScale(scale)
    .setCrop(0, from / scale, STATUE_IMAGE.width, height / scale);
}

/** Un trozo sin tallar: pedruscos de chocolate en fila, cada uno a su aire pero siempre igual. */
function addLump(scene: Phaser.Scene, halfWidth: number, halfHeight: number, seed: number) {
  const size = Math.max(52, halfHeight * 2 + 14);
  const count = Math.max(2, Math.round((halfWidth * 2) / (size * 0.72)));
  const step = (halfWidth * 2 - size) / (count - 1);
  const rocks = Array.from({ length: count }, (_, i) =>
    scene.add
      .image(size / 2 - halfWidth + i * step, Math.sin(seed * 3 + i * 2.1) * 3, 'alcalde_bloque')
      .setDisplaySize(size, size)
      // Solo inclinados: girados del todo, la luz vendría de abajo.
      .setRotation(Math.sin(seed * 7.3 + i * 1.7) * 0.22),
  );
  return scene.add.container(0, 0, rocks);
}

/** El pedestal: el pie se sale por debajo de la mesa, que es lo que lo hace parecer pesado. */
function addPedestal(scene: Phaser.Scene) {
  const { y, half } = BANDS.pedestal;
  return scene.add
    .image(STATUE.x, y - 14, 'alcalde_pedestal')
    .setOrigin(0.5, 0)
    .setDisplaySize(half * 2, 88);
}
