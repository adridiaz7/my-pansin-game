import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { BOX_RIM, CELL, SHAPES, type Packing, type Piece, type PieceKind } from './logic';
import barUrl from './assets/empaquetar_barrita.webp';
import bunUrl from './assets/empaquetar_bollo.webp';
import boxUrl from './assets/empaquetar_caja.webp';
import croissantUrl from './assets/empaquetar_croissant.webp';
import bowUrl from './assets/empaquetar_lazo.webp';
import donutUrl from './assets/empaquetar_rosquilla.webp';

/**
 * Dibujo de "¡Empaqueta!": la caja, las piezas y el lazo son imágenes; las casillas, la tapa cerrada y el
 * estallido, por código. Lee la lógica y la pinta: aquí no se decide nada.
 */

const ART = {
  donut: 'empaquetar-rosquilla',
  bun: 'empaquetar-bollo',
  bar: 'empaquetar-barrita',
  croissant: 'empaquetar-croissant',
  box: 'empaquetar-caja',
  bow: 'empaquetar-lazo',
};
/** Largo, grosor (en píxeles del archivo) e inclinación de la barrita, dibujada en diagonal. */
const BAR = { long: 413, short: 165, angle: 42 };
/** El fondo de la caja dentro de su archivo; lo de encima es la tapa. */
const BOX = { x: 44, y: 166, width: 870 };

type Graphics = Phaser.GameObjects.Graphics;
type Container = Phaser.GameObjects.Container;

const PALETTE = {
  box: 0xe8899c,
  boxDark: 0xc4667c,
  inside: 0xf9d9d6,
  cell: 0xefbcc0,
  glow: 0xfff0a0,
  glowEdge: 0xe0a020,
  ribbon: 0xf0dfb4,
  crumb: 0xc4924f,
  tape: 0xfaf4e0,
};

/** Aire entre el dibujo de una pieza y el borde de sus casillas. */
const INSET = 6;
const LIFT = { scale: 1.04, shadow: 11 };
const MOVE_MS = 110;
const LID_MS = 160;
const BOW_MS = 130;
const FLY_MS = 320;
/** Alto de la tapa abierta, que asoma por detrás de la caja. */
const FLAP = 44;
/** Lo que encoge una pieza al saltar, para que girada siga cabiendo. */
const JUMP_SHRINK = 0.8;

const DEPTH = { box: 1, glow: 2, piece: 4, lid: 10, bow: 11, burst: 12, shadow: 19, held: 20 };

interface Sprite {
  root: Container;
  /** Dónde se le ha mandado ir: si cambia, se desliza hasta allí. */
  goal: string;
}

export function preloadPacking(scene: Phaser.Scene): void {
  scene.load.image(ART.donut, donutUrl);
  scene.load.image(ART.bun, bunUrl);
  scene.load.image(ART.bar, barUrl);
  scene.load.image(ART.croissant, croissantUrl);
  scene.load.image(ART.box, boxUrl);
  scene.load.image(ART.bow, bowUrl);
}

