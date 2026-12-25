import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { WARN_MS, type Shield, type Splash } from './logic';

/** Dibujo de "¡Protege!". Lee el estado de la lógica y lo pinta: aquí no se decide nada. */

type Graphics = Phaser.GameObjects.Graphics;
type Point = { x: number; y: number };

/** Papel pintado azul: el marrón de los salpicones se ve de lejos. */
const WALL = { face: 0x7c9cb0, stripe: 0x6d8da2, counter: 0x9c5a2c, edge: 0xddb66c };
const PIPE = { body: 0x8a7a6a, shine: 0xa09a92 };
const DOOR = { face: 0x7a4a30, panel: 0x5f3822, frame: 0xddb66c, knob: 0xe0c060 };
const GUNK = { body: 0x6b4218, rim: 0xc9bc3a, shine: 0x9c7a34 };
const BROLLY = { red: 0xc8402c, cream: 0xf7dcc0, wood: 0x6e4a30 };
const SKIN = 0xecb891;
const CAKE = { plate: 0xfffaf0, sponge: 0xd29a52, cream: 0xf7b6b0, cherry: 0xb04a34 };
const WHITE = 0xfffaf0;
const INK = 5;

/** Lo que sobresale la tela por fuera del radio de la lógica: ahí revientan los salpicones. */
const SURFACE = 30;
const SPLAT_MS = 320;
const PASS_MS = 110;

