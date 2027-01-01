import * as Phaser from 'phaser';
import { es } from '../../i18n/es';
import type { Point } from '../pointerGame';
import armaUrl from './assets/arma.webp';
import bajaUrl from './assets/baja.webp';
import caeUrl from './assets/cae.webp';
import fuerzaUrl from './assets/fuerza.webp';
import guardiaUrl from './assets/guardia.webp';
import ladoUrl from './assets/lado.webp';
import manoUrl from './assets/mano.webp';
import naveUrl from './assets/nave.webp';
import ollaUrl from './assets/olla.webp';
import porroUrl from './assets/porro.webp';
import { Film } from './film';
import { SCENE, type Duel, type DuelEvent } from './logic';
import { DuelPainter, POT_AT, type DuelArt } from './paint';

/** Une el duelo con Phaser: carga los dibujos y pone en pantalla el lienzo donde se pinta. */

const URLS: Record<keyof DuelArt, string> = {
  arma: armaUrl,
  baja: bajaUrl,
  cae: caeUrl,
  fuerza: fuerzaUrl,
  guardia: guardiaUrl,
  lado: ladoUrl,
  mano: manoUrl,
  nave: naveUrl,
  olla: ollaUrl,
  porro: porroUrl,
};
const NAMES = Object.keys(URLS) as (keyof DuelArt)[];
const keyOf = (name: string) => `duelo_${name}`;
const CANVAS = keyOf('lienzo');
/** Píxeles del lienzo por cada medida de la escena: 1,5 da los 1920×1080 de la pantalla. */
const DETAIL = 1.5;

export function loadDuelArt(scene: Phaser.Scene): void {
  for (const name of NAMES) scene.load.image(keyOf(name), URLS[name]);
}

export class DuelView {
  private readonly film: Film;
  private readonly painter: DuelPainter;
  private readonly pen: CanvasRenderingContext2D;
  private readonly texture: Phaser.Textures.CanvasTexture;
  private readonly image: Phaser.GameObjects.Image;
  private readonly scale: number;

  constructor(
    private readonly scene: Phaser.Scene,
    area: Phaser.Geom.Rectangle,
    duel: Duel,
  ) {
    const art = Object.fromEntries(
      NAMES.map((name) => [name, scene.textures.get(keyOf(name)).getSourceImage()]),
    ) as unknown as DuelArt;
    this.painter = new DuelPainter(art, duel, es.duelo);
    this.film = new Film(duel, this.painter.burnPoint, POT_AT);
    // Se crea aquí, y no con `createCanvas`, porque Phaser lo pide para leer y entonces el navegador lo pinta sin la
    // tarjeta gráfica: iba a un fotograma por segundo.
    const canvas = document.createElement('canvas');
    canvas.width = SCENE.width * DETAIL;
    canvas.height = SCENE.height * DETAIL;
    this.pen = canvas.getContext('2d', { alpha: false })!;
    this.texture = scene.textures.addCanvas(CANVAS, canvas)!;
    // Entera y centrada, quepa donde quepa.
    this.scale = Math.min(area.width / SCENE.width, area.height / SCENE.height);
    this.image = scene.add.image(area.centerX, area.centerY, CANVAS).setScale(this.scale / DETAIL);
    // Se pinta una vez por fotograma de verdad, aunque el tiempo avance a saltos.
    scene.events.on(Phaser.Scenes.Events.PRE_RENDER, this.paint, this);
  }

  /** De la zona a la escena. */
  toScene({ x, y }: Point): Point {
    const { image, scale } = this;
    return {
      x: (x - image.x) / scale + SCENE.width / 2,
      y: (y - image.y) / scale + SCENE.height / 2,
    };
  }

  toArea({ x, y }: Point): Point {
    const { image, scale } = this;
    return {
      x: (x - SCENE.width / 2) * scale + image.x,
      y: (y - SCENE.height / 2) * scale + image.y,
    };
  }

  react(event: DuelEvent): void {
    this.film.react(event);
  }

  advance(dtMs: number): void {
    this.film.advance(dtMs);
  }

  /** Cuántas veces ha rebotado la olla en el suelo. */
  get clangs(): number {
    return this.film.pot?.bounces ?? 0;
  }

  private paint(): void {
    this.pen.setTransform(DETAIL, 0, 0, DETAIL, 0, 0);
    this.painter.paint(this.pen, this.film);
    this.texture.refresh();
  }

  destroy(): void {
    this.scene.events.off(Phaser.Scenes.Events.PRE_RENDER, this.paint, this);
    this.image.destroy();
    // Puede llamarse dos veces: la segunda ya no encuentra las texturas.
    for (const key of [CANVAS, ...NAMES.map(keyOf)]) {
      if (this.scene.textures.exists(key)) this.scene.textures.remove(key);
    }
  }
}
