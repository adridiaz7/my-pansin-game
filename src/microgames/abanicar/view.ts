import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import type { Cloud, Fanning, Point } from './logic';

/** Dibujo de "¡Abanica!". Lee el estado de la lógica y lo pinta: aquí no se decide nada. */

type Graphics = Phaser.GameObjects.Graphics;

/** Azulejo claro detrás de todo: sobre la madera, una nube marrón no se vería. */
const TILE = { face: 0xe4ddc8, joint: 0xc3bba6, wall: 0x7c9cb0, wallShade: 0x66849a };
const CLOUD = { body: 0x6b4218, shade: 0x54330f, rim: 0xc9bc3a, stink: 0x8a9a2a, shine: 0x8f6428 };
const SKIN = { calm: 0xecb891, sick: 0x9dbb3e, hair: 0x6e4a30, shirt: 0xb04a34 };
const SKY = { sky: 0xa8d0e0, cloud: 0xfffaf0, frame: 0x9c5a2c, sill: 0x7a4a30 };
const DOOR = { face: 0x9c5a2c, panel: 0x844a24, frame: 0xddb66c, knob: 0xe0c060 };
const CAKE = { plate: 0xa09a92, sponge: 0xd29a52, cream: 0xf7b6b0, cherry: 0xb04a34 };
const RUINED = { sponge: 0x7a5a2a, cream: 0x8a8a3a, cherry: 0x54330f };
const BRIEFS = { cloth: 0xfffaf0, band: 0x7c9cb0, heart: 0xc8402c };
const INK = 5;
const DOOR_WIDTH = 104;
/** Contorno de la nube, en radios: cada bola es [x, y, radio] y ninguna se sale de 1. */
const PUFFS = [
  [0, 0.04, 0.72],
  [-0.52, 0.14, 0.45],
  [0.52, 0.14, 0.45],
  [-0.3, -0.36, 0.45],
  [0.28, -0.4, 0.5],
  [0, 0.42, 0.5],
] as const;
const GHOST_MS = 320;
const GAG_MS = 650;
/** El calzoncillo va un poco por encima del dedo, para que se vea. */
const ABOVE = 34;
const REACH = 62;
/** El vecino se asoma a un lado: en el centro lo taparía el rótulo del resultado. */
const neighbourX = ({ window: hole }: Fanning) => hole.x + 56;

export class FanView {
  private readonly back: Graphics;
  private readonly neighbour: Graphics;
  private readonly door: Graphics;
  private readonly cakes: Graphics;
  private readonly clouds: Graphics;
  private readonly briefs: Graphics;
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
    this.back = graphics();
    this.neighbour = graphics(area.x + neighbourX(game), area.y + game.window.height);
    this.door = graphics();
    this.cakes = graphics(
      area.x + (game.cakeX + (game.mirrored ? 0 : game.width)) / 2,
      area.y + game.height - 18,
    );
    this.clouds = graphics();
    this.briefs = graphics();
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
    const drawn = [this.back, this.neighbour, this.door, this.cakes, this.clouds];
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
    g.fillStyle(TILE.face).fillRoundedRect(3, 3, width - 6, height - 6, 16);
    g.lineStyle(3, TILE.joint);
    for (let x = 66; x < width - 20; x += 66) g.lineBetween(x, hole.height, x, height - 6);
    for (let y = hole.height + 62; y < height - 20; y += 62) g.lineBetween(6, y, width - 6, y);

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

  /** El vecino cotilla. Con la peste dentro, se pone verde. El origen es su barbilla. */
  private paintNeighbour(game: Fanning, sick: boolean, timeMs: number): void {
    const g = this.neighbour.clear();
    const size = game.window.height / 93;
    this.neighbour.setScale(size);
    const skin = sick ? SKIN.sick : SKIN.calm;
    const bob = sick ? 0 : Math.sin(timeMs / 300) * 2;
    g.fillStyle(SKIN.shirt).fillRoundedRect(-44, -26, 88, 22, { tl: 14, tr: 14, bl: 0, br: 0 });
    g.lineStyle(3, COLORS.ink).strokeRoundedRect(-44, -26, 88, 22, {
      tl: 14,
      tr: 14,
      bl: 0,
      br: 0,
    });
    g.fillStyle(skin).fillEllipse(0, -46 + bob, 54, 56);
    g.lineStyle(4, COLORS.ink).strokeEllipse(0, -46 + bob, 54, 56);
    g.fillStyle(SKIN.hair).fillEllipse(0, -71 + bob, 44, 14);
    if (sick) {
      // Ojos en aspa, mofletes hinchados y boca apretada.
      g.lineStyle(4, COLORS.ink);
      for (const x of [-12, 12]) {
        g.lineBetween(x - 6, -58, x + 6, -48).lineBetween(x + 6, -58, x - 6, -48);
      }
      g.fillStyle(SKIN.sick).fillCircle(-23, -34, 12).fillCircle(23, -34, 12);
      g.lineStyle(3, COLORS.ink).strokeCircle(-23, -34, 12).strokeCircle(23, -34, 12);
      g.lineStyle(5, COLORS.ink).lineBetween(-11, -32, 11, -32);
      return;
    }
    for (const x of [-11, 11]) {
      g.fillStyle(0xfffaf0).fillCircle(x, -53 + bob, 8);
      g.fillStyle(COLORS.ink).fillCircle(x, -52 + bob, 3.5);
    }
    g.fillStyle(SKIN.hair)
      .fillEllipse(-10, -35 + bob, 24, 11)
      .fillEllipse(10, -35 + bob, 24, 11);
  }