export class ShieldView {
  private readonly back: Graphics;
  private readonly nozzles: Graphics;
  private readonly cake: Graphics;
  private readonly brolly: Graphics;
  private readonly drops: Graphics;
  private readonly hint: Graphics;
  private readonly extras: Graphics[] = [];
  private readonly centre: Point;
  private aimed = false;
  private finished = false;
  private destroyed = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly area: Phaser.Geom.Rectangle,
    game: Shield,
  ) {
    this.centre = { x: area.x + game.cake.x, y: area.y + game.cake.y };
    const graphics = ({ x, y }: Point = area) => scene.add.graphics().setPosition(x, y);
    // El orden en que se crean es el orden en que se pintan.
    this.back = graphics();
    this.nozzles = graphics();
    this.cake = graphics(this.centre);
    this.brolly = graphics(this.centre);
    this.drops = graphics();
    this.hint = graphics();
    this.paintBack(game);
  }

  /** El jugador ya ha movido el puntero: sobran las flechas que enseñan el gesto. */
  touched(): void {
    this.aimed = true;
  }

  draw(game: Shield): void {
    if (this.finished) return;
    this.paintNozzles(game);
    this.paintCake(game);
    this.paintBrolly(game);
    this.paintDrops(game);
    this.paintHint(game);
  }

  /** Remate. Ya no habrá `update`: lo que se mueva a partir de aquí son tweens. */
  finish(game: Shield): void {
    this.draw(game);
    this.finished = true;
    this.hint.clear();
    this.drops.clear();
    this.nozzles.clear();
    this.paintNozzles(game);
    if (game.result!.success) this.fling(game);
    else this.ruin(game);
  }

  /** Se puede llamar más de una vez. */
  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    const drawn = [this.back, this.nozzles, this.cake, this.brolly, this.drops, this.hint];
    for (const object of [...drawn, ...this.extras]) {
      this.scene.tweens.killTweensOf(object);
      object.destroy();
    }
  }

  /** La boca de cada boquilla, en coordenadas de la zona. */
  private nozzle(game: Shield, angle: number): Point {
    const { width, height } = game;
    if (angle === 15) return { x: width - 62, y: height * 0.44 };
    if (angle === 165) return { x: 62, y: height * 0.44 };
    const at = angle === 90 ? 0.5 : angle === 55 ? 0.76 : 0.24;
    return { x: width * at, y: 44 };
  }

  private door(game: Shield): { x: number; y: number; w: number; h: number } {
    return { x: game.width - 98, y: game.height - 140, w: 80, h: 132 };
  }

  private paintBack(game: Shield): void {
    const g = this.back.clear();
    const { width, height, spouts } = game;
    g.fillStyle(WALL.face).fillRoundedRect(3, 3, width - 6, height - 6, 16);
    g.fillStyle(WALL.stripe);
    for (let x = 60; x < width - 60; x += 88) g.fillRect(x, 6, 34, height - 40);
    g.fillStyle(WALL.counter).fillRect(5, height - 34, width - 10, 29);
    g.fillStyle(WALL.edge).fillRect(5, height - 34, width - 10, 7);
    g.lineStyle(3, COLORS.ink).lineBetween(5, height - 34, width - 5, height - 34);
    g.lineStyle(INK, COLORS.ink).strokeRoundedRect(3, 3, width - 6, height - 6, 16);

    // Una sola tubería: sale de la puerta del baño y rodea la zona.
    const door = this.door(game);
    const side = height * 0.44;
    const path = [
      { x: width - 26, y: door.y },
      { x: width - 26, y: 22 },
      { x: 26, y: 22 },
      { x: 26, y: side },
    ];
    pipe(g, path, 12);
    for (const angle of spouts) {
      const mouth = this.nozzle(game, angle);
      const from =
        angle === 15
          ? { x: width - 26, y: side }
          : angle === 165
            ? { x: 26, y: side }
            : { x: mouth.x, y: 22 };
      pipe(g, [from, mouth], 14);
    }
    for (const corner of [...path.slice(1), { x: width - 26, y: side }]) {
      g.fillStyle(PIPE.body).fillCircle(corner.x, corner.y, 10);
      g.lineStyle(3, COLORS.ink).strokeCircle(corner.x, corner.y, 10);
    }
    this.paintDoor(g, door);
  }

  private paintDoor(g: Graphics, { x, y, w, h }: { x: number; y: number; w: number; h: number }) {
    g.fillStyle(DOOR.frame).fillRoundedRect(x - 8, y - 8, w + 16, h + 8, 8);
    g.lineStyle(INK, COLORS.ink).strokeRoundedRect(x - 8, y - 8, w + 16, h + 8, 8);
    g.fillStyle(DOOR.face).fillRect(x, y, w, h);
    g.fillStyle(DOOR.panel).fillRect(x + 12, y + 62, w - 24, h - 74);
    g.lineStyle(4, COLORS.ink).strokeRect(x, y, w, h);
    // El váter, en un cartelito.
    const cx = x + w / 2;
    g.fillStyle(WHITE).fillRoundedRect(cx - 20, y + 12, 40, 40, 8);
    g.lineStyle(3, COLORS.ink).strokeRoundedRect(cx - 20, y + 12, 40, 40, 8);
    g.fillStyle(COLORS.ink).fillRect(cx - 12, y + 18, 8, 18);
    g.fillEllipse(cx + 3, y + 35, 24, 12).fillRect(cx - 4, y + 38, 10, 10);
    g.fillStyle(DOOR.knob).fillCircle(x + 14, y + h * 0.6, 7);
    g.lineStyle(3, COLORS.ink).strokeCircle(x + 14, y + h * 0.6, 7);
  }

  /** Antes de escupir, la boquilla se hincha, tiembla y gotea. */
  private paintNozzles(game: Shield): void {
    const g = this.nozzles.clear();
    const now = game.elapsedMs;
    for (const angle of game.spouts) {
      const mouth = this.nozzle(game, angle);
      const soon = game.splashes.find(
        (s) => s.angle === angle && s.state === 'waiting' && now >= s.launchAt - WARN_MS,
      );
      const swell =
        soon && !game.result ? Phaser.Math.Clamp((now - soon.launchAt) / WARN_MS + 1, 0, 1) : 0;
      const x = mouth.x + (swell ? Math.sin(now / 12) * 4 * swell : 0);
      const r = 14 + swell * 9;
      if (swell) {
        g.lineStyle(5, COLORS.timer).strokeCircle(x, mouth.y, r + 8 + Math.sin(now / 50) * 2);
      }
      g.fillStyle(swell ? GUNK.rim : PIPE.shine).fillCircle(x, mouth.y, r);
      g.lineStyle(4, COLORS.ink).strokeCircle(x, mouth.y, r);
      g.fillStyle(swell ? GUNK.body : COLORS.ink).fillCircle(x, mouth.y, r * 0.55);
      if (swell) drop(g, x, mouth.y + r + 4 + swell * 6, 4 + swell * 3);
    }
  }

  /** La tarta, con el origen en el centro del giro. Mira asustada al que viene. */
  private paintCake(game: Shield, relieved = false): void {
    const g = this.cake.clear();
    const stains = game.stains;
    const hurt = game.splashes.find(
      (s) => s.state === 'missed' && game.elapsedMs - s.arriveAt < 380,
    );
    const shake = hurt && !game.result ? Math.sin(game.elapsedMs / 14) * 6 : 0;
    this.cake.setPosition(this.centre.x + shake, this.centre.y);

    g.fillStyle(CAKE.plate).fillRoundedRect(-66, 30, 132, 14, 7);
    g.lineStyle(4, COLORS.ink).strokeRoundedRect(-66, 30, 132, 14, 7);
    tier(g, -54, -2, 108, 33);
    tier(g, -36, -30, 72, 29);
    g.fillStyle(CAKE.cherry).fillCircle(0, -40, 10);
    g.lineStyle(3, COLORS.ink).strokeCircle(0, -40, 10);

    const coming = game.splashes.find((s) => s.state === 'flying');
    const look = coming ? Math.cos(Phaser.Math.DegToRad(coming.angle)) : 0;
    const up = coming ? -Math.sin(Phaser.Math.DegToRad(coming.angle)) : 0;
    if (relieved) {
      // Ojos cerrados de gusto y sonrisa de oreja a oreja.
      g.lineStyle(4, COLORS.ink);
      for (const x of [-15, 15]) {
        g.beginPath();
        g.arc(x, 13, 8, Math.PI, Math.PI * 2);
        g.strokePath();
      }
      g.fillStyle(COLORS.ink).slice(0, 21, 12, 0, Math.PI, false).fillPath();
    }
    for (const x of relieved ? [] : [-15, 15]) {
      g.fillStyle(WHITE).fillCircle(x, 10, 10);
      g.lineStyle(3, COLORS.ink).strokeCircle(x, 10, 10);
      g.fillStyle(COLORS.ink).fillCircle(x + look * 4, 10 + up * 4, 4);
    }
    if (!relieved) {
      g.fillStyle(COLORS.ink).fillEllipse(0, 25, stains ? 20 : 11, stains ? 10 : 11);
    }

    if (stains >= 1) {
      // Un manchurrón gordo en un lado, chorreando.
      gunk(g, -30, -18, 21);
      g.fillStyle(GUNK.body)
        .fillRoundedRect(-42, -16, 9, 40, 4)
        .fillRoundedRect(-26, -12, 8, 26, 4);
      g.fillStyle(0x7c9cb0).fillCircle(38, -6, 6).fillTriangle(33, -9, 43, -9, 38, -20);
    }
    if (stains >= 2) {
      gunk(g, 20, -24, 30);
      gunk(g, 36, 16, 22);
      gunk(g, -40, 24, 18);
      gunk(g, 0, -44, 19);
    }
  }

  /** Se dibuja apuntando arriba, con el origen en la tarta, y luego se gira entero. */
  private paintBrolly(game: Shield, shaken = false): void {
    const g = this.brolly.clear();
    const now = game.elapsedMs;
    const hit = game.splashes.find((s) => s.state === 'blocked' && now - s.arriveAt < 220);
    const kick = hit ? Math.sin(((now - hit.arriveAt) / 220) * Math.PI) : 0;
    const wobble = game.gusting && !game.result ? Math.sin(now / 25) * (game.inverted ? 3 : 7) : 0;
    this.brolly
      .setRotation(Phaser.Math.DegToRad(90 - game.angle + wobble))
      .setScale(1 + kick * 0.09, 1 - kick * 0.1);

    const r = game.radius;
    const half = game.half;
    // Mango, puño y la mano de Pansin.
    g.lineStyle(13, COLORS.ink).lineBetween(0, -62, 0, -r - 8);
    g.lineStyle(6, BROLLY.wood).lineBetween(0, -62, 0, -r - 8);
    g.fillStyle(SKIN).fillCircle(0, -68, 12);
    g.lineStyle(4, COLORS.ink).strokeCircle(0, -68, 12);
    g.lineStyle(3, COLORS.ink).lineBetween(-10, -71, 2, -71).lineBetween(-10, -65, 2, -65);

    if (game.inverted) paintInside(g, r, half);
    else paintCanopy(g, r, half);

    // Lo que ha parado se queda pegado.
    const stuck = game.splashes.filter(({ state }) => state === 'blocked').length;
    for (let i = 0; i < (shaken ? 0 : stuck); i++) {
      const at = [-0.66, 0.5, -0.22, 0.78, 0.14, -0.86][i % 6]! * half;
      const p = polar(r + (game.inverted ? 30 : 16 - (i % 2) * 6), at);
      gunk(g, p.x, p.y, 7 + (i % 2) * 2);
    }
  }

  /** Por dónde va un salpicón: un arco que sale de su boquilla y entra recto hacia la tarta. */
  private along(game: Shield, splash: Splash, t: number): Point {
    const rad = Phaser.Math.DegToRad(splash.angle);
    const at = (distance: number) => ({
      x: game.cake.x + Math.cos(rad) * distance,
      y: game.cake.y - Math.sin(rad) * distance,
    });
    const from = this.nozzle(game, splash.angle);
    const to = at(game.radius + SURFACE);
    const bend = at((game.radius + SURFACE) * 2);
    bend.x = Phaser.Math.Clamp(bend.x, 40, game.width - 40);
    bend.y = Math.max(bend.y, 40);
    const u = 1 - t;
    return {
      x: u * u * from.x + 2 * u * t * bend.x + t * t * to.x,
      y: u * u * from.y + 2 * u * t * bend.y + t * t * to.y,
    };
  }

  private paintDrops(game: Shield): void {
    const g = this.drops.clear();
    const now = game.elapsedMs;
    for (const splash of game.splashes) {
      if (splash.state === 'flying') {
        const t = (now - splash.launchAt) / (splash.arriveAt - splash.launchAt);
        for (let i = 3; i >= 1; i--) {
          const p = this.along(game, splash, Math.max(0, t - i * 0.07));
          gunk(g, p.x, p.y, 12 - i * 2.4);
        }
        const p = this.along(game, splash, t);
        gunk(g, p.x, p.y, 18);
        for (const dx of [-6, 6]) {
          g.fillStyle(WHITE).fillCircle(p.x + dx, p.y - 3, 5);
          g.fillStyle(COLORS.ink).fillCircle(p.x + dx, p.y - 3, 2);
        }
        continue;
      }
      const since = now - splash.arriveAt;
      if (splash.state === 'waiting' || since >= SPLAT_MS) continue;
      const from = this.along(game, splash, 1);
      if (splash.state === 'blocked') {
        burst(g, from, since / SPLAT_MS, splash.angle);
      } else if (since < PASS_MS) {
        const t = since / PASS_MS;
        gunk(
          g,
          from.x + (game.cake.x - from.x) * t,
          from.y + (game.cake.y - from.y) * t,
          18 + t * 8,
        );
      }
    }
    if (game.gusting && !game.result) wind(g, game);
  }

  /** Cómo se maneja: flechas al principio y, del revés, un dedo que toca. */
  private paintHint(game: Shield): void {
    const g = this.hint.clear();
    const { x, y } = game.cake;
    const r = game.radius;
    if (game.inverted) {
      const rad = Phaser.Math.DegToRad(game.angle);
      const at = { x: x + Math.cos(rad) * (r + 20), y: y - Math.sin(rad) * (r + 20) };
      const beat = (game.elapsedMs % 360) / 360;
      g.lineStyle(11, COLORS.ink).strokeCircle(at.x, at.y, 20 + beat * 30);
      g.lineStyle(6, COLORS.timer).strokeCircle(at.x, at.y, 20 + beat * 30);
      // El dedo, a un lado: encima no dejaría ver que está del revés.
      const press = beat < 0.5 ? 0 : 14;
      finger(g, at.x + 36 - press, Math.min(at.y + 26 - press, game.height - 92));
      return;
    }
    if (this.aimed) return;
    for (const side of [-1, 1]) {
      const sway = Math.sin(game.elapsedMs / 130) * 5;
      // Curvadas alrededor de la tarta: se ve que el paraguas gira, no que baja.
      const path = [0, 1, 2, 3, 4].map((i) => {
        const p = polar(r + 16, side * (game.half + 8 + sway + i * 8));
        return new Phaser.Math.Vector2(x + p.x, y + p.y);
      });
      arrow(g, path);
    }
  }

  /** Ganando: sacude toda la porquería de vuelta al baño. */
  private fling(game: Shield): void {
    // La porquería deja la tela limpia y la tarta respira.
    this.paintBrolly(game, true);
    this.paintCake(game, true);
    // Sacudidas solo hacia arriba: dando la vuelta entera se saldría de la zona por abajo.
    // Positivo gira en el sentido del reloj: desde la izquierda, eso es hacia arriba.
    const inward = Phaser.Math.DegToRad(game.angle > 90 ? 24 : -24);
    this.brolly.setScale(1);
    this.scene.tweens.add({
      targets: this.brolly,
      rotation: this.brolly.rotation + inward,
      scaleX: 0.85,
      duration: 55,
      yoyo: true,
      repeat: 2,
    });
    const door = this.door(game);
    const to = { x: this.area.x + door.x + door.w / 2, y: this.area.y + door.y + 70 };
    const rad = Phaser.Math.DegToRad(game.angle);
    const stuck = game.splashes.filter(({ state }) => state === 'blocked').length;
    for (let i = 0; i < stuck * 2; i++) {
      const g = this.extra({
        x: this.centre.x + Math.cos(rad) * (game.radius + 20) + ((i % 3) - 1) * 16,
        y: this.centre.y - Math.sin(rad) * (game.radius + 20) + ((i % 2) - 0.5) * 16,
      });
      gunk(g, 0, 0, 13 + (i % 3) * 3);
      this.scene.tweens.add({
        targets: g,
        x: to.x + ((i % 3) - 1) * 14,
        y: to.y + ((i % 4) - 1.5) * 16,
        delay: 140 + i * 14,
        duration: 260,
        ease: 'Quad.easeIn',
        onComplete: () => g.setVisible(false),
      });
    }
    // El pelotazo en la puerta, cuando llegan.
    const splat = this.extra(to).setScale(0);
    for (const [x, y, size] of [
      [0, 0, 34],
      [-32, -28, 16],
      [-42, 22, 13],
      [-10, 44, 15],
      [-6, -48, 11],
    ] as const) {
      gunk(splat, x, y, size);
    }
    this.scene.tweens.add({
      targets: splat,
      scale: 1,
      delay: 400,
      duration: 160,
      ease: 'Back.easeOut',
    });
    // La tarta lo celebra de un brinco.
    this.scene.tweens.add({
      targets: this.cake,
      y: this.centre.y - 18,
      delay: 420,
      duration: 130,
      yoyo: true,
    });
  }

  /** Perdiendo: la tarta queda sepultada y el paraguas se desploma. */
  private ruin(game: Shield): void {
    this.cake.setScale(1.3, 0.7);
    this.scene.tweens.add({
      targets: this.cake,
      scaleX: 1,
      scaleY: 1,
      duration: 340,
      ease: 'Back.easeOut',
    });
    this.scene.tweens.add({
      targets: this.brolly,
      rotation: Phaser.Math.DegToRad(game.angle > 90 ? -62 : 62),
      duration: 260,
      ease: 'Bounce.easeOut',
    });
    const splat = this.extra(this.centre).setScale(0.2);
    for (let i = 0; i < 9; i++) {
      const p = polar(78, -90 + i * 22.5);
      gunk(splat, p.x, p.y * 0.8, 9 + (i % 3) * 4);
    }
    this.scene.tweens.add({ targets: splat, scale: 1, duration: 200, ease: 'Quad.easeOut' });
  }

  private extra({ x, y }: Point): Graphics {
    const g = this.scene.add.graphics().setPosition(x, y);
    this.extras.push(g);
    return g;
  }
}

