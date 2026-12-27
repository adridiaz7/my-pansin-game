import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { createWall, loadWall } from '../wall';
import type { Cloud, Fanning, Point } from './logic';
import doorUrl from './assets/abanicar_puerta.webp';
import laughUrl from './assets/abanicar_nube_rie.webp';
import scaredUrl from './assets/abanicar_nube_susto.webp';
import smallUrl from './assets/abanicar_nube_chica.webp';
import fleeingUrl from './assets/abanicar_nube_huye.webp';
import briefsUrl from './assets/abanicar_calzoncillo.webp';
import tangledUrl from './assets/abanicar_calzoncillo_liado.webp';
import neighbourUrl from './assets/abanicar_vecino.webp';
import disgustedUrl from './assets/abanicar_vecino_asco.webp';
import cakesUrl from './assets/abanicar_pasteles.webp';
import ruinedUrl from './assets/abanicar_pasteles_peste.webp';

/**
 * Dibujo de "¡Abanica!": nubes, calzoncillo, vecino, puerta y pasteles son imágenes; el baño, por código.
 * Lee el estado de la lógica y lo pinta: aquí no se decide nada.
 */

type Graphics = Phaser.GameObjects.Graphics;
type Image = Phaser.GameObjects.Image;

const ART = {
  door: 'abanicar-puerta',
  laugh: 'abanicar-nube-rie',
  scared: 'abanicar-nube-susto',
  small: 'abanicar-nube-chica',
  fleeing: 'abanicar-nube-huye',
  briefs: 'abanicar-calzoncillo',
  tangled: 'abanicar-calzoncillo-liado',
  neighbour: 'abanicar-vecino',
  disgusted: 'abanicar-vecino-asco',
  cakes: 'abanicar-pasteles',
  ruined: 'abanicar-pasteles-peste',
};

/** Azulejo claro detrás de todo: sobre la madera, una nube marrón no se vería. */
const TILE = { face: 0xf4ecd8, wall: 0x7c9cb0, wallShade: 0x66849a };
const SKY = { sky: 0xa8d0e0, cloud: 0xfffaf0, frame: 0x9c5a2c, sill: 0x7a4a30 };
const INK = 5;
const DOOR_WIDTH = 116;
const GHOST_MS = 320;
const GAG_MS = 650;
/** El calzoncillo va un poco por encima del dedo, para que se vea. */
const ABOVE = 34;
const REACH = 62;
/** El vecino se asoma a un lado: en el centro lo taparía el rótulo del resultado. */
const neighbourX = ({ window: hole }: Fanning) => hole.x + 56;

export function preloadFan(scene: Phaser.Scene): void {
  loadWall(scene, 'tiles');
  scene.load.image(ART.door, doorUrl);
  scene.load.image(ART.laugh, laughUrl);
  scene.load.image(ART.scared, scaredUrl);
  scene.load.image(ART.small, smallUrl);
  scene.load.image(ART.fleeing, fleeingUrl);
  scene.load.image(ART.briefs, briefsUrl);
  scene.load.image(ART.tangled, tangledUrl);
  scene.load.image(ART.neighbour, neighbourUrl);
  scene.load.image(ART.disgusted, disgustedUrl);
  scene.load.image(ART.cakes, cakesUrl);
  scene.load.image(ART.ruined, ruinedUrl);
}

