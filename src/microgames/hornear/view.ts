import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import type { ProductId } from '../../core/recipes';
import type { Oven, Piece } from './logic';
import breadUrl from './assets/barra_cruda.webp';
import bakedUrl from './assets/barra_dorada.webp';
import mouthUrl from './assets/horno_boca.webp';
import muffinUrl from './assets/magdalena_cruda.webp';
import cakeUrl from './assets/tarta_cruda.webp';

/**
 * Dibujo de "Hornear": un horno de piedra con una pieza con cara en cada boca. Lee la lógica y la pinta:
 * aquí no se decide nada. Las medidas son de un diseño de 388 px de alto con el origen en su centro; si la
 * zona es más baja (hora punta), se encoge entero.
 */

type Graphics = Phaser.GameObjects.Graphics;
type Mood = 'asleep' | 'ready' | 'angry' | 'burnt' | 'happy' | 'startled';

const PALETTE = {
  mortar: 0x3f2e24,
  stones: [0x6e5542, 0x7a604a, 0x64503f],
  shelf: 0x9a7c5c,
  ember: 0x8a3418,
  glow: 0xe0782c,
  flame: 0xb04a34,
  flameCore: 0xe0c060,
  dough: 0xf7dcc0,
  smoke: 0xa09a92,
  smokeDark: 0x5e5a5e,
  tongue: 0xb04a34,
};

const DESIGN_HEIGHT = 388;
const INK = 5;
const TEXTURES = {
  mouth: ['hornear-boca', mouthUrl],
  bread: ['hornear-barra', breadUrl],
  baked: ['hornear-barra-hecha', bakedUrl],
  muffin: ['hornear-magdalena', muffinUrl],
  cake: ['hornear-tarta', cakeUrl],
} as const;
/** Recorte de la masa de la magdalena y de la tarta: lo único que se dora. */
const DOUGH_CUT = 'hornear-masa';

/** La imagen de la boca, que se repite: se solapan los sillares para que parezca un solo horno. */
const MOUTH = { width: 360, top: -120, spacing: 270, halfSeen: 174, bottom: 192 };
/** El hueco de la boca, medido sobre la imagen y respecto al centro de cada una. */
const OPENING = { x: -3, springY: 34, halfWidth: 90, rise: 74, floor: 124 };
/** Borde de abajo de la pieza: apoyada en la solera, un poco por delante. */
const REST_BOTTOM = 143;
/** La repisa de arriba, donde acaban las piezas sacadas. */
const SHELF = { y: -122, scale: 0.44, durationMs: 220 };
const COMPLAINT_MS = 450;

interface Look {
  texture: keyof typeof TEXTURES;
  /** Segunda imagen ya hecha, que sustituye a la cruda al llegar al dorado. */
  baked?: keyof typeof TEXTURES;
  /** Contorno de la masa en tanto por ciento de la imagen; el molde y el papel no se tiñen. */
  dough?: string;
  /** Altura de los ojos respecto al centro de la pieza, y tamaño de la cara. */
  face: { y: number; scale: number };
}

const LOOKS: Partial<Record<ProductId, Look>> = {
  // La cara va por debajo de los tres cortes.
  barra: { texture: 'bread', baked: 'baked', face: { y: 11, scale: 0.66 } },
  // En la cúpula, por encima del papel.
  magdalena: {
    texture: 'muffin',
    dough:
      '5,36 12,43 22,48 35,52 50,53.5 65,52 78,48 88,43 95,36 89,32 89,22 82,13 70,6 57,2 ' +
      '43,2 30,6 19,12 11,22 10,32',
    face: { y: -36, scale: 0.8 },
  },
  // En la masa, por encima del borde del molde.
  tarta: {
    texture: 'cake',
    dough:
      '8,35 11,25 19,16 29,9 40,4 52,3 65,6 78,13 86,21 91,31 91,40 84,46 84,56 78,62 72,57 ' +
      '70,51 60,54 45,55 30,53 22,53 18,48 16,44 10,41',
    face: { y: -36, scale: 0.85 },
  },
};

/** Productos que sabe preparar: los que tienen aspecto. */
export const PRODUCTS = Object.keys(LOOKS) as ProductId[];

export function preloadOven(scene: Phaser.Scene): void {
  for (const [key, url] of Object.values(TEXTURES)) scene.load.image(key, url);
}