/** Un punto a `distance` del origen; 0 grados es arriba y crece en el sentido del reloj. */
function polar(distance: number, degrees: number): Phaser.Math.Vector2 {
  const rad = Phaser.Math.DegToRad(degrees - 90);
  return new Phaser.Math.Vector2(Math.cos(rad) * distance, Math.sin(rad) * distance);
}

function pipe(g: Graphics, points: readonly Point[], width: number): void {
  for (const [color, size] of [
    [COLORS.ink, width + 6],
    [PIPE.body, width],
  ] as const) {
    g.lineStyle(size, color);
    for (let i = 1; i < points.length; i++) {
      g.lineBetween(points[i - 1]!.x, points[i - 1]!.y, points[i]!.x, points[i]!.y);
    }
  }
}

/** La tela, de fuera: una cúpula a gajos que cubre justo lo que para. */
function paintCanopy(g: Graphics, r: number, half: number): void {
  const gores = 4;
  const step = (half * 2) / gores;
  const samples = [0, 0.25, 0.5, 0.75, 1];
  /** Cuánto caen los bordes respecto a la punta, de 0 en el centro a 1 en los extremos. */
  const fall = (a: number) => (a / half) ** 2;
  const outer = (a: number) => polar(r + SURFACE - fall(a) * 16, a);
  const outline: Phaser.Math.Vector2[] = [];
  const hem: Phaser.Math.Vector2[] = [];
  for (let i = 0; i < gores; i++) {
    const from = -half + i * step;
    const top = samples.map((t) => outer(from + t * step));
    // El borde de dentro, en ondas suaves.
    const bottom = samples.map((t) => {
      const a = from + t * step;
      return polar(r - 6 - fall(a) * 6 + Math.sin(t * Math.PI) * 11, a);
    });
    const shape = [...top, ...[...bottom].reverse()];
    g.fillStyle(i % 2 ? BROLLY.cream : BROLLY.red).fillPoints(shape, true);
    outline.push(...top);
    hem.push(...bottom);
  }
  g.lineStyle(3, COLORS.ink);
  for (let i = 1; i < gores; i++) {
    const rib = hem[i * samples.length]!;
    const tip = outer(-half + i * step);
    g.lineBetween(rib.x, rib.y, tip.x, tip.y);
  }
  g.lineStyle(INK, COLORS.ink).strokePoints([...outline, ...hem.reverse()], true, true);
  const tip = polar(r + SURFACE + 10, 0);
  g.lineStyle(9, COLORS.ink).lineBetween(0, -r - SURFACE, tip.x, tip.y);
}

