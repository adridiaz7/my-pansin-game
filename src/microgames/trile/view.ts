import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import pansinUrl from './pansin.webp';
import wavingUrl from './pansin_saluda.webp';
import closedUrl from './assets/trile_cerrado.webp';
import openUrl from './assets/trile_abierto.webp';
import lidUrl from './assets/trile_tapa.webp';
import jetUrl from './assets/trile_chorro.webp';
import splatUrl from './assets/trile_mancha.webp';
import { AIR_SHARE, SPACING, TOILET, type Shell } from './logic';

/**
 * Dibujo de "Trile de váteres": Pansin, los váteres, el chorro y sus manchas son imágenes; el baño, por
 * código. Lee el estado de la lógica y lo pinta: aquí no se decide nada.
 */

type G = Phaser.GameObjects.Graphics;

const ART = {
  closed: 'trile-cerrado',
  open: 'trile-abierto',
  lid: 'trile-tapa',
  jet: 'trile-chorro',
  splat: 'trile-mancha',
};
const PANSIN = 'trile-pansin';
const WAVING = 'trile-saluda';
/** Ancho en pantalla de cada dibujo; los archivos miden el doble, para no ampliarlos nunca. */
const PANSIN_WIDTH = { [PANSIN]: 84, [WAVING]: 106 };

const INK = 4;
const C = {
  porcelain: 0xfff6e6,
  tile: 0x8fb0b4,
  grout: 0x6c8c92,
  floor: 0x6e4a32,
  muck: 0x8a5a26,
  gold: 0xe0c060,
  red: 0xd0302a,
};
/** Las piezas se dibujan desde el centro; el contenedor, desde la base. */
const BASE = -TOILET.height / 2;
/**
 * El váter dibujado, algo más alto que el de la lógica. `cut`: por dónde se parte el abierto, de 0 a 1;
 * lo de abajo, con el borde del asiento, pasa por delante de Pansin.
 */
const BOWL = { closed: 122, open: 98, height: 146, cut: 0.575 };
/** Base de Pansin dentro de la taza: lo de abajo lo tapa la porcelana. */
const PANSIN_Y = TOILET.height / 2 - BOWL.height * (1 - BOWL.cut) + 3;
/** Dónde descansa la tapa que cae. */
const LID = { y: -4, width: 78, height: 42 };
/** Lo que dura el chapuzón y el aplastón al caer. */
const SPLASH_MS = 320;
const SQUASH_MS = 130;
const DEPTH = { back: 0, shadow: 1, toilet: 2, front: 3, jumper: 4, effect: 5 };

export function preloadShell(scene: Phaser.Scene): void {
  scene.load.image(PANSIN, pansinUrl);
  scene.load.image(WAVING, wavingUrl);
  scene.load.image(ART.closed, closedUrl);
  scene.load.image(ART.open, openUrl);
  scene.load.image(ART.lid, lidUrl);
  scene.load.image(ART.jet, jetUrl);
  scene.load.image(ART.splat, splatUrl);
}

/** Las piezas de un váter, de atrás adelante. Los tres son idénticos. */
interface Toilet {
  body: Phaser.GameObjects.Container;
  shadow: G;
  /** El abierto, entero, y su mitad de delante. */
  open: Phaser.GameObjects.Image;
  pansin: Phaser.GameObjects.Image;
  front: Phaser.GameObjects.Image;
  /** La tapa en el aire, mientras cae. */
  lid: Phaser.GameObjects.Image;
  closed: Phaser.GameObjects.Image;
  mark: G;
}