export class PackingView {
  private readonly boxArt: Container;
  private readonly glow: Graphics;
  private readonly shadow: Graphics;
  private readonly sprites = new Map<number, Sprite>();
  private readonly extras: (Graphics | Container | Phaser.GameObjects.Image)[] = [];
  private finished = false;
  private destroyed = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly area: Phaser.Geom.Rectangle,
  ) {
    this.boxArt = scene.add.container().setDepth(DEPTH.box);
    this.glow = scene.add.graphics().setDepth(DEPTH.glow);
    this.shadow = scene.add.graphics().setDepth(DEPTH.shadow);
  }

  draw(packing: Packing): void {
    if (this.finished) return;
    if (this.sprites.size === 0) this.drawBox(packing);
    this.drawGlow(packing);
    this.drawShadow(packing);
    for (const piece of packing.pieces) this.place(packing, piece);
  }

  /** Remate: la tapa se cierra con un lazo, o la caja revienta. Ya no habrá `update`. */
  finish(packing: Packing, success: boolean): void {
    this.draw(packing);
    this.finished = true;
    this.glow.clear();
    this.shadow.clear();
    // Que no quede nada a medio camino.
    for (const piece of packing.pieces) this.settle(packing, piece);
    if (success) this.close(packing);
    else this.burst(packing);
  }

  /** Se puede llamar más de una vez. */
  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    const pieces = [...this.sprites.values()].map((sprite) => sprite.root);
    for (const object of [this.boxArt, this.glow, this.shadow, ...pieces, ...this.extras]) {
      this.scene.tweens.killTweensOf(object);
      object.destroy();
    }
  }

  /** Posición del centro y escala de una pieza, en la pantalla. */
  private pose(packing: Packing, id: number) {
    const { x, y, width, height, cell } = packing.rectOf(id);
    const lifted = packing.held?.id === id;
    return {
      x: this.area.x + x + width / 2,
      y: this.area.y + y + height / 2,
      scale: (cell / CELL) * (lifted ? LIFT.scale : 1),
    };
  }

  private place(packing: Packing, piece: Piece): void {
    const pose = this.pose(packing, piece.id);
    const goal = `${pose.x},${pose.y},${pose.scale}`;
    let sprite = this.sprites.get(piece.id);
    if (!sprite) {
      const art = pieceArt(this.scene, piece.kind, piece.fixed);
      const root = this.scene.add.container(pose.x, pose.y, art).setScale(pose.scale);
      sprite = { root, goal };
      this.sprites.set(piece.id, sprite);
    }
    const { root } = sprite;
    if (packing.held?.id === piece.id) {
      // En el dedo va pegada al dedo, sin suavizados.
      this.scene.tweens.killTweensOf(root);
      root.setPosition(pose.x, pose.y).setScale(pose.scale).setDepth(DEPTH.held);
      sprite.goal = goal;
      return;
    }
    if (sprite.goal === goal) {
      if (!this.scene.tweens.isTweening(root)) root.setDepth(DEPTH.piece);
      return;
    }
    sprite.goal = goal;
    this.scene.tweens.killTweensOf(root);
    this.scene.tweens.add({ targets: root, ...pose, duration: MOVE_MS, ease: 'Cubic.easeOut' });
  }

  private settle(packing: Packing, piece: Piece): void {
    const { x, y, scale } = this.pose(packing, piece.id);
    const { root } = this.sprites.get(piece.id)!;
    this.scene.tweens.killTweensOf(root);
    root.setPosition(x, y).setScale(scale).setDepth(DEPTH.piece);
  }

  private drawBox({ box, cols, rows }: Packing): void {
    const x = this.area.x + box.x - BOX_RIM;
    const y = this.area.y + box.y - BOX_RIM;
    const width = box.width + BOX_RIM * 2;
    const height = box.height + BOX_RIM * 2;

    // Tapa y fondo salen del mismo dibujo, pero cada uno se estira a su medida.
    const texture = this.scene.textures.get(ART.box);
    const source = texture.getSourceImage();
    if (!texture.has('fondo')) {
      texture.add('tapa', 0, 0, 0, source.width, BOX.y + 6);
      texture.add('fondo', 0, BOX.x, BOX.y, BOX.width, source.height - BOX.y);
    }
    const part = (frame: string, px: number, py: number, w: number, h: number) =>
      this.scene.add.image(px, py, ART.box, frame).setOrigin(0).setDisplaySize(w, h);
    const lidWidth = (width * source.width) / BOX.width;
    const lidX = x - (lidWidth - width) / 2;

    const g = this.scene.add.graphics();
    const shadow = this.scene.add.graphics();
    shadow.fillStyle(COLORS.ink, 0.3).fillRoundedRect(x + 8, y + 10, width, height, 12);
    for (let col = 0; col < cols; col++) {
      for (let row = 0; row < rows; row++) {
        const cx = x + BOX_RIM + col * CELL;
        const cy = y + BOX_RIM + row * CELL;
        g.fillStyle(PALETTE.cell, 0.75).fillRoundedRect(cx + 5, cy + 5, CELL - 10, CELL - 10, 14);
      }
    }
    this.boxArt.add([
      shadow,
      part('tapa', lidX, y - FLAP - 6, lidWidth, FLAP + 16),
      part('fondo', x, y, width, height),
      g,
    ]);
  }

  /** Las casillas donde entraría la pieza cogida. */
  private drawGlow(packing: Packing): void {
    const g = this.glow.clear();
    const { held, snap, box } = packing;
    if (!held || !snap) return;
    for (const [col, row] of SHAPES[held.kind]) {
      const x = this.area.x + box.x + (snap.col + col) * CELL;
      const y = this.area.y + box.y + (snap.row + row) * CELL;
      g.fillStyle(PALETTE.glow).fillRoundedRect(x + 3, y + 3, CELL - 6, CELL - 6, 14);
      g.lineStyle(6, PALETTE.glowEdge).strokeRoundedRect(x + 3, y + 3, CELL - 6, CELL - 6, 14);
    }
  }

  private drawShadow(packing: Packing): void {
    const g = this.shadow.clear();
    const { held } = packing;
    if (!held) return;
    const rect = packing.rectOf(held.id);
    const pose = this.pose(packing, held.id);
    trace(held.kind, pose.x + LIFT.shadow, pose.y + LIFT.shadow, rect.cell / CELL, (points) => {
      g.fillStyle(COLORS.ink, 0.3).fillPoints(points, true);
    });
  }

  private close({ box }: Packing): void {
    const width = box.width + BOX_RIM * 2;
    const height = box.height + BOX_RIM * 2;
    const cx = this.area.x + box.x + box.width / 2;
    const top = this.area.y + box.y - BOX_RIM;

    // La tapa baja desde la bisagra, arriba.
    const lid = this.scene.add.graphics().setPosition(cx, top).setDepth(DEPTH.lid);
    lid.fillStyle(PALETTE.box).fillRoundedRect(-width / 2, 0, width, height, 18);
    lid.lineStyle(6, COLORS.ink).strokeRoundedRect(-width / 2, 0, width, height, 18);
    lid.lineStyle(4, PALETTE.boxDark);
    lid.strokeRoundedRect(-width / 2 + 14, 14, width - 28, height - 28, 12);
    for (const [x, y, w, h] of [
      [-18, 0, 36, height],
      [-width / 2, height / 2 - 18, width, 36],
    ] as const) {
      lid.fillStyle(PALETTE.ribbon).fillRect(x, y, w, h);
      lid.lineStyle(4, COLORS.ink).strokeRect(x, y, w, h);
    }
    lid.setScale(1, 0.05);
    this.scene.tweens.add({ targets: lid, scaleY: 1, duration: LID_MS, ease: 'Quad.easeIn' });

    const bow = this.scene.add.image(cx, top + height / 2 + 14, ART.bow);
    bow.setDepth(DEPTH.bow).setScale(0);
    this.scene.tweens.add({
      targets: bow,
      scale: 0.5,
      delay: LID_MS,
      duration: BOW_MS,
      ease: 'Back.easeOut',
    });
    this.extras.push(lid, bow);
  }

  /** La caja se raja, tiembla y las piezas saltan. */
  private burst({ box, pieces, rectOf }: Packing): void {
    const cx = this.area.x + box.x + box.width / 2;
    const cy = this.area.y + box.y + box.height / 2;
    const cracks = this.scene.add.graphics().setDepth(DEPTH.burst).setPosition(cx, cy);
    const [hw, hh] = [box.width / 2 + BOX_RIM, box.height / 2 + BOX_RIM];
    const shape = (color: number, list: number[][]) => {
      const points = list.map(([x, y]) => new Phaser.Math.Vector2(x, y));
      cracks.fillStyle(color).fillPoints(points, true);
      cracks.lineStyle(4, COLORS.ink).strokePoints(points, true, true);
    };
    // Rajas finas en zigzag, de las esquinas hacia el estallido.
    cracks.lineStyle(5, COLORS.ink);
    for (const [sx, sy] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ] as const) {
      const line = [
        [hw - 4, hh - 4],
        [hw - 26, hh - 18],
        [hw - 30, hh - 40],
        [hw - 58, hh - 46],
        [hw - 64, hh - 68],
      ].map(([x, y]) => new Phaser.Math.Vector2(sx * x!, sy * y!));
      cracks.strokePoints(line);
    }
    // Estallido en el centro y trozos de cartón por los aires.
    const star = Array.from({ length: 20 }, (_, i) => {
      const angle = (i / 20) * Math.PI * 2;
      const reach = i % 2 === 0 ? 1 : 0.45;
      return [Math.cos(angle) * 118 * reach, Math.sin(angle) * 82 * reach];
    });
    shape(PALETTE.glow, star);
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 2 + 0.3;
      const [x, y] = [Math.cos(angle) * (hw + 16), Math.sin(angle) * (hh + 14)];
      const size = 10 + (i % 3) * 4;
      shape(i % 2 === 0 ? PALETTE.box : PALETTE.crumb, [
        [x - size, y - 4],
        [x + 3, y - size],
        [x + size, y + size * 0.6],
      ]);
    }
    cracks.setScale(0.6);
    this.scene.tweens.add({ targets: cracks, scale: 1, duration: 140, ease: 'Back.easeOut' });
    this.extras.push(cracks);

    this.scene.tweens.add({
      targets: this.boxArt,
      x: 9,
      duration: 45,
      yoyo: true,
      repeat: 3,
    });

    pieces.forEach((piece, i) => {
      const { root } = this.sprites.get(piece.id)!;
      const { width, height, cell } = rectOf(piece.id);
      const scale = (cell / CELL) * JUMP_SHRINK;
      // Media diagonal: lo que puede ocupar girada.
      const reach = (Math.hypot(width, height) / 2) * JUMP_SHRINK + 4;
      const side = i % 2 === 0 ? -1 : 1;
      const x = Phaser.Math.Clamp(
        root.x + (piece.at ? side * (60 + i * 25) : side * 6),
        this.area.x + reach,
        this.area.right - reach,
      );
      const y = Phaser.Math.Clamp(
        root.y - (piece.at ? 70 - (i % 3) * 40 : 14),
        this.area.y + reach,
        this.area.bottom - reach,
      );
      this.scene.tweens.add({
        targets: root,
        x,
        y,
        scale,
        angle: side * (14 + i * 4),
        duration: FLY_MS,
        ease: 'Cubic.easeOut',
      });
      root.setDepth(DEPTH.burst + 1);
    });
  }
}