/** Copia de la imagen que solo conserva la masa: teñida encima de la entera, el molde no cambia. */
function cutDough(scene: Phaser.Scene, source: string, outline: string): void {
  const image = scene.textures.get(source).getSourceImage() as HTMLImageElement;
  const canvas = scene.textures.createCanvas(DOUGH_CUT, image.width, image.height)!;
  const context = canvas.getContext();
  context.beginPath();
  for (const point of outline.split(' ')) {
    const [x, y] = point.split(',').map(Number) as [number, number];
    context.lineTo((x * image.width) / 100, (y * image.height) / 100);
  }
  context.clip();
  context.drawImage(image, 0, 0);
  canvas.refresh();
}

interface Bread {
  body: Phaser.GameObjects.Container;
  /** La imagen cruda entera. */
  raw: Phaser.GameObjects.Image;
  /** Lo que se dora: la barra hecha o el recorte de la masa. */
  toast: Phaser.GameObjects.Image;
  face: Graphics;
}

export class OvenView {
  /** La boca de cada pieza, en píxeles de juego: lo que se puede tocar. */
  readonly targets: Phaser.Geom.Rectangle[];
  private readonly root: Phaser.GameObjects.Container;
  private readonly fires: Graphics[];
  private readonly breads: Bread[];
  private readonly front: Graphics;
  private readonly effects: Graphics;
  private readonly smoke: Graphics;
  private readonly xs: number[];
  private readonly taken: boolean[];
  private readonly look: Look;
  /** Tamaño de la pieza en el diseño y altura de su centro dentro del horno. */
  private readonly size: { width: number; height: number; y: number };
  private finished = false;
  private destroyed = false;

  constructor(
    private readonly scene: Phaser.Scene,
    area: Phaser.Geom.Rectangle,
    product: ProductId,
    count: number,
  ) {
    this.look = LOOKS[product]!;
    const key = TEXTURES[this.look.texture][0];
    if (this.look.dough) cutDough(scene, key, this.look.dough);
    // Los archivos se guardan al doble de su tamaño en el juego.
    const image = scene.textures.get(key).getSourceImage();
    this.size = {
      width: image.width / 2,
      height: image.height / 2,
      y: REST_BOTTOM - image.height / 4,
    };

    const scale = Math.min(1, area.height / DESIGN_HEIGHT);
    this.xs = Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * MOUTH.spacing);
    this.taken = this.xs.map(() => false);
    this.targets = this.xs.map((x, i) => {
      const left = x - (i === 0 ? MOUTH.halfSeen : MOUTH.spacing / 2);
      const right = x + (i === count - 1 ? MOUTH.halfSeen : MOUTH.spacing / 2);
      return new Phaser.Geom.Rectangle(
        area.centerX + left * scale,
        area.centerY + MOUTH.top * scale,
        (right - left) * scale,
        (MOUTH.bottom - MOUTH.top) * scale,
      );
    });