/** Del revés: abierto hacia fuera, como un cuenco, con las varillas al aire. */
function paintInside(g: Graphics, r: number, half: number): void {
  const at = (a: number, depth: number) => polar(r + depth + (a / half) ** 2 * 40, a);
  const angles = [-1, -0.5, 0, 0.5, 1].map((t) => t * half);
  const shape = [...angles.map((a) => at(a, 16)), ...[...angles].reverse().map((a) => at(a, 0))];
  g.fillStyle(BROLLY.red).fillPoints(shape, true);
  g.lineStyle(INK, COLORS.ink).strokePoints(shape, true, true);
  for (const a of angles) {
    const from = polar(r - 6, 0);
    const to = at(a, 34);
    g.lineStyle(7, COLORS.ink).lineBetween(from.x, from.y, to.x, to.y);
    g.lineStyle(3, BROLLY.cream).lineBetween(from.x, from.y, to.x, to.y);
    g.fillStyle(COLORS.ink).fillCircle(to.x, to.y, 5);
  }
}

function tier(g: Graphics, x: number, y: number, width: number, height: number): void {
  g.fillStyle(CAKE.sponge).fillRoundedRect(x, y, width, height, 7);
  g.lineStyle(4, COLORS.ink).strokeRoundedRect(x, y, width, height, 7);
  g.fillStyle(CAKE.cream).fillRoundedRect(x + 3, y + 3, width - 6, 9, 4);
  for (let cx = x + 12; cx < x + width - 6; cx += 18) g.fillCircle(cx, y + 11, 6);
}