  private paintDoor(game: Fanning, timeMs: number): void {
    const g = this.door.clear();
    const warn = game.warning;
    const shake = warn ? Math.sin(timeMs / 14) * 4 : 0;
    const top = game.window.height + 30;
    const height = game.height - top - 8;
    const x = game.mirrored ? game.width - DOOR_WIDTH - 10 : 10;
    g.fillStyle(DOOR.frame).fillRoundedRect(x, top - 8, DOOR_WIDTH, height + 8, 8);
    g.lineStyle(INK, COLORS.ink).strokeRoundedRect(x, top - 8, DOOR_WIDTH, height + 8, 8);
    const left = x + 10 + shake;
    const wide = DOOR_WIDTH - 20;
    g.fillStyle(DOOR.face).fillRect(left, top, wide, height);
    g.fillStyle(DOOR.panel).fillRect(left + 12, top + 16, wide - 24, height * 0.36);
    g.fillStyle(DOOR.panel).fillRect(left + 12, top + height * 0.56, wide - 24, height * 0.34);
    g.lineStyle(INK, COLORS.ink).strokeRect(left, top, wide, height);
    // El váter, en un cartelito.
    const sign = left + wide / 2;
    g.fillStyle(0xfffaf0).fillRoundedRect(sign - 20, top + 26, 40, 40, 8);
    g.lineStyle(3, COLORS.ink).strokeRoundedRect(sign - 20, top + 26, 40, 40, 8);
    g.fillStyle(COLORS.ink).fillRect(sign - 12, top + 32, 8, 18);
    g.fillEllipse(sign + 3, top + 49, 24, 12).fillRect(sign - 4, top + 52, 10, 10);
    const knob = game.mirrored ? left + 14 : left + wide - 14;
    g.fillStyle(DOOR.knob).fillCircle(knob, top + height * 0.5, 8);
    g.lineStyle(3, COLORS.ink).strokeCircle(knob, top + height * 0.5, 8);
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
    const g = this.cakes.clear();
    const half = (game.width - (game.mirrored ? game.width - game.cakeX : game.cakeX)) / 2 - 10;
    const tone = ruined ? RUINED : CAKE;
    g.fillStyle(CAKE.plate).fillRoundedRect(-half, -10, half * 2, 22, 10);
    g.lineStyle(INK, COLORS.ink).strokeRoundedRect(-half, -10, half * 2, 22, 10);
    for (const [at, tall, wide] of [
      [-0.62, 54, 46],
      [0.02, 96, 62],
      [0.64, 62, 46],
    ] as const) {
      const x = at * half;
      const h = ruined ? tall * 0.6 : tall;
      g.fillStyle(tone.sponge).fillRoundedRect(x - wide / 2, -10 - h, wide, h, 8);
      g.lineStyle(INK, COLORS.ink).strokeRoundedRect(x - wide / 2, -10 - h, wide, h, 8);
      g.fillStyle(tone.cream).fillRoundedRect(x - wide / 2 + 3, -13 - h, wide - 6, 18, 8);
      for (let k = 0; k < 3; k++) {
        const drop = ruined ? 24 : 9;
        g.fillCircle(x - wide / 4 + (k * wide) / 4, -h + 5, 7);
        g.fillRect(x - wide / 4 + (k * wide) / 4 - 4, -h + 3, 8, drop);
      }
      g.fillStyle(tone.cherry).fillCircle(x, -20 - h, 10);
      g.lineStyle(3, COLORS.ink).strokeCircle(x, -20 - h, 10);
    }
    if (!ruined) return;
    g.fillStyle(COLORS.ink);
    for (const [x, y] of [
      [-half * 0.5, -112],
      [half * 0.45, -128],
      [half * 0.2, -88],
    ] as const) {
      g.fillCircle(x, y, 5);
      g.lineStyle(2, COLORS.ink)
        .strokeEllipse(x - 6, y - 5, 10, 6)
        .strokeEllipse(x + 6, y - 5, 10, 6);
    }
  }

  private paintClouds(game: Fanning, timeMs: number): void {
    const g = this.clouds.clear();
    const hole = { x: neighbourX(game), y: game.window.height * 0.5 };
    for (const { x, y, r, atMs } of this.ghosts) {
      const t = (timeMs - atMs) / GHOST_MS;
      const size = r * (1 - t * 0.6);
      cloudShape(g, x + (hole.x - x) * t * 0.5, Math.max(size, y + (hole.y - y) * t), size, timeMs);
    }
    for (const cloud of game.clouds) this.paintCloud(g, game, cloud, timeMs);
  }

