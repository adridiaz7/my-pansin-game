import * as Phaser from 'phaser';
import { COLORS } from '../config';
import { createWall, loadWall, type Wallpaper } from './wall';

/**
 * El decorado de un microjuego: todo lo que se crea aquí se coloca en píxeles de la zona, se dibuja en el orden
 * en que se crea y se borra de una vez. Es la base de las vistas de los imprevistos de un solo dedo.
 */

export type G = Phaser.GameObjects.Graphics;
type Scalable = Phaser.GameObjects.Image | Phaser.GameObjects.Container;
export type Flat = readonly (readonly [number, number])[];

/** El rebote de todas las piezas, y lo que se llevan entre una y otra al entrar. */
const POP = { duration: 300, ease: 'Back.easeOut' };
/** Para las piezas que casi llenan la zona: si se pasaran, se saldrían de ella en la hora punta. */
const POP_BIG = { duration: 260, ease: 'Cubic.easeOut' };
const POP_GAP_MS = 45;

export const INK = 4;
export const PAINT = {
  tile: 0x8fb0b4,
  grout: 0x6c8c92,
  wood: 0x6e4a32,
  paper: 0xfff6e6,
  muck: 0x6b3f1d,
  green: 0x6fa03a,
  gold: 0xe0c060,
  red: 0xd0302a,
};

export class Stage {
  readonly root: Phaser.GameObjects.Container;
  private readonly tweened: object[] = [];
  /** La escala de cada pieza en reposo: a ella vuelven los rebotes, aunque se corten a medias. */
  private readonly rest = new Map<Scalable, { x: number; y: number }>();

  /** `textures`: clave y archivo de cada imagen, como en `load`. */
  constructor(
    readonly scene: Phaser.Scene,
    readonly area: Phaser.Geom.Rectangle,
    private readonly textures: Readonly<Record<string, string>>,
  ) {
    this.root = scene.add.container(area.x, area.y);
  }

  /** `paper`: la pared que usará `room`, si la usa. */
  static load(
    scene: Phaser.Scene,
    textures: Readonly<Record<string, string>>,
    paper?: Wallpaper,
  ): void {
    for (const [key, url] of Object.entries(textures)) scene.load.image(key, url);
    if (paper) loadWall(scene, paper);
  }

  graphics(parent = this.root): G {
    const g = this.scene.make.graphics({}, false);
    parent.add(g);
    return g;
  }

  /** `width` en píxeles de juego; el alto sale solo. */
  image(key: string, x: number, y: number, width: number, parent = this.root) {
    const image = this.scene.make.image({ x, y, key }, false);
    image.setScale(width / image.width);
    parent.add(image);
    return image;
  }

  group(x = 0, y = 0): Phaser.GameObjects.Container {
    const group = this.scene.make.container({ x, y }, false);
    this.root.add(group);
    return group;
  }

  tween(config: Phaser.Types.Tweens.TweenBuilderConfig & { targets: object }): void {
    this.tweened.push(config.targets);
    this.scene.tweens.add(config);
  }

  private restOf(object: Scalable): { x: number; y: number } {
    const rest = this.rest.get(object) ?? { x: object.scaleX, y: object.scaleY };
    this.rest.set(object, rest);
    return rest;
  }

  /**
   * Entra creciendo de la nada y se pasa un poco. `order`: su turno, para que lleguen una tras otra. Solo para
   * piezas a las que `draw` no les toca la escala; si se la toca, `entrance`.
   */
  popIn(object: Scalable, order = 0, big = false): void {
    const { x, y } = this.restOf(object);
    this.scene.tweens.killTweensOf(object);
    object.setScale(0);
    const pop = big ? POP_BIG : POP;
    this.tween({ targets: object, scaleX: x, scaleY: y, ...pop, delay: order * POP_GAP_MS });
  }

  /** Se aplasta y vuelve: ha cambiado de cara, le han dado o acaba de encajar. `force`: de 0 a 1. */
  squash(object: Scalable, force = 0.16, big = false): void {
    const { x, y } = this.restOf(object);
    this.scene.tweens.killTweensOf(object);
    object.setScale(x * (1 + force), y * (1 - force));
    this.tween({ targets: object, scaleX: x, scaleY: y, ...(big ? POP_BIG : POP) });
  }

  /** Lo mismo que `popIn`, en un número de 0 a 1 por el que multiplicar la escala. */
  entrance(order = 0, big = false): () => number {
    const state = { size: 0 };
    const pop = big ? POP_BIG : POP;
    this.tween({ targets: state, size: 1, ...pop, delay: order * POP_GAP_MS });
    return () => state.size;
  }

  /** Pared y suelo, con las esquinas redondeadas. */
  room(paper: Wallpaper, tint: number, floorY: number): void {
    const { width, height } = this.area;
    this.root.add(createWall(this.scene, { paper, tint, width, height, floorY }));
    const g = this.graphics();
    g.lineStyle(INK, COLORS.ink).lineBetween(6, floorY, width - 6, floorY);
    g.strokeRoundedRect(4, 4, width - 8, height - 8, 18);
  }

  destroy(): void {
    for (const target of this.tweened) this.scene.tweens.killTweensOf(target);
    this.root.destroy();
    // Puede llamarse dos veces: la segunda ya no encuentra las texturas.
    for (const key of Object.keys(this.textures)) {
      if (this.scene.textures.exists(key)) this.scene.textures.remove(key);
    }
  }
}

export function shape(g: G, color: number, flat: Flat): void {
  const points = flat.map(([x, y]) => new Phaser.Math.Vector2(x, y));
  g.fillStyle(color).fillPoints(points, true);
  g.lineStyle(INK, COLORS.ink).strokePoints(points, true, true);
}

export function blob(g: G, x: number, y: number, w: number, h: number, color: number): void {
  g.fillStyle(color).fillEllipse(x, y, w, h);
  g.lineStyle(INK, COLORS.ink).strokeEllipse(x, y, w, h);
}

/** Fila de casillas: llenas las primeras `done`. */
export function dots(g: G, x: number, y: number, total: number, done: number, color: number): void {
  for (let i = 0; i < total; i++) {
    blob(g, x + (i - (total - 1) / 2) * 30, y, 20, 20, i < done ? color : PAINT.paper);
  }
}