    const wall = scene.add.graphics();
    this.drawWall(wall);
    const mouths = this.xs.map((x) =>
      scene.add.image(x, MOUTH.top, TEXTURES.mouth[0]).setOrigin(0.5, 0).setScale(0.5),
    );
    this.fires = this.xs.map(() => scene.add.graphics());
    this.breads = this.xs.map((x) => this.addBread(x));
    this.front = scene.add.graphics();
    this.effects = scene.add.graphics();
    this.smoke = scene.add.graphics();
    this.root = scene.add
      .container(area.centerX, area.centerY, [
        wall,
        ...mouths,
        ...this.fires,
        ...this.breads.map((bread) => bread.body),
        this.front,
        this.effects,
        this.smoke,
      ])
      .setScale(scale);
  }

  /** `timeMs` es tiempo de juego, para que las llamas se paren con la pausa. */
  draw(oven: Oven, timeMs: number): void {
    if (this.finished) return;
    const effects = this.effects.clear();
    const smoke = this.smoke.clear();
    const front = this.front.clear();
    const { width, height, y } = this.size;
    const top = y - height / 2;
    oven.pieces.forEach((piece, i) => {
      const x = this.xs[i]!;
      this.drawFire(this.fires[i]!, x, piece, timeMs + i * 137);
      if (piece.state === 'out') this.takeOut(i);
      else if (piece.flare !== 'none') licks(front, x, piece.flare === 'burning', width, timeMs);
      this.drawBread(i, piece, this.moodOf(piece), timeMs);
      if (piece.state === 'golden') sparkle(effects, x, y, width, top, timeMs);
      if (piece.state === 'raw') snore(effects, x + width * 0.28, top + 8, timeMs + i * 400);
      if (piece.flare === 'warning') alarm(effects, x, timeMs);
      if (piece.smoked && piece.state !== 'out') cloud(smoke, x, timeMs);
    });
  }

  /** Última pose. Se anima con tweens: a partir de aquí ya no habrá `update`. */
  finish(oven: Oven, success: boolean): void {
    this.draw(oven, 0);
    this.finished = true;
    this.effects.clear();
    this.smoke.clear();
    this.front.clear();
    oven.pieces.forEach((piece, i) => {
      const { body } = this.breads[i]!;
      if (success) {
        this.drawBread(i, piece, 'happy', 0);
        this.scene.tweens.add({
          targets: body,
          y: this.shelfY - 8,
          delay: SHELF.durationMs + i * 60,
          duration: 110,
          yoyo: true,
          repeat: 1,
        });
        return;
      }
      if (piece.state === 'burnt')
        puffs(this.effects, this.xs[i]!, this.size.y - this.size.height / 2);
      const guilty = piece.state === 'burnt' || piece.complaintMs === 0;
      this.drawBread(
        i,
        piece,
        piece.state === 'burnt' ? 'burnt' : guilty ? 'angry' : 'startled',
        0,
      );
      if (guilty) {
        this.scene.tweens.add({
          targets: body,
          x: body.x + 9,
          duration: 50,
          yoyo: true,
          repeat: 4,
        });
      }
    });
  }

  /** Se puede llamar más de una vez. Las texturas no se quedan cargadas. */
  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    for (const { body } of this.breads) this.scene.tweens.killTweensOf(body);
    this.root.destroy();
    for (const key of [...Object.values(TEXTURES).map(([name]) => name), DOUGH_CUT]) {
      if (this.scene.textures.exists(key)) this.scene.textures.remove(key);
    }
  }

  /** Centro de una pieza posada en la repisa. */
  private get shelfY(): number {
    return SHELF.y - (this.size.height * SHELF.scale) / 2;
  }

  private addBread(x: number): Bread {
    const image = (key: string) => this.scene.add.image(0, 0, key).setScale(0.5);
    const { texture, baked, face } = this.look;
    const raw = image(TEXTURES[texture][0]);
    const toast = image(baked ? TEXTURES[baked][0] : DOUGH_CUT);
    // La barra hecha es un pelo más baja que la cruda: se estira a su mismo tamaño.
    toast.setDisplaySize(raw.displayWidth, raw.displayHeight);
    const graphics = this.scene.add.graphics().setPosition(0, face.y).setScale(face.scale);
    const body = this.scene.add.container(x, this.size.y, [raw, toast, graphics]);
    return { body, raw, toast, face: graphics };
  }

  private takeOut(index: number): void {
    if (this.taken[index]) return;
    this.taken[index] = true;
    this.scene.tweens.add({
      targets: this.breads[index]!.body,
      y: this.shelfY,
      scale: SHELF.scale,
      duration: SHELF.durationMs,
      // Sin rebote: al pasarse del destino, la pieza se saldría de la zona por arriba.
      ease: 'Cubic.easeOut',
    });
  }

  private moodOf(piece: Piece): Mood {
    if (piece.state === 'out') return 'happy';
    if (piece.complaintMs < COMPLAINT_MS) return 'angry';
    if (piece.state === 'burnt') return 'burnt';
    return piece.state === 'golden' ? 'ready' : 'asleep';
  }

  /** El cuerpo del horno: sillares detrás de las bocas y la repisa de arriba. */
  private drawWall(g: Graphics): void {
    const half = ((this.xs.length - 1) * MOUTH.spacing) / 2 + MOUTH.halfSeen + 8;
    const [top, height] = [-190, 362];
    const corners = { tl: 96, tr: 96, bl: 14, br: 14 };
    g.fillStyle(PALETTE.mortar).fillRoundedRect(-half, top, half * 2, height, corners);
    for (let row = 0; row < 8; row++) {
      const y = top + 8 + row * 44;
      // Las filas de arriba se meten hacia dentro, siguiendo la curva de las esquinas.
      const inset = row === 0 ? 62 : row === 1 ? 18 : 7;
      let x = -half + inset;
      for (let i = 0; x < half - inset - 4; i++) {
        const wanted = 62 + ((row * 37 + i * 53) % 40);
        const rest = half - inset - x;
        const width = rest - wanted < 36 ? rest : wanted;
        g.fillStyle(PALETTE.stones[(row + i * 2) % 3]!).fillRoundedRect(x, y, width - 5, 39, 11);
        g.lineStyle(2, COLORS.ink).strokeRoundedRect(x, y, width - 5, 39, 11);
        x += width;
      }
    }
    g.lineStyle(INK + 1, COLORS.ink).strokeRoundedRect(-half, top, half * 2, height, corners);
    const shelf = [-half - 2, SHELF.y - 4, half * 2 + 4, 15, 6] as const;
    g.fillStyle(PALETTE.shelf).fillRoundedRect(...shelf);
    g.lineStyle(INK, COLORS.ink).strokeRoundedRect(...shelf);
  }

  /** Lo que arde detrás de la pieza, sin salirse del hueco, y la sombra donde apoya. */
  private drawFire(g: Graphics, x: number, piece: Piece, timeMs: number): void {
    g.clear();
    const center = x + OPENING.x;
    const { floor } = OPENING;
    const gone = piece.state === 'out';
    const flare = gone ? 'none' : piece.flare;
    const flicker = Math.abs(Math.sin(timeMs / 140));
    const glow = flare === 'none' ? 0.16 + flicker * 0.1 : 0.45 + flicker * 0.25;
    g.fillStyle(PALETTE.glow, glow * 0.6).fillEllipse(center, floor - 24, 168, 100);
    g.fillStyle(PALETTE.glow, glow).fillEllipse(center, floor - 10, 126, 52);
    g.fillStyle(PALETTE.ember).fillEllipse(center, floor - 2, 158, 16);
    const base = gone ? 24 : 46;
    const height = flare === 'none' ? base : flare === 'warning' ? 100 + 55 * flicker : 175;
    for (let i = -3; i <= 3; i++) {
      const dx = i * 23;
      // La altura del arco en este punto: la llama no llega a pisar la piedra.
      const arc = OPENING.rise * Math.sqrt(1 - (dx / OPENING.halfWidth) ** 2);
      const room = floor - (OPENING.springY - arc) - 4;
      const wave = 0.65 + 0.35 * Math.abs(Math.sin(timeMs / 110 + i * 1.7));
      const side = 0.75 + Math.abs(i) * 0.17;
      const sway = Math.sin(timeMs / 90 + i * 2.3) * 6;
      const tall = Math.min(room, height * wave * side);
      flame(g, center + dx, floor, 28 + tall * 0.1, tall, sway);
    }
    if (!gone)
      g.fillStyle(COLORS.ink, 0.45).fillEllipse(x, REST_BOTTOM - 8, this.size.width * 0.9, 18);
  }

  private drawBread(index: number, piece: Piece, mood: Mood, timeMs: number): void {
    const { raw, toast, face } = this.breads[index]!;
    const { progress } = piece;
    // El salto de tono al llegar a 1 es parte de la señal de "ya". La barra además cambia de imagen: fundir
    // las dos dejaba los cortes dobles, porque no caen en el mismo sitio.
    const baked = this.look.baked !== undefined;
    const done = progress >= 1;
    raw.setVisible(!baked || !done).setTint(baked ? mix(0xffffff, 0xecc492, progress) : 0xffffff);
    toast.setVisible(!baked || done);
    if (progress >= 2) toast.setTint(baked ? 0x4a3630 : 0x503224);
    else if (done) {
      const over = (progress - 1) / 0.3;
      toast.setTint(baked ? mix(0xffffff, 0xc09878, over) : mix(0xe29c50, 0xb87436, over));
    } else toast.setTint(mix(0xffffff, 0xf0c890, progress));
    drawFace(face.clear(), this.look.face.scale, mood, timeMs);
  }
}

