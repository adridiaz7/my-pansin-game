import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { NEEDED, SIZES, STICK, type Item, type Skewer } from './logic';
import pinkUrl from './assets/ensartar_rosa.webp';
import chocolateUrl from './assets/ensartar_chocolate.webp';
import whiteUrl from './assets/ensartar_blanca.webp';
import caramelUrl from './assets/ensartar_caramelo.webp';
import duckUrl from './assets/ensartar_pato.webp';
import poppedUrl from './assets/ensartar_pato_pinchado.webp';
import handUrl from './assets/ensartar_mano.webp';

/**
 * Dibujo de "¡Ensarta!": rosquillas, pato y mano son imágenes; las alas y los estallidos, por código. Lee la lógica y la pinta: aquí no se decide nada.
 *
 * Cada rosquilla se ve en tres cuartos y su imagen va en dos trozos: la mitad izquierda va detrás del palo y la derecha
 * delante. Así el palo entra de verdad por el agujero.
 */

const ART = {
  pink: 'ensartar-rosa',
  chocolate: 'ensartar-chocolate',
  white: 'ensartar-blanca',
  caramel: 'ensartar-caramelo',
  duck: 'ensartar-pato',
  popped: 'ensartar-pato-pinchado',
  hand: 'ensartar-mano',
};

const PALETTE = {
  cream: 0xf7dcc0,
  red: 0xb04a34,
  star: 0xe0c060,
  white: 0xffffff,
};
const DONUTS = [ART.pink, ART.chocolate, ART.white, ART.caramel];
const SPARK = 0xd9738a;
const INK = 4;
/** La punta asoma un poco más allá de donde se decide, para que se vea metida en el agujero. */
const POINT = 18;
/** Dónde acaban las ensartadas, de la primera a la tercera. */
const SLOTS = [124, 162, 200];
const SLIDE_MS = 200;
/** El hueco que se deja a cada borde a lo que gira. */
const SPIN = 74;
const WING_SPAN = 66;
/** Lo que dura el remate cuando ya no hay `update`. */
const FINISH_MS = 850;

const DONUT = { rx: SIZES.halfWidth, ry: SIZES.outer };
/** El pato no se ensarta: va entero, delante del palo. `y`: su centro, por encima del de la lógica. */
const DUCK = { width: 148, height: 128, y: -12 };
/** La mano y su palo: el puño queda a la izquierda y la punta, donde decide la lógica. */
const HAND = { width: 360, height: 76, stickY: 0.44 };

interface Sprite {
  /** Dentro llevan su trozo de imagen: así se colocan y se giran a la vez. */
  back: Phaser.GameObjects.Container;
  front: Phaser.GameObjects.Container;
  wings: Phaser.GameObjects.Graphics | undefined;
}

export function preloadSkewer(scene: Phaser.Scene): void {
  scene.load.image(ART.pink, pinkUrl);
  scene.load.image(ART.chocolate, chocolateUrl);
  scene.load.image(ART.white, whiteUrl);
  scene.load.image(ART.caramel, caramelUrl);
  scene.load.image(ART.duck, duckUrl);
  scene.load.image(ART.popped, poppedUrl);
  scene.load.image(ART.hand, handUrl);
}