export class ShellView {
  private readonly objects: Phaser.GameObjects.GameObject[] = [];
  private readonly toilets: Toilet[];
  private readonly splashes: G;
  private readonly arrow: G;
  private ended = false;
  private reveal: Phaser.Time.TimerEvent | undefined;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly area: Phaser.Geom.Rectangle,
    private readonly shell: Shell,
  ) {
    this.drawRoom();
    this.toilets = [0, 1, 2].map(() => this.createToilet());
    this.splashes = this.graphics().setDepth(DEPTH.effect);
    this.arrow = this.graphics().setDepth(DEPTH.effect);
    drawArrow(this.arrow);
  }

  draw(): void {
    const { shell, area } = this;
    if (this.ended) return;
    const lidOpen = shell.lidOpen;
    const current = shell.swaps[shell.landed];
    const moving = shell.phase === 'shuffle';

    for (const [id, toilet] of this.toilets.entries()) {
      const { x, y, lift } = shell.pose(id);
      const [px, py] = [area.x + x, area.y + y];
      const squash = this.squash(id);
      toilet.body
        .setPosition(px, py + TOILET.height / 2)
        .setScale(1 + squash * 0.6, 1 - squash)
        .setDepth(
          !moving || !current
            ? DEPTH.toilet
            : id === current.jumper
              ? DEPTH.jumper
              : id === current.slider
                ? DEPTH.front
                : DEPTH.toilet,
        );
      const air = Math.max(0, lift) / TOILET.height;
      toilet.shadow
        .setPosition(px, py + lift + TOILET.height / 2)
        .setScale(1 - air * 0.45)
        .setAlpha(1 - air * 0.5);

      const open = id === shell.pansin && lidOpen > 0;
      toilet.open.setVisible(open);
      toilet.front.setVisible(open);
      toilet.pansin.setVisible(open).setY(BASE + PANSIN_Y + (1 - lidOpen) * 40);
      // La tapa cae de arriba abajo; cerrada, los tres son iguales.
      toilet.closed.setVisible(!open);
      toilet.lid.setVisible(open && lidOpen < 1).setY(BASE + LID.y - lidOpen * 60);
      const bob = Math.sin(shell.elapsedMs / 110) * 5;
      toilet.mark.setVisible(shell.phase === 'choose').setY(BASE - TOILET.height / 2 - 42 + bob);
    }

    const chosen = shell.pose(shell.pansin);
    this.arrow
      .setVisible(shell.phase === 'reveal' && lidOpen === 1)
      .setPosition(area.x + chosen.x, area.y + chosen.y - 160 + Math.sin(shell.elapsedMs / 90) * 7);
    this.drawSplashes();
  }

  /** El final: se abre lo que se ha tocado y, si no era, también el bueno. */
  finish(): void {
    this.draw();
    this.ended = true;
    this.arrow.setVisible(false);
    this.splashes.clear();
    for (const toilet of this.toilets) toilet.mark.setVisible(false);
    const { choice, pansin, result } = this.shell;
    if (result!.success) {
      this.burst(pansin);
      this.open(pansin, PANSIN, 0);
      return;
    }
    if (choice !== undefined) this.geyser(choice);
    this.open(pansin, WAVING, choice === undefined ? 0 : 220);
  }

  destroy(): void {
    this.reveal?.remove();
    for (const object of this.objects) {
      this.scene.tweens.killTweensOf(object);
      object.destroy();
    }
    // Puede llamarse dos veces: la segunda ya no encuentra las texturas.
    for (const key of [PANSIN, WAVING, ...Object.values(ART)]) {
      if (this.scene.textures.exists(key)) this.scene.textures.remove(key);
    }
  }

  private keep<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.objects.push(object);
    return object;
  }

  private graphics(): G {
    return this.keep(this.scene.add.graphics());
  }

  private image(key: string, width: number, height: number): Phaser.GameObjects.Image {
    return this.keep(this.scene.add.image(0, 0, key).setDisplaySize(width, height));
  }

  private tween(config: Phaser.Types.Tweens.TweenBuilderConfig): void {
    this.scene.tweens.add(config);
  }

  private createToilet(): Toilet {
    // Todas las piezas apoyan en la misma base.
    const top = TOILET.height / 2 - BOWL.height / 2;
    const open = this.image(ART.open, BOWL.open, BOWL.height).setY(top).setVisible(false);
    const pansin = this.keep(this.scene.add.image(0, PANSIN_Y, PANSIN).setOrigin(0.5, 1));
    fit(pansin, PANSIN);
    const front = this.image(ART.open, BOWL.open, BOWL.height).setY(top).setVisible(false);
    front.setCrop(0, front.height * BOWL.cut, front.width, front.height);
    const lid = this.image(ART.lid, LID.width, LID.height).setVisible(false);
    const closed = this.image(ART.closed, BOWL.closed, BOWL.height).setY(top);
    const mark = this.graphics();
    drawQuestion(mark);
    const parts = [open, pansin, front, lid, closed, mark];
    const body = this.keep(this.scene.add.container(0, 0, parts));
    // El contenedor gira y se aplasta desde la base: sus piezas van medio váter más arriba.
    for (const part of parts) part.y += BASE;
    const shadow = this.graphics().setDepth(DEPTH.shadow);
    shadow.fillStyle(COLORS.ink, 0.35).fillEllipse(0, 0, TOILET.width, 20);
    return { body, shadow, open, pansin, front, lid, closed, mark };
  }

  /** Cuánto está aplastado un váter que acaba de caer. */
  private squash(id: number): number {
    const { swaps, swapMs, revealMs, elapsedMs, landed } = this.shell;
    const swap = swaps[landed - 1];
    if (!swap || (id !== swap.jumper && id !== swap.feint)) return 0;
    const since = elapsedMs - revealMs - (landed - 1 + AIR_SHARE) * swapMs;
    return since < SQUASH_MS ? Math.sin((since / SQUASH_MS) * Math.PI) * 0.2 : 0;
  }

  /** Cada caída salpica y levanta polvo: igual para el que cambia y para el que hace el amago. */
  private drawSplashes(): void {
    const { swaps, swapMs, revealMs, elapsedMs, landed } = this.shell;
    const g = this.splashes.clear();
    const swap = swaps[landed - 1];
    if (!swap) return;
    const t = (elapsedMs - revealMs - (landed - 1 + AIR_SHARE) * swapMs) / SPLASH_MS;
    if (t >= 1) return;
    for (const id of [swap.jumper, swap.feint]) {
      if (id === undefined) continue;
      const { x, y, lift } = this.shell.pose(id);
      const px = this.area.x + x;
      const base = this.area.y + y + lift + TOILET.height / 2;
      for (const side of [-1, 1]) {
        for (const [reach, height, size] of [
          [34, 62, 16],
          [56, 36, 12],
          [22, 92, 10],
        ] as const) {
          const dx = side * (TOILET.width / 2 - 14 + reach * t);
          const dy = -Math.sin(t * Math.PI) * height;
          drop(g, px + dx, base - 8 + dy, size * (1 - t * 0.4), C.muck);
        }
        g.lineStyle(5, COLORS.ink, 1 - t);
        g.lineBetween(px + side * 70, base, px + side * (82 + 22 * t), base - 4);
        g.lineBetween(px + side * 64, base - 22, px + side * (74 + 20 * t), base - 34);
      }
    }
  }

  /** Abre la tapa de un váter y saca a Pansin de un salto. */
  private open(id: number, texture: keyof typeof PANSIN_WIDTH, delay: number): void {
    const toilet = this.toilets[id]!;
    this.reveal = this.scene.time.delayedCall(delay, () => {
      toilet.closed.setVisible(false);
      toilet.lid.setVisible(false);
      toilet.open.setVisible(true);
      toilet.front.setVisible(true);
      fit(
        toilet.pansin
          .setTexture(texture)
          .setVisible(true)
          .setY(BASE + PANSIN_Y),
        texture,
      );
      const { scaleX, scaleY } = toilet.pansin;
      toilet.pansin.setScale(scaleX, scaleY * 0.35);
      this.tween({ targets: toilet.pansin, scaleY, duration: 260, ease: 'Back.easeOut' });
    });
  }

  /** Acierto: estallido dorado detrás y la tapa sale volando. */
  private burst(id: number): void {
    const { x, y } = this.shell.pose(id);
    const star = this.graphics()
      .setPosition(this.area.x + x, this.area.y + y - 40)
      .setDepth(DEPTH.back);
    const points = Array.from({ length: 24 }, (_, i) => {
      const radius = i % 2 ? 72 : 130;
      const angle = (i * Math.PI) / 12;
      return new Phaser.Math.Vector2(Math.cos(angle) * radius, Math.sin(angle) * radius);
    });
    star.fillStyle(C.gold).fillPoints(points, true);
    star.lineStyle(INK, COLORS.ink).strokePoints(points, true, true);
    star.setScale(0.4);
    this.tween({ targets: star, scale: 1, angle: 20, duration: 320, ease: 'Back.easeOut' });

    const lid = this.image(ART.lid, LID.width, 72)
      .setPosition(this.area.x + x, this.area.y + y)
      .setDepth(DEPTH.effect);
    this.tween({
      targets: lid,
      x: lid.x + 130,
      y: lid.y - 90,
      angle: 400,
      duration: 500,
      ease: 'Cubic.easeOut',
    });
  }

  /** Fallo: un chorro marrón sale del váter tocado y deja manchas en la "pantalla". */
  private geyser(id: number): void {
    const { x, y } = this.shell.pose(id);
    const [px, py] = [this.area.x + x, this.area.y + y];
    const toilet = this.toilets[id]!;
    toilet.closed.setVisible(false);
    toilet.open.setVisible(true);
    toilet.front.setVisible(true);

    const height = Math.min(150, py - this.area.y - 12);
    const jet = this.image(ART.jet, height * 0.8, height)
      .setOrigin(0.5, 1)
      .setPosition(px, py + 8)
      .setDepth(DEPTH.effect);
    const { scaleX, scaleY } = jet;
    jet.setScale(scaleX * 0.6, scaleY * 0.1);
    this.tween({ targets: jet, scaleX, scaleY, duration: 200, ease: 'Back.easeOut' });

    // Las manchas no salen de la columna tocada: el váter bueno se tiene que ver.
    const reach = SPACING / 2 - 24;
    for (const [dx, dy, r] of [
      [-reach, -95, 17],
      [reach - 4, -55, 21],
      [-reach + 12, 25, 24],
      [reach - 16, 40, 13],
      [30, 5, 15],
    ] as const) {
      const splat = this.image(ART.splat, r * 2.8, r * 2.8)
        .setPosition(px, py - 40)
        .setDepth(DEPTH.effect);
      const { scaleX } = splat;
      this.tween({
        targets: splat,
        x: px + dx,
        y: Phaser.Math.Clamp(py + dy, this.area.y + 40, this.area.bottom - 40),
        scale: { from: scaleX * 0.2, to: scaleX },
        delay: 90,
        duration: 190,
        ease: 'Quad.easeIn',
      });
    }
  }

  /** Alicatado de cuarto de baño y suelo, dentro de la zona. */
  private drawRoom(): void {
    const { x, width, centerY, y, height } = this.area;
    const left = x + (width - SPACING * 3 - 40) / 2;
    const wide = SPACING * 3 + 40;
    const floor = centerY + 40 + TOILET.height / 2 - 14;
    const g = this.graphics().setDepth(DEPTH.back);
    g.fillStyle(C.tile).fillRoundedRect(left, y + 6, wide, height - 12, 18);
    g.lineStyle(2, C.grout);
    for (let gx = left + 56; gx < left + wide - 10; gx += 56) g.lineBetween(gx, y + 8, gx, floor);
    for (let gy = floor - 56; gy > y + 10; gy -= 56)
      g.lineBetween(left + 2, gy, left + wide - 2, gy);
    g.fillStyle(C.floor).fillRect(left + 2, floor, wide - 4, y + height - 8 - floor);
    g.lineStyle(INK, COLORS.ink).lineBetween(left, floor, left + wide, floor);
    g.strokeRoundedRect(left, y + 6, wide, height - 12, 18);
  }
}

