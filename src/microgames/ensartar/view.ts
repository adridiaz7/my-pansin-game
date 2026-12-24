import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { NEEDED, SIZES, STICK, type Item, type Skewer } from './logic';

/**
 * Dibujo de "¡Ensarta!", todo por código. Lee la lógica y la pinta: aquí no se decide nada.
 *
 * Cada rosquilla se ve en tres cuartos y son dos dibujos: la mitad izquierda va detrás del palo y la derecha
 * delante. Así el palo entra de verdad por el agujero.
 */

const PALETTE = {
  dough: 0xc4924f,
  cream: 0xf7dcc0,
  wood: 0xddb66c,
  woodShade: 0xa5743a,
  skin: 0xf0b98c,
  duck: 0xf2c53d,
  beak: 0xe0762f,
  red: 0xb04a34,
  star: 0xe0c060,
  white: 0xffffff,
};
const GLAZES = [0xd9738a, 0x6b3a24, 0xf7dcc0, 0x8fae5a];
const INK = 4;
/** La punta asoma un poco más allá de donde se decide, para que se vea metida en el agujero. */
const POINT = 18;
/** Dónde acaban las ensartadas, de la primera a la tercera. */
const SLOTS = [100, 146, 192];
const SLIDE_MS = 200;
/** El hueco que se deja a cada borde a lo que gira. */
const SPIN = 74;
const WING_SPAN = 66;
/** Lo que dura el remate cuando ya no hay `update`. */
const FINISH_MS = 850;

interface Ring {
  rx: number;
  ry: number;
  holeRx: number;
  holeRy: number;
}

const DONUT: Ring = { rx: SIZES.halfWidth, ry: SIZES.outer, holeRx: 19, holeRy: 36 };
const DUCK: Ring = { rx: SIZES.halfWidth + 6, ry: 48, holeRx: 17, holeRy: 24 };

interface Sprite {
  back: Phaser.GameObjects.Graphics;
  front: Phaser.GameObjects.Graphics;
  wings: Phaser.GameObjects.Graphics | undefined;
}

export class SkewerView {
  private readonly counter: Phaser.GameObjects.Graphics;
  private readonly sprites: Sprite[];
  private readonly stick: Phaser.GameObjects.Graphics;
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
    let donut = 0;
    const halves = game.items.map((item) => {
      const glaze = GLAZES[donut % GLAZES.length]!;
      if (item.kind === 'donut') donut++;
      const wings = item.kind === 'donut' ? scene.add.graphics() : undefined;
      const back = scene.add.graphics();
      if (item.kind === 'donut') drawDonut(back, -1, glaze);
      else drawFloat(back, -1);
      return { back, wings, glaze };
    });
    this.stick = scene.add.graphics();
    this.sprites = game.items.map((item, i) => {
      const { back, wings, glaze } = halves[i]!;
      const front = scene.add.graphics();
      if (item.kind === 'donut') drawDonut(front, 1, glaze);
      else drawFloat(front, 1);
      return { back, wings, front };
    });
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
    this.counter.destroy();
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
    const half = (item.kind === 'donut' ? WING_SPAN : DUCK.rx) * s + 8;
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
    const g = this.stick.clear();
    const x = this.area.x;
    let y = this.area.y + game.stickY;
    // Tiembla al rozar una rosquilla y da bandazos con el pinchazo.
    for (const item of game.items) {
      const since = t - item.landAt;
      if (item.state !== 'bounced' && item.state !== 'popped') continue;
      const force = item.state === 'popped' ? 14 : 8;
      y += Math.sin(since / 22) * force * Math.exp(-Math.max(0, since) / 160);
    }
    const base = x + 56;
    const end = x + STICK.tipX + POINT;
    const thick = 12 * s;
    const point = [
      new Phaser.Math.Vector2(base, y - thick / 2),
      new Phaser.Math.Vector2(end - 30, y - thick / 2),
      new Phaser.Math.Vector2(end, y),
      new Phaser.Math.Vector2(end - 30, y + thick / 2),
      new Phaser.Math.Vector2(base, y + thick / 2),
    ];
    g.fillStyle(PALETTE.wood).fillPoints(point, true);
    g.fillStyle(PALETTE.woodShade).fillRect(base, y + 1, end - 30 - base, thick / 2 - 1);
    g.lineStyle(INK, COLORS.ink).strokePoints(point, true, true);
    drawHand(g, x, y, s);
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
          g.lineStyle(5, i % 2 ? PALETTE.star : GLAZES[0]!, fade).lineBetween(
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
      g.fillStyle(full ? PALETTE.dough : PALETTE.cream, full ? 1 : 0.55).fillCircle(x, y, r);
      if (full) g.fillStyle(GLAZES[0]!).fillCircle(x, y, r * 0.72);
      g.fillStyle(COLORS.ink).fillCircle(x, y, r * 0.3);
      g.lineStyle(INK, COLORS.ink).strokeCircle(x, y, r);
    }
  }
}

/** Puntos de un arco de elipse, en grados. */
function arc(rx: number, ry: number, from: number, to: number): Phaser.Math.Vector2[] {
  return Array.from({ length: 19 }, (_, i) => {
    const angle = Phaser.Math.DegToRad(from + ((to - from) * i) / 18);
    return new Phaser.Math.Vector2(Math.cos(angle) * rx, Math.sin(angle) * ry);
  });
}