  private paintCloud(g: Graphics, game: Fanning, cloud: Cloud, timeMs: number): void {
    const { r } = cloud;
    const x = cloud.x;
    const y = Phaser.Math.Clamp(cloud.y, r, game.height - r);
    cloudShape(g, x, y, r, timeMs + cloud.id * 400);

    // Cara: encantada de la vida, o alarmada si la están echando.
    const flying = Math.hypot(cloud.vx, cloud.vy) > 0.15;
    const u = r / 72;
    g.lineStyle(Math.max(3, 5 * u), COLORS.ink);
    if (flying) {
      for (const dx of [-20, 20]) {
        g.fillStyle(0xfffaf0).fillCircle(x + dx * u, y - 12 * u, 13 * u);
        g.fillStyle(COLORS.ink).fillCircle(x + dx * u, y - 12 * u, 4 * u);
      }
      g.fillStyle(COLORS.ink).fillEllipse(x, y + 22 * u, 20 * u, 26 * u);
      return;
    }
    for (const dx of [-20, 20]) {
      arc(g, x + dx * u, y - 8 * u, 11 * u, Math.PI, Math.PI * 2);
    }
    g.fillStyle(COLORS.ink)
      .slice(x, y + 10 * u, 24 * u, 0, Math.PI, false)
      .fillPath();
    g.fillStyle(0xfffaf0).fillRect(x - 9 * u, y + 10 * u, 18 * u, 7 * u);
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
    paintBriefs(this.briefs.clear(), game.rubbing, timeMs);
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

function arc(g: Graphics, x: number, y: number, r: number, from: number, to: number): void {
  g.beginPath();
  g.arc(x, y, r, from, to);
  g.strokePath();
}

/** Nube con contorno de tinta y borde mostaza. Cabe entera en un círculo de radio `r`. */
function cloudShape(g: Graphics, x: number, y: number, r: number, timeMs: number): void {
  const body = Math.max(1, r - 11);
  const balls = PUFFS.map(([dx, dy, size], i) => {
    const breathe = 1 + Math.sin(timeMs / 160 + i * 1.7) * 0.05;
    return [x + dx * body, y + dy * body, size * body * breathe] as const;
  });
  for (const [color, grow] of [
    [COLORS.ink, 10],
    [CLOUD.rim, 6],
    [CLOUD.body, 0],
  ] as const) {
    g.fillStyle(color);
    for (const [bx, by, size] of balls) g.fillCircle(bx, by, size + grow);
  }
  g.fillStyle(CLOUD.shine).fillCircle(x - body * 0.34, y - body * 0.46, body * 0.18);
  g.fillStyle(CLOUD.shade);
  g.fillCircle(x + body * 0.55, y + body * 0.28, body * 0.14);
  g.fillCircle(x - body * 0.55, y + body * 0.32, body * 0.1);
}

/** Calzoncillo de corazones. Frotando se hace un gurruño y no abanica. */
function paintBriefs(g: Graphics, tangled: boolean, timeMs: number): void {
  const flap = Math.sin(timeMs / 70) * (tangled ? 0 : 4);
  const points = (
    tangled
      ? [
          [-30, -22],
          [8, -32],
          [34, -14],
          [18, 2],
          [32, 26],
          [-2, 18],
          [-30, 30],
          [-18, 2],
        ]
      : [
          [-54, -34],
          [54, -34],
          [50 + flap, 34],
          [12, 38 + flap],
          [0, 4],
          [-12, 38 - flap],
          [-50 - flap, 34],
        ]
  ).map(([x, y]) => new Phaser.Math.Vector2(x!, y!));
  g.fillStyle(BRIEFS.cloth).fillPoints(points, true);
  g.lineStyle(INK, COLORS.ink).strokePoints(points, true, true);
  if (tangled) {
    // El elástico retorcido y un par de corazones: se sigue viendo que es el calzoncillo.
    g.lineStyle(11, COLORS.ink).lineBetween(-27, -20, 30, -13);
    g.lineStyle(6, BRIEFS.band).lineBetween(-27, -20, 30, -13);
    g.fillStyle(BRIEFS.heart);
    for (const [x, y] of [
      [-12, 4],
      [13, 12],
    ] as const) {
      g.fillCircle(x - 4, y, 5).fillCircle(x + 4, y, 5);
      g.fillTriangle(x - 9, y + 2, x + 9, y + 2, x, y + 11);
    }
    g.lineStyle(4, COLORS.ink);
    for (const [x, y, r] of [
      [-34, -40, 9],
      [38, -36, 11],
    ] as const) {
      arc(g, x, y, r, 0, Math.PI * 1.6);
    }
    return;
  }
  g.fillStyle(BRIEFS.band).fillRect(-54, -34, 108, 13);
  g.lineStyle(3, COLORS.ink).strokeRect(-54, -34, 108, 13);
  g.fillStyle(BRIEFS.heart);
  for (const [x, y] of [
    [-30, -6],
    [28, -8],
    [-32, 20],
    [32, 18],
    [0, -12],
  ] as const) {
    g.fillCircle(x - 4, y, 5).fillCircle(x + 4, y, 5);
    g.fillTriangle(x - 9, y + 2, x + 9, y + 2, x, y + 11);
  }
}