function fit(image: Phaser.GameObjects.Image, texture: keyof typeof PANSIN_WIDTH): void {
  image.setDisplaySize(PANSIN_WIDTH[texture], (PANSIN_WIDTH[texture] * image.height) / image.width);
}

const points = (flat: readonly (readonly [number, number])[]) =>
  flat.map(([x, y]) => new Phaser.Math.Vector2(x, y));

function shape(g: G, color: number, flat: readonly (readonly [number, number])[]): void {
  const list = points(flat);
  g.fillStyle(color).fillPoints(list, true);
  g.lineStyle(INK, COLORS.ink).strokePoints(list, true, true);
}

function drawQuestion(g: G): void {
  g.lineStyle(13, COLORS.ink);
  const hook = () => {
    g.beginPath();
    g.arc(0, -10, 11, Math.PI, Math.PI * 2.4);
    g.lineTo(0, 8);
    g.strokePath();
  };
  hook();
  g.fillStyle(COLORS.ink).fillCircle(0, 21, 8);
  g.lineStyle(6, C.porcelain);
  hook();
  g.fillStyle(C.porcelain).fillCircle(0, 21, 4);
}

function drawArrow(g: G): void {
  shape(g, C.red, [
    [-11, -26],
    [11, -26],
    [11, -6],
    [24, -6],
    [0, 18],
    [-24, -6],
    [-11, -6],
  ]);
}

function drop(g: G, x: number, y: number, r: number, color: number): void {
  g.fillStyle(COLORS.ink).fillCircle(x, y, r + 3);
  g.fillStyle(color).fillCircle(x, y, r);
}