/** Con los ojos en y = 0. La tinta no adelgaza aunque la cara se encoja. */
function drawFace(g: Graphics, scale: number, mood: Mood, timeMs: number): void {
  const y = 0;
  g.lineStyle(Math.max(INK * 0.8, INK * scale) / scale, COLORS.ink);
  for (const side of [-1, 1]) {
    const x = side * 24;
    if (mood === 'asleep' || mood === 'happy') {
      // Dormida: arco hacia abajo. Contenta: hacia arriba.
      g.beginPath();
      if (mood === 'asleep') g.arc(x, y - 4, 11, 0.15 * Math.PI, 0.85 * Math.PI);
      else g.arc(x, y + 6, 11, 1.15 * Math.PI, 1.85 * Math.PI);
      g.strokePath();
      continue;
    }
    const radius = mood === 'angry' ? 12 : 16;
    g.fillStyle(0xffffff).fillCircle(x, y, radius);
    g.strokeCircle(x, y, radius);
    if (mood === 'burnt') {
      g.lineBetween(x - 8, y - 8, x + 8, y + 8).lineBetween(x - 8, y + 8, x + 8, y - 8);
      continue;
    }
    g.fillStyle(COLORS.ink).fillCircle(x, y, mood === 'startled' ? 4 : 7);
    if (mood === 'angry') g.lineBetween(x + side * 14, y - 22, x - side * 12, y - 11);
  }
  const mouth = y + 27;
  if (mood === 'ready') {
    const open = 15 + Math.abs(Math.sin(timeMs / 90)) * 4;
    g.fillStyle(COLORS.ink)
      .slice(0, mouth - 7, open, 0, Math.PI)
      .fillPath();
    g.fillStyle(PALETTE.tongue).fillEllipse(0, mouth + 3, 14, 7);
  } else if (mood === 'happy') {
    g.beginPath();
    g.arc(0, mouth - 10, 13, 0.15 * Math.PI, 0.85 * Math.PI).strokePath();
  } else if (mood === 'asleep') {
    g.fillStyle(COLORS.ink).fillCircle(0, mouth, 5);
  } else {
    g.fillStyle(COLORS.ink).fillEllipse(0, mouth + 2, mood === 'angry' ? 30 : 18, 18);
    g.fillStyle(PALETTE.tongue).fillEllipse(0, mouth + 7, 12, 6);
  }
}