export class SkewerView {
  private readonly counter: Phaser.GameObjects.Graphics;
  private readonly trophies: Phaser.GameObjects.Image[];
  private readonly sprites: Sprite[];
  private readonly stick: Phaser.GameObjects.Image;
  private readonly arrows: Phaser.GameObjects.Graphics;
  private readonly fx: Phaser.GameObjects.Graphics;
  private ending: Phaser.Tweens.Tween | undefined;
  private moved = false;
  private destroyed = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly area: Phaser.Geom.Rectangle,
    game: Skewer,
  ) {
    // El orden en que se crean es el orden en que se pintan.
    this.counter = scene.add.graphics();
    this.trophies = Array.from({ length: NEEDED }, (_, i) =>
      scene.add.image(area.x + 30 + i * 40, area.y + 24, ART.pink),
    );
    let donut = 0;
    const halves = game.items.map((item) => {
      const key = item.kind === 'donut' ? DONUTS[donut++ % DONUTS.length]! : ART.duck;
      const wings = item.kind === 'donut' ? scene.add.graphics() : undefined;
      const back = scene.add.container();
      if (item.kind === 'donut') back.add(half(scene, key, -1));
      return { back, wings, key };
    });
    this.stick = scene.add.image(0, 0, ART.hand).setOrigin(1, HAND.stickY);
    this.sprites = game.items.map((item, i) => {
      const { back, wings, key } = halves[i]!;
      const front = scene.add.container();
      if (item.kind === 'donut') front.add(half(scene, key, 1));
      else front.add(scene.add.image(0, DUCK.y, key).setDisplaySize(DUCK.width, DUCK.height));
      return { back, wings, front };
    });
    this.arrows = scene.add.graphics();
    this.fx = scene.add.graphics();
  }

  /** Ya ha movido el puntero: sobran las flechas de "súbeme y bájame". */
  touch(): void {
    this.moved = true;
  }

  /** `afterMs` es lo que ha pasado desde que acabó la partida: la lógica ya no avanza, el remate sí. */
  draw(game: Skewer, afterMs = 0): void {
    const t = game.elapsedMs + afterMs;
    let slot = 0;
    game.items.forEach((item, i) => {
      this.place(game, item, this.sprites[i]!, t, item.state === 'skewered' ? slot++ : 0);
    });
    this.drawStick(game, t);
    this.drawEffects(game, t);
    this.drawCounter(game, t);
  }

  /** Remate: lo que volaba sigue, el pato se desinfla y el rebote acaba de caer. */
  finish(game: Skewer): void {
    this.draw(game);
    this.ending = this.scene.tweens.addCounter({
      from: 0,
      to: FINISH_MS,
      duration: FINISH_MS,
      onUpdate: (tween) => this.draw(game, tween.getValue() ?? 0),
    });
  }

  /** Se puede llamar más de una vez. */
  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.ending?.remove();
    for (const { back, front, wings } of this.sprites) {
      back.destroy();
      front.destroy();
      wings?.destroy();
    }
    for (const trophy of this.trophies) trophy.destroy();
    this.counter.destroy();
    this.arrows.destroy();
    this.stick.destroy();
    this.fx.destroy();
  }

  private place(
    game: Skewer,
    item: Item,
    { back, front, wings }: Sprite,
    t: number,
    slot: number,
  ): void {
    const parts = wings ? [wings, back, front] : [back, front];
    const shown = item.state !== 'waiting';
    for (const part of parts) part.setVisible(shown);
    if (!shown) return;

    const s = game.scale;
    // Con las alas, la rosquilla es más ancha que su aro.
    const half = (item.kind === 'donut' ? WING_SPAN : DUCK.width / 2) * s + 8;
    const since = Math.max(0, t - item.landAt);
    let [x, y, angle, sx, sy, alpha] = [game.itemX(item, t), game.itemY(item, t), 0, 1, 1, 1];
    /** Cuánto baten las alas: de 0 (mustias) a 1. */
    let flap = 0;

    if (item.state === 'flying') {
      flap = Math.sin(t / 55 + item.landAt);
      angle = Math.sin(t / 170 + item.landAt) * 0.07;
      // Entra creciendo por la derecha.
      const grown = Phaser.Math.Clamp((t - item.landAt + item.flightMs) / 160, 0.3, 1);
      [sx, sy] = [grown, grown];
      x = Phaser.Math.Clamp(x, half, game.width - half);
    } else if (item.state === 'skewered') {
      const slid = Phaser.Math.Easing.Cubic.Out(Math.min(1, since / SLIDE_MS));
      x = Phaser.Math.Linear(STICK.tipX, SLOTS[slot]!, slid);
      y = game.stickY;
      // El "boing" al entrar.
      const boing = Math.sin(since / 32) * Math.exp(-since / 130) * 0.3;
      [sx, sy] = [1 - boing, 1 + boing * 0.7];
      angle = Math.sin(since / 45) * Math.exp(-since / 180) * 0.25;
    } else if (item.state === 'bounced') {
      const away = item.hitY > item.baseY ? -1 : 1;
      x = STICK.tipX + since * 0.5;
      y = item.baseY + away * (since * 0.4) + since * since * 0.0003;
      angle = since / 70;
      alpha = Phaser.Math.Clamp(1.8 - since / 350, 0, 1);
      x = Phaser.Math.Clamp(x, SPIN * s, game.width - SPIN * s);
      y = Phaser.Math.Clamp(y, SPIN * s, game.height - SPIN * s);
    } else if (item.state === 'popped') {
      // Sale como un globo que se suelta: cada vez más arrugado y dando bandazos.
      const flown = Math.min(1, since / 750);
      (front.list[0] as Phaser.GameObjects.Image).setTexture(ART.popped);
      x = STICK.tipX + Math.sin(since / 75) * 190 * flown + since * 0.25;
      y = item.baseY + Math.sin(since / 47) * 120 * flown;
      angle = since / 55;
      sx = 1 - flown * 0.5;
      sy = 1 - flown * 0.68 + Math.sin(since / 30) * 0.12;
      x = Phaser.Math.Clamp(x, SPIN * s, game.width - SPIN * s);
      y = Phaser.Math.Clamp(y, SPIN * s, game.height - SPIN * s);
    } else {
      // Pasa de largo y se desvanece al llegar a la mano.
      flap = Math.sin(t / 55 + item.landAt);
      alpha = Phaser.Math.Clamp((x - half) / (STICK.tipX - half), 0, 1) * 0.75;
      x = Math.max(x, half);
      y = game.itemY(item, item.landAt);
    }

    for (const part of parts) {
      part
        .setPosition(this.area.x + x, this.area.y + y)
        .setRotation(angle)
        .setScale(sx * s, sy * s)
        .setAlpha(alpha);
    }
    if (wings) drawWings(wings.clear(), flap);
  }

  private drawStick(game: Skewer, t: number): void {
    const s = game.scale;
    const g = this.arrows.clear();
    const x = this.area.x;
    let y = this.area.y + game.stickY;
    // Tiembla al rozar una rosquilla y da bandazos con el pinchazo.
    for (const item of game.items) {
      const since = t - item.landAt;
      if (item.state !== 'bounced' && item.state !== 'popped') continue;
      const force = item.state === 'popped' ? 14 : 8;
      y += Math.sin(since / 22) * force * Math.exp(-Math.max(0, since) / 160);
    }
    const end = STICK.tipX + POINT;
    // Lo que se sale de la zona por la izquierda, que es casi toda la manga, se recorta.
    this.stick.setPosition(x + end, y).setDisplaySize(HAND.width, HAND.height * Math.max(s, 0.85));
    const hidden = ((HAND.width - end + 2) / HAND.width) * this.stick.width;
    this.stick.setCrop(hidden, 0, this.stick.width - hidden, this.stick.height);
    if (this.moved) return;
    const nudge = Math.abs(Math.sin(t / 160)) * 8;
    for (const side of [-1, 1]) {
      const from = y + side * (36 * s + nudge);
      const arrow = [
        [-11, 0],
        [-11, 20],
        [-24, 20],
        [0, 46],
        [24, 20],
        [11, 20],
        [11, 0],
      ].map(([px, py]) => new Phaser.Math.Vector2(x + 58 + px!, from + side * py! * s));
      g.fillStyle(PALETTE.star).fillPoints(arrow, true);
      g.lineStyle(INK, COLORS.ink).strokePoints(arrow, true, true);
    }
  }

  /** Los estallidos: al ensartar, al rozar y al pinchar el pato. */
  private drawEffects(game: Skewer, t: number): void {
    const g = this.fx.clear();
    const s = game.scale;
    for (const item of game.items) {
      const since = t - item.landAt;
      if (since < 0) continue;
      const x = this.area.x + STICK.tipX;
      const at = Phaser.Math.Clamp(item.hitY, 90 * s, game.height - 90 * s);
      const y = this.area.y + at;
      if (item.state === 'skewered' && since < 380) {
        const out = since / 380;
        const fade = 1 - out;
        for (let i = 0; i < 12; i++) {
          const angle = (i / 12) * Math.PI * 2 + 0.2;
          const from = (48 + out * 44) * s;
          const to = from + 26 * fade * s;
          const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
          g.lineStyle(9, COLORS.ink, fade).lineBetween(
            x + cos * from,
            y + sin * from,
            x + cos * to,
            y + sin * to,
          );
          g.lineStyle(5, i % 2 ? PALETTE.star : SPARK, fade).lineBetween(
            x + cos * from,
            y + sin * from,
            x + cos * to,
            y + sin * to,
          );
        }
      } else if (item.state === 'bounced' && since < 300) {
        const size = (30 + since * 0.12) * s;
        burst(g, x + 24, y, size, size * 0.5, PALETTE.star, 1 - since / 300);
        burst(g, x + 24, y, size * 0.55, size * 0.3, PALETTE.red, 1 - since / 300);
      } else if (item.state === 'popped') {
        const py = this.area.y + Phaser.Math.Clamp(item.baseY, 96 * s, game.height - 96 * s);
        if (since < 260) {
          const size = Math.min(70, 34 + since * 0.35) * s;
          burst(g, x - 10, py, size, size * 0.6, PALETTE.cream, 1 - (since / 260) ** 2);
        }
        // Las pedorretas de aire que va soltando.
        for (let i = 0; i < 9; i++) {
          const age = since - i * 75;
          if (age < 0 || age > 320) continue;
          const born = i * 75;
          const flown = Math.min(1, born / 750);
          const px = STICK.tipX + Math.sin(born / 75) * 190 * flown + born * 0.25;
          const oy = item.baseY + Math.sin(born / 47) * 120 * flown;
          const r = (9 + age * 0.05) * s;
          const cx = this.area.x + Phaser.Math.Clamp(px, SPIN * s, game.width - SPIN * s);
          const cy = this.area.y + Phaser.Math.Clamp(oy, SPIN * s, game.height - SPIN * s);
          g.fillStyle(PALETTE.cream, 1 - age / 320).fillCircle(cx, cy, r);
          g.lineStyle(3, COLORS.ink, 1 - age / 320).strokeCircle(cx, cy, r);
        }
      }
    }
  }

  /** Tres huecos arriba: se van llenando con las que entran. */
  private drawCounter(game: Skewer, t: number): void {
    const g = this.counter.clear();
    const last = game.items.filter((i) => i.state === 'skewered').at(-1);
    for (let i = 0; i < NEEDED; i++) {
      const full = i < game.skewered;
      const hop = i === game.skewered - 1 && last ? Math.max(0, 1 - (t - last.landAt) / 250) : 0;
      const [x, y] = [this.area.x + 30 + i * 40, this.area.y + 24];
      const r = 14 + hop * 6;
      this.trophies[i]!.setVisible(full).setDisplaySize(r * 2 + 6, r * 2 + 6);
      if (full) continue;
      g.fillStyle(PALETTE.cream, 0.55).fillCircle(x, y, r);
      g.fillStyle(COLORS.ink).fillCircle(x, y, r * 0.3);
      g.lineStyle(INK, COLORS.ink).strokeCircle(x, y, r);
    }
  }
}