export class FanView {
  private readonly wall: Phaser.GameObjects.Image;
  private readonly back: Graphics;
  private readonly neighbour: Image;
  private readonly doorArt: Image;
  /** El aviso encima de la puerta. */
  private readonly door: Graphics;
  private readonly cakes: Phaser.GameObjects.Container;
  private readonly clouds: Phaser.GameObjects.Container;
  private cloudsUsed = 0;
  private readonly briefs: Image;
  private readonly hint: Graphics;
  private readonly extras: Graphics[] = [];
  private seen = new Map<number, { x: number; y: number; r: number }>();
  private ghosts: { x: number; y: number; r: number; atMs: number }[] = [];
  private finger: Point | undefined;
  private lastFinger: Point | undefined;
  private tilt = 0;
  private gagAtMs = -Infinity;
  private finished = false;
  private destroyed = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly area: Phaser.Geom.Rectangle,
    game: Fanning,
  ) {
    const graphics = (x = area.x, y = area.y) => scene.add.graphics().setPosition(x, y);
    // El orden en que se crean es el orden en que se pintan.
    const { width, height } = game;
    this.wall = scene.add.existing(
      createWall(scene, { paper: 'tiles', tint: TILE.face, width, height, inset: 3, radius: 16 }),
    );
    this.wall.setPosition(area.x, area.y);
    this.back = graphics();
    this.neighbour = scene.add.image(area.x + neighbourX(game), 0, ART.neighbour);
    this.doorArt = scene.add.image(0, 0, ART.door).setOrigin(0).setFlipX(game.mirrored);
    this.door = graphics();
    this.cakes = scene.add.container(
      area.x + (game.cakeX + (game.mirrored ? 0 : game.width)) / 2,
      area.y + game.height - 18,
    );
    this.clouds = scene.add.container(area.x, area.y);
    this.briefs = scene.add.image(0, 0, ART.briefs);
    this.hint = graphics();
    this.paintBack(game);
    this.paintCakes(game, false);
  }

  /** Dónde está el dedo, en coordenadas de la zona. */
  pointAt(point: Point): void {
    this.finger = point;
  }

  /** `timeMs` es tiempo de juego, para que todo se pare con la pausa. */
  draw(game: Fanning, timeMs: number): void {
    if (this.finished) return;
    this.trackEscapes(game, timeMs);
    this.paintNeighbour(game, timeMs - this.gagAtMs < GAG_MS, timeMs);
    this.paintDoor(game, timeMs);
    this.paintClouds(game, timeMs);
    this.paintBriefs(game, timeMs);
  }

  /** Remate. Ya no habrá `update`: lo que se mueva a partir de aquí son tweens. */
  finish(game: Fanning, timeMs: number): void {
    this.draw(game, timeMs);
    this.finished = true;
    this.hint.clear();
    const success = game.result!.success;
    if (success) {
      this.ghosts = [];
      this.paintClouds(game, timeMs);
      this.paintNeighbour(game, true, timeMs);
      // El vecino se la ha tragado entera.
      this.scene.tweens.add({
        targets: this.neighbour,
        angle: { from: -9, to: 9 },
        duration: 90,
        yoyo: true,
        repeat: 3,
      });
      this.stars(game);
      // El calzoncillo cae al suelo y deja ver la cara del vecino.
      this.scene.tweens.add({
        targets: this.briefs,
        y: this.area.y + game.height - 50,
        angle: 180,
        duration: 220,
        ease: 'Quad.easeIn',
      });
    } else if (game.spoiled) {
      this.paintCakes(game, true);
      this.cakes.setScale(1.1, 0.7);
      this.scene.tweens.add({
        targets: this.cakes,
        scaleX: 1,
        scaleY: 1,
        duration: 320,
        ease: 'Back.easeOut',
      });
    }
  }

  /** Se puede llamar más de una vez. */
  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    const { wall, back, neighbour, doorArt, door, cakes, clouds } = this;
    const drawn = [wall, back, neighbour, doorArt, door, cakes, clouds];
    for (const object of [...drawn, this.briefs, this.hint, ...this.extras]) {
      this.scene.tweens.killTweensOf(object);
      object.destroy();
    }
  }

  /** Las nubes que faltan desde el último dibujo han salido: se las ve colarse por la ventana. */
  private trackEscapes(game: Fanning, timeMs: number): void {
    const now = new Map(game.clouds.map(({ id, x, y, r }) => [id, { x, y, r }]));
    if (game.escaped > 0) {
      for (const [id, last] of this.seen) {
        // La grande no sale: al desaparecer es que se ha partido.
        if (now.has(id) || last.r > 50) continue;
        this.ghosts.push({ ...last, atMs: timeMs });
        this.gagAtMs = timeMs;
      }
    }
    this.seen = now;
    this.ghosts = this.ghosts.filter(({ atMs }) => timeMs - atMs < GHOST_MS);
  }

  private paintBack(game: Fanning): void {
    const g = this.back.clear();
    const { width, height, window: hole } = game;
    // La pared de arriba: por aquí no sale nada, salvo por el hueco.
    g.fillStyle(TILE.wall).fillRoundedRect(3, 3, width - 6, hole.height - 3, {
      tl: 16,
      tr: 16,
      bl: 0,
      br: 0,
    });
    g.fillStyle(TILE.wallShade).fillRect(3, hole.height - 12, width - 6, 12);
    g.lineStyle(INK, COLORS.ink).lineBetween(3, hole.height, width - 3, hole.height);

    g.fillStyle(SKY.sky).fillRect(hole.x, 6, hole.width, hole.height - 6);
    g.fillStyle(SKY.cloud);
    for (const side of [0.55, 0.82]) {
      const x = hole.x + hole.width * side;
      g.fillCircle(x, 36, 15)
        .fillCircle(x + 18, 40, 11)
        .fillCircle(x - 18, 40, 11);
    }
    g.lineStyle(14, SKY.frame).strokeRect(hole.x, 10, hole.width, hole.height - 10);
    g.lineStyle(INK, COLORS.ink).strokeRect(hole.x - 7, 4, hole.width + 14, hole.height + 2);
    g.lineStyle(3, COLORS.ink).strokeRect(hole.x + 7, 16, hole.width - 14, hole.height - 22);
    g.fillStyle(SKY.sill).fillRoundedRect(hole.x - 18, hole.height - 6, hole.width + 36, 16, 6);
    g.lineStyle(3, COLORS.ink).strokeRoundedRect(
      hole.x - 18,
      hole.height - 6,
      hole.width + 36,
      16,
      6,
    );
    g.lineStyle(INK, COLORS.ink).strokeRoundedRect(3, 3, width - 6, height - 6, 16);
  }

  /** El vecino cotilla, asomado a la ventana de cintura para arriba. Con la peste dentro, se pone verde. */
  private paintNeighbour(game: Fanning, sick: boolean, timeMs: number): void {
    const bottom = game.window.height - 7;
    const height = bottom - 12;
    const bob = sick ? 0 : Math.sin(timeMs / 300) * 2;
    const art = this.neighbour.setTexture(sick ? ART.disgusted : ART.neighbour);
    // Gira desde el alféizar; por debajo no asoma nada.
    const scale = Math.min(0.5, (height / art.height) * 1.35);
    const shown = (height - bob) / scale;
    art.setScale(scale).setOrigin(0.5, shown / art.height);
    art.setY(this.area.y + bottom).setCrop(0, 0, art.width, shown);
  }

  private paintDoor(game: Fanning, timeMs: number): void {
    const g = this.door.clear();
    const warn = game.warning;
    const shake = warn ? Math.sin(timeMs / 14) * 4 : 0;
    const top = game.window.height + 30;
    const height = game.height - top - 8;
    const x = game.mirrored ? game.width - DOOR_WIDTH - 10 : 10;
    this.doorArt.setPosition(this.area.x + x + shake, this.area.y + top - 8);
    this.doorArt.setDisplaySize(DOOR_WIDTH, height + 8);
    if (!warn) return;
    // Viene otra: admiración gorda encima de la puerta.
    const mark = x + DOOR_WIDTH / 2;
    g.fillStyle(COLORS.button).fillCircle(mark, top + height * 0.66, 26);
    g.lineStyle(INK, COLORS.ink).strokeCircle(mark, top + height * 0.66, 26);
    g.fillStyle(0xfffaf0).fillRoundedRect(mark - 5, top + height * 0.66 - 17, 10, 21, 4);
    g.fillCircle(mark, top + height * 0.66 + 13, 5);
  }

  /** Bandeja de pasteles, con el origen en el centro de la base. */
  private paintCakes(game: Fanning, ruined: boolean): void {
    this.cakes.removeAll(true);
    const half = (game.width - (game.mirrored ? game.width - game.cakeX : game.cakeX)) / 2 - 10;
    const art = this.scene.add.image(0, 12, ruined ? ART.ruined : ART.cakes).setOrigin(0.5, 1);
    art.setScale(Math.min(0.5, (half * 2) / art.width));
    this.cakes.add(art);
    if (!ruined) return;
    const g = this.scene.add.graphics();
    this.cakes.add(g);
    g.fillStyle(COLORS.ink);
    for (const [x, y] of [
      [-half * 0.5, -132],
      [half * 0.45, -138],
      [half * 0.1, -128],
    ] as const) {
      g.fillCircle(x, y, 5);
      g.lineStyle(2, COLORS.ink)
        .strokeEllipse(x - 6, y - 5, 10, 6)
        .strokeEllipse(x + 6, y - 5, 10, 6);
    }
  }

  private paintClouds(game: Fanning, timeMs: number): void {
    this.cloudsUsed = 0;
    for (const image of this.clouds.list as Image[]) image.setVisible(false);
    const hole = { x: neighbourX(game), y: game.window.height * 0.5 };
    for (const { x, y, r, atMs } of this.ghosts) {
      const t = (timeMs - atMs) / GHOST_MS;
      const size = r * (1 - t * 0.6);
      const toX = x + (hole.x - x) * t * 0.5;
      this.cloud(ART.fleeing, toX, Math.max(size, y + (hole.y - y) * t), size, timeMs);
    }
    for (const cloud of game.clouds) this.paintCloud(game, cloud, timeMs);
  }

  private paintCloud(game: Fanning, cloud: Cloud, timeMs: number): void {
    const { r } = cloud;
    const y = Phaser.Math.Clamp(cloud.y, r, game.height - r);
    // Encantada de la vida, o alarmada si la están echando.
    const flying = Math.hypot(cloud.vx, cloud.vy) > 0.15;
    const key = flying ? ART.scared : r > 50 ? ART.laugh : ART.small;
    this.cloud(key, cloud.x, y, r, timeMs + cloud.id * 400);
  }

  /** Una nube que respira. Cabe entera en un círculo de radio `r`. */
  private cloud(key: string, x: number, y: number, r: number, timeMs: number): void {
    // Se reaprovechan las imágenes de otros fotogramas; solo se crea una si faltan.
    let image = this.clouds.list[this.cloudsUsed++] as Image | undefined;
    if (!image) {
      image = this.scene.add.image(0, 0, key);
      this.clouds.add(image);
    }
    const breathe = 1 + Math.sin(timeMs / 160) * 0.03;
    image.setTexture(key).setVisible(true).setPosition(x, y);
    const scale = Math.min(0.5, (r * 2) / image.width);
    image.setScale(scale * breathe, scale / breathe);
  }

  /** El calzoncillo abanicador. Sin dedo todavía, enseña el gesto bajo la nube. */
  private paintBriefs(game: Fanning, timeMs: number): void {
    const g = this.hint.clear();
    let at = this.finger;
    const first = game.clouds[0];
    if (!at) {
      if (!first) return;
      const swing = (timeMs % 700) / 700;
      at = { x: first.x, y: first.y + first.r + 62 - swing * 46 };
      this.arrow(g, first.x + (game.mirrored ? -1 : 1) * (first.r + 40), first.y - swing * 30);
    }
    const x = Phaser.Math.Clamp(at.x, REACH, game.width - REACH);
    const y = Phaser.Math.Clamp(at.y - (this.finger ? ABOVE : 0), REACH, game.height - REACH);
    const speed = this.lastFinger ? x - this.lastFinger.x : 0;
    this.lastFinger = { x, y };
    this.tilt = Phaser.Math.Clamp(this.tilt * 0.75 + speed * 0.008, -0.6, 0.6);
    this.briefs.setPosition(this.area.x + x, this.area.y + y).setRotation(this.tilt);
    const flap = game.rubbing ? 0 : Math.sin(timeMs / 70) * 0.03;
    // Frotando se hace un gurruño y no abanica.
    this.briefs.setTexture(game.rubbing ? ART.tangled : ART.briefs);
    this.briefs.setScale(0.46 * (1 + flap), 0.46 * (1 - flap));
  }

  private arrow(g: Graphics, x: number, y: number): void {
    const points = [
      [-13, 34],
      [-13, -6],
      [-30, -6],
      [0, -44],
      [30, -6],
      [13, -6],
      [13, 34],
    ].map(([dx, dy]) => new Phaser.Math.Vector2(x + dx!, y + dy!));
    g.fillStyle(COLORS.timer).fillPoints(points, true);
    g.lineStyle(INK, COLORS.ink).strokePoints(points, true, true);
  }

  private stars(game: Fanning): void {
    const cx = this.area.x + game.width / 2;
    const y = this.area.y + game.window.height + 40;
    for (const side of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const g = this.scene.add.graphics().setPosition(cx + side * (60 + k * 50), y + k * 16);
        this.extras.push(g);
        const points = Array.from({ length: 8 }, (_, n) => {
          const a = (n / 8) * Math.PI * 2;
          const radius = n % 2 ? 6 : 17;
          return new Phaser.Math.Vector2(Math.cos(a) * radius, Math.sin(a) * radius);
        });
        g.fillStyle(COLORS.timer).fillPoints(points, true);
        g.lineStyle(3, COLORS.ink).strokePoints(points, true, true);
        this.scene.tweens.add({ targets: g, x: g.x + side * 36, angle: 140, duration: 450 });
      }
    }
  }
}