/** Un pegote con contorno de tinta y borde mostaza. */
function gunk(g: Graphics, x: number, y: number, r: number): void {
  const balls = [
    [0, 0, 0.82],
    [-0.55, 0.3, 0.45],
    [0.55, 0.2, 0.4],
    [0.15, -0.55, 0.42],
  ] as const;
  for (const [color, grow] of [
    [COLORS.ink, 4],
    [GUNK.rim, 2],
    [GUNK.body, -0.5],
  ] as const) {
    g.fillStyle(color);
    for (const [dx, dy, size] of balls) g.fillCircle(x + dx * r, y + dy * r, size * r + grow);
  }
  g.fillStyle(GUNK.shine).fillCircle(x - r * 0.3, y - r * 0.35, r * 0.18);
}

function drop(g: Graphics, x: number, y: number, r: number): void {
  g.fillStyle(GUNK.body).fillCircle(x, y, r);
  g.lineStyle(2, COLORS.ink).strokeCircle(x, y, r);
}

/** El golpe en la tela: estrellazo blanco y pegotes rebotando. */
function burst(g: Graphics, at: Point, t: number, angle: number): void {
  if (t < 0.55) {
    const size = 30 + t * 50;
    const points = Array.from({ length: 16 }, (_, i) => {
      const p = polar(i % 2 ? size * 0.5 : size, i * 22.5);
      return new Phaser.Math.Vector2(at.x + p.x, at.y + p.y);
    });
    g.fillStyle(WHITE).fillPoints(points, true);
    g.lineStyle(4, COLORS.ink).strokePoints(points, true, true);
  }
  // Salen rebotados hacia fuera y hacia los lados, por donde venían.
  for (const spread of [-70, -35, 35, 70]) {
    const p = polar(18 + t * 46, 90 - angle + spread);
    gunk(g, at.x + p.x, at.y + p.y, 10 * (1 - t));
  }
}