/** Silueta de una llama: ancho de -0,5 a 0,5 en la base y altura de 0 a 1. */
const FLAME = [
  [-0.4, 0],
  [-0.55, 0.18],
  [-0.48, 0.38],
  [-0.22, 0.56],
  [-0.26, 0.76],
  [0.06, 1],
  [0.08, 0.76],
  [0.2, 0.6],
  [0.42, 0.72],
  [0.4, 0.52],
  [0.56, 0.24],
  [0.4, 0],
] as const;

/** Una lengua de fuego con su corazón amarillo. `sway` ladea la punta. */
function flame(
  g: Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  sway: number,
): void {
  const shape = (size: number) =>
    FLAME.map(
      ([px, py]) =>
        new Phaser.Math.Vector2(
          x + px * width * size + sway * py * py * size,
          y - py * height * size,
        ),
    );
  g.fillStyle(PALETTE.flame).fillPoints(shape(1), true);
  g.lineStyle(2, COLORS.ink, 0.6).strokePoints(shape(1), true, true);
  g.fillStyle(PALETTE.flameCore).fillPoints(shape(0.55), true);
}

/** Llamarada: lenguas que salen por delante, a los lados de la pieza, sin tapar la cara. */
function licks(g: Graphics, x: number, full: boolean, width: number, timeMs: number): void {
  const edge = Math.min(width / 2, OPENING.halfWidth);
  for (const [dx, height] of [
    [-edge - 6, 96],
    [-edge + 18, 56],
    [edge - 18, 56],
    [edge + 6, 96],
  ] as const) {
    const wave = 0.7 + 0.3 * Math.abs(Math.sin(timeMs / 70 + dx));
    const sway = Math.sin(timeMs / 80 + dx) * 6;
    flame(g, x + dx, REST_BOTTOM, 36, height * wave * (full ? 1 : 0.6), sway);
  }
}