/** Grados de cada mitad: -1, la izquierda; 1, la derecha. Se pisan un poco para que no se vea la junta. */
const HALF = { [-1]: [89, 271], [1]: [-91, 91] } as const;

function band(
  g: Phaser.GameObjects.Graphics,
  side: -1 | 1,
  outer: readonly [number, number],
  inner: readonly [number, number],
  color: number,
): void {
  const [from, to] = HALF[side];
  g.fillStyle(color).fillPoints([...arc(...outer, from, to), ...arc(...inner, to, from)], true);
}

function outline(g: Phaser.GameObjects.Graphics, side: -1 | 1, ring: Ring): void {
  // Un pelo de más en cada punta: sin él queda una muesca en la junta.
  const [from, to] = side === 1 ? [-91.5, 91.5] : [88.5, 271.5];
  g.lineStyle(INK, COLORS.ink);
  g.strokePoints(arc(ring.rx, ring.ry, from, to), false);
  g.strokePoints(arc(ring.holeRx, ring.holeRy, from, to), false);
}

function drawDonut(g: Phaser.GameObjects.Graphics, side: -1 | 1, glaze: number): void {
  const { rx, ry, holeRx, holeRy } = DONUT;
  band(g, side, [rx, ry], [holeRx, holeRy], PALETTE.dough);
  band(g, side, [rx - 5, ry - 7], [holeRx + 4, holeRy + 6], glaze);
  // Fideos de colores, repartidos por el glaseado.
  const colors = [PALETTE.star, PALETTE.white, PALETTE.red, 0x7c9cb0];
  for (let i = 0; i < 5; i++) {
    const angle = Phaser.Math.DegToRad((side === 1 ? -72 : 108) + i * 36);
    const [x, y] = [Math.cos(angle) * (rx + holeRx) * 0.5, Math.sin(angle) * (ry + holeRy) * 0.5];
    const turn = i * 2.1;
    g.lineStyle(4, colors[(i + (side === 1 ? 0 : 2)) % colors.length]!);
    g.lineBetween(x, y, x + Math.cos(turn) * 8, y + Math.sin(turn) * 8);
  }
  if (side === -1) {
    g.lineStyle(5, PALETTE.white, 0.45).strokePoints(arc(rx - 11, ry - 14, 190, 245), false);
  }
  outline(g, side, DONUT);
}

/** El flotador: aro de goma con rayas; la mitad de delante lleva la cabeza de pato. */
function drawFloat(g: Phaser.GameObjects.Graphics, side: -1 | 1): void {
  const { rx, ry, holeRx, holeRy } = DUCK;
  if (side === -1) {
    // La cola.
    const tail = [
      new Phaser.Math.Vector2(8, ry - 16),
      new Phaser.Math.Vector2(rx + 18, ry - 30),
      new Phaser.Math.Vector2(rx - 6, ry + 1),
    ];
    g.fillStyle(PALETTE.duck).fillPoints(tail, true);
    g.lineStyle(INK, COLORS.ink).strokePoints(tail, true, true);
  }
  band(g, side, [rx, ry], [holeRx, holeRy], PALETTE.duck);
  band(g, side, [rx - 8, ry - 9], [rx - 13, ry - 15], PALETTE.white);
  outline(g, side, DUCK);
  if (side === -1) return;
  const [hx, hy] = [-4, -ry - 12];
  g.fillStyle(PALETTE.duck).fillCircle(hx, hy, 21);
  g.lineStyle(INK, COLORS.ink).strokeCircle(hx, hy, 21);
  // El pico, mirando hacia donde vuela.
  const beak = [
    new Phaser.Math.Vector2(hx - 16, hy - 6),
    new Phaser.Math.Vector2(hx - 44, hy + 3),
    new Phaser.Math.Vector2(hx - 40, hy + 12),
    new Phaser.Math.Vector2(hx - 14, hy + 12),
  ];
  g.fillStyle(PALETTE.beak).fillPoints(beak, true);
  g.strokePoints(beak, true, true);
  g.lineBetween(hx - 40, hy + 5, hx - 16, hy + 4);
  g.fillStyle(PALETTE.white).fillCircle(hx - 4, hy - 6, 7);
  g.lineStyle(2, COLORS.ink).strokeCircle(hx - 4, hy - 6, 7);
  g.fillStyle(COLORS.ink).fillCircle(hx - 6, hy - 6, 3.5);
  // El tapón de inflar.
  g.fillStyle(PALETTE.red).fillRoundedRect(rx - 8, -8, 14, 14, 4);
  g.lineStyle(3, COLORS.ink).strokeRoundedRect(rx - 8, -8, 14, 14, 4);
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

/** El puño de Pansín, con la manga, saliendo por el borde izquierdo. */
function drawHand(g: Phaser.GameObjects.Graphics, x: number, y: number, s: number): void {
  const sleeve = [x + 2, y - 21 * s, 36, 42 * s, 8] as const;
  g.fillStyle(PALETTE.cream).fillRoundedRect(...sleeve);
  g.lineStyle(INK, COLORS.ink).strokeRoundedRect(...sleeve);
  const fist = [x + 32, y - 24 * s, 46, 48 * s, 16] as const;
  g.fillStyle(PALETTE.skin).fillRoundedRect(...fist);
  g.strokeRoundedRect(...fist);
  for (let i = -1; i <= 1; i++) {
    g.lineStyle(3, COLORS.ink).lineBetween(x + 56, y + i * 12 * s, x + 76, y + i * 12 * s);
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