/** Contorno de una pieza, con las esquinas redondeadas, centrado en (x, y). */
function trace(
  kind: PieceKind,
  x: number,
  y: number,
  scale: number,
  paint: (points: Phaser.Math.Vector2[]) => void,
): void {
  if (kind === 'donut') {
    const circle = Array.from({ length: 32 }, (_, i) => {
      const angle = (i / 32) * Math.PI * 2;
      const radius = (CELL / 2 - INSET) * scale;
      return new Phaser.Math.Vector2(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
    });
    return paint(circle);
  }
  const round = kind === 'square' ? 34 : kind.startsWith('bar') ? 42 : 30;
  paint(
    rounded(outline(kind), round).map(
      (point) => new Phaser.Math.Vector2(x + point.x * scale, y + point.y * scale),
    ),
  );
}

/** Esquinas de la silueta de una pieza, respecto a su centro y con la casilla a tamaño de caja. */
function outline(kind: PieceKind): Phaser.Math.Vector2[] {
  const cells = SHAPES[kind];
  const halfW = ((Math.max(...cells.map(([x]) => x)) + 1) * CELL) / 2;
  const halfH = ((Math.max(...cells.map(([, y]) => y)) + 1) * CELL) / 2;
  const [w, h] = [halfW - INSET, halfH - INSET];
  const vectors = (list: number[][]) => list.map(([x, y]) => new Phaser.Math.Vector2(x, y));
  if (!kind.startsWith('ell')) {
    return vectors([
      [-w, -h],
      [w, -h],
      [w, h],
      [-w, h],
    ]);
  }
  // La L a la que le falta abajo a la derecha; las otras son su reflejo.
  const flipX = kind.endsWith('W') ? -1 : 1;
  const flipY = kind.startsWith('ellN') ? -1 : 1;
  return vectors(
    [
      [-w, -h],
      [w, -h],
      [w, -INSET],
      [-INSET, -INSET],
      [-INSET, h],
      [-w, h],
    ].map(([x, y]) => [x! * flipX, y! * flipY]),
  );
}

/** Redondea cada esquina de un polígono con una curva. */
function rounded(corners: Phaser.Math.Vector2[], radius: number): Phaser.Math.Vector2[] {
  return corners.flatMap((corner, i) => {
    const towards = (other: Phaser.Math.Vector2) => {
      const step = other.clone().subtract(corner);
      return step.setLength(Math.min(radius, step.length() / 2)).add(corner);
    };
    const from = towards(corners[(i + corners.length - 1) % corners.length]!);
    const to = towards(corners[(i + 1) % corners.length]!);
    return Array.from({ length: 7 }, (_, k) => {
      const t = k / 6;
      return new Phaser.Math.Vector2(
        (1 - t) ** 2 * from.x + 2 * (1 - t) * t * corner.x + t ** 2 * to.x,
        (1 - t) ** 2 * from.y + 2 * (1 - t) * t * corner.y + t ** 2 * to.y,
      );
    });
  });
}

/** Una pieza, centrada en el origen y con la casilla a tamaño de caja. */
function pieceArt(
  scene: Phaser.Scene,
  kind: PieceKind,
  glued: boolean,
): Phaser.GameObjects.GameObject[] {
  // El contorno de la imagen asoma un poco del hueco que ocupa la silueta.
  const [one, two] = [CELL - INSET, CELL * 2 - INSET];
  if (kind === 'donut') {
    const donut = scene.add.image(0, 0, ART.donut).setDisplaySize(one, one);
    if (!glued) return [donut];
    const tape = scene.add.graphics();
    paintTape(tape);
    return [donut, tape];
  }
  if (kind === 'square') return [scene.add.image(0, 0, ART.bun).setDisplaySize(two, two)];
  if (kind.startsWith('bar')) {
    // Primero se endereza y después se ajusta a sus dos casillas.
    const straight = scene.add.image(0, 0, ART.bar).setAngle(BAR.angle);
    const fitted = scene.add.container(0, 0, [straight]).setScale(two / BAR.long, one / BAR.short);
    return [fitted.setAngle(kind === 'barTall' ? 90 : 0)];
  }
  // Al dibujado le falta la esquina de abajo a la derecha; los demás son su reflejo.
  const croissant = scene.add.image(0, 0, ART.croissant).setDisplaySize(two, two);
  return [croissant.setFlip(kind.endsWith('W'), kind.startsWith('ellN'))];
}

/** Un trozo de celo: esta no se mueve. */
function paintTape(g: Graphics): void {
  for (const [x, y] of [
    [-30, -30],
    [30, 30],
  ] as const) {
    const strip = [
      [-24, 6],
      [6, -24],
      [24, -6],
      [-6, 24],
    ].map(([dx, dy]) => new Phaser.Math.Vector2(x + dx!, y + dy!));
    g.fillStyle(PALETTE.tape, 0.85).fillPoints(strip, true);
    g.lineStyle(3, COLORS.ink).strokePoints(strip, true, true);
  }
}
