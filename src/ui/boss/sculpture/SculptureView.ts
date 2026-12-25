import * as Phaser from 'phaser';
import { COLORS } from '../../../config';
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
const STEEL = { fill: 0xb9bcc0, shine: 0xeef0f0, dark: 0x7d8288, hot: 0xe0705a };
const CLOTH = { fill: 0xf4ead8, fold: 0xd6c6ab };
const ORDER = { x: 322, y: 12, width: 306, height: 96 };
/** Su boca, hacia donde apunta el bocadillo. */
const MOUTH = { x: 206, y: 158 };
const MARK_RADIUS = 21;
/** El tenedor: los tramos del mango se van sacando unos de otros. */
const FORK = { retreatMs: 260, tines: 4, gap: 13, length: 46, neck: 30 };
const POP_MS = 280;
const SHOUT_MS = 800;
const REVEAL_MS = 350;
/** Lo que tarda en irse una paloma espantada. */
const SHOO_MS = 500;
const DOVE = { body: 0xd7dbe0, wing: 0x9aa3ad, beak: 0xf0a030 };

interface Chip extends Point {
  vx: number;
  vy: number;
  size: number;
  ageMs: number;
  /** De chocolate si no se dice otra cosa. */
  color?: number;
}

interface PartView {
  lump: Phaser.GameObjects.Graphics;
  carved: Phaser.GameObjects.Image | Phaser.GameObjects.Graphics;
  popMs: number;
}

