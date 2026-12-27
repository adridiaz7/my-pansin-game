import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { DESIGN, type PipedProduct, type Piping, type Point } from './logic';
import muffinUrl from './assets/magdalena_base.webp';
import bagUrl from './assets/manga.webp';
import plateUrl from './assets/decorar_plato.webp';
import candleUrl from './assets/decorar_vela.webp';
import flameUrl from './assets/decorar_llama.webp';
import cakeUrl from './assets/tarta_ancha.webp';
import { Stamps } from '../stamps';
import cherryUrl from './assets/decorar_guinda.webp';
import creamUrl from './assets/decorar_crema.webp';
import puffUrl from './assets/decorar_profiterol.webp';
import splatUrl from './assets/decorar_pegote.webp';

/** Dibujo de "¡Decora!". Lee el estado de la lógica y lo pinta: aquí no se decide nada. */

const PALETTE = {
  /** Los goterones, del color de la crema dibujada. */
  cream: 0xe08f90,
  guide: 0xf7dcc0,
  tongue: 0xb04a34,
  star: 0xe0c060,
};
const INK = 5;
/** Cada golpe de crema y lo que hay hasta el siguiente: se solapan y parecen un solo trazo. */
const CREAM = { size: 40, gap: 17 };
const SPLAT_SIZE = 58;
/** Lo que dura el enfado tras un pegote. */
const ANNOYED_MS = 600;
/** Sin avanzar este tiempo, se le pasa la risa. */
const GIGGLE_MS = 180;
/**
 * La manga: la punta de la boquilla dentro de la imagen (en px de juego) y lo que ocupa a cada lado
 * de ella, para que no se salga de la zona.
 */
const BAG = { size: 90, tip: { x: 7, y: 82 }, left: 3, right: 79, up: 78, down: 4 };

/** La torre: un profiterol sobre otro, algo torcida. De abajo arriba: centro y medio ancho de cada uno. */
const TOWER = {
  height: 116,
  puffs: [
    { x: 0, y: 316, half: 86 },
    { x: 9, y: 252, half: 77 },
    { x: -7, y: 188, half: 68 },
    { x: 5, y: 124, half: 59 },
  ],
};

/** Imagen de cada pastel y altura de diseño de su borde superior. */
const PASTRIES = {
  magdalena: { key: 'decorar-magdalena', url: muffinUrl, top: 40 },
  tarta: { key: 'decorar-tarta', url: cakeUrl, top: 72 },
} as const;
const PLATES = { magdalena: 380, tarta: 850, torre_profiteroles: 280 } as const;
const BAG_TEXTURE = { key: 'decorar-manga', url: bagUrl };
/**
 * El plato se dibujó visto algo desde arriba: aplanado, queda de perfil. `side` es lo que ocupa cada
 * punta en el archivo: solo se estira el centro, para que las puntas no se deformen al ensancharlo.
 */
const PLATE = { key: 'decorar-plato', url: plateUrl, flat: 0.42, side: 280 };
const CANDLE = { key: 'decorar-vela', url: candleUrl };
const FLAME = { key: 'decorar-llama', url: flameUrl };
const CHERRY_ART = { key: 'decorar-guinda', url: cherryUrl };
const CREAM_ART = { key: 'decorar-crema', url: creamUrl };
const PUFF_ART = { key: 'decorar-profiterol', url: puffUrl };
const SPLAT_ART = { key: 'decorar-pegote', url: splatUrl };
const TEXTURES = [
  CHERRY_ART,
  CREAM_ART,
  PUFF_ART,
  SPLAT_ART,
  ...Object.values(PASTRIES),
  BAG_TEXTURE,
  PLATE,
  CANDLE,
  FLAME,
];

/** Cara de cada pastel: altura de los ojos, separación y tamaño (en diseño). */
const FACES = {
  magdalena: { y: 292, gap: 38, eye: 19 },
  tarta: { y: 297, gap: 62, eye: 24 },
  torre_profiteroles: { y: 327, gap: 34, eye: 13 },
} as const;
/** Donde cae la guinda, y las velas de la tarta (lejos del rótulo, que sale en el centro). */
const CHERRY = { y: { magdalena: 102, tarta: 102, torre_profiteroles: 66 }, radius: 22 };
const CANDLES = { xs: [-275, -150, 150, 275], top: 54, bottom: 98, height: 52, art: 128 };