/** Estrellas que botan alrededor de una pieza en su punto. */
function sparkle(
  g: Graphics,
  x: number,
  y: number,
  width: number,
  top: number,
  timeMs: number,
): void {
  const spots = [
    [-width / 2 - 8, y - 16],
    [width / 2 + 8, y - 16],
    [-width * 0.34, top - 10],
    [width * 0.34, top - 10],
  ] as const;
  spots.forEach(([dx, cy], i) => {
    const size = 13 + Math.abs(Math.sin(timeMs / 110 + i)) * 8;
    const star = Array.from({ length: 8 }, (_, k) => {
      const angle = (k / 8) * Math.PI * 2;
      const radius = k % 2 ? size * 0.38 : size;
      return new Phaser.Math.Vector2(
        x + dx + Math.cos(angle) * radius,
        cy + Math.sin(angle) * radius,
      );
    });
    g.fillStyle(PALETTE.flameCore).fillPoints(star, true);
    g.lineStyle(3, COLORS.ink).strokePoints(star, true, true);
  });
}

/** Las "z" de una pieza que aún duerme. */
function snore(g: Graphics, x: number, y: number, timeMs: number): void {
  for (let i = 0; i < 2; i++) {
    const rise = (timeMs / 1100 + i / 2) % 1;
    const size = 7 + rise * 8;
    const [zx, zy] = [x + rise * 30, y - rise * 50];
    g.lineStyle(4, PALETTE.dough, 1 - rise);
    g.lineBetween(zx, zy, zx + size, zy);
    g.lineBetween(zx + size, zy, zx, zy + size);
    g.lineBetween(zx, zy + size, zx + size, zy + size);
  }
}

/** Aviso de llamarada: un triángulo con una exclamación, en lo alto del hueco. */
function alarm(g: Graphics, x: number, timeMs: number): void {
  const y = -38 + Math.sin(timeMs / 40) * 4;
  const triangle = [x, y - 34, x - 34, y + 24, x + 34, y + 24] as const;
  g.fillStyle(PALETTE.flameCore).fillTriangle(...triangle);
  g.lineStyle(INK, COLORS.ink).strokeTriangle(...triangle);
  g.lineStyle(8, COLORS.ink).lineBetween(x, y - 12, x, y + 6);
  g.fillStyle(COLORS.ink).fillCircle(x, y + 16, 5);
}

/** Nube que tapa una boca entera. */
function cloud(g: Graphics, x: number, timeMs: number): void {
  const puffsAt = [
    [-70, 24, 54],
    [0, 4, 62],
    [70, 24, 54],
    [-68, 108, 56],
    [0, 96, 70],
    [68, 108, 56],
  ] as const;
  const place = ([dx, dy, radius]: readonly [number, number, number], i: number) =>
    [x + dx + Math.sin(timeMs / 130 + i) * 5, dy + Math.cos(timeMs / 170 + i) * 4, radius] as const;
  // Primero todos los bordes y después los rellenos: queda un solo contorno.
  puffsAt.forEach((puff, i) => {
    const [cx, cy, radius] = place(puff, i);
    g.fillStyle(COLORS.ink).fillCircle(cx, cy, radius + INK);
  });
  puffsAt.forEach((puff, i) => {
    const [cx, cy, radius] = place(puff, i);
    g.fillStyle(PALETTE.smoke).fillCircle(cx, cy, radius);
  });
  g.lineStyle(INK, PALETTE.smokeDark);
  for (const [dx, dy] of [
    [-48, 50],
    [30, 34],
    [6, 112],
  ] as const) {
    g.beginPath();
    g.arc(x + dx, dy, 20, Math.PI * 0.1, Math.PI * 1.1).strokePath();
  }
}

/** Humo negro sobre una pieza quemada. */
function puffs(g: Graphics, x: number, top: number): void {
  for (const [dx, dy, radius] of [
    [-58, 4, 20],
    [-30, -26, 26],
    [46, -4, 22],
    [62, -42, 16],
  ] as const) {
    g.fillStyle(PALETTE.smokeDark).fillCircle(x + dx, top + dy, radius);
    g.lineStyle(4, COLORS.ink).strokeCircle(x + dx, top + dy, radius);
  }
}

function mix(from: number, to: number, amount: number): number {
  const { r, g, b } = Phaser.Display.Color.Interpolate.ColorWithColor(
    Phaser.Display.Color.ValueToColor(from),
    Phaser.Display.Color.ValueToColor(to),
    100,
    Phaser.Math.Clamp(amount, 0, 1) * 100,
  );
  return Phaser.Display.Color.GetColor(r, g, b);
}