/** Dibuja la estatua, las marcas, el tenedor y las órdenes. No decide nada: pinta lo que dice `Sculpture`. */
export class SculptureView {
  private readonly parts = {} as Record<StatuePart, PartView>;
  private readonly cracks: Phaser.GameObjects.Graphics;
  private readonly marks: Phaser.GameObjects.Graphics;
  private readonly dust: Phaser.GameObjects.Graphics;
  private readonly sheet: Phaser.GameObjects.Graphics;
  private readonly rays: Phaser.GameObjects.Graphics;
  private readonly fork: Phaser.GameObjects.Graphics;
  private readonly bubble: Phaser.GameObjects.Graphics;
  private readonly orderText: Phaser.GameObjects.Text;
  private readonly notText: Phaser.GameObjects.Text;
  private readonly shoutText: Phaser.GameObjects.Text;
  private readonly statue: Phaser.GameObjects.Container;
  private readonly blotArt: Phaser.GameObjects.Graphics;
  private readonly doveArt: Phaser.GameObjects.Graphics;
  /** Lo que grita él en el bis. */
  private outrage = '';
  private bis = false;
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
      const lump = scene.add.graphics().setPosition(STATUE.x, (y + bottom) / 2);
      drawLump(lump, half + 26, (bottom - y) / 2 + 5, i);
      const carved =
        part === 'pedestal' ? drawPedestal(scene) : cropStatue(scene, y - STATUE.top, bottom - y);
      this.parts[part] = { lump, carved, popMs: 0 };
    }
    this.cracks = scene.add.graphics();
    this.marks = scene.add.graphics();
    this.sheet = scene.add.graphics().setPosition(STATUE.x, 0);
    drawSheet(this.sheet);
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

    this.fork = scene.add.graphics();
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
    this.doveArt = scene.add.graphics();
    this.front = scene.add
      .container(0, 0, [
        this.blotArt,
        this.doveArt,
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
        color: DOVE.body,
      });
    }
  }

  /** Las palomas del bis (o `null` si no las hay) y los recuerdos que han dejado, que se quedan. */
  drawBirds(doves: readonly Dove[] | null, blots: readonly Point[], dtMs: number): void {
    const g = this.doveArt.clear();
    if (doves) {
      this.bis = true;
      for (const { x, y, dir, perched, ageMs } of doves) drawDove(g, x, y, dir, ageMs, perched);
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
      else
        drawDove(g, bird.at.x - bird.dir * 120 * t, bird.at.y - 60 * t, -bird.dir, bird.ms, false);
    }
    this.gone = this.gone.filter(({ ms }) => ms < SHOO_MS);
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
      .setY(pulled * 70 + fall * 420)
      .setAlpha(1 - fall * 0.6)
      .setRotation(phase === 'sheet' ? Math.sin(this.timeMs / 160) * 0.012 : 0);
  }

  /** Sale de su puño: con un brazo de más tendría tres manos. */
  private drawFork(dtMs: number): void {
    const { hand } = this.game;
    const g = this.fork.clear();
    if (this.retreat) this.retreat.ms -= dtMs;
    if (this.retreat && this.retreat.ms <= 0) this.retreat = undefined;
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
    /** Del eje del tenedor a la pantalla: `along` desde su centro y `side` hacia un lado. */
    const point = (along: number, side = 0): Point => ({
      x: at.x + Math.cos(angle) * along - Math.sin(angle) * side,
      y: at.y + Math.sin(angle) * along + Math.cos(angle) * side,
    });
    const color = hand ? STEEL.fill : STEEL.hot;
    const line = (width: number, tone: number, from: Point, to: Point) =>
      g.lineStyle(width, tone).lineBetween(from.x, from.y, to.x, to.y);

    const reach = Math.hypot(at.x - FIST.x, at.y - FIST.y);
    const wide = ((FORK.tines - 1) * FORK.gap) / 2;
    const sides = Array.from({ length: FORK.tines }, (_, i) => i * FORK.gap - wide);
    const bars = [
      // Tres tramos, cada vez más finos.
      ...[0, 1, 2].map((i) => ({
        width: 20 - i * 4,
        from: point(-reach + ((reach - FORK.neck) * i) / 3),
        to: point(-reach + ((reach - FORK.neck) * (i + 1)) / 3 + 4),
      })),
      { width: 12, from: point(-FORK.neck), to: point(0) },
      { width: 13, from: point(0, -wide - 4), to: point(0, wide + 4) },
      ...sides.map((side) => ({ width: 7, from: point(0, side), to: point(FORK.length, side) })),
    ];
    for (const { width, from, to } of bars) line(width + 7, COLORS.ink, from, to);
    for (const { width, from, to } of bars) line(width, color, from, to);
    for (const i of [1, 2]) {
      const joint = -reach + ((reach - FORK.neck) * i) / 3;
      line(5, STEEL.dark, point(joint, -11), point(joint, 11));
    }
    line(3, STEEL.shine, point(-reach + 6, -3), point(-FORK.neck, -3));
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

/** Una paloma, con contorno para que se lea sobre claro y sobre oscuro. Unos 60×40. */
function drawDove(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  dir: number,
  ageMs: number,
  perched: boolean,
) {
  const at = (along: number, up: number) => [x + along * dir, y - up] as const;
  const triangle = (color: number, a: Point, b: Point, c: Point) => {
    const [p, q, r] = [a, b, c].map((point) => at(point.x, point.y)) as [
      readonly [number, number],
      readonly [number, number],
      readonly [number, number],
    ];
    g.fillStyle(color).fillTriangle(...p, ...q, ...r);
    g.lineStyle(3, COLORS.ink).strokeTriangle(...p, ...q, ...r);
  };
  if (perched) {
    g.lineStyle(3, COLORS.ink);
    for (const leg of [-5, 6]) g.lineBetween(...at(leg, -8), ...at(leg, -18));
  }
  triangle(DOVE.wing, { x: -12, y: 4 }, { x: -32, y: 8 }, { x: -30, y: -8 });
  g.fillStyle(COLORS.ink).fillEllipse(x, y, 42, 29);
  g.fillCircle(...at(17, 11), 13);
  g.fillStyle(DOVE.body).fillEllipse(x, y, 36, 23);
  g.fillCircle(...at(17, 11), 10);
  triangle(DOVE.beak, { x: 26, y: 15 }, { x: 36, y: 9 }, { x: 25, y: 7 });
  g.fillStyle(COLORS.ink).fillCircle(...at(19, 13), 2.5);
  // Aleteando, el ala sube y baja; posada, la lleva recogida.
  const lift = perched ? -6 : Math.sin(ageMs / 60) * 22;
  triangle(DOVE.wing, { x: -12, y: 3 }, { x: 8, y: 3 }, { x: -12, y: lift });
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

/** Un pedrusco de chocolate sin tallar: irregular, pero siempre igual. */
function drawLump(
  g: Phaser.GameObjects.Graphics,
  halfWidth: number,
  halfHeight: number,
  seed: number,
) {
  const corners = [-1, -0.45, 0.4, 1, 1, 0.5, -0.5, -1].map((side, i) => {
    const jitter = Math.sin(seed * 7.3 + i * 2.1) * 9;
    const y = i < 4 ? -halfHeight : halfHeight;
    return new Phaser.Math.Vector2(side * halfWidth + jitter, y + Math.cos(seed + i * 1.7) * 4);
  });
  g.fillStyle(CHOCOLATE.mid).fillPoints(corners, true);
  // Caras talladas a lo bruto: unas a la luz y otras en sombra.
  const middle = corners.map(({ x, y }) => ({ x: x * 0.55, y: y * 0.4 }));
  corners.forEach((corner, i) => {
    const next = (i + 1) % corners.length;
    const [a, b] = [middle[i]!, middle[next]!];
    const lit = i < 3 || i === 7;
    g.fillStyle(lit ? CHOCOLATE.light : CHOCOLATE.dark, lit ? 0.55 : 0.8);
    g.fillPoints([corner, corners[next]!, b, a] as Phaser.Math.Vector2[], true);
  });
  g.lineStyle(4, COLORS.ink).strokePoints(corners, true, true);
}

function drawPedestal(scene: Phaser.Scene): Phaser.GameObjects.Graphics {
  const { y, bottom, half } = BANDS.pedestal;
  const g = scene.add.graphics().setPosition(STATUE.x, y);
  const step = (x: number, top: number, width: number, height: number) => {
    g.fillStyle(COLORS.ink).fillRect(x - 3, top - 3, width + 6, height + 6);
    g.fillStyle(CHOCOLATE.mid).fillRect(x, top, width, height);
    g.fillStyle(CHOCOLATE.shine).fillRect(x + 5, top + 3, width - 10, 3);
  };
  step(-half + 14, 0, half * 2 - 28, 18);
  step(-half, 20, half * 2, bottom - y - 22);
  return g;
}

function drawSheet(g: Phaser.GameObjects.Graphics): void {
  const outline = [
    [-34, 164],
    [0, 156],
    [36, 164],
    [70, 230],
    [104, 330],
    [120, 508],
    [84, 520],
    [48, 506],
    [6, 520],
    [-40, 506],
    [-82, 520],
    [-120, 508],
    [-102, 330],
    [-70, 230],
  ].map(([x, y]) => new Phaser.Math.Vector2(x, y));
  g.fillStyle(CLOTH.fill).fillPoints(outline, true);
  g.lineStyle(6, CLOTH.fold);
  g.lineBetween(-20, 220, -46, 490).lineBetween(16, 210, 10, 500).lineBetween(44, 260, 72, 495);
  g.lineStyle(5, COLORS.ink).strokePoints(outline, true, true);
}