export function preloadPiping(scene: Phaser.Scene): void {
  for (const { key, url } of TEXTURES) scene.load.image(key, url);
}

type Mood = 'calm' | 'giggle' | 'annoyed' | 'happy' | 'sad';

export class PipingView {
  private readonly plate: Phaser.GameObjects.NineSlice;
  /**
   * La imagen del pastel va dentro de dos contenedores para poder inclinarla como lo hace
   * `toScreen` (ver `leanPastry`): Phaser no tiene cizalla en las imágenes.
   */
  private readonly lean: Phaser.GameObjects.Container;
  private readonly turn: Phaser.GameObjects.Container;
  /** Los profiteroles de la torre; vacío en los demás. */
  private readonly pile: Phaser.GameObjects.Image[];
  private readonly candles: Phaser.GameObjects.Image[];
  /** La guía a trazos y, encima, la crema. */
  private readonly guide: Phaser.GameObjects.Graphics;
  private readonly cream: Stamps;
  private readonly face: Phaser.GameObjects.Graphics;
  private readonly tip: Phaser.GameObjects.Graphics;
  private readonly bag: Phaser.GameObjects.Image;
  private readonly extras: (Phaser.GameObjects.Graphics | Phaser.GameObjects.Image)[] = [];
  private finger: Point | undefined;
  private blobs = 0;
  private blobAtMs = -Infinity;
  private distance = 0;
  private movedAtMs = -Infinity;
  private finished = false;
  private destroyed = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly area: Phaser.Geom.Rectangle,
    private readonly product: PipedProduct,
  ) {
    // El orden en que se crean es el orden en que se pintan.
    const { side } = PLATE;
    const plateWidth = PLATES[product] * 2;
    this.plate = scene.add.nineslice(0, 0, PLATE.key, undefined, plateWidth, 0, side, side);
    this.turn = scene.add.container(0, 0);
    if (product !== 'torre_profiteroles') {
      const { key, top } = PASTRIES[product];
      // Los archivos se guardan al doble de su tamaño en el juego.
      this.turn.add(
        scene.add
          .image(0, top - DESIGN.baseY, key)
          .setOrigin(0.5, 0)
          .setScale(0.5),
      );
    }
    this.lean = scene.add.container(0, 0, [this.turn]);
    this.pile = (product === 'torre_profiteroles' ? TOWER.puffs : []).map(() =>
      scene.add.image(0, 0, PUFF_ART.key),
    );
    this.candles = (product === 'tarta' ? CANDLES.xs : []).map(() =>
      scene.add.image(0, 0, CANDLE.key).setOrigin(0.5, 0.93),
    );
    this.guide = scene.add.graphics();
    this.cream = new Stamps(scene);
    this.face = scene.add.graphics();
    this.tip = scene.add.graphics();
    this.bag = scene.add
      .image(0, 0, BAG_TEXTURE.key)
      .setOrigin(BAG.tip.x / BAG.size, BAG.tip.y / BAG.size)
      .setScale(0.5);
  }

  /** El dedo que decora, en coordenadas de la zona; `undefined` al soltarlo. */
  pointAt(point: Point | undefined): void {
    this.finger = point;
  }

  /** `timeMs` es tiempo de juego, para que las muecas se paren con la pausa. */
  draw(piping: Piping, timeMs: number): void {
    if (this.finished) return;
    if (piping.blobs.length > this.blobs) this.blobAtMs = timeMs;
    this.blobs = piping.blobs.length;
    if (piping.distance > this.distance) this.movedAtMs = timeMs;
    this.distance = piping.distance;

    const nozzle = this.nozzle(piping);
    this.drawPastry(piping);
    this.drawTrace(piping, piping.distance, true);
    this.drawFace(piping, this.moodOf(piping, timeMs), nozzle);
    this.drawTip(piping, timeMs);
    this.bag.setPosition(this.area.x + nozzle.x, this.area.y + nozzle.y);
  }

  /** Remate: cae la guinda (y se encienden las velas) o la crema se escurre. Ya no habrá `update`. */
  finish(piping: Piping, success: boolean): void {
    this.finished = true;
    this.tip.clear();
    this.bag.setVisible(false);
    this.drawPastry(piping);
    this.drawTrace(piping, success ? piping.length : piping.distance, false);
    this.drawFace(piping, success ? 'happy' : 'sad', undefined);
    if (success) {
      this.dropCherry(piping);
      if (this.product === 'tarta') this.lightCandles(piping);
      this.burst(piping);
    } else {
      this.drip(piping);
    }
  }

  /** Se puede llamar más de una vez. Las texturas no se quedan cargadas. */
  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    const drawn = [this.plate, this.lean, ...this.pile, ...this.candles, this.guide, this.face];
    drawn.push(this.tip);
    for (const object of [...drawn, this.bag, ...this.extras]) {
      this.scene.tweens.killTweensOf(object);
      // Un contenedor destruye también lo que lleva dentro.
      object.destroy();
    }
    this.cream.destroy();
    for (const { key } of TEXTURES) {
      if (this.scene.textures.exists(key)) this.scene.textures.remove(key);
    }
  }

  private moodOf(piping: Piping, timeMs: number): Mood {
    if (timeMs - this.blobAtMs < ANNOYED_MS) return 'annoyed';
    if (piping.piping && timeMs - this.movedAtMs < GIGGLE_MS) return 'giggle';
    return 'calm';
  }

  /** De diseño a pantalla. */
  private place(piping: Piping, x: number, y: number): Phaser.Math.Vector2 {
    const point = piping.toScreen({ x, y });
    return new Phaser.Math.Vector2(this.area.x + point.x, this.area.y + point.y);
  }

  private drawPastry(piping: Piping): void {
    this.placePlate(piping);
    this.leanPastry(piping);
    this.placeCandles(piping);
    this.placeTower(piping);
  }

  /** Se mece con `toScreen`, igual que la crema. */
  private placeTower(piping: Piping): void {
    this.pile.forEach((puff, i) => {
      const { x, y, half } = TOWER.puffs[i]!;
      const at = this.place(piping, x, y);
      puff
        .setPosition(at.x, at.y)
        .setDisplaySize(half * 2.15 * piping.scale, TOWER.height * piping.scale);
    });
  }

  /**
   * El vaivén es una cizalla: cada punto se desplaza en horizontal según su altura sobre la base, sin
   * subir ni bajar. Un giro no vale (los lados subirían y bajarían respecto a la crema). Pero una
   * cizalla equivale a girar, estirar y volver a girar, y eso sí lo hacen dos contenedores anidados.
   * `stretch` es el estiramiento del eje horizontal; el vertical es su inverso.
   */
  private leanPastry(piping: Piping): void {
    const base = piping.toScreen({ x: 0, y: DESIGN.baseY });
    // Lo que se desplaza a la derecha lo que está arriba, por cada píxel de altura.
    const slope = (piping.toScreen({ x: 0, y: 0 }).x - base.x) / (DESIGN.baseY * piping.scale);
    // En pantalla la y crece hacia abajo: de ahí el signo.
    const stretch = (Math.hypot(slope, 2) - slope) / 2;
    this.turn.setRotation(-Math.atan(stretch));
    this.lean
      .setPosition(this.area.x + base.x, this.area.y + base.y)
      .setRotation(Math.atan(1 / stretch))
      .setScale(stretch * piping.scale, piping.scale / stretch);
  }

  private placePlate(piping: Piping): void {
    const { x, y } = this.place(piping, 0, DESIGN.baseY - 2);
    this.plate.setPosition(x, y).setScale(piping.scale / 2, (piping.scale / 2) * PLATE.flat);
  }

  private placeCandles(piping: Piping): void {
    this.candles.forEach((candle, i) => {
      const { x, y } = this.place(piping, CANDLES.xs[i]!, CANDLES.bottom);
      candle.setPosition(x, y).setScale((CANDLES.height * piping.scale) / CANDLES.art);
    });
  }

  /** La guía a trazos, los pegotes, la crema puesta y la marca de la punta. */
  private drawTrace(piping: Piping, distance: number, guide: boolean): void {
    const g = this.guide.clear();
    this.cream.clear();
    const { path, length } = piping;
    const done = Math.round((distance / length) * (path.length - 1));
    const points = path.map(({ x, y }) => this.place(piping, x, y));

    if (guide) {
      for (const [width, color] of [
        [13, COLORS.ink],
        [6, PALETTE.guide],
      ] as const) {
        g.lineStyle(width, color);
        for (let i = done; i + 3 < points.length; i += 6) {
          g.lineBetween(points[i]!.x, points[i]!.y, points[i + 3]!.x, points[i + 3]!.y);
        }
        const end = points.at(-1)!;
        g.fillStyle(color).fillCircle(end.x, end.y, width);
      }
    }

    for (const blob of piping.blobs) {
      // El pegote puede caer fuera del pastel, pero nunca fuera de la zona.
      const at = this.place(piping, blob.x, blob.y);
      const x = Phaser.Math.Clamp(at.x, this.area.x + 30, this.area.right - 30);
      const y = Phaser.Math.Clamp(at.y, this.area.y + 30, this.area.bottom - 30);
      const size = SPLAT_SIZE * piping.scale;
      this.cream.put(SPLAT_ART.key, x, y, size, size, { angle: blob.x * 7 });
    }

    if (done > 0) this.pipeCream(points.slice(0, done + 1), piping.scale);
  }

  /** Un golpe de crema cada pocos píxeles, y siempre uno en la punta. */
  private pipeCream(points: readonly Point[], scale: number): void {
    const size = CREAM.size * scale;
    let travelled = Infinity;
    points.forEach((point, i) => {
      const before = points[i - 1] ?? point;
      travelled += Math.hypot(point.x - before.x, point.y - before.y);
      if (travelled < CREAM.gap * scale && i < points.length - 1) return;
      travelled = 0;
      this.cream.put(CREAM_ART.key, point.x, point.y, size, size, { angle: i * 23 });
    });
  }

  /** Dónde está la boquilla: en el dedo, o esperando en la punta de la crema. */
  private nozzle(piping: Piping): Point {
    const at = this.finger ?? piping.toScreen(piping.pointAt(piping.distance));
    return {
      x: Phaser.Math.Clamp(at.x, BAG.left, this.area.width - BAG.right),
      y: Phaser.Math.Clamp(at.y, BAG.up, this.area.height - BAG.down),
    };
  }

  /** Aro que late en la punta mientras no se está decorando: "empieza aquí". */
  private drawTip(piping: Piping, timeMs: number): void {
    const g = this.tip.clear().setPosition(this.area.x, this.area.y);
    if (piping.piping) return;
    const tip = piping.toScreen(piping.pointAt(piping.distance));
    const radius = 27 + Math.sin(timeMs / 110) * 5;
    g.lineStyle(10, COLORS.ink).strokeCircle(tip.x, tip.y, radius);
    g.lineStyle(5, PALETTE.guide).strokeCircle(tip.x, tip.y, radius);
  }

  private drawFace(piping: Piping, mood: Mood, nozzle: Point | undefined): void {
    const g = this.face.clear();
    const { y, gap, eye: r } = FACES[this.product];
    g.lineStyle(INK, COLORS.ink);
    for (const side of [-1, 1]) {
      const { x, y: ey } = this.place(piping, side * gap, y);
      if (mood === 'giggle') {
        // Ojos apretados de la risa: > <
        g.lineBetween(x + side * r, ey - r * 0.7, x - side * r * 0.6, ey);
        g.lineBetween(x - side * r * 0.6, ey, x + side * r, ey + r * 0.7);
      } else if (mood === 'happy') {
        g.beginPath();
        g.arc(x, ey + r * 0.3, r * 0.85, Math.PI, 0).strokePath();
      } else {
        g.fillStyle(0xffffff).fillCircle(x, ey, r).strokeCircle(x, ey, r);
        let [dx, dy] = [0, mood === 'sad' ? r * 0.4 : 0];
        if (nozzle) {
          const [tx, ty] = [this.area.x + nozzle.x - x, this.area.y + nozzle.y - ey];
          const length = Math.hypot(tx, ty) || 1;
          [dx, dy] = [(tx / length) * r * 0.45, (ty / length) * r * 0.45];
        }
        g.fillStyle(COLORS.ink).fillCircle(x + dx, ey + dy, r * 0.42);
        if (mood !== 'calm') {
          // Cejas: enfado hacia dentro, pena hacia fuera.
          const slant = mood === 'annoyed' ? 0.3 : -0.3;
          g.lineBetween(x + side * r, ey - r * (1.4 + slant), x - side * r, ey - r * (1.4 - slant));
        }
      }
    }
    const { x, y: mouth } = this.place(piping, 0, y + r * 2);
    if (mood === 'happy' || mood === 'giggle') {
      const width = mood === 'happy' ? r * 1.5 : r * 1.1;
      g.fillStyle(COLORS.ink)
        .slice(x, mouth - r * 0.6, width, 0, Math.PI)
        .fillPath();
      g.fillStyle(PALETTE.tongue).fillEllipse(x, mouth - r * 0.6 + width * 0.7, width, width * 0.4);
    } else if (mood === 'calm') {
      g.beginPath();
      g.arc(x, mouth - r * 0.5, r * 0.8, Math.PI * 0.2, Math.PI * 0.8).strokePath();
    } else {
      g.beginPath();
      g.arc(x, mouth + r * 0.6, r * 0.9, Math.PI * 1.2, Math.PI * 1.8).strokePath();
    }
  }

  private extra(x: number, y: number): Phaser.GameObjects.Graphics {
    const g = this.scene.add.graphics().setPosition(x, y);
    this.extras.push(g);
    return g;
  }

  private dropCherry(piping: Piping): void {
    const to = this.place(piping, 0, CHERRY.y[this.product]);
    const r = CHERRY.radius * piping.scale;
    // El ancla, en el centro de la bola: el rabito va aparte.
    const g = this.scene.add.image(to.x, this.area.y + r * 3, CHERRY_ART.key).setOrigin(0.48, 0.67);
    g.setScale((r * 2.5) / g.width);
    this.extras.push(g);
    this.scene.tweens.add({ targets: g, y: to.y, duration: 380, ease: 'Bounce.easeOut' });
  }

  private lightCandles(piping: Piping): void {
    CANDLES.xs.forEach((x, i) => {
      const at = this.place(piping, x, CANDLES.top - 6);
      const g = this.scene.add.image(at.x, at.y, FLAME.key).setOrigin(0.5, 0.85).setScale(0);
      this.extras.push(g);
      this.scene.tweens.add({
        targets: g,
        scale: 0.38,
        delay: 80 * i,
        duration: 220,
        ease: 'Back.easeOut',
      });
    });
  }

  /** Estrellas que saltan al terminar. */
  private burst(piping: Piping): void {
    const center = this.place(piping, 0, 200);
    const reach = this.product === 'tarta' ? 390 : 200;
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + 0.4;
      const [x, y] = [Math.cos(angle), Math.sin(angle)];
      const star = this.extra(center.x + x * reach * 0.6, center.y + y * 60);
      const points = Array.from({ length: 10 }, (_, k) => {
        const t = (k / 10) * Math.PI * 2 - Math.PI / 2;
        const radius = k % 2 ? 9 : 21;
        return new Phaser.Math.Vector2(Math.cos(t) * radius, Math.sin(t) * radius);
      });
      star.fillStyle(PALETTE.star).fillPoints(points, true);
      star.lineStyle(3, COLORS.ink).strokePoints(points, true, true);
      this.scene.tweens.add({
        targets: star,
        x: Phaser.Math.Clamp(center.x + x * reach, this.area.x + 30, this.area.right - 30),
        y: Phaser.Math.Clamp(center.y + y * 150, this.area.y + 30, this.area.bottom - 30),
        angle: 120,
        duration: 450,
        ease: 'Cubic.easeOut',
      });
    }
  }

  /** Goterones que se escurren de la crema puesta (o de la salida, si no hay). */
  private drip(piping: Piping): void {
    for (let i = 0; i < 5; i++) {
      const from = piping.pointAt((piping.distance * i) / 4);
      const at = this.place(piping, from.x, from.y);
      const g = this.extra(at.x, at.y).setScale(1, 0.1);
      const height = 34 + ((i * 23) % 30);
      g.fillStyle(COLORS.ink).fillRoundedRect(-10, -4, 20, height + 8, 10);
      g.fillStyle(PALETTE.cream).fillRoundedRect(-6, 0, 12, height, 6);
      this.scene.tweens.add({ targets: g, scaleY: 1, duration: 420, ease: 'Quad.easeIn' });
    }
  }
}