/** Media rosquilla: -1, la izquierda, que va detrás del palo; 1, la derecha, que va delante. */
function half(scene: Phaser.Scene, key: string, side: -1 | 1): Phaser.GameObjects.Image {
  const texture = scene.textures.get(key);
  const { width, height } = texture.getSourceImage();
  const frame = side < 0 ? 'detras' : 'delante';
  const middle = Math.round(width / 2);
  if (!texture.has(frame)) texture.add(frame, 0, side < 0 ? 0 : middle, 0, middle, height);
  // Se estrecha: de frente no se vería entrar el palo.
  return scene.add
    .image(0, 0, key, frame)
    .setOrigin(side < 0 ? 1 : 0, 0.5)
    .setDisplaySize(DONUT.rx, DONUT.ry * 2);
}

/** Las alitas con las que vuelan, a los lados para no salirse por arriba. `flap` va de -1 a 1. */
function drawWings(g: Phaser.GameObjects.Graphics, flap: number): void {
  const top = -DONUT.ry;
  const lift = flap * 9;
  for (const side of [-1, 1]) {
    // Ala de viñeta: borde de arriba liso y tres plumas redondeadas por debajo.
    const points = [
      [14, 10],
      [30, -8 - lift * 0.6],
      [48, -15 - lift],
      [66, -10 - lift],
      [57, -1 - lift * 0.8],
      [61, 7 - lift * 0.6],
      [49, 10 - lift * 0.4],
      [50, 20 - lift * 0.2],
      [36, 19],
      [28, 28],
    ].map(([x, y]) => new Phaser.Math.Vector2(side * x!, top + y!));
    g.fillStyle(PALETTE.white).fillPoints(points, true);
    g.lineStyle(INK, COLORS.ink).strokePoints(points, true, true);
    g.lineStyle(2, COLORS.ink).lineBetween(side * 34, top + 6, side * 50, top - 2 - lift * 0.7);
  }
}

/** Estrella de viñeta. */
function burst(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  outer: number,
  inner: number,
  color: number,
  alpha: number,
): void {
  const points = Array.from({ length: 18 }, (_, i) => {
    const angle = (i / 18) * Math.PI * 2;
    const r = i % 2 ? inner : outer;
    return new Phaser.Math.Vector2(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
  });
  g.fillStyle(color, alpha).fillPoints(points, true);
  g.lineStyle(INK, COLORS.ink, alpha).strokePoints(points, true, true);
}
