import type * as Phaser from 'phaser';
import { es } from '../../i18n/es';
import type { Point } from '../pointerGame';
import { SceneCanvas } from '../sceneCanvas';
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

export function loadDuelArt(scene: Phaser.Scene): void {
  for (const name of NAMES) scene.load.image(keyOf(name), URLS[name]);
}

export class DuelView {
  private readonly film: Film;
  private readonly canvas: SceneCanvas;

  constructor(
    private readonly scene: Phaser.Scene,
    area: Phaser.Geom.Rectangle,
    duel: Duel,
  ) {
    const art = Object.fromEntries(
      NAMES.map((name) => [name, scene.textures.get(keyOf(name)).getSourceImage()]),
    ) as unknown as DuelArt;
    const painter = new DuelPainter(art, duel, es.duelo);
    this.film = new Film(duel, painter.burnPoint, POT_AT);
    this.canvas = new SceneCanvas(scene, area, {
      key: keyOf('lienzo'),
      size: SCENE,
      opaque: true,
      paint: (pen) => painter.paint(pen, this.film),
    });
  }

  toScene = (at: Point): Point => this.canvas.toScene(at);
  toArea = (at: Point): Point => this.canvas.toArea(at);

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

  destroy(): void {
    this.canvas.destroy();
    // Puede llamarse dos veces: la segunda ya no encuentra las texturas.
    for (const key of NAMES.map(keyOf)) {
      if (this.scene.textures.exists(key)) this.scene.textures.remove(key);
    }
  }
}