/** La ráfaga: rayas de viento que cruzan la zona. */
function wind(g: Graphics, game: Shield): void {
  const t = (game.elapsedMs % 420) / 420;
  for (let i = 0; i < 5; i++) {
    const x = 80 + ((t + i * 0.23) % 1) * (game.width - 280);
    const y = 80 + i * ((game.height - 170) / 4);
    for (const [color, width] of [
      [COLORS.ink, 9],
      [WHITE, 5],
    ] as const) {
      g.lineStyle(width, color);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 90, y);
      g.arc(x + 90, y - 11, 11, Math.PI / 2, -Math.PI, true);
      g.strokePath();
    }
  }
}

/** Flecha que sigue un recorrido, con la punta al final. */
function arrow(g: Graphics, path: Phaser.Math.Vector2[]): void {
  const to = path.at(-1)!;
  const before = path.at(-2)!;
  const a = Math.atan2(to.y - before.y, to.x - before.x);
  const head = [0, 2.5, -2.5].map((turn) => {
    const size = turn ? 20 : 18;
    return new Phaser.Math.Vector2(
      to.x + Math.cos(a + turn) * size,
      to.y + Math.sin(a + turn) * size,
    );
  });
  g.lineStyle(15, COLORS.ink).strokePoints(path, false);
  g.lineStyle(8, COLORS.timer).strokePoints(path, false);
  g.fillStyle(COLORS.timer).fillPoints(head, true);
  g.lineStyle(4, COLORS.ink).strokePoints(head, true, true);
}

/** Un dedo grande que señala hacia arriba, con la yema en (x, y). */
function finger(g: Graphics, x: number, y: number): void {
  const parts = [
    [x - 13, y, 26, 60, 13],
    [x - 20, y + 40, 57, 48, 17],
  ] as const;
  for (const [px, py, w, h, round] of parts) {
    g.lineStyle(8, COLORS.ink).strokeRoundedRect(px, py, w, h, round);
  }
  g.fillStyle(SKIN);
  for (const [px, py, w, h, round] of parts) g.fillRoundedRect(px, py, w, h, round);
}
